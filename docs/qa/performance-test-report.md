# Performance & Bundle Test Report (`docs/qa/performance-test-report.md`)

**Measured Build:** `vite build` (Vite v8.4.4, production bundle) served locally via `vite preview --port 4173` and measured in headless Chromium.

## Production Bundle Split (`dist/assets/*` — Post-`DEF-005` Remediation)

| Asset Chunk | Raw Size | Gzip Size | Notes |
|---|---|---|---|
| `dist/index.html` | `2.39 kB` | `0.96 kB` | Entry HTML shell |
| `index-*.css` | `41.41 kB` | `8.63 kB` | Tailwind CSS v4 + `@media print` rules |
| `rolldown-runtime-*.js` | `0.59 kB` | `0.35 kB` | ESM chunk runtime |
| `vendor-icons-*.js` | `32.28 kB` | `11.56 kB` | `lucide-react` icons |
| `vendor-data-*.js` | `188.41 kB` | `56.44 kB` | `dexie` + `zod` |
| `index-*.js` | `222.18 kB` | `40.65 kB` | CaseQuill app + templates + domain + composer + UI |
| `vendor-react-*.js` | `404.35 kB` | `123.00 kB` | `react` + `react-dom` |
| **Total Build Output** | **~891 kB** | **~241.6 kB** | Zero Vite chunk-size warnings (down from single 813 kB bundle) |

## Real Browser Load & Local Persistence Metrics

| Metric | Measured Value | Status |
|---|---|---|
| Production build time (`vite build`) | `689 ms` | `PASS` |
| `DOMContentLoaded` (`vite preview`) | `286 ms` | `PASS` |
| `loadEventEnd` (`vite preview`) | `286 ms` | `PASS` |
| First Contentful Paint (`FCP`) | `576 ms` | `PASS` |
| Initial Network Resources / Transfer | `7` resources / `237 KB` | `PASS` |
| IndexedDB 50-case burst create + sync queue (`INT-006`) | `< 5000 ms` (completed in `295 ms` total suite runtime) | `PASS` |
| 50-user remote API concurrency / load test | No remote staging server deployed | `BLOCKED` |
| Throttled real 3G mobile hardware Lighthouse field run | Physical Android/iOS devices unavailable | `BLOCKED` |
