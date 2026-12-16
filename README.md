# CaseQuill (Working Title)

Mobile-first clinical documentation, learning, and presentation workspace for medical students, interns, and doctors.

> **Current Stage:** Phase 1 Monorepo Foundation + Local Synthetic-Data First Vertical Slice Prototype.  
> **AI Status:** Disabled (`Gate 0`). All workflows run locally and deterministically.  
> **Data Policy:** Synthetic data only. Do not enter real patient identifiers, names, phone numbers, hospital IDs, or ABHA numbers.

## Workspace Layout

- `apps/app` — React + Vite offline-first private PWA (mounted on root dev server at port `3000`).
- `apps/site` — Next.js App Router public website foundation (zero access to private case data).
- `apps/mobile` — Deferred Capacitor wrapper (documentation & entry criteria only).
- `packages/config` — Design tokens and locked V1 feature flags.
- `packages/schemas` — Strict Zod schemas for fact states, templates, cases, sync operations, API errors, and future gated AI drafts.
- `packages/domain` — Pure deterministic rules (9 fact states, exact 6 save-state labels, completeness engine, local De-ID pattern scanner, WFC rule).
- `packages/templates` — Versioned JSON templates (`Draft template — clinical review pending`) and immutable synthetic sample fixtures (`SYNTHETIC — NOT A REAL PATIENT`).
- `packages/composer` — Deterministic Case Sheet, source-only ISBAR, 30-second Viva Cue Card, presentation slides, plain text, and WhatsApp copy formatters.
- `packages/ui` — Accessible React primitives (`SaveStateIndicator`, `FactStateSelector`, `DeIdConfirmModal`).
- `packages/i18n` — Typed English translation resources (`en/common.json`) + Hindi locale scaffold (`hi/common.json`).
- `supabase/` — Initial 10-core-table migration (`0001_initial_core_schema.sql`), synthetic seed, and local config (not applied remotely).
- `docs/` — Architecture, clinical authoring, security threat model, legal review register, and AI governance.
- `tests/` — Unit, IndexedDB persistence, and verification suites.

## Local Commands

```bash
npm run dev       # Starts the live CaseQuill PWA preview on port 3000
npm run lint      # Strict TypeScript typecheck across workspace
npm run test      # Runs Vitest unit + IndexedDB persistence tests
npm run build     # Production Vite bundle build
```
