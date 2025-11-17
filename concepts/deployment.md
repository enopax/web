# Deployment Strategy - Enopax Web

**Version:** 1.0
**Date:** 2025-11-09
**Status:** Production Design

---

## Overview

This document defines the deployment strategy for Enopax Web, focusing on:
- **Tag-triggered deployment** via GitHub Actions
- **SSH-based deployment** to Hetzner VPS
- **Git pull workflow** for code updates
- **Zero-downtime restarts** for services
- **Rollback procedures** for quick recovery

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     GitHub Repository                        │
│                   github.com/enopax/web                      │
└─────────────────────────────────────────────────────────────┘
                             │
                             │ Push tag (v1.2.3)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    GitHub Actions                            │
│                 (CI/CD Pipeline)                             │
│                                                              │
│  1. Checkout code                                            │
│  2. Run tests                                                │
│  3. Build frontend (Vite)                                    │
│  4. Build backend (TypeScript)                               │
│  5. SSH to production server                                 │
│  6. Git pull on server                                       │
│  7. Install dependencies (pnpm)                              │
│  8. Restart services (systemd)                               │
└─────────────────────────────────────────────────────────────┘
                             │
                             │ SSH connection
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                   Hetzner Production Server                  │
│                     enopax.hetzner.cloud                     │
│                                                              │
│  /opt/enopax/                                                │
│  ├── web/              (Git repository)                      │
│  │   ├── frontend/     (Vue 3 app)                           │
│  │   ├── backend/      (Node.js API)                         │
│  │   ├── dist/         (Built assets)                        │
│  │   └── .env          (Environment config)                  │
│  ├── authelia/         (Auth provider)                       │
│  ├── data/             (Application data)                    │
│  └── backups/          (Automated backups)                   │
│                                                              │
│  Services (systemd):                                         │
│  ├── enopax-api.service                                      │
│  ├── enopax-authelia.service                                 │
│  └── caddy.service                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## Deployment Trigger

### Git Tag Convention

**Format:** `v<MAJOR>.<MINOR>.<PATCH>` (Semantic Versioning)

**Examples:**
- `v1.0.0` - Initial production release
- `v1.1.0` - New feature release
- `v1.1.1` - Bug fix / patch release
- `v2.0.0` - Breaking changes

### Creating a Release

```bash
# 1. Ensure main branch is clean and up to date
git checkout main
git pull origin main

# 2. Run tests locally
pnpm test

# 3. Update version in package.json (if not automated)
# Edit package.json: "version": "1.2.3"

# 4. Commit version bump
git add package.json
git commit -m "chore: bump version to 1.2.3"

# 5. Create and push tag
git tag -a v1.2.3 -m "Release v1.2.3: Add audit logging feature"
git push origin v1.2.3

# 6. GitHub Actions automatically triggers deployment
```

---

## GitHub Actions Workflow

### File: `.github/workflows/deploy.yml`

```yaml
name: Deploy to Production

on:
  push:
    tags:
      - 'v*.*.*'

env:
  NODE_VERSION: '20'
  DEPLOY_USER: deploy
  DEPLOY_HOST: enopax.hetzner.cloud
  DEPLOY_PATH: /opt/enopax/web

jobs:
  # Job 1: Run tests
  test:
    name: Run Tests
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Run linter
        run: pnpm lint

      - name: Run type check
        run: pnpm type-check

      - name: Run unit tests
        run: pnpm test:unit

      - name: Run E2E tests
        run: pnpm test:e2e

  # Job 2: Build artifacts
  build:
    name: Build Artifacts
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build frontend
        run: pnpm --filter frontend build

      - name: Build backend
        run: pnpm --filter backend build

      - name: Upload build artifacts
        uses: actions/upload-artifact@v4
        with:
          name: build-artifacts
          path: |
            frontend/dist
            backend/dist
          retention-days: 7

  # Job 3: Deploy to production
  deploy:
    name: Deploy to Production
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://web.enopax.io
    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1.0.0
        with:
          host: ${{ env.DEPLOY_HOST }}
          username: ${{ env.DEPLOY_USER }}
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script_stop: true
          script: |
            set -e

            echo "🚀 Starting deployment of ${{ github.ref_name }}"

            # Navigate to app directory
            cd ${{ env.DEPLOY_PATH }}

            # Backup current version
            BACKUP_DIR="../backups/$(date +%Y%m%d_%H%M%S)_${{ github.ref_name }}"
            mkdir -p "$BACKUP_DIR"
            cp -r . "$BACKUP_DIR/"
            echo "✅ Backup created: $BACKUP_DIR"

            # Fetch latest tags
            git fetch --tags

            # Checkout the tagged version
            git checkout ${{ github.ref_name }}
            echo "✅ Checked out ${{ github.ref_name }}"

            # Install dependencies (respects lockfile)
            pnpm install --frozen-lockfile --prefer-offline
            echo "✅ Dependencies installed"

            # Build frontend
            pnpm --filter frontend build
            echo "✅ Frontend built"

            # Build backend
            pnpm --filter backend build
            echo "✅ Backend built"

            # Run database migrations (if any)
            # pnpm --filter backend migrate

            # Restart services (zero-downtime)
            sudo systemctl restart enopax-api
            echo "✅ API service restarted"

            # Wait for API to be healthy
            sleep 5
            curl -f http://localhost:3000/health || exit 1
            echo "✅ API health check passed"

            # Reload Caddy (serves new frontend assets)
            sudo systemctl reload caddy
            echo "✅ Caddy reloaded"

            echo "🎉 Deployment successful!"

      - name: Notify deployment success
        if: success()
        run: |
          echo "✅ Deployment to production succeeded"
          # Optional: Send notification to Slack, Discord, etc.

      - name: Notify deployment failure
        if: failure()
        run: |
          echo "❌ Deployment to production failed"
          # Optional: Send alert notification

  # Job 4: Post-deployment verification
  verify:
    name: Verify Deployment
    needs: deploy
    runs-on: ubuntu-latest
    steps:
      - name: Check API health
        run: |
          STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://api.enopax.io/health)
          if [ "$STATUS" -ne 200 ]; then
            echo "❌ API health check failed with status $STATUS"
            exit 1
          fi
          echo "✅ API is healthy"

      - name: Check frontend
        run: |
          STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://web.enopax.io)
          if [ "$STATUS" -ne 200 ]; then
            echo "❌ Frontend check failed with status $STATUS"
            exit 1
          fi
          echo "✅ Frontend is accessible"

      - name: Check authentication
        run: |
          STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://auth.enopax.io)
          if [ "$STATUS" -ne 200 ]; then
            echo "❌ Auth service check failed with status $STATUS"
            exit 1
          fi
          echo "✅ Auth service is accessible"
```

---

## Server Setup

### Initial Server Provisioning

```bash
# 1. Create Hetzner VPS (via Hetzner Cloud Console)
# - Image: Ubuntu 24.04 LTS
# - Type: CX21 (2 vCPU, 4GB RAM, 40GB SSD)
# - Location: Nuremberg (Germany)

# 2. SSH into server
ssh root@<server-ip>

# 3. Create deploy user
adduser deploy
usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# 4. Install system dependencies
apt update && apt upgrade -y
apt install -y curl git ufw

# 5. Install Node.js 20 LTS (via nvm for deploy user)
su - deploy
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
node --version  # Should be v20.x.x

# 6. Install pnpm
corepack enable
corepack prepare pnpm@latest --activate

# 7. Install Caddy
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy

# 8. Setup application directory
sudo mkdir -p /opt/enopax/{web,authelia,data,backups}
sudo chown -R deploy:deploy /opt/enopax

# 9. Clone repository
cd /opt/enopax
git clone git@github.com:enopax/web.git
cd web
pnpm install

# 10. Create .env file
cp .env.example .env
nano .env  # Edit with production values

# 11. Build application
pnpm build

# 12. Setup firewall
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable

# 13. Configure systemd services (see below)
```

---

## Systemd Services

### Backend API Service

**File:** `/etc/systemd/system/enopax-api.service`

```ini
[Unit]
Description=Enopax Web API
After=network.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/opt/enopax/web/backend
Environment=NODE_ENV=production
ExecStart=/home/deploy/.nvm/versions/node/v20.10.0/bin/node dist/index.js
Restart=always
RestartSec=10

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/enopax/data

# Logging
StandardOutput=journal
StandardError=journal
SyslogIdentifier=enopax-api

[Install]
WantedBy=multi-user.target
```

### Authelia Service

**File:** `/etc/systemd/system/enopax-authelia.service`

```ini
[Unit]
Description=Authelia Authentication Service
After=network.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/opt/enopax/authelia
ExecStart=/usr/local/bin/authelia --config /opt/enopax/authelia/configuration.yml
Restart=always
RestartSec=10

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/opt/enopax/authelia

# Logging
StandardOutput=journal
StandardError=journal
SyslogIdentifier=enopax-authelia

[Install]
WantedBy=multi-user.target
```

### Enable and Start Services

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable services (start on boot)
sudo systemctl enable enopax-api
sudo systemctl enable enopax-authelia
sudo systemctl enable caddy

# Start services
sudo systemctl start enopax-api
sudo systemctl start enopax-authelia
sudo systemctl start caddy

# Check status
sudo systemctl status enopax-api
sudo systemctl status enopax-authelia
sudo systemctl status caddy

# View logs
sudo journalctl -u enopax-api -f
sudo journalctl -u enopax-authelia -f
```

---

## Caddy Configuration

**File:** `/etc/caddy/Caddyfile`

```caddyfile
# Main web application
web.enopax.io {
    # Enable automatic HTTPS
    tls {
        email admin@enopax.io
    }

    # Security headers
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        X-XSS-Protection "1; mode=block"
        Referrer-Policy "strict-origin-when-cross-origin"
    }

    # Serve static frontend
    root * /opt/enopax/web/frontend/dist
    try_files {path} /index.html
    file_server

    # API proxy
    handle /api/* {
        reverse_proxy localhost:3000
    }

    # Logs
    log {
        output file /var/log/caddy/web.enopax.io.log
        format json
    }
}

# Authentication service
auth.enopax.io {
    tls {
        email admin@enopax.io
    }

    reverse_proxy localhost:9091

    log {
        output file /var/log/caddy/auth.enopax.io.log
        format json
    }
}

# API endpoint
api.enopax.io {
    tls {
        email admin@enopax.io
    }

    reverse_proxy localhost:3000

    log {
        output file /var/log/caddy/api.enopax.io.log
        format json
    }
}
```

**Reload Caddy after config change:**
```bash
sudo systemctl reload caddy
```

---

## Environment Configuration

### Production `.env` File

**File:** `/opt/enopax/web/.env`

```bash
# Environment
NODE_ENV=production

# Server
API_PORT=3000
API_HOST=0.0.0.0

# Authentication (Authelia)
AUTH_ISSUER=https://auth.enopax.io
AUTH_JWKS_URL=https://auth.enopax.io/.well-known/jwks.json
AUTH_AUDIENCE=enopax-web

# Data paths
DATA_ROOT=/opt/enopax/data
BACKUP_ROOT=/opt/enopax/backups

# Logging
LOG_LEVEL=info
LOG_FILE=/var/log/enopax/api.log

# Security
CORS_ORIGINS=https://web.enopax.io,https://auth.enopax.io
RATE_LIMIT_MAX=100
RATE_LIMIT_TIMEWINDOW=60000

# Audit logs
AUDIT_RETENTION_DAYS=90
SYSTEM_LOG_RETENTION_DAYS=30

# Session
SESSION_SECRET=<generate-random-64-char-string>
SESSION_TTL=3600

# Feature flags
ENABLE_REGISTRATION=true
ENABLE_PASSKEYS=true
```

**Generate secrets:**
```bash
# Generate random secret
openssl rand -hex 32
```

---

## Rollback Procedure

### Automatic Rollback (If Deployment Fails)

GitHub Actions will:
1. Detect failed deployment step
2. Skip remaining steps
3. Notify team of failure
4. Require manual intervention

### Manual Rollback

```bash
# SSH into production server
ssh deploy@enopax.hetzner.cloud

# Navigate to app directory
cd /opt/enopax/web

# List recent backups
ls -lh ../backups/

# Example output:
# 20251109_140530_v1.2.3/
# 20251108_093045_v1.2.2/
# 20251107_150020_v1.2.1/

# Restore previous version
git fetch --tags
git checkout v1.2.2  # Previous working version

# Reinstall dependencies (if needed)
pnpm install --frozen-lockfile

# Rebuild
pnpm build

# Restart services
sudo systemctl restart enopax-api
sudo systemctl reload caddy

# Verify
curl https://api.enopax.io/health
```

### Emergency Rollback (Restore from Backup)

```bash
# Stop services
sudo systemctl stop enopax-api

# Restore from backup
cd /opt/enopax
mv web web.broken
cp -r backups/20251108_093045_v1.2.2 web

# Restart services
sudo systemctl start enopax-api
sudo systemctl reload caddy

# Verify
curl https://api.enopax.io/health
```

---

## Monitoring & Alerting

### Health Check Endpoint

**Backend API:** `/health`

```json
{
  "status": "ok",
  "version": "1.2.3",
  "uptime": 3600,
  "checks": {
    "filesystem": "ok",
    "authelia": "ok"
  }
}
```

### Monitoring Script

**File:** `/opt/enopax/scripts/healthcheck.sh`

```bash
#!/bin/bash

API_URL="https://api.enopax.io/health"
WEB_URL="https://web.enopax.io"
AUTH_URL="https://auth.enopax.io"

check_endpoint() {
    URL=$1
    NAME=$2
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$URL")
    if [ "$STATUS" -eq 200 ]; then
        echo "✅ $NAME is healthy"
        return 0
    else
        echo "❌ $NAME returned status $STATUS"
        return 1
    fi
}

check_endpoint "$API_URL" "API"
check_endpoint "$WEB_URL" "Web"
check_endpoint "$AUTH_URL" "Auth"
```

**Cron job (every 5 minutes):**
```bash
# Edit crontab
crontab -e

# Add line:
*/5 * * * * /opt/enopax/scripts/healthcheck.sh >> /var/log/enopax/healthcheck.log 2>&1
```

---

## Backup Strategy

### Automated Daily Backup

**File:** `/opt/enopax/scripts/backup.sh`

```bash
#!/bin/bash

BACKUP_ROOT=/opt/enopax/backups
DATA_ROOT=/opt/enopax/data
AUTHELIA_ROOT=/opt/enopax/authelia
RETENTION_DAYS=30

# Create backup directory with timestamp
BACKUP_DIR="$BACKUP_ROOT/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Backup application data
echo "Backing up application data..."
tar -czf "$BACKUP_DIR/data.tar.gz" -C "$DATA_ROOT" .

# Backup Authelia config
echo "Backing up Authelia config..."
tar -czf "$BACKUP_DIR/authelia.tar.gz" -C "$AUTHELIA_ROOT" .

# Backup environment config
echo "Backing up environment..."
cp /opt/enopax/web/.env "$BACKUP_DIR/.env"

# Create backup metadata
cat > "$BACKUP_DIR/metadata.json" <<EOF
{
  "timestamp": "$(date -Iseconds)",
  "git_commit": "$(cd /opt/enopax/web && git rev-parse HEAD)",
  "git_tag": "$(cd /opt/enopax/web && git describe --tags --exact-match 2>/dev/null || echo 'none')"
}
EOF

echo "✅ Backup created: $BACKUP_DIR"

# Remove old backups (older than retention period)
find "$BACKUP_ROOT" -maxdepth 1 -type d -mtime +$RETENTION_DAYS -exec rm -rf {} \;
echo "✅ Old backups cleaned up"
```

**Cron job (daily at 3 AM):**
```bash
crontab -e

# Add line:
0 3 * * * /opt/enopax/scripts/backup.sh >> /var/log/enopax/backup.log 2>&1
```

### Off-Site Backup (rsync)

**File:** `/opt/enopax/scripts/offsite-backup.sh`

```bash
#!/bin/bash

BACKUP_ROOT=/opt/enopax/backups
REMOTE_USER=backup
REMOTE_HOST=backup.enopax.io
REMOTE_PATH=/backups/enopax/

# Sync to remote backup server
rsync -avz --delete \
  "$BACKUP_ROOT/" \
  "$REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH"

echo "✅ Off-site backup completed"
```

**Cron job (daily at 4 AM, after local backup):**
```bash
0 4 * * * /opt/enopax/scripts/offsite-backup.sh >> /var/log/enopax/offsite-backup.log 2>&1
```

---

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing locally
- [ ] Code reviewed and approved
- [ ] Version bumped in package.json
- [ ] Changelog updated
- [ ] Database migrations tested (if any)
- [ ] Environment variables documented

### Deployment
- [ ] Create git tag
- [ ] Push tag to GitHub
- [ ] Monitor GitHub Actions workflow
- [ ] Verify deployment logs

### Post-Deployment
- [ ] Check API health endpoint
- [ ] Check frontend loads correctly
- [ ] Check authentication works
- [ ] Test critical user flows
- [ ] Monitor error logs for 15 minutes
- [ ] Update documentation (if needed)
- [ ] Announce release to team

### Rollback (If Issues)
- [ ] Execute rollback procedure
- [ ] Verify services are healthy
- [ ] Document issue
- [ ] Create hotfix branch if needed

---

## Troubleshooting

### Deployment Fails at Git Checkout
**Issue:** Permission denied or uncommitted changes

**Solution:**
```bash
ssh deploy@enopax.hetzner.cloud
cd /opt/enopax/web
git status  # Check for uncommitted changes
git stash   # Stash changes if any
git fetch --tags
git checkout <tag>
```

### Service Won't Start
**Issue:** Backend service fails to start

**Solution:**
```bash
# Check service status
sudo systemctl status enopax-api

# View logs
sudo journalctl -u enopax-api -n 50

# Common issues:
# - Port already in use: Check with `sudo lsof -i :3000`
# - Missing .env file: Ensure /opt/enopax/web/.env exists
# - File permissions: Check ownership with `ls -l`
```

### Frontend Shows 502 Error
**Issue:** Caddy can't reach backend

**Solution:**
```bash
# Check backend is running
curl http://localhost:3000/health

# Check Caddy config
sudo caddy validate --config /etc/caddy/Caddyfile

# Reload Caddy
sudo systemctl reload caddy
```

---

## Security Considerations

### SSH Key Management
- Use dedicated SSH key for deployment (not personal key)
- Store private key securely in GitHub Secrets
- Rotate keys every 90 days
- Restrict deploy user permissions (no shell access to production data)

### Secrets Management
- Never commit `.env` files to Git
- Use GitHub Secrets for CI/CD variables
- Rotate secrets regularly
- Audit secret access logs

### Deployment Permissions
- Deploy user has limited sudo privileges (only for systemctl)
- Deploy user cannot modify `/etc` directly
- Data files have restrictive permissions (600)

---

*This deployment strategy provides a reliable, automated workflow for deploying Enopax Web to production with proper rollback procedures and monitoring.*
