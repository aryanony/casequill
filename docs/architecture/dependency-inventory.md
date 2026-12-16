# CaseQuill — Dependency Inventory (Phase 1 & First Vertical Slice)

- **Audit Date**: `2026-12-15`
- **Runtime**: Node `v22.24.0`
- **Workspace Definition**: `pnpm-workspace.yaml` (`apps/*`, `packages/*`)
- **Container Lockfile**: `bun.lock` (managed by the Google AI Studio container installer; `pnpm-lock.yaml` is generated when running `pnpm install` in external CI/local pnpm environments)
- **Pre-release Policy Check**: All newly installed runtime and test packages (`zod`, `dexie`, `vitest`, `fake-indexeddb`, `axe-core`) are stable releases (zero `alpha`, `beta`, `rc`, or `canary` versions).
- **AI Isolation Check**: `@google/genai` was pre-installed in the AI Studio workspace starter template, is **never imported or invoked** anywhere in CaseQuill, and all AI feature flags remain locked to `false` (Gate 0).

## Installed Packages (Verified from `node_modules/*/package.json`)

| Package | Declared Range | Installed Exact Version | Role |
| :--- | :--- | :--- | :--- |
| `react` | `^19.0.1` | `19.3.1` | Private PWA UI runtime |
| `react-dom` | `^19.0.1` | `19.3.1` | Browser DOM renderer |
| `lucide-react` | `^0.546.0` | `0.546.0` | Crisp clinical iconography |
| `dexie` | `^4.4.7` | `4.4.7` | Local-first IndexedDB persistence (`cases`, `localRevisions`, `templateSnapshots`) |
| `zod` | `^4.6.7` | `4.6.7` | Strict runtime schema validation for templates, clinical facts, and local case records |
| `vite` | `^8.3.0` | `8.4.4` | Fast SPA bundler & port 3000 dev preview |
| `@vitejs/plugin-react` | `^6.1.1` | `6.3.1` | React JSX transform |
| `tailwindcss` | `^4.3.3` | `4.3.5` | Design-system utility styling |
| `@tailwindcss/vite` | `^4.3.3` | `4.3.5` | Tailwind v4 Vite integration |
| `typescript` | `^7.0.2` | `7.0.2` | Strict static type checking (`tsc --noEmit`) |
| `vitest` | `^5.1.2` | `5.1.2` | Unit and integration test runner |
| `fake-indexeddb` | `^6.2.9` | `6.2.9` | Deterministic IndexedDB test harness for Dexie |
| `axe-core` | `^4.14.1` | `4.14.1` | Automated WCAG 2.2 AA accessibility auditing |
| `express` | `^4.21.2` | `4.22.3` | Starter container dependency (unused in local-only Phase 1 slice) |
| `dotenv` | `^17.2.3` | `17.4.2` | Starter container dependency |
| `@google/genai` | `^2.4.0` | `2.32.0` | Starter container dependency — **strictly unused (AI Gate 0 disabled)** |
| `@types/node` | `^22.14.0` | `22.20.8` | Node TypeScript definitions |
| `@types/react` | `^19.3.0` | `19.3.4` | React TypeScript definitions |
| `@types/react-dom` | `^19.3.0` | `19.3.0` | React DOM TypeScript definitions |
| `@types/express` | `^4.17.21` | `4.17.25` | Express TypeScript definitions |
| `autoprefixer` | `^10.4.21` | `10.7.1` | Starter dev dependency |
| `esbuild` | `^0.25.0` | `0.25.12` | Starter dev dependency |
| `tsx` | `^4.21.0` | `4.23.16` | TypeScript script runner |

## Intentionally Deferred Packages (Phase 2+)

- `@supabase/supabase-js`, `@supabase/ssr`: Deferred until Phase 2 authentication & remote sync approval.
- `next` runtime build in `apps/site`: `apps/site` contains the structural public site foundation and `llms.txt` / `security.txt`; standalone Next.js deployment starts once domain/DNS & legal pages are finalized.
- `vite-plugin-pwa`: Intentionally skipped in favor of a transparent, auditable static-asset-only `public/sw.js` that explicitly bypasses `/api/*` and `Authorization` headers and avoids Vite 8 peer conflicts.
