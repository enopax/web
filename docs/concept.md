# Concept - Enopax Resource API Frontend

**Version:** 1.0
**Date:** 2025-10-06

---

## Overview

Enopax Resource API Frontend is a lightweight, frontend-only platform that connects to one or more **Resource APIs** to enable users to provision, manage, and monitor cloud resources. It provides a clean, intuitive interface for organizing resources into **Organizations** and **Projects**, with built-in SSH key management for secure access.

---

## Core Philosophy

### 1. **Provider-Agnostic**
The platform doesn't know about specific resource types in advance. It dynamically discovers available providers and their capabilities through standardized API endpoints, making it extensible without code changes.

### 2. **Frontend-Only Architecture**
All state is managed client-side using localStorage. There's no backend server, authentication system, or database. This makes the platform:
- Simple to deploy (static hosting)
- Easy to develop and maintain
- Perfect for demos and testing
- Ideal for local/development environments

### 3. **Hierarchical Organization**
Resources are organized in a three-level hierarchy:
```
Organization
  └─ Project
      └─ Resource
```

This mirrors common cloud platform patterns (AWS Organizations, Google Cloud Projects, Azure Resource Groups) and provides clear isolation boundaries.

### 4. **SSH Key Integration**
SSH keys are managed at the **Project** level and automatically included in resource configurations. This enables:
- Centralized key management
- Automatic access provisioning
- Simple key rotation
- Clear access control boundaries

### 5. **Custom Endpoints**
Providers can expose resource-specific UIs (settings pages, monitoring dashboards, log viewers) through custom endpoints. The platform:
- Discovers custom endpoints automatically
- Generates secure, time-limited access tokens
- Opens authenticated UIs in new tabs
- Provides seamless SSO experience

---

## Key Concepts

### Organizations

**Purpose**: Top-level isolation boundary for teams, departments, or customers.

**Characteristics**:
- Unique ID and name
- Slug for URL routing (generated from name)
- Contains multiple projects
- Duplicate names prevented (case-insensitive)
- Logical grouping only (no permissions/billing)
- Stored in localStorage

**Use Cases**:
- Separate client work
- Isolate team environments
- Organize by business unit

**Routing**: Organizations are accessed via slug-based URLs (`/:orgSlug`) instead of UUIDs for readable URLs.

### Projects

**Purpose**: Group related resources with shared access credentials.

**Characteristics**:
- Belongs to one organization
- Has SSH key list
- Resources inherit project SSH keys
- Stored in localStorage

**Use Cases**:
- Application environments (dev/staging/prod)
- Microservice deployments
- Feature branches

### Resources

**Purpose**: Actual cloud infrastructure (git repos, databases, storage, etc.).

**Characteristics**:
- Belongs to one project
- Type defined by provider (git-repository, postgres-database, etc.)
- Configuration schema provided by provider
- Status tracked by provider
- May have custom endpoints (settings, logs, monitoring)

**Lifecycle**:
1. **Provision** - Create new resource via provider API
2. **Active** - Resource is running and accessible
3. **Update** - Modify configuration (e.g., add SSH keys)
4. **Deprovision** - Delete resource

### Providers

**Purpose**: External APIs that manage specific resource types.

**Characteristics**:
- REST API with standardized endpoints
- Self-describing via `/providers/info`
- One provider = one resource type
- May offer custom endpoints for advanced features

**Discovery**:
Platform fetches provider info at startup:
```
GET /providers/info → {
  providers: [
    {
      providerName: "Git Repository Provider",
      endpoint: "/git",
      resourceType: { typeId, displayName, configSchema, ... },
      customEndpoints: [...]
    }
  ]
}
```

### SSH Keys

**Purpose**: Provide secure, password-less access to resources.

**Management**:
- Add/remove keys at project level
- Automatically included in resource provisioning
- Keys stored as `{ keyId, publicKey, label, addedAt }`
- Sent to provider in configuration

**Flow**:
1. User adds SSH public key to project
2. Platform includes keys in resource provision request
3. Provider configures resource with keys
4. User can access resource using corresponding private key

### Custom Endpoints

**Purpose**: Provider-specific UIs for advanced resource management.

**Examples**:
- Deploy token management for git repos
- Database query interface
- Log viewer with search/filter
- Monitoring dashboards
- Webhook configuration

**Flow**:
1. Platform discovers custom endpoints from `/providers/info`
2. User clicks "Settings" button on resource
3. Platform calls `POST /v1/git/:id/settings/token`
4. Provider returns `{ url, token, expiresAt }`
5. Platform opens URL in new tab
6. Vue.js frontend loads with JWT authentication
7. User interacts with provider-specific UI

---

## User Journey

### 1. **Setup**
```
User → Create Organization → Create Project → Add SSH Key
```

### 2. **Provision Resource**
```
User → Select Project → Choose Provider → Fill Configuration → Provision
     → Provider creates resource with SSH keys
```

### 3. **Manage Resource**
```
User → View Resource Status → Open Custom Endpoint (e.g., Settings)
     → Manage deploy tokens, webhooks, etc.
```

### 4. **Access Resource**
```
User → Copy resource endpoint → Use SSH key to access
```

---

## Design Principles

### Simplicity
- No authentication/authorization
- No backend server
- No database
- Pure frontend application

### Discoverability
- Providers describe themselves
- Configuration schemas drive UI generation
- Custom endpoints automatically available

### Extensibility
- Add new providers without platform changes
- Providers define their own capabilities
- Custom endpoints for unlimited features

### Transparency
- All data visible in localStorage
- API calls visible in browser DevTools
- No hidden magic

### Developer Experience
- TypeScript for type safety
- Vue 3 Composition API for clean code
- Tailwind CSS for rapid UI development
- Pinia for predictable state management

---

## Limitations

### No Authentication
Platform has no user system. Anyone with access to the URL can view/modify all data. Suitable for:
- Local development
- Demos and testing
- Trusted environments

### No Permissions
All users have full access to all organizations, projects, and resources.

### No Persistence Beyond localStorage
- Clearing browser storage loses all data
- No sharing between users/devices
- No backup/restore

### No Multi-Provider Support (Yet)
Currently configured for single provider API endpoint. Multi-provider support is architecturally possible but not fully implemented.

---

## Future Enhancements

### Near Term
1. **Export/Import** - Backup organizations/projects as JSON
2. **Provider Health Checks** - Monitor provider API availability
3. **Resource Metrics Dashboard** - Aggregate metrics from multiple resources
4. **Multi-Provider Configuration** - Connect to multiple provider APIs

### Long Term
1. **Backend Server** - Optional backend for persistence and authentication
2. **User Management** - OAuth integration, role-based access control
3. **Billing Integration** - Track resource costs
4. **Resource Templates** - Reusable configurations
5. **GitOps Integration** - Infrastructure as code workflows

---

## When to Use This Platform

### ✅ Good Use Cases
- Local development and testing
- Demos and presentations
- Internal tools (trusted users)
- Learning about provider APIs
- Prototyping new features

### ❌ Not Suitable For
- Production deployments
- Multi-tenant SaaS
- Untrusted environments
- Compliance-sensitive workloads
- Large teams needing permissions

---

*This platform is designed as a simple, functional demo of the Resource API pattern. For production use, consider adding authentication, backend persistence, and proper access control.*
