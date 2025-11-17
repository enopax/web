# Platform Concept - Enopax Web

**Version:** 2.0
**Date:** 2025-11-09
**Status:** Production-Ready Architecture

---

## Overview

Enopax Web is a production-grade, self-hosted platform for managing cloud resources through standardised Resource APIs. It provides a secure, multi-tenant interface for organising resources into **Organisations** and **Projects**, with integrated authentication, audit logging, and file-based persistence.

---

## Evolution: Demo → Production

### Previous Architecture (v1.0)
- Frontend-only SPA
- localStorage persistence
- No authentication
- No audit logging
- Demo/testing tool only

### Current Architecture (v2.0)
- Full-stack application with Vue 3 frontend + backend API
- File-based persistence (JSON files per tenant)
- OIDC-based authentication with passkey support
- Comprehensive audit logging (system + tenant logs)
- Self-hosted, production-ready deployment

---

## Core Philosophy

### 1. **Self-Hosted & Privacy-First**
- No external dependencies (SaaS auth, cloud databases)
- All data stored on-premises
- Complete control over infrastructure
- GDPR-compliant by design

### 2. **File-Based Persistence**
Instead of a database, we use structured JSON files:

```
data/
├── tenants/
│   ├── acme_corp/
│   │   ├── tenant.json           # Tenant metadata
│   │   ├── organisations.json    # Organisations list
│   │   ├── projects.json          # Projects list
│   │   ├── resources.json         # Resources list
│   │   └── audit_logs.json        # Tenant audit trail
│   └── example_org/
│       └── ...
├── users/
│   ├── users.json                 # User accounts
│   └── sessions.json              # Active sessions
└── system/
    └── audit.log                  # System-level logs
```

**Benefits:**
- Simple backup (tar/rsync the data folder)
- Easy migration (copy files to new server)
- Version control friendly (can track with git)
- No database to manage
- Transparent data format (human-readable JSON)

**Limitations:**
- Not suitable for >10k organisations per tenant
- File locking required for concurrent writes
- Full-text search requires custom indexing

### 3. **Multi-Tenant Architecture**
Each tenant is a completely isolated entity:
- Separate data folder (`data/tenants/<tenant_slug>/`)
- Own organisations, projects, resources
- Independent audit logs
- Tenant-scoped authentication

**Tenant Discovery:**
- Users authenticate via OIDC
- JWT token contains `tenant_id` claim
- API routes all requests to correct tenant folder
- Cross-tenant access impossible

### 4. **Hierarchical Organisation**
Resources organised in three-level hierarchy:

```
Tenant
  └─ Organisation
      └─ Project
          └─ Resource
```

**Mapping to file system:**
```
data/tenants/acme_corp/organisations.json
data/tenants/acme_corp/projects.json
data/tenants/acme_corp/resources.json
```

### 5. **Integrated Authentication**
- OIDC provider for unified SSO across services
- Support for email/password + passkeys
- JWT tokens for API authentication
- Refresh tokens for long-lived sessions
- Provider endpoints can validate JWT tokens

### 6. **Comprehensive Audit Logging**

**Two Types:**

#### System Logs (Operations)
For developers/admins to monitor platform health:
```json
{
  "timestamp": "2025-11-09T14:23:45Z",
  "level": "info",
  "component": "resource-api",
  "action": "provision_resource",
  "tenant_id": "acme_corp",
  "user_id": "alice@acme.com",
  "metadata": {
    "resource_type": "git-repository",
    "provider": "git-provider-v1"
  }
}
```

Stored in: `data/system/audit.log` (rotated daily)

#### Tenant Audit Logs (User Activity)
For end-users to track their own activity:
```json
{
  "id": "audit_1234567890",
  "timestamp": "2025-11-09T14:23:45Z",
  "user_id": "alice@acme.com",
  "user_email": "alice@acme.com",
  "action": "create",
  "resource_type": "project",
  "resource_id": "proj_abc123",
  "resource_name": "Backend API",
  "metadata": {
    "organisation_id": "org_xyz789",
    "organisation_name": "Engineering"
  },
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0..."
}
```

Stored in: `data/tenants/<tenant>/audit_logs.json`

**Logged Events:**
- Organisation created/updated/deleted
- Project created/updated/deleted
- Resource provisioned/updated/deleted
- SSH key added/removed
- User logged in/out
- Provider endpoint accessed
- Settings changed

**Retention Policy:**
- Tenant logs: 90 days (configurable)
- System logs: 30 days, then archived

---

## Key Concepts

### Tenants

**Purpose:** Top-level isolation boundary for customers/companies.

**Characteristics:**
- Unique slug (derived from company name)
- Own data folder: `data/tenants/<tenant_slug>/`
- Separate user namespace
- Independent billing (future)
- Complete data isolation

**Use Cases:**
- SaaS customers
- Department isolation in large orgs
- Separate staging/production environments

**File Structure:**
```json
// data/tenants/acme_corp/tenant.json
{
  "id": "tenant_1234567890",
  "slug": "acme_corp",
  "name": "ACME Corporation",
  "created_at": "2025-11-09T10:00:00Z",
  "settings": {
    "audit_retention_days": 90,
    "max_organisations": 50,
    "max_projects_per_org": 100
  }
}
```

### Organisations

**Purpose:** Grouping of related projects within a tenant.

**Characteristics:**
- Belongs to one tenant
- Unique slug within tenant
- Contains multiple projects
- Logical grouping only (no permissions yet)

**Use Cases:**
- Team boundaries (Frontend, Backend, DevOps)
- Client separation (for agencies)
- Environment groups (Dev, Staging, Prod)

**File Structure:**
```json
// data/tenants/acme_corp/organisations.json
[
  {
    "id": "org_1234567890",
    "slug": "engineering",
    "name": "Engineering",
    "created_at": "2025-11-09T10:00:00Z",
    "created_by": "alice@acme.com"
  }
]
```

### Projects

**Purpose:** Group related resources with shared SSH keys and access.

**Characteristics:**
- Belongs to one organisation
- Has SSH key list
- Resources inherit project SSH keys
- Unique slug within organisation

**Use Cases:**
- Application environments (dev/staging/prod)
- Microservice deployments
- Feature branches

**File Structure:**
```json
// data/tenants/acme_corp/projects.json
[
  {
    "id": "proj_1234567890",
    "slug": "backend_api",
    "name": "Backend API",
    "organisation_id": "org_1234567890",
    "ssh_keys": [
      {
        "id": "key_0987654321",
        "public_key": "ssh-ed25519 AAAAC3...",
        "label": "CI/CD Deploy Key",
        "added_at": "2025-11-09T10:05:00Z",
        "added_by": "alice@acme.com"
      }
    ],
    "created_at": "2025-11-09T10:00:00Z",
    "created_by": "alice@acme.com"
  }
]
```

### Resources

**Purpose:** Actual cloud infrastructure (git repos, databases, storage).

**Characteristics:**
- Belongs to one project
- Type defined by provider
- Configuration stored in file
- Status tracked via provider API
- May have custom endpoints

**Lifecycle:**
1. **Provision** - Create via provider API
2. **Active** - Running and accessible
3. **Update** - Modify configuration
4. **Deprovision** - Delete resource

**File Structure:**
```json
// data/tenants/acme_corp/resources.json
[
  {
    "id": "res_1234567890",
    "project_id": "proj_1234567890",
    "provider_id": "git-provider",
    "type": "git-repository",
    "name": "api-backend",
    "status": "active",
    "configuration": {
      "repository_name": "api-backend",
      "default_branch": "main"
    },
    "endpoint": "git@git.enopax.io:acme_corp/engineering/api-backend.git",
    "created_at": "2025-11-09T10:10:00Z",
    "created_by": "alice@acme.com",
    "provider_resource_id": "repo_xyz789"
  }
]
```

### Users & Authentication

**Purpose:** Secure access to platform with OIDC.

**Characteristics:**
- Email-based accounts
- Password or passkey authentication
- JWT tokens for API access
- Refresh tokens for sessions
- Belongs to one tenant

**File Structure:**
```json
// data/users/users.json
[
  {
    "id": "user_1234567890",
    "email": "alice@acme.com",
    "tenant_id": "acme_corp",
    "auth_methods": ["password", "passkey"],
    "passkey_credential_id": "AYj...",
    "password_hash": "$argon2id$v=19$m=65536...",
    "created_at": "2025-11-09T09:00:00Z",
    "last_login": "2025-11-09T14:00:00Z"
  }
]
```

**Authentication Flow:**
1. User enters email
2. System looks up user, finds tenant
3. User authenticates (password or passkey)
4. OIDC issues JWT with `tenant_id` claim
5. Frontend stores JWT
6. API validates JWT, routes to tenant folder

---

## User Journey

### 1. **Registration & Login**
```
New User → Register (email + password/passkey) → Receive JWT → Redirect to dashboard
Existing User → Login (email + password/passkey) → Validate JWT → Load tenant data
```

### 2. **Setup Organisation**
```
User → Create Organisation → Add to organisations.json → Log audit event
```

### 3. **Setup Project**
```
User → Create Project → Add to projects.json → Add SSH Keys → Log audit event
```

### 4. **Provision Resource**
```
User → Select Provider → Fill Configuration → Provision via API
     → Provider creates resource
     → Add to resources.json
     → Log audit event
     → Poll for status updates
```

### 5. **Access Resource**
```
User → View Resource Details → Copy Endpoint → Use SSH key to access
```

### 6. **Manage Resource**
```
User → Open Custom Endpoint (e.g., Settings)
     → Request token from provider
     → Provider validates JWT
     → Open authenticated UI in new tab
```

### 7. **View Audit Logs**
```
User → Navigate to Audit Logs → Filter by date/action/resource
     → View own activity history
     → Export logs (CSV/JSON)
```

---

## Design Principles

### Simplicity
- File-based storage (no database)
- Single Docker container deployment
- Minimal external dependencies

### Security
- OIDC-standard authentication
- JWT-based API authorisation
- Passkey support for phishing-resistant auth
- Tenant isolation at data layer
- Comprehensive audit logging

### Transparency
- Human-readable JSON files
- Audit logs for all actions
- Open source components
- No vendor lock-in

### Extensibility
- Provider-agnostic architecture
- Custom endpoints for advanced features
- Plugin system for future enhancements

---

## Technical Constraints

### File-Based Storage Limits
- **Recommended:** <1000 organisations per tenant
- **Maximum:** ~5000 organisations (performance degrades)
- **Solution:** Pagination, lazy loading, future migration to database

### Concurrent Access
- File locking prevents race conditions
- Retry logic for lock contention
- Consider Redis for high-concurrency scenarios

### Search & Filtering
- In-memory filtering for <10k records
- Consider full-text index for larger datasets

---

## Future Enhancements

### Phase 1 (Current: Production MVP)
- ✅ File-based persistence
- ✅ OIDC authentication
- ✅ Tenant isolation
- ✅ Audit logging
- ✅ SSH key management

### Phase 2 (Next 6 months)
- Role-based access control (RBAC)
- Team management within organisations
- Resource templates
- Billing integration
- Multi-provider orchestration

### Phase 3 (12+ months)
- Optional database backend (PostgreSQL)
- Full-text search
- Advanced analytics
- GitOps integration
- Kubernetes operator

---

## When to Use This Platform

### ✅ Good Use Cases
- Self-hosted infrastructure management
- GDPR-compliant resource provisioning
- Internal developer platforms
- Multi-tenant SaaS (small-medium scale)
- Privacy-focused deployments

### ❌ Not Suitable For
- >10k organisations per tenant (use database)
- Real-time collaboration (use WebSocket + database)
- High-frequency writes (>100 req/sec per tenant)

---

*This platform is designed for production use with file-based persistence. For high-scale deployments (>10k orgs), consider migrating to PostgreSQL backend while keeping the same API.*
