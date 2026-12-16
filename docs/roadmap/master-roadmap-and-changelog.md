# CaseQuill Master Dependency-Gated Roadmap & Traceable Changelog

## 1. Master Roadmap (`NOW / NEXT / LATER`) Across 7 Tracks

| Track | NOW (Built & Locally Verified) | NEXT (Staging, Clinical & Legal Gates) | LATER (`FUTURE` — Not Live) |
| :--- | :--- | :--- | :--- |
| **1. Clinical Workspace** | 9 Fact States, Long/Short/Quick Draft v1, Readiness, Case Sheet, ISBAR, Viva, A4 Print | Independent Indian clinical faculty review & sign-off (`D-03`) | PG specialties (Surgery, OBG, Paediatrics, Ortho) |
| **2. Offline & Sync** | Dexie IndexedDB, JSON backup, `/api/v1` sync router, HTTP 409 conflict copies | Live Supabase Mumbai (`ap-south-1`) staging sync & PITR backup drill | Selective background sync for supported browsers |
| **3. Security & Auth** | De-ID modal, static-only SW v3, 13 Auth state screens, RLS migrations `0001` & `0002` | Live Google OAuth + Magic Link staging setup (`D-11`), live `pgTAP` RLS test | Institutional SSO / college pilot controls |
| **4. Cross-Device PWA** | `320`–`1920px` responsive shell, iOS 5-step modal, `manifest.webmanifest` | Physical iPhone Safari & Android Chrome ward UAT + VoiceOver/TalkBack QA | Native mobile app evaluation (`apps/mobile`) |
| **5. Public Site & `/docs`** | 35-route sitemap, Draft Legal Suite, Visual Knowledge Hub (`/docs`), 7 SVG diagrams | Qualified Indian legal sign-off (`D-02`, `D-06`), domain/brand clearance (`D-01`) | Multi-language Indian medical learner guides |
| **6. Admin Control Plane** | Isolated `apps/admin` + `/api/v1/admin/*` RBAC/MFA/Gate-0 lock | Founder/Security approval (`D-13`) & isolated `admin.casequill.in` deployment | Automated compliance export & status webhooks |
| **7. AI Governance** | **Gate 0 Active (Zero AI)** — deterministic-only outputs verified | Zero AI planned for Beta launch | Governed AI wording polish ONLY after Gate 1+ legal & clinical evaluation |

## 2. Verified Product Changelog

- **Stage 10 (2026-12-16) — Complete Product Experience, Public Website, Visual Knowledge Hub & System States:**
  - Single-source `PRODUCT_ROUTE_REGISTRY` (`packages/config/src/route-registry.ts`) syncing 35 public URLs to `apps/site/public/sitemap.xml` and enforcing `noindex` on private/admin/system surfaces.
  - Multi-page visual Public Website + Draft Trust/Legal Policy Suite (`apps/site/src/PublicSiteApp.tsx`), 7 original accessible SVG diagrams (`VisualDiagrams.tsx`), and 3-layer Visual Knowledge Hub (`KnowledgeHubApp.tsx`).
  - Complete 12 HTTP global error screens (`SystemStatesLibrary.tsx`), genuine client & `/api/*` 404 handling, 13 interactive Auth/Recovery states (`AuthStatesView.tsx`), and De-ID-guarded general feedback intake (`LearnView.tsx`).
- **Stage 9 (2026-12-16) — Cross-Device Responsive Workspace, iOS/Android PWA & Separate Admin Control Centre:**
  - Verified `0px` overflow across 11 viewports (`320`–`1920px`), `PwaInstallGuideModal`, static-only `sw.js` v3, isolated `apps/admin`, `/api/v1/admin/*`, and additive migration `0002`.
- **Stage 8 (2026-12-16) — Staging Sync Contract, Concurrency Benchmarks & RLS Prep:**
  - `/api/v1` router, Supabase RLS adapter, conflict-copy preservation, 50-user concurrency benchmark.
- **Stages 1–7 — First Vertical Slice & Deterministic Clinical Core:**
  - Monorepo foundation (`D-08`), 9 explicit fact states, Medicine Draft v1 templates, synthetic samples (`CQ-SYN1-M`, `CQ-SYN2-S`), De-ID export gate, and A4 Print/Viva modes.
