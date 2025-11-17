# Technology Stack - Enopax Web

**Version:** 2.0
**Date:** 2025-11-09
**Status:** Production Architecture

---

## Overview

This document defines the complete technology stack for Enopax Web v2.0, transitioning from a demo frontend-only application to a production-ready, self-hosted platform with authentication, audit logging, and file-based persistence.

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (SPA)                        │
│                    Vue 3 + TypeScript                        │
└─────────────────────────────────────────────────────────────┘
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                     Reverse Proxy                            │
│                    Nginx / Caddy                             │
└─────────────────────────────────────────────────────────────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  Authelia    │  │  Backend API     │  │  Resource APIs   │
│  (Auth IdP)  │  │  (Node.js)       │  │  (Providers)     │
│  Port: 9091  │  │  Port: 3000      │  │  Port: 3001+     │
└──────────────┘  └──────────────────┘  └──────────────────┘
        │                    │
        ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│                      File System                             │
│                                                              │
│  /opt/enopax/                                                │
│  ├── authelia/         (Auth config + user DB)              │
│  ├── data/             (Application data)                   │
│  │   ├── tenants/      (Tenant-specific data)               │
│  │   ├── users/        (User metadata)                      │
│  │   └── system/       (System logs)                        │
│  └── backups/          (Automated backups)                  │
└─────────────────────────────────────────────────────────────┘
```

---

## Frontend Stack

### Core Framework
- **Vue 3.5** (Composition API)
  - Reactive, component-based UI
  - TypeScript support
  - Excellent performance
  - Mature ecosystem

- **TypeScript 5.9**
  - Type safety across codebase
  - Better IDE support
  - Catch errors at compile time
  - Self-documenting code

### State Management
- **Pinia 3.0**
  - Official Vue state management
  - TypeScript-first design
  - DevTools integration
  - Simple, intuitive API

### Routing
- **Vue Router 4.5**
  - Client-side routing
  - Route guards for auth
  - Lazy loading
  - Typed routes

### Styling
- **Tailwind CSS 4.1**
  - Utility-first CSS
  - No custom CSS needed
  - Responsive by default
  - Small bundle size with purge

### HTTP Client
- **Axios 1.x** or **Fetch API**
  - HTTP requests to backend
  - Request/response interceptors
  - JWT token injection
  - Error handling

### Authentication
- **oidc-client-ts**
  - OIDC client library
  - Handle authorization code flow
  - Token management
  - Refresh token handling

### Build Tool
- **Vite 7.1**
  - Lightning-fast dev server
  - Optimized production builds
  - Built-in TypeScript support
  - ESM-first architecture

### Package Manager
- **pnpm 9.x**
  - Fast, efficient disk usage
  - Strict dependency resolution
  - Monorepo support (future)

---

## Backend Stack

### Runtime
- **Node.js 20 LTS**
  - Long-term support
  - Excellent performance
  - Large ecosystem
  - Async/await native

### Framework
- **Fastify 5.x** (Recommended) or **Express 4.x**

**Fastify Advantages:**
- 2x faster than Express
- Built-in schema validation (JSON Schema)
- TypeScript-friendly
- Plugin architecture
- Async/await first-class

**Express Alternative:**
- More familiar to developers
- Larger ecosystem
- More middleware available

**Decision: Fastify** for better performance and TypeScript support

### Language
- **TypeScript 5.9**
  - Shared types with frontend
  - Type-safe API routes
  - Better refactoring support

### File System Operations
- **fs-extra**
  - Promise-based file operations
  - Additional utilities over native fs
  - Atomic writes
  - JSON read/write helpers

### File Locking
- **proper-lockfile**
  - Prevent concurrent file access
  - Atomic file operations
  - Stale lock detection
  - Works across processes

### JSON Schema Validation
- **Ajv 8.x**
  - Fast JSON validation
  - JSON Schema 2020-12 support
  - Used by Fastify internally
  - TypeScript types from schemas

### JWT Handling
- **jose** (JavaScript Object Signing and Encryption)
  - Modern JWT library
  - WebCrypto API support
  - Verifies Authelia JWTs
  - Token introspection

### Logging
- **Pino 9.x**
  - Fast, structured logging
  - JSON output
  - Log levels (trace, debug, info, warn, error)
  - File rotation via pino-roll

### Audit Logging
- **Custom implementation**
  - Write to `data/system/audit.log` (system logs)
  - Write to `data/tenants/<id>/audit_logs.json` (tenant logs)
  - Log rotation (daily)
  - Retention policy (90 days)

### Date/Time
- **date-fns 4.x**
  - Lightweight date utilities
  - Immutable operations
  - Tree-shakeable
  - Better than moment.js

### Environment Config
- **dotenv 16.x**
  - Load `.env` files
  - Environment-specific configs
  - Validation via custom script

---

## Authentication Stack

### Identity Provider
- **Dex (Custom Build with YAML Storage)**
  - OpenID Connect provider (CNCF project)
  - Custom YAML file-based storage backend
  - gRPC API for user management
  - Connector ecosystem (GitHub, LDAP, SAML, etc.)
  - Lightweight Go binary (~30-50MB memory)
  - Implementation location: `Platform/dex/storage/yamlfile/`

### Session Storage (Dex)
- **YAML Files** (User credentials)
  - No database required
  - Human-readable format
  - Git-friendly
  - Easy backup (tar/rsync)
  - Files in `/opt/enopax/dex/data/passwords/`

- **In-Memory** (Active sessions/tokens)
  - Auth requests, codes, refresh tokens
  - Automatic garbage collection
  - Persisted to YAML on creation

### Password Hashing
- **Bcrypt** (via Dex)
  - Cost factor 10
  - Automatic salt generation
  - Industry standard
  - Compatible with htpasswd

### WebAuthn/Passkeys
- **Not yet supported**
  - On Dex roadmap
  - Alternative: GitHub/LDAP connectors
  - Can add third-party passkey service later

---

## Data Storage

### Primary Storage: File System

**Structure:**
```
data/
├── tenants/
│   ├── acme_corp/
│   │   ├── tenant.json
│   │   ├── organisations.json
│   │   ├── projects.json
│   │   ├── resources.json
│   │   └── audit_logs.json
│   └── example_org/
│       └── ...
├── users/
│   ├── users.json           # User metadata (non-auth)
│   └── sessions.json         # API sessions (if not using Redis)
└── system/
    ├── audit.log             # System-level logs
    └── metrics.json          # Platform metrics
```

**File Format:** JSON
- Human-readable
- Version control friendly
- Easy backup/restore
- Supports comments (via JSON5 if needed)

**Limitations:**
- Max 1000 organisations per tenant (recommended)
- Max 10k resources per tenant (recommended)
- No built-in full-text search
- Requires file locking for concurrency

**Backup Strategy:**
- Daily automated backup via cron
- Rsync to backup location
- Git commit for version history (optional)
- Retention: 30 days

---

## Infrastructure

### Deployment Target
- **Hetzner Cloud VPS** (CX21 or better)
  - 2 vCPU, 4GB RAM, 40GB SSD
  - ~€5-10/month
  - European data centers (GDPR)
  - Excellent performance

### Operating System
- **Ubuntu Server 24.04 LTS**
  - Long-term support (5 years)
  - Stable, well-documented
  - Good security updates

### Web Server / Reverse Proxy
- **Nginx 1.24+** or **Caddy 2.8+**

**Nginx:**
- Battle-tested, mature
- High performance
- Manual SSL cert management

**Caddy:**
- Automatic HTTPS (Let's Encrypt)
- Simpler configuration
- Built-in security headers

**Decision: Caddy** for automatic SSL and simpler config

### Process Manager
- **systemd** (native Linux)
  - Service management
  - Auto-restart on failure
  - Log collection (journalctl)
  - Dependency management

### SSL/TLS Certificates
- **Let's Encrypt** (via Caddy)
  - Free, automated
  - 90-day renewal
  - Wildcard support

### Firewall
- **ufw** (Uncomplicated Firewall)
  - Simple interface to iptables
  - Allow: 22 (SSH), 80 (HTTP), 443 (HTTPS)
  - Deny all other incoming

---

## Development Tools

### Code Quality
- **ESLint 9.x**
  - JavaScript/TypeScript linting
  - Vue plugin for SFC linting
  - Shared config across frontend/backend

- **Prettier 3.x**
  - Code formatting
  - Consistent style
  - Pre-commit hook integration

### Git Hooks
- **Husky 9.x**
  - Git hook management
  - Run linters before commit
  - Run tests before push

### Pre-commit Checks
- **lint-staged**
  - Run linters only on staged files
  - Fast feedback loop

### Testing Framework
- **Vitest 2.x**
  - Vite-native test runner
  - Compatible with Jest API
  - Fast, parallel execution
  - TypeScript support

### E2E Testing
- **Playwright 1.x**
  - Cross-browser testing
  - Reliable, fast
  - Great debugging tools
  - TypeScript support

### API Testing
- **Supertest 7.x**
  - HTTP assertion library
  - Test Fastify/Express routes
  - Works with Vitest

---

## CI/CD Stack

### Version Control
- **Git + GitHub**
  - Code repository
  - Issue tracking
  - Pull request workflow
  - GitHub Actions for CI/CD

### CI/CD Platform
- **GitHub Actions**
  - Free for public repos
  - YAML-based workflows
  - Matrix builds
  - Secrets management

### Deployment Method
- **SSH + Git Pull**
  - Simple, reliable
  - Tag-triggered deployment
  - SSH key authentication
  - Rollback via git checkout

### Deployment Workflow
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    tags:
      - 'v*.*.*'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Hetzner
        uses: appleboy/ssh-action@v1.0.0
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: deploy
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            cd /opt/enopax
            git fetch --tags
            git checkout ${{ github.ref_name }}
            pnpm install
            pnpm build
            systemctl restart enopax-api
            systemctl restart enopax-web
```

### Build Artifacts
- **Frontend:** Static files (HTML, CSS, JS) → Served by Caddy
- **Backend:** Transpiled TypeScript → Run via Node.js

---

## Monitoring & Observability

### System Monitoring
- **Prometheus + Grafana** (Optional, Phase 2)
  - Metrics collection
  - Dashboards
  - Alerting

### Application Logging
- **Pino (backend)**
  - JSON structured logs
  - File rotation
  - Searchable via grep/jq

### Error Tracking
- **Sentry** (Optional, Phase 2)
  - Frontend + backend error tracking
  - Stack traces
  - User context
  - Release tracking

### Uptime Monitoring
- **UptimeRobot** or **Healthchecks.io**
  - Free tier available
  - Email/SMS alerts
  - HTTP endpoint monitoring

### Audit Logs
- **Custom implementation**
  - System logs: `/opt/enopax/data/system/audit.log`
  - Tenant logs: `/opt/enopax/data/tenants/<id>/audit_logs.json`
  - Retention: 90 days
  - Format: JSON Lines (JSONL)

---

## Security Stack

### Secrets Management
- **Environment variables** (`.env` files)
  - JWT secrets
  - Authelia HMAC secret
  - Authelia issuer private key
  - API keys for providers

### File Permissions
- **Strict permissions**
  - Data files: 600 (read/write owner only)
  - Directories: 700 (rwx owner only)
  - Process user: `enopax` (non-root)

### Rate Limiting
- **Fastify rate-limit plugin**
  - 100 requests per minute per IP
  - 1000 requests per hour per user
  - Configurable per route

### Input Validation
- **Ajv JSON Schema**
  - Validate all API inputs
  - Prevent injection attacks
  - Type coercion

### Security Headers
- **helmet** (Fastify plugin)
  - Content-Security-Policy
  - X-Frame-Options: DENY
  - X-Content-Type-Options: nosniff
  - Strict-Transport-Security

### HTTPS Enforcement
- **Caddy automatic HTTPS**
  - Redirect HTTP → HTTPS
  - HSTS headers
  - Modern TLS cipher suites

---

## Dependency Summary

### Frontend Dependencies
```json
{
  "dependencies": {
    "vue": "^3.5.0",
    "vue-router": "^4.5.0",
    "pinia": "^3.0.0",
    "axios": "^1.7.0",
    "oidc-client-ts": "^3.0.0"
  },
  "devDependencies": {
    "vite": "^7.1.0",
    "typescript": "^5.9.0",
    "@vitejs/plugin-vue": "^6.0.0",
    "tailwindcss": "^4.1.0",
    "vitest": "^2.0.0",
    "playwright": "^1.47.0",
    "eslint": "^9.0.0",
    "prettier": "^3.0.0"
  }
}
```

### Backend Dependencies
```json
{
  "dependencies": {
    "fastify": "^5.0.0",
    "fs-extra": "^11.2.0",
    "proper-lockfile": "^4.1.0",
    "jose": "^5.0.0",
    "pino": "^9.0.0",
    "pino-roll": "^1.0.0",
    "date-fns": "^4.0.0",
    "dotenv": "^16.4.0",
    "ajv": "^8.12.0",
    "@fastify/helmet": "^12.0.0",
    "@fastify/rate-limit": "^10.0.0",
    "@fastify/cors": "^10.0.0"
  },
  "devDependencies": {
    "typescript": "^5.9.0",
    "@types/node": "^20.0.0",
    "vitest": "^2.0.0",
    "supertest": "^7.0.0",
    "eslint": "^9.0.0",
    "prettier": "^3.0.0",
    "tsx": "^4.0.0"
  }
}
```

### Infrastructure
- **Dex:** Custom-built binary (`Platform/dex/bin/dex`)
- **Caddy:** Binary or Docker image
- **Node.js:** 20 LTS (via nvm or system package)

---

## Performance Targets

### Frontend
- **Initial Load:** <2s (on 3G)
- **Time to Interactive:** <3s
- **Bundle Size:** <500KB (gzipped)
- **Lighthouse Score:** >90

### Backend API
- **Response Time:** <100ms (p95)
- **Throughput:** 1000 req/s (single instance)
- **Memory:** <256MB per process
- **CPU:** <50% average load

### File Operations
- **Read:** <10ms for <1MB files
- **Write:** <50ms with file locking
- **List:** <100ms for <1000 items

---

## Scalability Considerations

### Current Architecture (Single Server)
- **Users:** ~1000 concurrent
- **Tenants:** ~100
- **Resources:** ~10k total
- **Requests:** ~1000 req/s

### Future Scaling (If Needed)
1. **Horizontal Scaling:**
   - Add load balancer (HAProxy, Nginx)
   - Multiple backend instances
   - Shared Redis for sessions
   - NFS for shared data (or migrate to DB)

2. **Database Migration:**
   - Keep file system for backups
   - Add PostgreSQL for active data
   - Maintain API compatibility
   - Incremental migration

---

## Technology Decisions Summary

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Frontend Framework** | Vue 3 | Already in use, mature, TypeScript support |
| **Backend Framework** | Fastify | Performance, TypeScript-first, schema validation |
| **Language** | TypeScript | Type safety, shared types, better DX |
| **Auth Provider** | Dex (custom) | YAML file-based, OIDC, gRPC API, already implemented |
| **Data Storage** | JSON files | Simple, no DB, easy backup, version control |
| **Web Server** | Caddy | Auto HTTPS, simple config, security headers |
| **Deployment** | SSH + Git | Simple, reliable, tag-triggered |
| **CI/CD** | GitHub Actions | Free, integrated, YAML-based |
| **Testing** | Vitest + Playwright | Fast, TypeScript support, Vite-native |
| **Logging** | Pino | Fast, structured, JSON output |

---

## Migration from v1.0 to v2.0

### Breaking Changes
1. **localStorage → File System**
   - Need migration script to export localStorage data
   - Import into tenant files on backend

2. **No Auth → OIDC Auth**
   - All routes now require authentication
   - JWT tokens in Authorization header

3. **Client-side Logic → Backend API**
   - Organisation/project/resource CRUD moves to backend
   - Frontend becomes thinner (API consumer)

### Migration Steps
1. Setup new backend API with file storage
2. Create migration endpoint to import old data
3. Add authentication (Authelia)
4. Update frontend to use API instead of localStorage
5. Test end-to-end flows
6. Deploy to staging
7. Final testing
8. Production deployment

---

*This technology stack provides a modern, production-ready foundation for Enopax Web while maintaining simplicity and self-hosted philosophy.*
