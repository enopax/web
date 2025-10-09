# Architecture - Enopax Resource API Frontend

**Version:** 1.0
**Date:** 2025-10-06

---

## Overview

Enopax Resource API Frontend is a single-page application (SPA) built with Vue.js 3, TypeScript, Pinia, and Tailwind CSS. It runs entirely in the browser with no backend server, using localStorage for persistence and REST APIs for provider communication.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    Vue.js Application                      │  │
│  │                                                            │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐   │  │
│  │  │    Views     │  │  Components  │  │    Stores     │   │  │
│  │  │              │  │              │  │   (Pinia)     │   │  │
│  │  │ • Home       │  │ • Provider   │  │ • org         │   │  │
│  │  │ • Org        │  │   Card       │  │ • project     │   │  │
│  │  │ • Project    │  │ • Resource   │  │ • provider    │   │  │
│  │  │              │  │   Card       │  │ • resource    │   │  │
│  │  │              │  │ • SSH Key    │  │               │   │  │
│  │  │              │  │   Manager    │  │               │   │  │
│  │  │              │  │ • Resource   │  │               │   │  │
│  │  │              │  │   Provisioner│  │               │   │  │
│  │  └──────────────┘  └──────────────┘  └───────────────┘   │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────────┐ │  │
│  │  │                 Vue Router                            │ │  │
│  │  │  /, /org/:orgId, /org/:orgId/project/:projectId      │ │  │
│  │  └──────────────────────────────────────────────────────┘ │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────────┐ │  │
│  │  │                 localStorage                          │ │  │
│  │  │  • platform-organizations                            │ │  │
│  │  │  • platform-projects                                 │ │  │
│  │  │  • platform-resources                                │ │  │
│  │  └──────────────────────────────────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/REST
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Resource API (localhost:3001)                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  GET  /providers/info          → Provider discovery      │  │
│  │  POST /v1/{endpoint}            → Provision resource     │  │
│  │  GET  /v1/{endpoint}/:id        → Get resource status    │  │
│  │  PUT  /v1/{endpoint}/:id        → Update resource        │  │
│  │  DELETE /v1/{endpoint}/:id      → Deprovision resource   │  │
│  │  POST /v1/{endpoint}/:id/{custom}/token  → Get token     │  │
│  │  GET  /v1/{endpoint}/:id/{custom}?token  → Custom UI     │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Technology Stack

### Frontend Framework
- **Vue.js 3.5** - Progressive JavaScript framework using Composition API
- **TypeScript 5.9** - Type-safe development
- **Vite 7.1** - Fast build tool and dev server

### State Management
- **Pinia 3.0** - Official Vue state management with TypeScript support
- **localStorage** - Browser-based persistence

### Routing
- **Vue Router 4.5** - Official routing library for Vue.js

### Styling
- **Tailwind CSS 4.1** - Utility-first CSS framework
- **PostCSS & Autoprefixer** - CSS processing

### Development
- **@vitejs/plugin-vue** - Vite plugin for Vue SFC support
- **vue-tsc** - TypeScript type checking for Vue
- **@vue/tsconfig** - Shared TypeScript configs

---

## Project Structure

```
resource-api-frontend/
├── src/
│   ├── main.ts                 # App entry point
│   ├── App.vue                 # Root component
│   ├── style.css               # Tailwind imports
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces
│   ├── config/
│   │   └── providers.ts        # Resource API configuration
│   ├── stores/
│   │   ├── organization.ts     # Organization state
│   │   ├── project.ts          # Project state
│   │   ├── provider.ts         # Provider discovery
│   │   └── resource.ts         # Resource management
│   ├── router/
│   │   └── index.ts            # Route definitions
│   ├── views/
│   │   ├── HomeView.vue        # Organization list
│   │   ├── OrganizationView.vue# Project list
│   │   └── ProjectView.vue     # Resource management
│   └── components/
│       ├── ProviderCard.vue    # Provider display
│       ├── ResourceCard.vue    # Resource display
│       ├── SSHKeyManager.vue   # SSH key management
│       └── ResourceProvisioner.vue # Provision form
├── docs/
│   ├── concept.md              # Core concepts
│   ├── architecture.md         # This document
│   └── local-setup.md          # Development setup
├── public/                     # Static assets
├── index.html                  # Entry HTML
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript config
├── tsconfig.app.json           # App-specific TS config
├── tailwind.config.js          # Tailwind configuration
├── postcss.config.js           # PostCSS configuration
├── package.json                # Dependencies
├── CLAUDE.md                   # AI assistant reference
└── README.md                   # Project documentation
```

---

## Data Flow

### 1. Application Initialization

```
main.ts
  → Create Vue app
  → Install Pinia
  → Install Router
  → Mount to DOM
  → Stores load from localStorage
  → Provider store fetches /providers/info
```

### 2. Organization Management

```
User clicks "Create Organization"
  → OrganizationStore.createOrganization()
  → Generate unique ID
  → Save to localStorage
  → Update reactive state
  → Router navigates to /org/:orgId
```

### 3. Project Management

```
User clicks "Create Project"
  → ProjectStore.createProject(orgId)
  → Generate unique ID
  → Initialize empty SSH keys array
  → Save to localStorage
  → Update reactive state
  → Router navigates to /org/:orgId/project/:projectId
```

### 4. SSH Key Management

```
User adds SSH key
  → ProjectStore.addSSHKey(projectId, publicKey, label)
  → Generate key ID
  → Validate public key format
  → Add to project.sshKeys array
  → Save to localStorage
  → UI updates reactively
```

### 5. Resource Provisioning

```
User fills provisioning form
  → ResourceStore.provisionResource(...)
  → Merge project SSH keys into configuration
  → POST /v1/{endpoint} with config
  → Provider creates resource
  → Save resource to localStorage
  → Poll status via GET /v1/{endpoint}/:id
  → Update UI with status
```

### 6. Custom Endpoint Access

```
User clicks "Settings" button
  → ResourceStore.openCustomEndpoint(resource, endpoint)
  → POST /v1/{endpoint}/:id/settings/token
  → Receive { url, token, expiresAt }
  → window.open(url) in new tab
  → Provider serves Vue.js frontend
  → Frontend validates JWT token
  → User interacts with custom UI
```

---

## State Management (Pinia)

### Organization Store

**Responsibilities:**
- CRUD operations for organizations
- localStorage persistence

**State:**
```typescript
{
  organizations: Organization[]
}
```

**Actions:**
- `loadOrganizations()` - Load from localStorage
- `createOrganization(name)` - Create new
- `deleteOrganization(id)` - Remove
- `getOrganizationById(id)` - Find one

### Project Store

**Responsibilities:**
- CRUD operations for projects
- SSH key management
- localStorage persistence

**State:**
```typescript
{
  projects: Project[]
}
```

**Actions:**
- `loadProjects()` - Load from localStorage
- `createProject(orgId, name)` - Create new
- `deleteProject(id)` - Remove
- `getProjectById(id)` - Find one
- `getProjectsByOrganization(orgId)` - Filter
- `addSSHKey(projectId, publicKey, label)` - Add key
- `removeSSHKey(projectId, keyId)` - Remove key

### Provider Store

**Responsibilities:**
- Discover providers from API
- Cache provider info

**State:**
```typescript
{
  providers: Provider[],
  loading: boolean,
  error: string | null
}
```

**Actions:**
- `fetchProviders()` - GET /providers/info from all configured APIs
- `getProviderByType(typeId)` - Find specific provider

### Resource Store

**Responsibilities:**
- Resource CRUD via API
- Custom endpoint execution
- localStorage persistence

**State:**
```typescript
{
  resources: Resource[],
  loading: boolean,
  error: string | null
}
```

**Actions:**
- `loadResources()` - Load from localStorage
- `provisionResource(provider, projectId, config)` - POST resource
- `getResourceById(id)` - Find one
- `getResourcesByProject(projectId)` - Filter
- `updateResource(id, config)` - PUT resource
- `deprovisionResource(id)` - DELETE resource
- `refreshResourceStatus(id)` - GET fresh status
- `openCustomEndpoint(resource, endpoint)` - Token + open window

---

## Component Architecture

### Views (Page-Level)

**HomeView.vue**
- Lists all organizations
- Create organization form
- Navigate to organization page

**OrganizationView.vue**
- Displays organization details
- Lists projects in organization
- Create project form
- Navigate to project page

**ProjectView.vue**
- Tabbed interface:
  - **Resources** - List resources, provision new
  - **SSH Keys** - Manage project SSH keys
  - **Providers** - Browse available providers

### Components (Reusable)

**ProviderCard.vue**
- Display provider information
- Show resource type details
- List custom endpoints
- Configuration schema preview

**ResourceCard.vue**
- Display resource status (provisioning/active/failed)
- Show resource details (endpoint, credentials)
- Action buttons (settings, deprovision)
- Custom endpoint buttons

**SSHKeyManager.vue**
- List current SSH keys
- Add new SSH key form
- Copy/remove key actions
- Public key validation

**ResourceProvisioner.vue**
- Modal dialog
- Provider selection dropdown
- Dynamic configuration form (based on config schema)
- SSH keys automatically included
- Submit → provision resource

---

## localStorage Schema

### platform-organizations
```json
[
  {
    "id": "org_1696593600_abc123",
    "name": "My Organization",
    "createdAt": "2025-10-06T12:00:00Z"
  }
]
```

### platform-projects
```json
[
  {
    "id": "proj_1696593601_def456",
    "name": "Backend API",
    "organizationId": "org_1696593600_abc123",
    "sshKeys": [
      {
        "keyId": "key_1696593602_ghi789",
        "publicKey": "ssh-rsa AAAAB3...",
        "label": "CI/CD Deploy Key",
        "addedAt": "2025-10-06T12:01:00Z"
      }
    ],
    "createdAt": "2025-10-06T12:00:01Z"
  }
]
```

### platform-resources
```json
[
  {
    "id": "res_1696593603_jkl012",
    "projectId": "proj_1696593601_def456",
    "providerTypeId": "git-repository",
    "orchestratorResourceId": "repo_1696593603_xyz",
    "status": "active",
    "endpoint": "git@localhost:repos/backend-api.git",
    "configuration": {
      "repositoryName": "backend-api",
      "sshKeys": [...]
    },
    "providerUrl": "http://localhost:3001",
    "providerEndpoint": "/git",
    "createdAt": "2025-10-06T12:00:03Z"
  }
]
```

---

## API Communication

### Provider Discovery

```
GET http://localhost:3001/providers/info

Response:
{
  "providers": [
    {
      "providerId": "git-repo-provider",
      "providerName": "Git Repository Provider",
      "endpoint": "/git",
      "resourceType": {
        "typeId": "git-repository",
        "displayName": "Git Repository",
        "configSchema": {...},
        "icon": {...}
      },
      "customEndpoints": [
        {
          "name": "settings",
          "path": "/settings",
          "title": "Repository Settings",
          "icon": {...}
        }
      ]
    }
  ]
}
```

### Resource Provisioning

```
POST http://localhost:3001/v1/git

Request:
{
  "resourceId": "res_1696593603_jkl012",
  "typeId": "git-repository",
  "configuration": {
    "repositoryName": "backend-api",
    "sshKeys": [
      {
        "userId": "user_default",
        "keyId": "key_1696593602_ghi789",
        "publicKey": "ssh-rsa AAAAB3...",
        "permission": "read-write"
      }
    ]
  },
  "metadata": {
    "organisationName": "My Organization",
    "projectName": "Backend API",
    "userId": "user_default"
  }
}

Response:
{
  "success": true,
  "resourceId": "res_1696593603_jkl012",
  "orchestratorResourceId": "repo_1696593603_xyz",
  "status": "active",
  "endpoint": "git@localhost:repos/backend-api.git",
  "configuration": {...}
}
```

### Custom Endpoint Token

```
POST http://localhost:3001/v1/git/repo_1696593603_xyz/settings/token

Request:
{
  "resourceId": "res_1696593603_jkl012",
  "userId": "user_default"
}

Response:
{
  "url": "http://localhost:3001/v1/git/repo_1696593603_xyz/settings?token=eyJhbG...",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2025-10-06T12:05:00Z",
  "endpoint": {
    "name": "settings",
    "title": "Repository Settings"
  }
}
```

---

## Security Considerations

### No Authentication
- Platform has no user authentication
- Anyone with access can view/modify data
- Suitable only for trusted environments

### localStorage Exposure
- All data visible in browser DevTools
- No encryption
- Cleared on browser cache clear

### Resource API Keys
- Stored in plaintext in config
- Sent in HTTP headers
- Use HTTPS in production

### Custom Endpoint Tokens
- JWT tokens with 5-minute expiry
- Signed by provider API
- Validated on every request

---

## Performance Considerations

### Initial Load
- Minimal bundle size (~118KB JS, ~19KB CSS gzipped)
- Provider discovery cached until page reload
- localStorage read is synchronous but fast

### Reactivity
- Pinia uses Vue's reactivity system
- Minimal re-renders with computed properties
- Component-level state isolation

### API Calls
- No request batching (yet)
- Polling for status updates (every 5s)
- Custom endpoints use window.open (no CORS issues)

---

## Development Workflow

### Local Development
```bash
pnpm dev                # Start dev server (localhost:5173)
```

### Type Checking
```bash
pnpm type-check         # Run TypeScript compiler
```

### Build for Production
```bash
pnpm build              # Build optimized bundle
pnpm preview            # Preview production build
```

---

## Deployment

### Static Hosting
Since there's no backend, deploy to any static host:
- Vercel
- Netlify
- GitHub Pages
- AWS S3 + CloudFront
- Any web server (nginx, Apache)

### Build Output
```
dist/
├── index.html
├── assets/
│   ├── index-[hash].js
│   └── index-[hash].css
```

### Environment Configuration
Resource API URLs are hardcoded in `src/config/providers.ts`. For different environments:
1. Build separate bundles with different configs
2. Use environment variables at build time
3. Load config from external JSON file

---

## Testing Strategy

### Manual Testing
1. Start resource-api on localhost:3001
2. Start platform on localhost:5173
3. Create organization
4. Create project
5. Add SSH key
6. Provision resource
7. Open custom endpoint
8. Verify resource status

### E2E Testing (Future)
- Playwright or Cypress
- Test full user flows
- Mock provider API responses

### Unit Testing (Future)
- Vitest for stores and utilities
- Vue Test Utils for components

---

*This architecture is designed for simplicity and clarity. Production deployments should add authentication, backend persistence, error recovery, and monitoring.*
