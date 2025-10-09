# Local Setup - Running Platform and Resource API Together

**Version:** 1.0
**Date:** 2025-10-06

---

## Overview

This guide explains how to run both the resource-api-frontend frontend and the resource-api backend on localhost for local development and testing.

---

## Prerequisites

- **Node.js** 18+ and **pnpm** installed
- **Git** for cloning repositories
- Two terminal windows/tabs
- Ports 3001 and 5173 available

---

## Directory Structure

```
IIIII/
├── resource-api/          # Backend Resource API
│   ├── lib/
│   ├── provider/
│   ├── server.js
│   └── package.json
└── resource-api-frontend/       # Frontend Platform
    ├── src/
    ├── docs/
    ├── vite.config.ts
    └── package.json
```

---

## Step 1: Start Resource API

### Terminal 1: Resource API

```bash
# Navigate to resource-api directory
cd /Users/felix/work/IIIII/resource-api

# Install dependencies (first time only)
pnpm install

# Start the server
pnpm dev
```

**Expected Output:**
```
Enopax Resource API running on http://localhost:3001
Providers loaded: 2
  - Example Resource Provider → /v1/resources
    └─ Resource Settings → /settings
  - Git Repository Provider → /v1/git
    └─ Repository Settings → /settings
```

**Resource API will run on:** `http://localhost:3001`

### Verify Resource API

Open a third terminal and test:

```bash
curl http://localhost:3001/providers/info | jq
```

You should see JSON with provider information including custom endpoints.

---

## Step 2: Start Platform

### Terminal 2: Platform Simple

```bash
# Navigate to resource-api-frontend directory
cd /Users/felix/work/IIIII/resource-api-frontend

# Install dependencies (first time only)
pnpm install

# Start the development server
pnpm dev
```

**Expected Output:**
```
  VITE v7.1.9  ready in 543 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

**Platform will run on:** `http://localhost:5173`

### Verify Platform

Open your browser and navigate to:
```
http://localhost:5173
```

You should see the Enopax Platform home page.

---

## Step 3: Configure Provider Connection

The platform is pre-configured to connect to `http://localhost:3001`.

**Configuration file:** `resource-api-frontend/src/config/providers.ts`

```typescript
export const providerConfigs: ProviderConfig[] = [
  {
    url: 'http://localhost:3001',
    apiKey: undefined  // No API key needed for local dev
  }
]
```

### Enabling Authentication (Optional)

If your resource-api has authentication enabled:

1. **Resource API** (`resource-api/config.json`):
```json
{
  "authentication": {
    "enabled": true,
    "apiKey": "your-api-key-here"
  }
}
```

2. **Platform** (`resource-api-frontend/src/config/providers.ts`):
```typescript
export const providerConfigs: ProviderConfig[] = [
  {
    url: 'http://localhost:3001',
    apiKey: 'your-api-key-here'
  }
]
```

3. Restart both services.

---

## Step 4: Test End-to-End

### 1. Create Organization

1. Open `http://localhost:5173`
2. Enter organization name (e.g., "My Org")
3. Click "Create Organization"
4. Click on the organization card

### 2. Create Project

1. Enter project name (e.g., "Backend API")
2. Click "Create Project"
3. Click on the project card

### 3. Add SSH Key

1. Switch to "SSH Keys" tab
2. Paste your SSH public key (e.g., from `~/.ssh/id_rsa.pub`)
3. Add a label (e.g., "My Laptop")
4. Click "Add Key"

### 4. Provision Resource

1. Switch to "Resources" tab
2. Click "Provision Resource"
3. Select "Git Repository Provider" from dropdown
4. Enter repository name (e.g., "backend-api")
5. Click "Provision"

**What happens:**
- Platform sends POST request to `http://localhost:3001/v1/git`
- Includes SSH keys in configuration
- Provider creates git repository
- Platform saves resource to localStorage
- Resource appears in list with status

### 5. Access Custom Endpoint

1. Find your provisioned resource in the "Resources" tab
2. Click "Repository Settings" button
3. Platform requests token from provider
4. New tab opens with authenticated settings UI
5. You can now generate deploy tokens, manage settings, etc.

---

## Troubleshooting

### Resource API Not Starting

**Error:** `Port 3001 already in use`

**Solution:**
```bash
# Kill process using port 3001
lsof -ti:3001 | xargs kill -9

# Or use a different port
# Edit resource-api/config.json:
{
  "server": {
    "port": 3002,
    "host": "localhost"
  }
}

# Update resource-api-frontend/src/config/providers.ts:
{
  url: 'http://localhost:3002'
}
```

### Platform Not Starting

**Error:** `Port 5173 already in use`

**Solution:**
```bash
# Kill process using port 5173
lsof -ti:5173 | xargs kill -9

# Or specify different port
VITE_PORT=5174 pnpm dev
```

### CORS Errors

**Error:** `Access to fetch at 'http://localhost:3001/...' from origin 'http://localhost:5173' has been blocked by CORS`

**This shouldn't happen** because the resource-api allows all origins for development.

**If it does occur:**
1. Check resource-api is running
2. Verify no proxy/firewall blocking requests
3. Check browser console for actual error

### Provider Discovery Fails

**Symptom:** "Providers" tab shows "Failed to load providers"

**Solutions:**
1. Verify resource-api is running: `curl http://localhost:3001/providers/info`
2. Check browser console for errors
3. Verify provider config in `resource-api-frontend/src/config/providers.ts`
4. Restart both services

### Resource Provisioning Fails

**Symptom:** "Failed to provision resource" error

**Debug Steps:**
1. Check resource-api terminal for errors
2. Check browser console for HTTP errors
3. Verify JSON payload:
   ```bash
   # Resource API logs show the request body
   ```
4. Check scripts are executable:
   ```bash
   ls -la resource-api/provider/git-repo/scripts/*.sh
   # Should show -rwxr-xr-x permissions
   ```

### Custom Endpoint Not Opening

**Symptom:** Click "Settings" button but nothing happens

**Debug Steps:**
1. Check browser console for errors
2. Verify resource-api logs show token request
3. Check popup blocker settings
4. Try opening in new incognito window

---

## Development Workflow

### Making Changes to Resource API

1. Edit files in `resource-api/`
2. Save changes
3. Server auto-restarts (if using `pnpm dev`)
4. Refresh platform browser tab to see changes

### Making Changes to Platform

1. Edit files in `resource-api-frontend/src/`
2. Save changes
3. Vite hot-reloads automatically
4. See changes immediately in browser

### Adding New Provider

1. Create new provider in `resource-api/provider/my-provider/`
2. Add scripts and config.json
3. Register in `resource-api/config.json`
4. Restart resource-api
5. Platform will auto-discover new provider

---

## Resetting Data

### Platform Data (localStorage)

**Browser DevTools:**
1. Open DevTools (F12)
2. Application tab → Local Storage → `http://localhost:5173`
3. Delete keys:
   - `platform-organizations`
   - `platform-projects`
   - `platform-resources`
4. Refresh page

**Or clear programmatically:**
```javascript
localStorage.clear()
location.reload()
```

### Resource API Data

Depends on provider implementation. For the git-repo provider:

```bash
cd resource-api
rm -rf git-repos/  # Delete all provisioned repositories
```

---

## Port Summary

| Service | Port | URL |
|---------|------|-----|
| Resource API | 3001 | http://localhost:3001 |
| Platform | 5173 | http://localhost:5173 |
| Custom Endpoint Pages | 3001 | http://localhost:3001/v1/git/:id/settings |

---

## Next Steps

- Read [docs/concept.md](./concept.md) to understand the platform design
- Read [docs/architecture.md](./architecture.md) for technical details
- Check `resource-api/docs/custom-endpoints.md` for custom endpoint documentation
- Explore the Vue components in `resource-api-frontend/src/components/`

---

## Tips

1. **Keep both terminals visible** to see logs from both services
2. **Use browser DevTools** to inspect API calls (Network tab)
3. **Check localStorage** to see persisted data (Application tab)
4. **Watch resource-api logs** to debug script execution
5. **Use jq** to format JSON responses: `curl ... | jq`

---

*This setup guide assumes macOS/Linux. Windows users should use WSL or adjust paths accordingly.*
