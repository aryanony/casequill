# System Architecture

## Monorepo Split & Boundaries
- **`apps/app` (React + Vite PWA):** Private offline-first workspace (`noindex, nofollow`). Uses Dexie/IndexedDB for local drafts, local revisions, and cached template snapshots, plus an optional PKCE Supabase Auth client (`apps/app/src/lib/supabase-client.ts`) gated by `D-02` and a multi-device sync engine (`apps/app/src/lib/sync-engine.ts`). Service worker caches static assets only—never authenticated API responses, tokens, or private case content.
- **`apps/api` (Node.js + Express `/api/v1` Contract Service — see `adr-001-apps-api-contract-layer.md`):** Thin versioned HTTP boundary providing fail-closed Supabase JWT verification (`apps/api/src/supabase-adapter.ts`), RLS-preserving user database clients, strict Zod validation, optimistic concurrency conflict preservation, idempotent sync batches, deterministic composition, operational health probes (`/healthz`, `/readyz`, `/api/v1/status`), maintenance mode guard, and zero-payload structured logging.
- **`apps/site` (Next.js App Router):** Public SEO and educational foundation (`casequill.in`). Renders shared versioned template previews from `@casequill/templates` with zero access to private case tables or user sessions.
- **`apps/mobile`:** Deferred Capacitor wrapper pending validated PWA usage and security review.
- **`packages/*`:** Acyclic shared TypeScript packages (`config` → `schemas` / `i18n` → `domain` → `templates` → `composer` → `ui`).

## Core Data Flow (Zero AI — Gate 0)
1. User opens the immutable synthetic sample (`SYNTHETIC — NOT A REAL PATIENT`) or creates a local copy / new case with a random non-identifying `case_ref`.
2. Sectioned forms render from `@casequill/templates` with explicit 9-state fact controls (`present`, `negative`, `not_entered`, `not_asked`, `not_examined`, `not_available`, `not_applicable`, `needs_review`, `conflicting`). Blank fields stay `not_entered` and never default to `negative` or `normal`.
3. Every edit persists locally via Dexie/IndexedDB and updates the live indicator to `Saved on this phone`.
4. When staging/cloud sync is configured and authenticated, `sync-engine.ts` pushes queued idempotent operations to `/api/v1/sync/operations` and transitions to `Synced` only after genuine server HTTP acknowledgement (or `Conflict saved as a copy` on version mismatch).
5. `@casequill/domain` evaluates neutral completeness gaps; `@casequill/composer` generates deterministic Case Sheet, source-only ISBAR (`Not entered` for blank A/R), Presentation slides (3/7/15m timer), 30-second Viva Cue Card, plain text, and WhatsApp copy.
6. Copy actions require explicit De-Identification confirmation plus local identifier pattern warnings; Print uses clean `@media print` CSS hiding UI chrome.
