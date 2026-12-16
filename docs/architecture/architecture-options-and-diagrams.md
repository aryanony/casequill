# CaseQuill Architecture Options, Trade-Off Matrices & System Diagrams

## 1. Architecture Comparison Matrices

### A. Multi-Surface Workspace Architecture
| Option | Isolation | Shared Domain Reuse | SEO Control | Verdict |
| :--- | :---: | :---: | :---: | :--- |
| Single monolithic SPA for Site + App + Admin | Poor | High | Poor (`noindex` leaks) | Rejected |
| Separate polyrepo per surface | High | Low (drift risk) | High | Rejected |
| **pnpm-style Monorepo with Dedicated Surfaces (`site`, `app`, `admin`, `api`, `packages/*`)** | **High** | **High** | **Strict (`site`/`docs` indexable; `app`/`admin` `noindex`)** | **Selected (ADR-002)** |

### B. Persistence & Offline Synchronization
| Option | Ward Offline Resilience | Multi-Device Safety | Cost | Verdict |
| :--- | :---: | :---: | :---: | :--- |
| Cloud-only REST (no local DB) | Fails in lifts/wards | High | Medium | Rejected |
| LocalStorage JSON blobs | Fragile quota/corruption | None | Free | Rejected |
| **Hybrid Local-First (Dexie IndexedDB + Idempotent `/api/v1` + Postgres RLS + 409 Conflict Copy)** | **Instant offline** | **Zero silent overwrite** | **Low** | **Selected** |

### C. Delivery Channel (MVP)
| Option | Store Gatekeeping | iOS/Android Reach | Maintenance | Verdict |
| :--- | :---: | :---: | :---: | :--- |
| Native iOS + Android immediately | High delay | High | 2x–3x cost | Deferred (`apps/mobile`) |
| **Responsive Offline-First PWA (with dedicated iOS Safari 5-step install UX)** | **Zero** | **Immediate** | **Single codebase** | **Selected** |

## 2. Core System & Security Diagrams (Mermaid)

### System Context & Trust Boundaries
```mermaid
flowchart LR
  Public["Public Visitor / Search Engine"] --> Site["Public Website & /docs (Indexable)"]
  Learner["MBBS Student / Intern"] --> PWA["Private Clinical PWA (noindex · Dexie Offline)"]
  PWA -->|"HTTPS + Bearer + Idempotency Key"| API["/api/v1 Express Router"]
  API -->|"RLS: auth.uid() = owner_id"| DB["Supabase PostgreSQL (Staging Pending)"]
  AdminUser["Admin Operator (RBAC + MFA)"] --> AdminUI["Separate Admin Control Plane (noindex)"]
  AdminUI -->|"Operational Metadata Only"| AdminAPI["/api/v1/admin/* (Zero Private Case Routes)"]
```

### Offline Sync & HTTP 409 Conflict Preservation
```mermaid
sequenceDiagram
  participant Ward as Ward Device (Dexie)
  participant Outbox as Sync Queue (UUID Key)
  participant API as /api/v1/sync
  participant PG as Postgres (RLS)

  Ward->>Outbox: Save edit locally (instant)
  Outbox->>API: Push mutation + baseVersion + idempotencyKey
  API->>PG: Verify owner_id & version
  alt Version Matches
    PG-->>API: Commit v+1
    API-->>Ward: 200 OK (Synced)
  else Version Mismatch
    PG-->>API: Reject overwrite
    API-->>Ward: 409 Conflict + Server Snapshot
    Ward->>Ward: Preserve both versions as Conflict Copy
  end
```

### Monorepo Package Dependency Graph
```mermaid
flowchart TB
  schemas["@casequill/schemas (Zod)"]
  config["@casequill/config (Tokens + Route Registry)"]
  domain["@casequill/domain (9 Fact States + Readiness + De-ID)"]
  templates["@casequill/templates (Draft v1 + Synthetic Cases)"]
  composer["@casequill/composer (Case Sheet + ISBAR + Viva)"]
  ui["@casequill/ui (DeIdConfirmModal + Primitives)"]

  domain --> schemas
  templates --> schemas
  composer --> schemas
  composer --> domain
  ui --> domain
  site["apps/site (Public + /docs)"] --> config
  site --> templates
  site --> composer
  app["apps/app (Clinical PWA)"] --> config
  app --> domain
  app --> templates
  app --> composer
  app --> ui
  admin["apps/admin (Control Plane)"] --> config
```
