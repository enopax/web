# Authentication Strategy - Enopax Web

**Version:** 1.0
**Date:** 2025-11-09
**Status:** Production Design

---

## Overview

Enopax Web requires a production-grade authentication system that:
- Is **self-hosted** (no external SaaS dependencies)
- Supports **OIDC** (OpenID Connect) for SSO across services
- Works with **file-based storage** (no database requirement)
- Supports **passkeys** (WebAuthn) for phishing-resistant authentication
- Provides **email/password** authentication as fallback
- Is **open source** and actively maintained

---

## Requirements

### Functional Requirements

1. **Authentication Methods**
   - Email + password (primary)
   - Passkeys / WebAuthn (passwordless alternative)
   - Future: TOTP 2FA (optional additional security)

2. **OIDC Provider**
   - Must act as OIDC identity provider (IdP)
   - Issue JWT tokens with custom claims (`tenant_id`, `email`, `user_id`)
   - Support standard OIDC flows (Authorization Code, Refresh Token)
   - Enable SSO for multiple services:
     - Web platform frontend
     - Resource provider custom endpoints
     - Future: CLI tools, mobile apps

3. **User Management**
   - User registration (email + password/passkey)
   - Password reset flow
   - Email verification (optional)
   - Account lockout on failed attempts

4. **Session Management**
   - JWT access tokens (short-lived, 15 minutes)
   - Refresh tokens (long-lived, 7 days)
   - Session revocation
   - Token introspection

5. **Multi-Tenancy**
   - Users belong to one tenant
   - JWT contains `tenant_id` claim
   - Tenant lookup via email domain (optional) or user table

### Non-Functional Requirements

1. **Storage**
   - Must support file-based storage (YAML, JSON, or flat files)
   - No mandatory database dependency
   - Should be able to scale to ~10k users per instance

2. **Deployment**
   - Single binary or Docker container
   - Minimal configuration
   - Easy to backup (copy config files)
   - Lightweight (<100MB memory footprint)

3. **Security**
   - Industry-standard encryption (Argon2id for passwords)
   - CSRF protection
   - Rate limiting
   - Secure session storage

4. **Compliance**
   - OIDC Certified (preferred)
   - GDPR-compliant (data stored on-premises)
   - Audit logging capabilities

---

## Solution Evaluation

### Option 1: Authelia ⭐ **RECOMMENDED**

**Type:** OIDC provider + authentication portal
**License:** Apache 2.0
**Language:** Go
**Status:** Active, OpenID Certified™

#### Pros ✅
- **File-based storage:** Supports YAML configuration + file-based users
- **Passkey support:** WebAuthn/FIDO2 support since v4.39.0 (passwordless login)
- **OIDC provider:** Full OpenID Connect 1.0 Provider (Certified)
- **Lightweight:** Single binary deployment, ~50MB memory
- **Active development:** Regular releases, strong community
- **Built-in features:**
  - Email/password authentication
  - Password reset via email
  - Session management
  - Rate limiting
  - Brute force protection
  - Audit logging

#### Cons ⚠️
- Requires Redis for session storage (can use file-based alternative with degraded performance)
- Some passkey OIDC workflow issues reported (likely fixed in recent versions)
- Primarily designed as reverse proxy SSO (not standalone auth API)

#### Configuration Example
```yaml
# configuration.yml
server:
  address: 'tcp://0.0.0.0:9091'

log:
  level: info

authentication_backend:
  file:
    path: /config/users_database.yml
    password:
      algorithm: argon2id

access_control:
  default_policy: deny

session:
  cookies:
    - name: authelia_session
      domain: enopax.io
      authelia_url: https://auth.enopax.io

storage:
  local:
    path: /config/db.sqlite3

notifier:
  filesystem:
    filename: /config/notification.txt

identity_providers:
  oidc:
    hmac_secret: <random-64-char-string>
    issuer_private_key: |
      -----BEGIN RSA PRIVATE KEY-----
      ...
      -----END RSA PRIVATE KEY-----
    clients:
      - client_id: enopax-web
        client_name: Enopax Web Platform
        client_secret: <bcrypt-hash>
        public: false
        authorization_policy: two_factor
        redirect_uris:
          - https://web.enopax.io/auth/callback
        scopes:
          - openid
          - profile
          - email
        grant_types:
          - authorization_code
          - refresh_token

webauthn:
  disable: false
  timeout: 60s
  display_name: Enopax
  attestation_conveyance_preference: indirect
```

```yaml
# users_database.yml
users:
  alice:
    disabled: false
    displayname: Alice Smith
    password: "$argon2id$v=19$m=65536,t=3,p=4$..."
    email: alice@acme.com
    groups:
      - admins
      - tenants/acme_corp
```

#### Integration Architecture
```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ 1. Access protected route
       ▼
┌─────────────────┐
│  Enopax Web     │
│  (Vue SPA)      │
└──────┬──────────┘
       │ 2. Redirect to Authelia
       ▼
┌─────────────────┐
│   Authelia      │
│   (OIDC IdP)    │
└──────┬──────────┘
       │ 3. Login (email+pass or passkey)
       │ 4. Issue JWT with tenant_id claim
       ▼
┌─────────────────┐
│  Enopax API     │
│  (Backend)      │
└──────┬──────────┘
       │ 5. Validate JWT
       │ 6. Extract tenant_id
       │ 7. Read data/tenants/<tenant_id>/
       ▼
┌─────────────────┐
│  File System    │
│  data/tenants/  │
└─────────────────┘
```

---

### Option 2: ORY Hydra

**Type:** OAuth 2.0 / OIDC server (headless)
**License:** Apache 2.0
**Language:** Go

#### Pros ✅
- Industry-grade, OpenID Certified™
- Used by OpenAI and other large companies
- Highly scalable
- Excellent documentation

#### Cons ⚠️
- **Requires PostgreSQL/MySQL** (no file-based storage)
- Headless (requires building custom login UI)
- More complex setup
- Overkill for file-based deployment

**Verdict:** ❌ Not suitable due to database requirement

---

### Option 3: Dex

**Type:** Federated OpenID Connect provider
**License:** Apache 2.0
**Language:** Go

#### Pros ✅
- CNCF project, actively maintained
- Lightweight
- Supports multiple connectors (GitHub, LDAP, SAML, etc.)

#### Cons ⚠️
- **File-based storage only for dev/testing** (not production)
- **Requires database for production** (Postgres, MySQL, etcd, Kubernetes)
- **No built-in user management** (delegates to connectors)
- **No passkey/WebAuthn support**
- Designed for federation, not standalone auth

**Verdict:** ❌ Not suitable due to database requirement and lack of passkey support

---

### Option 4: Keycloak

**Type:** Full IAM platform
**License:** Apache 2.0
**Language:** Java

#### Pros ✅
- Feature-rich, enterprise-grade
- Supports passkeys/WebAuthn
- Excellent admin UI
- OIDC Certified

#### Cons ⚠️
- **Requires PostgreSQL/MySQL** (no file-based storage)
- Heavy resource usage (~500MB+ memory)
- Complex setup and configuration
- Overkill for simple use case

**Verdict:** ❌ Too heavyweight and requires database

---

### Option 5: Custom Implementation

**Build own OIDC server using library**

#### Libraries to Consider:
- **node-oidc-provider** (Node.js) - Certified OIDC provider library
- **go-oidc** (Go) - Client library, not provider
- **py-oauth2** (Python) - OAuth2/OIDC implementation

#### Pros ✅
- Full control over features
- Can implement file-based storage exactly as needed
- Integrate directly with existing backend

#### Cons ⚠️
- Significant development effort (2-4 weeks)
- Security risks if not implemented correctly
- Not OpenID Certified
- Need to implement:
  - Token generation/validation
  - Session management
  - Password hashing
  - WebAuthn integration
  - OIDC protocol flows
  - Security hardening

**Verdict:** ⚠️ Fallback option if Authelia doesn't work

---

## Recommended Solution: Authelia

### Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Hetzner Server                        │
│                                                          │
│  ┌────────────────┐  ┌────────────────┐                │
│  │   Nginx        │  │   Authelia     │                │
│  │   (Reverse     │──│   (Auth IdP)   │                │
│  │    Proxy)      │  │   Port: 9091   │                │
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
│  ├── authelia/                                           │
│  │   ├── configuration.yml                              │
│  │   ├── users_database.yml                             │
│  │   └── db.sqlite3                                     │
│  └── data/                                               │
│      ├── tenants/                                        │
│      │   └── acme_corp/                                  │
│      └── users/                                          │
└─────────────────────────────────────────────────────────┘
```

### Authentication Flow

#### 1. **Initial Access**
```
User → https://web.enopax.io
  → Nginx checks Authelia session cookie
  → No session → Redirect to https://auth.enopax.io
```

#### 2. **Login (Email + Password)**
```
User → Enter email + password at auth.enopax.io
  → Authelia validates against users_database.yml
  → If valid → Issue session cookie + redirect to callback
  → Frontend receives authorization code
  → Exchange code for JWT access token + refresh token
  → Store tokens in browser (httpOnly cookie or localStorage)
```

#### 3. **Login (Passkey)**
```
User → Click "Sign in with passkey" at auth.enopax.io
  → Browser prompts for biometric/PIN
  → WebAuthn ceremony with Authelia
  → If valid → Issue session cookie + JWT tokens
  → Redirect to application
```

#### 4. **API Authentication**
```
Frontend → Call API with JWT in Authorization header
  → Backend validates JWT signature
  → Extract claims (tenant_id, user_id, email)
  → Read data from data/tenants/<tenant_id>/
  → Return response
```

#### 5. **Token Refresh**
```
Access token expires (15 min)
  → Frontend uses refresh token
  → POST to Authelia /oauth/token
  → Receive new access token
  → Continue operation
```

#### 6. **SSO to Provider Custom Endpoint**
```
User → Click "Settings" on git repository resource
  → Frontend requests token from backend
  → Backend generates JWT with resource context
  → Open https://git-provider.enopax.io/repo/123/settings?token=<jwt>
  → Git provider validates JWT (shared secret with Authelia)
  → Show custom UI
```

---

## User & Tenant Management

### User Registration Flow

**Option A: Self-Service (Preferred)**
1. User visits `https://auth.enopax.io/register`
2. Enter email, password, tenant name
3. Authelia validates and creates user entry
4. Add user to `users_database.yml`:
   ```yaml
   users:
     alice:
       email: alice@acme.com
       password: <argon2-hash>
       groups:
         - tenants/acme_corp
   ```
5. Backend listens for new user webhook (or polls)
6. Create tenant folder: `data/tenants/acme_corp/`
7. Initialize tenant files (tenant.json, organisations.json, etc.)

**Option B: Admin Provisioning**
1. Admin runs CLI command: `enopax user create alice@acme.com --tenant acme_corp`
2. Script adds user to `users_database.yml`
3. Generate temporary password, send via email
4. User logs in, forced to change password
5. Optional: Register passkey on first login

### Tenant Isolation via Groups

Use Authelia's group system to map users to tenants:

```yaml
# users_database.yml
users:
  alice:
    email: alice@acme.com
    groups:
      - tenants/acme_corp  # Tenant membership
      - role/admin          # Optional: role within tenant

  bob:
    email: bob@example.com
    groups:
      - tenants/example_org
      - role/viewer
```

Backend extracts tenant from JWT `groups` claim:
```javascript
const jwt = verifyToken(req.headers.authorization)
const tenantGroup = jwt.groups.find(g => g.startsWith('tenants/'))
const tenantId = tenantGroup.split('/')[1]  // 'acme_corp'
const dataPath = `/opt/enopax/data/tenants/${tenantId}/`
```

---

## Passkey Implementation Details

### WebAuthn Configuration

```yaml
# Authelia configuration.yml
webauthn:
  disable: false
  timeout: 60s
  display_name: Enopax
  attestation_conveyance_preference: indirect
  user_verification: preferred
  rp_id: enopax.io
  rp_origins:
    - https://auth.enopax.io
    - https://web.enopax.io
```

### Passkey Registration Flow
1. User logs in with email + password
2. Navigate to Account Settings
3. Click "Add Passkey"
4. Authelia initiates WebAuthn registration
5. Browser prompts for biometric/PIN
6. Credential stored by browser/OS
7. Authelia stores credential public key in `users_database.yml`

### Passkey Authentication Flow
1. User visits login page
2. Click "Sign in with passkey"
3. Authelia sends WebAuthn challenge
4. Browser prompts for biometric/PIN
5. Browser signs challenge with private key
6. Authelia verifies signature with stored public key
7. Issue session + JWT tokens

---

## Security Considerations

### 1. **Password Security**
- **Algorithm:** Argon2id (memory-hard, side-channel resistant)
- **Parameters:** `m=65536, t=3, p=4` (Authelia default)
- **Salt:** Unique per password (automatic)

### 2. **Session Security**
- **Session cookies:** HttpOnly, Secure, SameSite=Strict
- **Session storage:** Redis (prod) or file-based (dev)
- **Session duration:** 12 hours (configurable)
- **Idle timeout:** 2 hours

### 3. **JWT Security**
- **Algorithm:** RS256 (RSA signature with SHA-256)
- **Access token lifetime:** 15 minutes
- **Refresh token lifetime:** 7 days
- **Token rotation:** New refresh token on each use
- **Token revocation:** Maintain revocation list in file

### 4. **Brute Force Protection**
- **Failed attempts:** 5 attempts
- **Lockout duration:** 5 minutes
- **Rate limiting:** 10 requests/min per IP

### 5. **CSRF Protection**
- CSRF tokens in OIDC flows
- State parameter validation
- SameSite cookie attribute

---

## Backup & Recovery

### Configuration Backup
```bash
# Backup Authelia config
tar -czf authelia-backup-$(date +%Y%m%d).tar.gz \
  /opt/enopax/authelia/

# Restore
tar -xzf authelia-backup-20251109.tar.gz -C /opt/enopax/
```

### User Database Backup
```bash
# users_database.yml is plain text YAML
cp /opt/enopax/authelia/users_database.yml \
   /backups/users_database_$(date +%Y%m%d).yml
```

### Password Reset
If admin loses access:
1. Edit `users_database.yml` directly on server
2. Generate new password hash: `authelia crypto hash generate argon2 --password 'newpassword'`
3. Replace password hash in file
4. Restart Authelia: `systemctl restart authelia`

---

## Monitoring & Audit Logging

### Authelia Logs
```yaml
# configuration.yml
log:
  level: info
  format: json
  file_path: /var/log/authelia/authelia.log
```

**Logged Events:**
- User login (success/failure)
- Logout
- Password reset requests
- Passkey registration
- Session creation/expiration
- Failed authentication attempts

### Integration with System Audit Log
```javascript
// Backend API middleware
function auditMiddleware(req, res, next) {
  const jwt = verifyToken(req.headers.authorization)

  // Log to data/system/audit.log
  logSystemEvent({
    timestamp: new Date().toISOString(),
    level: 'info',
    component: 'api',
    action: req.method + ' ' + req.path,
    user_id: jwt.sub,
    tenant_id: jwt.groups.find(g => g.startsWith('tenants/')).split('/')[1],
    ip_address: req.ip,
    user_agent: req.headers['user-agent']
  })

  next()
}
```

---

## Migration Path

### Phase 1: MVP (Current Sprint)
- ✅ Deploy Authelia with file-based users
- ✅ Email + password authentication
- ✅ Basic OIDC integration
- ✅ JWT validation in backend

### Phase 2: Enhanced Security (Next Sprint)
- ⬜ Enable passkey/WebAuthn support
- ⬜ Implement password reset flow
- ⬜ Add email verification (optional)
- ⬜ Setup Redis for session storage

### Phase 3: User Management (Future)
- ⬜ Self-service registration UI
- ⬜ User profile management
- ⬜ TOTP 2FA support
- ⬜ Admin panel for user management

### Phase 4: Advanced Features (Future)
- ⬜ Social login (GitHub, Google) via Authelia connectors
- ⬜ LDAP/AD integration for enterprises
- ⬜ SAML support
- ⬜ Advanced RBAC policies

---

## Decision: Authelia ✅

**Selected Solution:** Authelia v4.39+

**Rationale:**
1. ✅ Supports file-based user storage (YAML)
2. ✅ OpenID Connect 1.0 Provider (Certified)
3. ✅ Passkey/WebAuthn support (v4.39.0+)
4. ✅ Lightweight, single binary deployment
5. ✅ Active development, strong community
6. ✅ Built-in security features (rate limiting, brute force protection)
7. ✅ Comprehensive audit logging
8. ✅ Can optionally use SQLite (file-based) instead of Redis

**Trade-offs Accepted:**
- Requires Redis for production (or SQLite for lower concurrency)
- Primarily designed as reverse proxy auth (not REST API)
- Need to build user registration UI separately

**Next Steps:**
1. Setup Authelia container in development
2. Configure OIDC client for Enopax Web
3. Implement JWT validation in backend API
4. Test email + password flow
5. Test passkey registration and login
6. Document deployment process

---

*This authentication strategy provides a production-grade, self-hosted solution with modern security features while maintaining the file-based storage philosophy.*
