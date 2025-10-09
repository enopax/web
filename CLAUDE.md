# CLAUDE.md

**AI Assistant Reference File**
This file provides guidance to Claude Code when working with the Enopax Resource API Frontend repository.

---

## 📚 Project Overview

**Name**: Enopax Resource API Frontend
**Purpose**: Frontend-only platform for managing cloud resources through Resource APIs
**Architecture**: Vue.js 3 + TypeScript + Pinia + Vue Router + Tailwind CSS v4

**Core Principle**: Lightweight, provider-agnostic platform that dynamically discovers providers and enables resource provisioning with SSH key management and custom endpoint access.

---

## 🏗️ Architecture

### Key Components

1. **src/main.ts** - Application entry point
2. **src/App.vue** - Root component with layout
3. **src/router/index.ts** - Route definitions
4. **src/stores/** - Pinia stores for state management
5. **src/views/** - Page-level components
6. **src/components/** - Reusable components
7. **src/types/index.ts** - TypeScript interfaces
8. **src/config/providers.ts** - Resource API configuration

### Technology Stack

- **Vue 3.5** - Composition API
- **TypeScript 5.9** - Type safety
- **Pinia 3.0** - State management
- **Vue Router 4.5** - Client-side routing
- **Tailwind CSS 4.1** - Utility-first styling
- **Vite 7.1** - Build tool

---

## 📂 Project Structure

```
resource-api-frontend/
├── src/
│   ├── main.ts                  # App initialization
│   ├── App.vue                  # Root component
│   ├── style.css                # Tailwind imports
│   ├── types/
│   │   └── index.ts             # All TypeScript interfaces
│   ├── config/
│   │   └── providers.ts         # Resource API endpoints
│   ├── stores/
│   │   ├── organization.ts      # Organization CRUD + localStorage
│   │   ├── project.ts           # Project CRUD + SSH keys
│   │   ├── provider.ts          # Provider discovery
│   │   └── resource.ts          # Resource provisioning
│   ├── router/
│   │   └── index.ts             # Routes: /, /:orgSlug, /:orgSlug/:projectSlug
│   ├── utils/
│   │   └── slugify.ts           # Slugification utility for readable URLs
│   ├── views/
│   │   ├── HomeView.vue         # Organization list
│   │   ├── OrganizationView.vue # Project list
│   │   └── ProjectView.vue      # Resources, SSH keys, providers
│   └── components/
│       ├── ProviderCard.vue     # Display provider info
│       ├── ResourceCard.vue     # Display resource
│       ├── SSHKeyManager.vue    # Manage SSH keys
│       └── ResourceProvisioner.vue # Provision form modal
├── docs/
│   ├── concept.md               # Core concepts
│   ├── architecture.md          # Technical architecture
│   └── local-setup.md           # Local development guide
├── public/                      # Static assets
├── index.html                   # Entry HTML
├── vite.config.ts               # Vite config with @ alias
├── tsconfig.json                # Base TS config
├── tsconfig.app.json            # App TS config with paths
├── tailwind.config.js           # Tailwind v4 config
├── postcss.config.js            # PostCSS config
├── package.json                 # Dependencies (use pnpm)
├── CLAUDE.md                    # This file
└── README.md                    # User documentation
```

---

## 🎯 Development Guidelines

### Adding New Features

1. **New Store**:
   - Create file in `src/stores/`
   - Export `defineStore` with actions
   - Use localStorage for persistence
   - Import and use in components

2. **New Component**:
   - Create in `src/components/`
   - Use TypeScript + Composition API
   - Style with Tailwind CSS only
   - Add props/emits with TypeScript

3. **New View**:
   - Create in `src/views/`
   - Add route in `src/router/index.ts`
   - Use Pinia stores for data
   - Style with Tailwind CSS

4. **New Type**:
   - Add interface to `src/types/index.ts`
   - Export from same file
   - Use throughout application

### Code Style

**TypeScript:**
```typescript
// Always define interfaces with slug fields
export interface Organization {
  id: string
  name: string
  slug: string  // Slugified name for URLs
  createdAt: string
}

export interface Project {
  id: string
  name: string
  slug: string  // Slugified name for URLs
  organizationId: string
  sshKeys: SSHKey[]
  createdAt: string
}

// Use Composition API
import { ref, computed } from 'vue'
import { useOrganizationStore } from '@/stores/organization'

export default {
  setup() {
    const orgStore = useOrganizationStore()
    const name = ref('')

    const create = () => {
      orgStore.createOrganization(name.value)
    }

    return { name, create }
  }
}
```

**Tailwind CSS:**
```vue
<template>
  <!-- Use only Tailwind classes -->
  <div class="bg-white rounded-lg shadow-md p-6">
    <h2 class="text-2xl font-bold text-gray-800 mb-4">
      {{ title }}
    </h2>
    <button class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
      Click Me
    </button>
  </div>
</template>

<style scoped>
/* NO custom CSS - use Tailwind only */
</style>
```

**Pinia Store:**
```typescript
import { defineStore } from 'pinia'
import type { Organization } from '@/types'

export const useOrganizationStore = defineStore('organization', {
  state: () => ({
    organizations: [] as Organization[]
  }),

  actions: {
    loadOrganizations() {
      const stored = localStorage.getItem('platform-organizations')
      if (stored) {
        this.organizations = JSON.parse(stored)
      }
    },

    createOrganization(name: string) {
      // Check for duplicates (case-insensitive)
      const slug = slugify(name)
      const exists = this.organizations.some(
        org => org.slug === slug
      )
      if (exists) {
        throw new Error('Organization with this name already exists')
      }

      const org: Organization = {
        id: `org_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        name,
        slug,
        createdAt: new Date().toISOString()
      }
      this.organizations.push(org)
      this.saveToStorage()
    },

    saveToStorage() {
      localStorage.setItem('platform-organizations', JSON.stringify(this.organizations))
    }
  },

  getters: {
    getById: (state) => (id: string) => {
      return state.organizations.find(org => org.id === id)
    }
  }
})
```

---

## 📋 Important Reminders

### Code Modification Principles

- **ALWAYS** use British English spelling (colour, organisation, etc.)
- **ALWAYS** use TypeScript - no plain JavaScript
- **ALWAYS** use Composition API - no Options API
- **ALWAYS** style with Tailwind CSS - no custom CSS
- **ALWAYS** use Pinia for state - no direct localStorage access in components
- **ALWAYS** use `@/` path alias for imports
- **NEVER** add authentication (frontend-only by design)
- **NEVER** add a backend server
- **NEVER** use emojis unless requested

### File Organization

- **Types**: All in `src/types/index.ts` (single source of truth)
- **Stores**: One file per domain (organization, project, provider, resource)
- **Views**: Page-level components with routing
- **Components**: Reusable UI components
- **Config**: API configuration in `src/config/`

### localStorage Keys

- `platform-organizations` - Array of Organization objects (with slug field)
- `platform-projects` - Array of Project objects (with slug field)
- `platform-resources` - Array of Resource objects

**Important**: Organizations and projects include a `slug` field generated from the name using `slugify()`. Slugs are used in URLs for readable routing (`/:orgSlug/:projectSlug`).

**Never** change these keys without updating all stores.

### Resource API Integration

Platform expects providers to implement:

1. **`GET /providers/info`** - Discover providers, resource types, custom endpoints
2. **`POST /v1/{endpoint}`** - Provision resources
3. **`GET /v1/{endpoint}/:id`** - Get resource status
4. **`PUT /v1/{endpoint}/:id`** - Update resource
5. **`DELETE /v1/{endpoint}/:id`** - Deprovision resource
6. **`POST /v1/{endpoint}/:id/{custom}/token`** - Get custom endpoint token
7. **`GET /v1/{endpoint}/:id/{custom}?token=JWT`** - Serve custom UI

### SSH Key Flow

1. User adds SSH key to project
2. Stored in `project.sshKeys[]`
3. When provisioning resource:
   - Platform merges project SSH keys into configuration
   - Sends as `configuration.sshKeys` array
   - Provider configures resource with keys

### Custom Endpoint Flow

1. Platform discovers custom endpoints from `/providers/info`
2. User clicks custom endpoint button (e.g., "Settings")
3. Platform calls `POST /v1/{endpoint}/:id/{custom}/token`
4. Provider returns `{ url, token, expiresAt }`
5. Platform opens URL in new window
6. Provider serves Vue.js frontend with JWT validation

---

## 🔍 Common Tasks

### Add New Route

1. **Define route** in `src/router/index.ts`:
```typescript
{
  path: '/:orgSlug/:projectSlug/logs',
  name: 'logs',
  component: () => import('@/views/LogsView.vue')
}
```

**Note**: Routes use slugified names (`:orgSlug`, `:projectSlug`) instead of IDs for readable URLs.

2. **Create view** in `src/views/LogsView.vue`
3. **Add navigation** in relevant component using slug-based paths

### Add New Store Action

1. **Open store** (e.g., `src/stores/project.ts`)
2. **Add action**:
```typescript
actions: {
  renameProject(id: string, newName: string) {
    const project = this.projects.find(p => p.id === id)
    if (project) {
      project.name = newName
      this.saveToStorage()
    }
  }
}
```
3. **Use in component**:
```typescript
const projectStore = useProjectStore()
projectStore.renameProject(projectId, 'New Name')
```

### Add New Component Prop

```typescript
// Component definition
import type { Provider } from '@/types'

defineProps<{
  provider: Provider
  showDetails?: boolean  // Optional
}>()
```

### Call Resource API

```typescript
// In store action - FLAT structure (no nested configuration/metadata)
async provisionResource(config: ProvisionConfig) {
  const response = await fetch(`${providerUrl}/v1/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey && { 'X-API-Key': apiKey })
    },
    body: JSON.stringify({
      name: config.resourceName,
      sshKeys: project.sshKeys.map(key => key.publicKey),  // Top level
      userId: 'user_default',
      projectId: project.slug,  // Slug, not UUID
      projectName: project.name,
      organizationId: org.slug,  // Slug, not UUID
      organisationName: org.name,
      ...config.customFields  // Any additional fields at top level
    })
  })

  if (!response.ok) {
    throw new Error(`Failed to provision: ${response.statusText}`)
  }

  return await response.json()
}
```

**Important**: Request structure is flat (no `configuration` or `metadata` containers). `projectId` and `organizationId` contain slugified names.

---

## 🐛 Debugging

### Common Issues

**Providers not loading:**
- Check `src/config/providers.ts` URLs
- Verify resource-api is running
- Check browser console for CORS errors
- Check Network tab for failed requests

**Resource provisioning fails:**
- Check resource-api logs
- Verify configuration matches schema
- Check SSH key format
- Verify API key if authentication enabled

**localStorage not persisting:**
- Check store `saveToStorage()` called
- Verify localStorage key names match
- Check browser storage quota
- Look for JSON parse errors

**Custom endpoint doesn't open:**
- Check popup blocker settings
- Verify token endpoint returns URL
- Check resource-api logs for errors
- Try in incognito mode

**TypeScript errors:**
- Check interface definitions in `src/types/index.ts`
- Verify imports use `@/` alias
- Run `pnpm type-check` to see all errors
- Check tsconfig paths are correct

---

## 🚦 Development Workflow

### Making Changes

1. **Edit files** in `src/`
2. **Save** - Vite hot-reloads automatically
3. **Check browser** for changes
4. **Check console** for errors
5. **Test functionality**

### Type Checking

```bash
pnpm type-check  # Run TypeScript compiler
```

Fix any errors before committing.

### Building

```bash
pnpm build  # Creates dist/ folder
pnpm preview  # Test production build
```

### Testing Changes

1. Start resource-api on localhost:3001
2. Start platform on localhost:5173
3. Create organization
4. Create project
5. Add SSH key
6. Provision resource
7. Test custom endpoints

---

## 📦 Dependencies

### Core Dependencies

- `vue` - Framework
- `vue-router` - Routing
- `pinia` - State management

### Dev Dependencies

- `@vitejs/plugin-vue` - Vite Vue plugin
- `typescript` - Type checking
- `vue-tsc` - Vue TypeScript compiler
- `tailwindcss` - CSS framework
- `vite` - Build tool

**ALWAYS use pnpm** for package management:
```bash
pnpm add package-name          # Add dependency
pnpm add -D package-name       # Add dev dependency
pnpm install                   # Install all
```

---

## 🎓 Key Design Decisions

### Why Frontend-Only?

- **Simplicity**: No backend to maintain
- **Portability**: Deploy anywhere
- **Demo-Friendly**: Easy to showcase
- **Development**: Fast iteration

### Why localStorage?

- **No Database**: Self-contained
- **Client-Side**: No server state
- **Instant**: No API calls for CRUD
- **Simple**: Easy to understand

### Why Pinia?

- **TypeScript**: Full type safety
- **Composition API**: Modern Vue
- **DevTools**: Excellent debugging
- **Simple**: Minimal boilerplate

### Why Tailwind v4?

- **No Build Step**: `@import "tailwindcss"`
- **Fast**: No PostCSS plugin needed
- **Modern**: Latest features
- **Consistent**: No custom CSS

---

## 🚀 Next Steps for Implementation

When implementing new features:

1. **Check types** - Add interfaces to `src/types/index.ts`
2. **Create store** - Add actions and state
3. **Build component** - Use Composition API + Tailwind
4. **Add route** - If page-level feature
5. **Test manually** - With resource-api running
6. **Check TypeScript** - Run `pnpm type-check`
7. **Test end-to-end** - Full user flow

---

## 📝 Code Review Checklist

- [ ] TypeScript interfaces defined
- [ ] All TypeScript without errors
- [ ] Only Tailwind CSS used
- [ ] Pinia stores for state management
- [ ] localStorage properly persisted
- [ ] Resource API calls correct
- [ ] Error handling present
- [ ] British English spelling
- [ ] No emojis (unless requested)
- [ ] `@/` path alias used

---

*This platform is designed as a simple, functional demo. For production, add authentication, backend persistence, and proper error recovery.*
