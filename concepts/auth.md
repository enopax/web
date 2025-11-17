# Authentication Strategy - Enopax Web

**Version:** 2.0
**Date:** 2025-11-17
**Status:** Production Design

---

## Overview

Enopax Web uses **custom Dex with YAML file-based storage** for authentication. This provides:
- **Self-hosted** OIDC provider (no external SaaS dependencies)
- **OIDC** (OpenID Connect) for SSO across services
- **YAML file-based storage** (no database requirement)
- **Open source** and actively maintained (CNCF project)
- **Git-friendly** user management

---

## Requirements

### Functional Requirements

1. **Authentication Methods**
   - Email + password (primary)
   - Future: Connectors (GitHub, LDAP, etc.)
   - Future: WebAuthn/Passkeys (via Dex roadmap)

2. **OIDC Provider**
   - Must act as OIDC identity provider (IdP)
   - Issue JWT tokens with custom claims (`tenant_id`, `email`, `user_id`, `groups`)
   - Support standard OIDC flows (Authorization Code, Refresh Token)
   - Enable SSO for multiple services:
     - Web platform frontend
     - Resource provider custom endpoints
     - Future: CLI tools, mobile apps

3. **User Management**
   - User CRUD via files (YAML format)
   - Password hashing (bcrypt)
   - Group-based tenant isolation
   - gRPC API for programmatic user management

4. **Session Management**
   - JWT access tokens (short-lived, 15 minutes)
   - Refresh tokens (long-lived, 7 days)
   - Session revocation
   - Token introspection

5. **Multi-Tenancy**
   - Users belong to one tenant via groups
   - JWT contains `groups` claim with tenant membership
   - Tenant lookup via group prefix (`tenants/<tenant_id>`)

### Non-Functional Requirements

1. **Storage**
   - YAML file-based storage (no database)
   - Human-readable user files
   - Git-friendly for version control
   - Should scale to ~1,000 users per instance

2. **Deployment**
   - Single binary
   - Simple configuration (YAML)
   - Easy to backup (copy files)
   - Lightweight (<50MB memory footprint)

3. **Security**
   - Bcrypt password hashing
   - CSRF protection
   - Rate limiting (via reverse proxy)
   - Secure session storage

4. **Compliance**
   - OIDC compliant
   - GDPR-compliant (data stored on-premises)
   - Audit logging capabilities

---

## Solution: Custom Dex with YAML File Storage

### Why Dex?

**Type:** Federated OpenID Connect provider
**License:** Apache 2.0 (CNCF project)
**Language:** Go
**Custom Implementation:** YAML file storage backend (`Platform/dex/storage/yamlfile/`)

#### Pros ✅
- **File-based storage:** Custom YAML backend (fully implemented)
- **OIDC provider:** Industry-standard OpenID Connect
- **Lightweight:** Single Go binary, ~30-50MB memory
- **Active development:** CNCF sandbox project, regular releases
- **gRPC API:** Programmatic user management
- **Connector system:** Can federate to GitHub, LDAP, SAML, etc.
- **Battle-tested:** Used by Kubernetes and other large projects
- **Already implemented:** Custom YAML storage backend complete at `Platform/dex/`

#### Cons ⚠️
- **No built-in WebAuthn:** Passkeys not supported yet (roadmap item)
- **Custom build required:** YAML storage requires building from source
- **File-based limits:** Not suitable for >10,000 users

#### Why Not Authelia?

While Authelia was initially considered, we have:
- ✅ Already implemented custom Dex with YAML storage
- ✅ Complete integration at `Platform/dex/` and `Platform/idp/`
- ✅ Working scripts for build, start, user management
- ✅ Comprehensive documentation
- ✅ Tested and validated implementation

---

## Custom YAML File Storage

### Implementation Location

**Source Code:** `Platform/dex/storage/yamlfile/`
- `yamlfile.go` - Core storage implementation
- `yamlfile_ops.go` - All CRUD operations

**Configuration:** `Platform/dex/cmd/dex/config.go`
- Registered as storage backend
- Available as `type: yamlfile` in config

**Scripts:** `Platform/idp/scripts/`
- `build-dex.sh` - Build custom Dex
- `start-dex-yamlfile.sh` - Start Dex with YAML storage
- `add-user.sh` - Add users to YAML files

### Directory Structure

```
data/
├── passwords/              # User credentials
│   ├── 08a8684b-...-5466.yaml
│   └── f3d4f6c7-...-5e6f.yaml
├── clients/               # OAuth2 clients
│   ├── enopax-web.yaml
│   └── kubernetes.yaml
├── auth-requests/         # Active auth requests
├── auth-codes/            # Authorization codes
├── refresh-tokens/        # Refresh tokens
├── offline-sessions/      # Offline sessions
├── connectors/            # Identity connectors (GitHub, LDAP, etc.)
├── device-requests/       # Device flow requests
├── device-tokens/         # Device flow tokens
└── keys/                  # Signing keys
    └── signing-keys.yaml
```

### YAML Format Examples

#### User File (`data/passwords/<user-id>.yaml`)

```yaml
email: admin@enopax.io
hash: $2a$10$2b2cU8CPhOTaGrs1HRQuAueS7JTT5ZHsHSzYiFPm1leZck7Mc8T4W
username: admin
userID: 08a8684b-db88-4b73-90a9-3cd1661f5466
```

#### Client File (`data/clients/enopax-web.yaml`)

```yaml
id: enopax-web
secret: <bcrypt-hash>
name: Enopax Web Platform
redirectURIs:
  - https://web.enopax.io/auth/callback
  - https://web.enopax.io/api/auth/callback/dex
public: false
trustedPeers: []
```

### Features

- ✅ Full CRUD operations for all Dex resources
- ✅ Automatic garbage collection of expired tokens
- ✅ Concurrent access via mutex locks
- ✅ Human-readable, Git-friendly format
- ✅ No database dependencies
- ✅ Easy backup (tar/rsync)

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Hetzner Server                        │
│                                                          │
│  ┌────────────────┐  ┌────────────────┐                │
│  │   Caddy        │  │   Dex (custom) │                │
│  │   (Reverse     │──│   (Auth IdP)   │                │
│  │    Proxy)      │  │   Port: 5556   │                │
│  │   Port: 80/443 │  └────────────────┘                │
│  └────────────────┘                                     │
│         │                                                │
│         ▼                                                │
│  ┌────────────────┐                                     │
│  │  Enopax Web    │                                     │
│  │  (Backend API) │                                     │
│  │  Port: 3000    │                                     │
│  └────────────────┘                                     │
│                                                          │
│  File System:                                            │
│  /opt/enopax/                                            │
│  ├── dex/                                                │
│  │   ├── bin/dex                (custom binary)          │
│  │   ├── config.yaml            (Dex config)             │
│  │   └── data/                  (YAML file storage)      │
│  │       ├── passwords/                                  │
│  │       ├── clients/                                    │
│  │       └── keys/                                       │
│  └── data/                                               │
│      ├── tenants/                                        │
│      │   └── acme_corp/                                  │
│      └── users/                                          │
└─────────────────────────────────────────────────────────┘
```

---

## Dex Configuration

### Configuration File: `/opt/enopax/dex/config.yaml`

```yaml
# Dex OIDC provider configuration

# Issuer URL (must match exactly in clients)
issuer: https://auth.enopax.io/dex

# Storage: Custom YAML file backend
storage:
  type: yamlfile
  config:
    dir: /opt/enopax/dex/data

# Web HTTP server
web:
  http: 0.0.0.0:5556

# gRPC API (for programmatic user management)
grpc:
  addr: 0.0.0.0:5557

# OAuth2 clients
staticClients:
  - id: enopax-web
    name: Enopax Web Platform
    secret: <bcrypt-hash-of-client-secret>
    redirectURIs:
      - https://web.enopax.io/auth/callback
      - https://web.enopax.io/api/auth/callback/dex
    public: false

# Static users (optional, can also add via gRPC or YAML files directly)
staticPasswords:
  - email: admin@enopax.io
    hash: <bcrypt-hash>
    username: admin
    userID: 08a8684b-db88-4b73-90a9-3cd1661f5466
    groups:
      - tenants/system
      - role/admin

# Optional: Connectors (GitHub, LDAP, etc.)
connectors:
  # Example: GitHub connector
  # - type: github
  #   id: github
  #   name: GitHub
  #   config:
  #     clientID: $GITHUB_CLIENT_ID
  #     clientSecret: $GITHUB_CLIENT_SECRET
  #     redirectURI: https://auth.enopax.io/dex/callback

# Frontend theme
frontend:
  issuer: Enopax
  logoURL: https://web.enopax.io/logo.png
  theme: light

# Logging
logger:
  level: info
  format: json

# Expiry settings
expiry:
  signingKeys: "6h"
  idTokens: "24h"
  authRequests: "24h"
  deviceRequests: "5m"

# OAuth2 settings
oauth2:
  skipApprovalScreen: false
  alwaysShowLoginScreen: false
  passwordConnector: local
```

---

## Authentication Flows

### 1. **Initial Access**
```
User → https://web.enopax.io
  → Caddy checks for auth cookie
  → No session → Redirect to https://auth.enopax.io/dex/auth
```

### 2. **Login (Email + Password)**
```
User → Enter email + password at auth.enopax.io/dex
  → Dex validates against data/passwords/<user-id>.yaml
  → If valid → Issue authorization code + redirect to callback
  → Frontend receives authorization code
  → Exchange code for JWT access token + refresh token
  → Store tokens in browser (httpOnly cookie or secure storage)
```

### 3. **API Authentication**
```
Frontend → Call API with JWT in Authorization header
  → Backend validates JWT signature (fetch JWKS from Dex)
  → Extract claims (groups, email, user_id)
  → Parse tenant from groups claim (tenants/<tenant_id>)
  → Read data from data/tenants/<tenant_id>/
  → Return response
```

### 4. **Token Refresh**
```
Access token expires (15 min)
  → Frontend uses refresh token
  → POST to Dex /dex/token
  → Receive new access token
  → Continue operation
```

### 5. **SSO to Provider Custom Endpoint**
```
User → Click "Settings" on git repository resource
  → Frontend requests token from backend
  → Backend generates JWT with resource context (signed by backend)
  → Open https://git-provider.enopax.io/repo/123/settings?token=<jwt>
  → Git provider validates JWT (shared secret or JWKS validation)
  → Show custom UI
```

---

## User & Tenant Management

### User Registration Flow

**Option A: Admin Provisioning (Recommended for MVP)**

```bash
# Add user via script
cd /opt/enopax/dex
./scripts/add-user.sh alice alice@acme.com password123

# Adds user to data/passwords/<user-id>.yaml:
# email: alice@acme.com
# hash: $2a$10$...
# username: alice
# userID: <generated-uuid>
# groups:
#   - tenants/acme_corp
```

**Option B: gRPC API (Programmatic)**

```typescript
// Backend API endpoint: POST /api/admin/users
import { DexClient } from '@dexidp/dex-grpc-client'

const dexClient = new DexClient('localhost:5557')

await dexClient.createPassword({
  email: 'alice@acme.com',
  hash: await bcrypt.hash('password123', 10),
  username: 'alice',
  userId: uuidv4(),
})

// User file automatically created in data/passwords/
```

**Option C: Direct File Creation**

```bash
# Create user file manually
cat > data/passwords/<uuid>.yaml <<EOF
email: alice@acme.com
hash: $(htpasswd -bnBC 10 "" password123 | tr -d ':\n')
username: alice
userID: <uuid>
groups:
  - tenants/acme_corp
  - role/user
EOF
```

### Tenant Isolation via Groups

Users are mapped to tenants using Dex groups:

```yaml
# data/passwords/08a8684b-...-5466.yaml
email: alice@acme.com
hash: $2a$10$...
username: alice
userID: 08a8684b-db88-4b73-90a9-3cd1661f5466
groups:
  - tenants/acme_corp  # Tenant membership
  - role/admin          # Role within tenant
```

Backend extracts tenant from JWT `groups` claim:

```javascript
const jwt = verifyToken(req.headers.authorization)
const tenantGroup = jwt.groups.find(g => g.startsWith('tenants/'))
const tenantId = tenantGroup.split('/')[1]  // 'acme_corp'
const dataPath = `/opt/enopax/data/tenants/${tenantId}/`
```

---

## Building & Deploying Dex

### Build Custom Dex

```bash
# Clone Dex repo (already at Platform/dex)
cd /Users/felix/work/enopax/Platform/dex

# Build Dex with YAML file storage
make build

# Binary output: bin/dex
```

**Or use the convenience script:**

```bash
cd /Users/felix/work/enopax/Platform/idp
./scripts/build-dex.sh

# Output: /Users/felix/work/enopax/Platform/dex/bin/dex
```

### Deploy to Production

```bash
# Copy binary to server
scp Platform/dex/bin/dex deploy@enopax.hetzner.cloud:/opt/enopax/dex/bin/

# Copy config
scp Platform/idp/dex/config.yaml deploy@enopax.hetzner.cloud:/opt/enopax/dex/

# Create data directory
ssh deploy@enopax.hetzner.cloud
mkdir -p /opt/enopax/dex/data/{passwords,clients,auth-requests,auth-codes,refresh-tokens,offline-sessions,connectors,device-requests,device-tokens,keys}

# Create systemd service
sudo cat > /etc/systemd/system/dex.service <<'EOF'
[Unit]
Description=Dex OIDC Provider
After=network.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/opt/enopax/dex
ExecStart=/opt/enopax/dex/bin/dex serve /opt/enopax/dex/config.yaml
Restart=always
RestartSec=10

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/enopax/dex/data

# Logging
StandardOutput=journal
StandardError=journal
SyslogIdentifier=dex

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable dex
sudo systemctl start dex

# Check status
sudo systemctl status dex
sudo journalctl -u dex -f
```

---

## Security Considerations

### 1. **Password Security**
- **Algorithm:** Bcrypt (cost factor 10)
- **Salt:** Automatic (unique per password)
- **Hash storage:** YAML files with restricted permissions (600)

### 2. **Session Security**
- **JWT algorithm:** RS256 (RSA signature with SHA-256)
- **Access token lifetime:** 15 minutes
- **Refresh token lifetime:** 7 days
- **Token rotation:** New refresh token on each use

### 3. **File Permissions**
```bash
# Data directory: owner read/write only
chmod 700 /opt/enopax/dex/data

# User files: owner read/write only
chmod 600 /opt/enopax/dex/data/passwords/*.yaml

# Config file: owner read only
chmod 400 /opt/enopax/dex/config.yaml
```

### 4. **CSRF Protection**
- State parameter in OIDC flows
- Nonce validation in ID tokens
- SameSite cookie attributes (via Caddy)

### 5. **Rate Limiting**
- Implemented via Caddy reverse proxy
- 10 requests/min per IP for auth endpoints
- 100 requests/min for API endpoints

---

## Backup & Recovery

### Configuration Backup

```bash
# Backup Dex data
tar -czf dex-backup-$(date +%Y%m%d).tar.gz /opt/enopax/dex/data/

# Restore
tar -xzf dex-backup-20251117.tar.gz -C /opt/enopax/dex/
```

### User Database Backup

```bash
# YAML files are plain text
cp -r /opt/enopax/dex/data/passwords /backups/passwords_$(date +%Y%m%d)

# Or use Git for version control
cd /opt/enopax/dex/data
git init
git add .
git commit -m "Backup users $(date +%Y%m%d)"
```

### Password Reset

```bash
# Generate new password hash
NEW_HASH=$(htpasswd -bnBC 10 "" newpassword | tr -d ':\n')

# Edit user file
vim /opt/enopax/dex/data/passwords/<user-id>.yaml

# Update hash field
# hash: $2a$10$...

# Save - takes effect immediately (no restart needed)
```

---

## Monitoring & Audit Logging

### Dex Logs

```yaml
# config.yaml
logger:
  level: info
  format: json
```

**Logged Events:**
- User authentication (success/failure)
- Token issuance
- Token refresh
- Client authorization
- Errors and warnings

### Integration with System Audit Log

```javascript
// Backend API middleware
function auditMiddleware(req, res, next) {
  const jwt = verifyToken(req.headers.authorization)

  // Extract tenant from groups
  const tenantGroup = jwt.groups.find(g => g.startsWith('tenants/'))
  const tenantId = tenantGroup?.split('/')[1]

  // Log to data/system/audit.log
  logSystemEvent({
    timestamp: new Date().toISOString(),
    level: 'info',
    component: 'api',
    action: `${req.method} ${req.path}`,
    user_id: jwt.sub,
    user_email: jwt.email,
    tenant_id: tenantId,
    ip_address: req.ip,
    user_agent: req.headers['user-agent']
  })

  next()
}
```

---

## User Management Scripts

### Add User

```bash
#!/bin/bash
# scripts/add-user.sh

USERNAME=$1
EMAIL=$2
PASSWORD=$3

if [ -z "$USERNAME" ] || [ -z "$EMAIL" ] || [ -z "$PASSWORD" ]; then
  echo "Usage: ./add-user.sh <username> <email> <password>"
  exit 1
fi

# Generate user ID
USER_ID=$(uuidgen | tr '[:upper:]' '[:lower:]')

# Generate password hash
HASH=$(htpasswd -bnBC 10 "" "$PASSWORD" | tr -d ':\n')

# Create user file
cat > /opt/enopax/dex/data/passwords/${USER_ID}.yaml <<EOF
email: $EMAIL
hash: $HASH
username: $USERNAME
userID: $USER_ID
groups:
  - tenants/default
  - role/user
EOF

chmod 600 /opt/enopax/dex/data/passwords/${USER_ID}.yaml

echo "✅ User created: $EMAIL ($USER_ID)"
```

### List Users

```bash
#!/bin/bash
# scripts/list-users.sh

for file in /opt/enopax/dex/data/passwords/*.yaml; do
  echo "---"
  grep -E "^(email|username|userID|groups):" "$file"
done
```

### Delete User

```bash
#!/bin/bash
# scripts/delete-user.sh

USER_ID=$1

if [ -z "$USER_ID" ]; then
  echo "Usage: ./delete-user.sh <user-id>"
  exit 1
fi

rm /opt/enopax/dex/data/passwords/${USER_ID}.yaml
echo "✅ User deleted: $USER_ID"
```

---

## Migration Path

### Phase 1: MVP (Current Sprint)
- ✅ Build custom Dex with YAML storage (already complete)
- ✅ Deploy Dex to production server
- ✅ Configure OIDC client for Enopax Web
- ✅ Implement JWT validation in backend

### Phase 2: User Management (Next Sprint)
- ⬜ Create admin API for user CRUD
- ⬜ Integrate with Dex gRPC API
- ⬜ Build user management UI
- ⬜ Implement user invitation flow

### Phase 3: Enhanced Features (Future)
- ⬜ Add connector support (GitHub, LDAP)
- ⬜ Implement WebAuthn when Dex supports it
- ⬜ Add TOTP 2FA support
- ⬜ Advanced RBAC with custom claims

---

## Comparison: Dex vs Authelia

| Feature | Custom Dex | Authelia |
|---------|-----------|----------|
| **OIDC Provider** | ✅ Yes | ✅ Yes |
| **YAML User Storage** | ✅ Custom impl | ✅ Built-in |
| **Passkey Support** | ❌ Roadmap | ✅ v4.39+ |
| **Database Required** | ❌ No (YAML) | ⚠️ Redis (sessions) |
| **gRPC API** | ✅ Yes | ❌ No |
| **Connectors** | ✅ Many | ⚠️ Limited |
| **Custom Build** | ⚠️ Required | ❌ Not needed |
| **Already Implemented** | ✅ Yes (`Platform/dex`) | ❌ No |
| **CNCF Project** | ✅ Yes | ❌ No |
| **Used By** | Kubernetes, etc. | Home labs |

**Decision:** Use custom Dex because:
1. ✅ Already fully implemented with YAML storage
2. ✅ Working scripts and documentation in place
3. ✅ Industry-standard (CNCF project)
4. ✅ gRPC API for programmatic management
5. ✅ Connector ecosystem for future expansion
6. ⚠️ Trade-off: No passkeys yet (but on roadmap)

---

## Troubleshooting

### Dex Won't Start

```bash
# Check if custom binary is being used
which dex  # Should be /opt/enopax/dex/bin/dex

# Check config syntax
/opt/enopax/dex/bin/dex validate /opt/enopax/dex/config.yaml

# Check logs
sudo journalctl -u dex -n 50
```

### Users Not Authenticating

```bash
# Check user file exists
ls -la /opt/enopax/dex/data/passwords/

# Check user file format
cat /opt/enopax/dex/data/passwords/<user-id>.yaml

# Verify password hash
# (Should start with $2a$10$ for bcrypt)

# Check Dex logs for auth errors
sudo journalctl -u dex | grep -i error
```

### JWT Validation Fails

```bash
# Verify JWKS endpoint is accessible
curl https://auth.enopax.io/dex/keys

# Check JWT claims
# Decode at https://jwt.io or use:
echo "<token>" | jq -R 'split(".") | .[1] | @base64d | fromjson'

# Verify issuer matches config
# issuer claim should be: https://auth.enopax.io/dex
```

---

## Next Steps

1. **Build Dex** with YAML storage (use existing scripts in `Platform/idp/`)
2. **Deploy to server** following systemd service setup
3. **Configure Caddy** reverse proxy for `auth.enopax.io`
4. **Integrate backend** with JWT validation
5. **Integrate frontend** with OIDC client library
6. **Test authentication** end-to-end

---

*This authentication strategy leverages the custom Dex implementation with YAML file storage already built at `Platform/dex/` and `Platform/idp/`.*
