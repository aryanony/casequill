# CaseQuill — Stage 21 Ultra-Performance & Premium UX Verification Report

**Date:** 2026-12-19  
**Scope:** Startup & route bundle splitting, runtime rendering speed, IndexedDB atomicity & debounced autosave, network caching & service-worker strategy, unified motion & reduced-motion system, haptic capability gating, and live Desktop/Mobile verification.  
**Safety & Compliance Preserved:** Gate 0 Zero-AI (`@google/genai` absent from `package.json` and `dist/`), 9-state clinical honesty (no silent auto-normalizing of empty fields), de-identification warnings, and SW privacy exclusions (`/api/`, `/auth/`, `Authorization`, `Cookie`, `no-store`, `private`).

---

## 1. Baseline Audit & Root Causes Resolved

| Area | Issue Found | Root Cause | User Impact | Fix Implemented | Verification |
| --- | --- | --- | --- | --- | --- |
| **Bundle & Startup** | Monolithic entry chunk (`1,440.33 kB` raw) & unused `@google/genai` dependency | Eager imports of `AdminApp`, `PublicSiteApp`, `AccountPrivacyView`, `CaseWorkspace`, `vendor-supabase`, and `@google/genai` | Slow initial JS parse/eval and wasted mobile bandwidth | Removed `@google/genai`; lazy-loaded routes/surfaces/modals; split `pkg-templates`, `vendor-supabase`, `vendor-react`, `vendor-data`, `vendor-icons`; added idle/connection-aware prefetch (`shouldAllowIdlePrefetch`) | `PASS` — Entry JS dropped to `157.73 kB` raw / `41.53 kB` gz (`-89.0%`); `loadedSupabaseChunk: false` on startup |
| **Render-Blocking Assets** | Blocking Google Fonts & `2.6 MB` oversized growth hero images | Synchronous `<link rel="stylesheet">` and uncompressed PNG/JPG assets | Delayed First Contentful Paint & high data usage | Non-render-blocking font preload (`rel="preload" as="style"` + `<noscript>`); compressed 3 growth images to `225 KB` total WebP + JPG `<picture>` fallbacks (`1024x571`, `loading="lazy"`, `decoding="async"`) | `PASS` — Verified in unit budget test & production build |
| **Dev StrictMode Hydration** | App could hang on `"Opening your CaseQuill study desk…"` in React StrictMode dev double-mount | `hasHydratedClinicalRef.current = true` was set synchronously *before* `await Promise.all(...)` | First-time load stalled in dev StrictMode | Moved flag assignment inside active async post-await branch in `apps/app/src/App.tsx` | `PASS` — Verified in live Playwright Desktop & Mobile runs |
| **List & Search Rendering** | Unnecessary card re-renders and per-card completeness recomputation while typing | Inline card JSX and uncached `evaluateCompleteness` calls during filter typing | Input jitter on larger case libraries | Added `useDeferredValue`, memoized `completenessByCaseId` Map, `React.memo` `CaseListCard`, `useCallback` handlers, and `.cq-list-item-virtual` (`content-visibility: auto`) | `PASS` — Compiled, linted, and live-verified |
| **Debounced Draft Flushing & IndexedDB Race** | Rapid typing + immediate tab switch lost typed case title (`bodyHasFlushedTitle: false`, `casesListHasTitle: false`) | `updateCaseMeta`, `updateCaseFact`, `convertQuickNoteToLongCase`, and `deleteLocalCase` performed `database.cases.get(caseId)` *outside* `database.transaction('rw', ...)`; concurrent `handleUpdateTitle` + `handleMarkOpenedCaseSheet` clobbered each other | Silent data loss when typing a title and immediately opening Case Sheet | Moved `database.cases.get(caseId)` *inside* `database.transaction('rw', ...)` across all 4 write functions; guarded React `localCases` state merges with `localRevision` check (`upsertLatestCaseRecord`) | `PASS` — Regression test added (`dexie-persistence.test.ts`) + live Playwright confirmed `sheetHasTitle: true`, `casesListHasTitle: true`, `persistedAfterReload: true` |
| **Dexie Index Scan & Sync Overhead** | Full record hydration for `getExistingCaseRefs`; duplicate concurrent sync cycles; stale SW `controllerchange` listener | `toArray()` instead of index key scan; no in-flight deduplication; closure dependency on `applyingUpdate` | Extra memory/CPU and redundant network work | Switched to `orderBy('caseRef').keys()`, added `NetworkResponseCache` (`dedupeInFlight`, TTL, prefix invalidation), `activeSyncCycles` deduplication + `skipWhenHidden`, `applyingUpdateRef`, and Cache-First/SWR SW routing | `PASS` — Covered by unit tests & build check |
| **Motion & Haptics** | No unified user reduced-motion override for animations & haptic dispatch | OS media query only, not exposed in Account settings | Users needing calmer UI had no in-app override | Added `CASEQUILL_MOTION_TOKENS`, `MotionPreferenceMode` (`system` / `reduce` / `no-preference`), `applyMotionPreferenceToDocument` (`cq-reduced-motion` / `cq-motion-force-standard`), and wired `SelectDropdown` in Account & Privacy | `PASS` — Unit test + live toggle verified (`hasReducedAfterToggle: true`, `hasReducedAfterReset: false`) |

---

## 2. Before vs After Bundle Size & Startup Metrics

### Minified Production Bundle (`npx vite build --bypass-lock`)

| Asset / Chunk | Before | After (Raw) | After (Gzip) | Change |
| --- | --- | --- | --- | --- |
| **Main Entry (`index-*.js`)** | `1,440.33 kB` raw | **`157.73 kB`** | **`41.53 kB`** | **`-89.0%` raw** |
| `vendor-react` | Bundled in entry | `394.88 kB` | `119.05 kB` | Split cacheable vendor chunk |
| `AdminApp` (lazy) | Bundled / eager | `322.10 kB` | `56.91 kB` | Deferred until admin route |
| `vendor-supabase` (lazy) | Loaded early | `214.29 kB` | `55.20 kB` | **Not loaded on startup** |
| `PublicSiteApp` (lazy) | Bundled / eager | `142.20 kB` | `27.41 kB` | Deferred until public site |
| `pkg-templates` (split) | Mixed chunk | `136.94 kB` | `34.57 kB` | Dedicated cacheable chunk |
| `AccountPrivacyView` (lazy) | Bundled / eager | `109.44 kB` | `22.30 kB` | Deferred until Account tab |
| `vendor-data` | Mixed chunk | `95.38 kB` | `30.22 kB` | Split cacheable chunk |
| `vendor-icons` | Mixed chunk | `50.65 kB` | `16.88 kB` | Split cacheable chunk |
| `CaseWorkspace` (lazy) | Bundled / eager | `48.92 kB` | `10.75 kB` | Deferred until case opened |
| `seo-engine` | Mixed chunk | `48.40 kB` | `12.77 kB` | Split chunk |
| **Total JS (all lazy chunks combined)** | Monolithic | `2,283.74 kB` | `571.27 kB` | Split across on-demand routes |
| **CSS (`index-*.css`)** | — | `138.39 kB` | `21.91 kB` | Includes motion & virtualization CSS |
| **3 Growth Hero Images** | `~2.6 MB` | **`225 KB` total WebP** (`33 / 65 / 127 KB`) | — | **`~-91%`** |
| `dist/assets/aistudio/` pruned | Present | `false` (`HAS_DIST_AISTUDIO=false`) | — | Removed from prod output |
| `@google/genai` in `dist/` | Present in `pkg` | `false` (`HAS_GOOGLE_GENAI_IN_DIST=false`) | — | Gate 0 Zero-AI clean |

### Live Dev-Server Browser Measurements (`playwright-cli` on `http://localhost:3000/?nosplash=1`)

> Note: Live measurements below come from the Vite dev server (unminified ESM modules + dev React), not a throttled Lighthouse production server run. Dev-server FCP varies with cold Vite pre-transform warmup.

| Run | Viewport | FCP (`ms`) | DOMContentLoaded (`ms`) | domComplete (`ms`) | Resources | Supabase Chunk Loaded? | JS Heap (`MB`) | Horiz. Overflow | Console Errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Baseline (pre-Stage 21)** | `1440x900` | `2420` | — | `1413` | `108` | Yes | — | `false` | — |
| **After (Run 1, pre-StrictMode fix)** | `1440x900` | `1692` | `813` | `818` | `67` | **`false`** | `35.57` | `false` | `0` |
| **After (Run 2, post-StrictMode fix)** | `1440x900` | `2276` | `1452` | `1455` | `75` | **`false`** | `40.15` | `false` | `0` |
| **After (Run 3, post-Dexie atomic tx fix)** | `1440x900` | `2092` | `1103` | `1109` | `75` | **`false`** | `40.15` | `false` | `0` |
| **After Mobile (Run 3)** | `390x844` | — | — | — | — | — | — | `false` (`390/390`) | `0` |

---

## 3. Reduced-Motion & Haptic Capability Matrix

| Setting / Platform Signal | Effective Reduced Motion | Hardware Vibration (`navigator.vibrate`) | Visual / Audio Fallback Behavior | Verified By |
| --- | --- | --- | --- | --- |
| `mode = 'system'`, OS `prefers-reduced-motion: reduce` | `true` | Suppressed (`reason: 'reduced_motion'`) | Instant transitions (`0ms` fallback), calm feedback | Unit test (`stage21-performance-motion-haptics.test.ts`) |
| `mode = 'system'`, OS `no-preference` | `false` | Allowed if API exists & cooldown passes | Standard microanimations (`100–220ms`) | Unit test |
| `mode = 'reduce'`, OS `no-preference` | `true` | Suppressed (`reason: 'reduced_motion'`) | `html.cq-reduced-motion` applied immediately | Unit test + live Account toggle |
| `mode = 'no-preference'`, OS `reduce` | `false` | Allowed if API exists & user enabled haptics | `html.cq-motion-force-standard` overrides OS media query | Unit test |
| iOS Safari (`hasVibrateApi: false`) | Per preference | Not supported (`supportsHardwareVibration: false`) | Graceful non-vibration fallback, zero errors | Unit test signal check (`BLOCKED` on real device) |
| Android Chrome (`hasVibrateApi: true`) | Per preference | Supported (rate-limited & cooldown-guarded) | Vibrate only on valid gesture/event | Unit test signal check (`BLOCKED` on real device) |

---

## 4. Performance Budget Checks

- **`@google/genai` absent** from `package.json` and `dist/`: `PASS`
- **Non-render-blocking Google Fonts** (`rel="preload"` + `as="style"` + `<noscript>`): `PASS`
- **3 growth hero images total WebP < `300 KB`** (`225 KB` actual): `PASS`
- **Service Worker versioned & privacy-safe** (`casequill-static-v3`, excludes `/api/`, `/auth/`, `/assets/aistudio/`): `PASS`
- **Motion tokens within native-feel caps** (`instant <= 120ms`, `fast <= 180ms`, `standard <= 220ms`, `reducedMotionFallbackMs === 0`): `PASS`
- **Entry JS budget** (`157.73 kB` raw / `41.53 kB` gz; down `-89.0%` from `1,440.33 kB`): `PASS`

---

## 5. Unresolved Risks & Minor Polish Notes

1. **Mobile Header Density (`390x844`)**: In `stage21-mobile-cases.png`, the `"Local"` status label sits close to the right edge beside the Bell, Search, Keyboard, and Install buttons (no overflow: `scrollWidth === 390`, `hasOverflowX: false`, but visually snug). A future mobile polish pass could move `"Local"` or hide the Keyboard icon on viewports `< 480px`.
2. **Desktop Shortcut Tip on Touch Viewports**: The tip banner (`"Right-click any case card… or press ?"`) displays on narrow mobile widths where right-click/keyboard shortcuts are less relevant.
3. **Production Lighthouse Run**: Metrics above are measured on the local Vite dev server + minified Vite bundle analysis. A formal Lighthouse CI run against a served production `dist/` build over simulated 4G throttling has not been executed yet.

---

## 6. Honest Verification Ledger

| Check | Status | Exact Evidence |
| --- | --- | --- |
| Full Vitest suite (unit + integration + load + Stage 21) | `PASS` | `30/30` files, `176/176` tests passed (includes new concurrent `updateCaseMeta` + `updateCaseFact` race regression test) |
| Node config unit tests (`packages/config/src/*.test.ts`) | `PASS` | `11/11` passed |
| Applet compilation (`compile_applet`) | `PASS` | Build succeeded |
| TypeScript lint (`lint_applet` / `tsc --noEmit`) | `PASS` | 0 errors |
| Production minified bundle measurement (`npx vite build --bypass-lock`) | `PASS` | `index-CIon5s9j.js` `157.73 kB` raw / `41.53 kB` gz; `HAS_DIST_AISTUDIO=false`; `HAS_GOOGLE_GENAI_IN_DIST=false` |
| Live Desktop `1440x900` startup & zero console errors | `PASS` | `loadedSupabaseChunk: false`, `resourceCount: 75`, `consoleErrorCount: 0`, `hasOverflowX: false` |
| Live rapid title typing + immediate Case Sheet tab switch flush | `PASS` | `sheetHeading: "Dyspnoea Stage21 Flush Check"`, `sheetHasTitle: true`, `casesListHasTitle: true`, `persistedAfterReload: true` |
| Live offline SPA navigation (`Today` view while offline) | `PASS` | `offlineTodayOk: true` |
| Live Account motion preference override toggle | `PASS` | Verified `hasReducedAfterToggle: true`, `hasReducedAfterReset: false` |
| Live Mobile `390x844` layout & overflow check | `PASS` | `width: 390`, `scrollWidth: 390`, `hasOverflowX: false`, visually inspected `.playwright-cli/stage21-mobile-cases.png` |
| Physical Android hardware vibration motor | `BLOCKED` | Headless container environment has no physical vibration motor |
| Physical iOS Safari standalone PWA & haptic fallback feel | `BLOCKED` | No physical iOS device available in this environment |
| Throttled production-server Lighthouse score (LCP / INP / CLS) | `NOT TESTED` | Local checks ran against Vite dev server (`http://localhost:3000`); production bundle sizes were measured directly from `dist/` |
