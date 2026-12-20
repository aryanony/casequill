# CaseQuill Stage 10 — Product Completeness Audit, Master Sitemap & Screen Inventory

## 1. Unified Route Registry & Multi-Surface Inventory

Authoritative registry: `packages/config/src/route-registry.ts` (`PRODUCT_ROUTE_REGISTRY`).

| Surface | Canonical Origin (Provisional) | Route Count | Indexable | In `sitemap.xml` | Status |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `site` (Public Website & Legal) | `https://casequill.in` | 29 | Yes | Yes | Active (Legal Drafts Pending Review) |
| `docs` (Visual Knowledge Hub) | `https://casequill.in/docs` | 6 | Yes | Yes | Active and Verified |
| `app` (Private Clinical PWA) | `https://app.casequill.in` | 6 | **No (`noindex`)** | **No** | Active Locally (Auth/Sync Pending Staging) |
| `admin` (Admin Control Centre) | `https://admin.casequill.in` | 1 | **No (`noindex`)** | **No** | Local Preview (Live RBAC Pending Staging) |
| `system` (HTTP & Recovery States) | `https://app.casequill.in/system/states` | 1 | **No (`noindex`)** | **No** | Active and Verified |

**Total Public Sitemap URLs:** `35` (exact 1-to-1 match with `apps/site/public/sitemap.xml`).

## 2. Complete Screen, Drawer & State Inventory

### Public Website (`apps/site/src/PublicSiteApp.tsx`)
- Core & Audience: `/`, `/product`, `/how-it-works`, `/features`, `/for-students`, `/for-interns`, `/future-audiences` (`FUTURE`)
- Workflows & Templates: `/workflows`, `/templates`, `/templates/medicine-long-case`, `/templates/medicine-short-case`, `/synthetic-demo`
- Support & Transparency: `/install`, `/faq`, `/help`, `/about`, `/changelog`, `/roadmap`, `/status`, `/sitemap`, `/contact`
- Trust & Legal (Draft): `/clinical-safety`, `/privacy`, `/terms`, `/acceptable-use`, `/data-handling`, `/security`, `/accessibility`, `/subprocessors`

### Visual Knowledge Hub (`apps/site/src/KnowledgeHubApp.tsx`)
- 3-Layer visual article viewer (`30s summary + SVG diagram`, `Step-by-step + Do/Don't`, `Expandable reference + troubleshooting`)
- Instant full-text search, 15 knowledge categories, 4 public role paths (`Public Visitor`, `MBBS Student`, `Intern/CRRI`, `PGs & Doctors [FUTURE]`), plain-language glossary, and explicit public/internal boundary notice.

### Private Clinical PWA (`apps/app/src/`)
- Navigation Surfaces: `Today`, `Cases`, `Case Workspace` (Capture, Readiness, Case Sheet, ISBAR, Present/Viva), `Learn` (+ De-ID-guarded General Feedback/Bug/Feature form), `Account & Privacy` (+ 13 Auth/Recovery states showcase)
- Modals & Print: `DeIdConfirmModal`, `PwaInstallGuideModal`, `PrintDocument` (A4 Case Sheet & Cue Card)

### Global System & Error States (`apps/app/src/components/SystemStatesLibrary.tsx`)
- All 12 HTTP global states: `400`, `401`, `403`, `404`, `408`, `409`, `413`, `429`, `500`, `502`, `503`, `Maintenance`
- Application/offline/storage/destructive states + live client-side `404` fallback (`?surface=<unknown>`) + genuine server HTTP `404 RESOURCE_NOT_FOUND` on unknown `/api/*` paths.
