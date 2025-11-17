# Enopax Web - Concept Documentation

**Version:** 2.0 (Production-Ready Architecture)
**Last Updated:** 2025-11-09

---

## Overview

This folder contains comprehensive concept documentation for Enopax Web v2.0, detailing the transition from a demo frontend-only application to a production-ready, self-hosted platform.

---

## Documents

### 1. **[Platform Concept](./platform.md)** 📐
**Core platform architecture and design philosophy**

- Evolution from demo to production
- File-based persistence model
- Multi-tenant architecture
- Hierarchical organisation (Tenant → Organisation → Project → Resource)
- Audit logging strategy
- Data structures and file system layout

**Read this first** to understand the overall platform vision.

---

### 2. **[Authentication Strategy](./auth.md)** 🔐
**Authentication and identity management**

- OIDC-based authentication architecture
- Evaluation of auth solutions (Authelia, Dex, Keycloak, etc.)
- **Recommended: Authelia** with file-based storage
- Passkey/WebAuthn support
- User and tenant management
- JWT token flows
- Security considerations

**Key decision:** Authelia v4.39+ for OIDC + passkey support with YAML user storage.

---

### 3. **[Technology Stack](./tech_stack.md)** 🛠️
**Complete technical stack and dependencies**

**Frontend:**
- Vue 3.5 + TypeScript + Pinia
- Vite 7.1 build tool
- Tailwind CSS 4.1
- oidc-client-ts for authentication

**Backend:**
- Node.js 20 LTS + TypeScript
- Fastify 5.x (high-performance API framework)
- File-based storage (JSON files)
- Pino logging
- JWT validation with jose

**Infrastructure:**
- Authelia (auth provider)
- Caddy (web server, automatic HTTPS)
- systemd (process management)
- Hetzner Cloud (VPS hosting)

**Development:**
- Vitest (unit tests)
- Playwright (E2E tests)
- ESLint + Prettier (code quality)

---

### 4. **[Deployment Strategy](./deployment.md)** 🚀
**CI/CD and production deployment**

- Tag-triggered deployment via GitHub Actions
- SSH + Git pull workflow
- Zero-downtime service restarts
- Automated backups
- Rollback procedures
- Health monitoring
- systemd service configuration
- Caddy reverse proxy setup

**Deployment flow:** Push tag → GitHub Actions → SSH to server → Git pull → Build → Restart services

---

## Quick Reference

### Key Architectural Decisions

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| **Data Storage** | JSON files | Simple, no DB, version-controllable, easy backup |
| **Auth Provider** | Dex (custom YAML storage) | OIDC compliant, YAML file-based, gRPC API, already implemented |
| **Backend Framework** | Fastify | Fast, TypeScript-first, schema validation |
| **Frontend Framework** | Vue 3 | Already in use, mature, TypeScript support |
| **Web Server** | Caddy | Automatic HTTPS, simple config, security headers |
| **Deployment** | Git pull via SSH | Simple, reliable, tag-triggered |
| **Testing** | Vitest + Playwright | Fast, TypeScript support, comprehensive |

---

## File System Structure

```
/opt/enopax/
├── web/                          # Application code (Git repo)
│   ├── frontend/                 # Vue 3 SPA
│   ├── backend/                  # Node.js API
│   ├── .env                      # Environment config
│   └── concepts/                 # This folder
├── dex/                          # Auth provider (custom build)
│   ├── bin/dex                   # Custom Dex binary
│   ├── config.yaml               # OIDC config
│   └── data/                     # YAML file storage
│       ├── passwords/            # User accounts
│       ├── clients/              # OAuth2 clients
│       └── keys/                 # Signing keys
├── data/                         # Application data
│   ├── tenants/                  # Multi-tenant data
│   │   ├── acme_corp/
│   │   │   ├── tenant.json
│   │   │   ├── organisations.json
│   │   │   ├── projects.json
│   │   │   ├── resources.json
│   │   │   └── audit_logs.json
│   │   └── example_org/
│   │       └── ...
│   ├── users/
│   │   └── users.json            # User metadata
│   └── system/
│       └── audit.log             # System logs
└── backups/                      # Automated backups
    └── 20251109_030000/
```

---

## Migration from v1.0 to v2.0

### Major Changes

**v1.0 (Demo):**
- Frontend-only SPA
- localStorage persistence
- No authentication
- No audit logging
- Single-user, browser-only

**v2.0 (Production):**
- Full-stack (frontend + backend)
- File-based persistence
- OIDC authentication with passkeys
- Comprehensive audit logging
- Multi-tenant, self-hosted

### Breaking Changes
1. **localStorage → File system** (requires data migration)
2. **No auth → OIDC auth** (all routes protected)
3. **Client-side CRUD → Backend API** (frontend becomes thin client)

---

## Implementation Roadmap

### Phase 1: MVP Backend (2-3 weeks)
- [ ] Setup Fastify backend with TypeScript
- [ ] Implement file-based storage layer
- [ ] Create API routes (organisations, projects, resources)
- [ ] Add JWT validation middleware
- [ ] Implement tenant isolation

### Phase 2: Authentication (1-2 weeks)
- [ ] Build custom Dex with YAML storage (use `Platform/idp/scripts/build-dex.sh`)
- [ ] Deploy Dex to production server
- [ ] Configure OIDC client for Enopax Web
- [ ] Integrate oidc-client-ts in frontend
- [ ] Test email + password flow
- [ ] Test user management via gRPC API

### Phase 3: Audit Logging (1 week)
- [ ] Implement system audit logger
- [ ] Implement tenant audit logger
- [ ] Add audit log viewer UI
- [ ] Configure log retention policies

### Phase 4: Testing & Deployment (1-2 weeks)
- [ ] Write unit tests (Vitest)
- [ ] Write E2E tests (Playwright)
- [ ] Setup GitHub Actions workflow
- [ ] Deploy to staging environment
- [ ] Production deployment

**Total Estimated Time:** 5-8 weeks for full production readiness

---

## Next Steps

1. **Review these concept documents** with the team
2. **Validate architectural decisions** (especially auth provider choice)
3. **Create detailed implementation plan** for Phase 1
4. **Setup development environment** (local Authelia, backend skeleton)
5. **Begin backend API development**

---

## Related Documentation

- **User Documentation:** `/docs/` (end-user guides)
- **Architecture Details:** `/docs/architecture.md` (legacy, will be updated)
- **API Documentation:** (to be created in `/docs/api/`)
- **CLAUDE.md:** AI assistant reference for development

---

## Questions & Feedback

If you have questions about these concepts or want to propose changes:

1. Open an issue on GitHub
2. Create a PR with suggested changes to these docs
3. Discuss in team meetings

---

*These concepts represent the foundation for Enopax Web v2.0. They are living documents and should be updated as the architecture evolves.*
