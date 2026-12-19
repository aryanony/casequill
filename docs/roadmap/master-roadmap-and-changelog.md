# CaseQuill Master Dependency-Gated Roadmap & Traceable Changelog

CaseQuill advances strictly by **verified engineering, clinical, security, and legal approval gates** — never arbitrary calendar dates.

---

## 1. Master Roadmap (`NOW / NEXT / LATER`) Across 7 Tracks

| Track | NOW (Built & Locally Verified) | NEXT (Deployment, Clinical & Legal Gates) | LATER (`FUTURE` — Gate 0 Locked) |
| :--- | :--- | :--- | :--- |
| **1. Clinical Workspace** | 9 explicit fact states, **9 published specialties**, **13 templates**, **64 sections**, **151 fields**, Case Sheet, ISBAR, 30s Viva, A4 Print | Independent Indian clinical faculty review & sign-off (`Draft template — clinical review pending`) | Expand remaining **11 planned specialties** & postgraduate templates |
| **2. Offline & Sync Engine** | Dexie IndexedDB local-first core, JSON backup, `/api/v1` sync router, HTTP 409 conflict copies | Connect live Supabase (`ap-south-1`), run migrations `0001`–`0006`, PITR backup & restore drill | Selective background sync for supported browsers |
| **3. Security, Auth & Deployment** | Combined **Vercel (`dist/` + `api/index.ts`)** deployment, fail-closed `401`/`503`, raw-body webhook HMAC, De-ID gate, static-only `sw.js` v3, 13 Auth screens | Configure Google OAuth + custom SMTP in Supabase Auth, live `pgTAP` RLS verification | Institutional SSO & medical-college cohort controls |
| **4. Pricing, Billing & Growth** | Dynamic `/pricing` catalogue, server-enforced plan entitlements, blocked self-service `free → pro` escalation, Razorpay raw-body HMAC webhook, Referral/Affiliate/Ambassador modules | Configure live Razorpay merchant credentials & webhook endpoint; legal sign-off on growth programme terms | College/institutional bulk licensing & seat pools |
| **5. Public Site, Sitemap & `/docs`** | **40-route** `PRODUCT_ROUTE_REGISTRY` synced to `sitemap.xml`, **interactive `/roadmap`**, **interactive `/sitemap`**, Visual Knowledge Hub (`/docs`), 7 accessible SVG diagrams, Draft Trust/Legal suite | Qualified Indian legal sign-off (`Draft v1.0 — Pending Qualified Indian Legal Review`), final domain/brand clearance | Multi-language Indian medical learner guides |
| **6. Admin Control Centre** | Isolated `apps/admin` + `/api/v1/admin/*` RBAC/MFA controls, pricing & growth consoles, database readiness view, AI Management Centre | Founder/security sign-off & production admin access hardening | Automated compliance exports & uptime webhooks |
| **7. AI Governance & BYOK** | **Gate 0 Active (Zero AI)** — modular native-`fetch` Multi-Provider AI Gateway + AES-256-GCM BYOK vault + Admin/User UI wired, disabled by default (`CASEQUILL_AI_ENABLED="false"`) | Remain disabled for clinical MVP / Beta launch | Governed opt-in AI wording polish ONLY after Gate 1+ clinical, privacy & legal approval |

---

## 2. Verified Product Changelog

- **Deployment & Interactive Documentation Release (2026-12-19) — Combined Vercel + Supabase Launch Readiness:**
  - Added root combined `vercel.json` (Vite static `dist/` + Node Serverless `api/index.ts` rewrites, CSP/HSTS/no-store headers, `bun install --frozen-lockfile`).
  - Added `api/index.ts` fail-closed serverless wrapper mounting `createCaseQuillApiApp` (returns `200` on `/healthz`, `503` on `/readyz` until Supabase env is connected, `401` on protected routes).
  - Updated staging split configs (`vercel.app.staging.json`, `vercel.site.staging.json`) from `npm ci` to `bun install --frozen-lockfile`.
  - Built **Interactive Dependency-Gated Roadmap** (`apps/site/src/components/InteractiveRoadmapPage.tsx`) with horizon filters, track completion bars, and expandable milestone cards.
  - Built **Interactive Visual Master Sitemap** (`apps/site/src/components/InteractiveSitemapPage.tsx`) with live search, surface filters, copy-URL actions, and crawler boundary summary.
  - Upgraded `README.md`, created `docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md`, and expanded `docs/README.md` to index all repository documentation.

- **Integration Hardening & Multi-Provider AI Readiness (2026-12-18):**
  - Security hardening: fail-closed `free` default tier, blocked self-service `free → pro` escalation, raw-body HMAC payment webhook verification, production sandbox lock, 20-specialty / 13-template API + sync parity.
  - Added modular native-`fetch` Multi-Provider AI Gateway, AES-256-GCM BYOK credential vault, Admin AI Management Centre (`AdminAiManagementView.tsx`), User BYOK Settings wizard (`AiSettingsView.tsx`), and proposed migration `0006_ai_gateway_byok_proposed.sql` — all locked behind Gate 0 (`CASEQUILL_AI_ENABLED="false"`).
  - Verified with 32/32 Vitest suites (190/190 tests), 11/11 config tests, and desktop/mobile browser checks.

- **Stages 18–21 — Storage Lifecycle, Monetisation, Growth & Ultra-Performance UX:**
  - Added additive migrations `0003` (storage/backups/entitlements), `0004` (pricing/subscriptions/billing), and `0005` (referral/affiliate/ambassador programmes).
  - Expanded public route registry to **40 indexable URLs** including `/pricing`, `/referral`, `/affiliate`, and `/ambassadors`.
  - Delivered lightweight rendering optimizations, microinteractions, haptic feedback matrix, and responsive polish.

- **Stage 10 (2026-12-16) — Complete Product Experience, Public Website, Visual Knowledge Hub & System States:**
  - Single-source `PRODUCT_ROUTE_REGISTRY` (`packages/config/src/route-registry.ts`), multi-page Public Website + Draft Trust/Legal Policy Suite, 7 original accessible SVG diagrams, 3-layer Visual Knowledge Hub (`/docs`), 12 HTTP global error screens, and 13 Auth/Recovery states.

- **Stage 9 (2026-12-16) — Cross-Device Responsive Workspace, iOS/Android PWA & Admin Control Centre:**
  - Verified `0px` overflow across 11 viewports (`320`–`1920px`), `PwaInstallGuideModal`, static-only `sw.js` v3, isolated `apps/admin`, `/api/v1/admin/*`, and migration `0002`.

- **Stages 1–8 — Deterministic Clinical Core, Sync Contract & RLS Foundations:**
  - Monorepo foundation, 9 explicit fact states, initial clinical templates, synthetic cases (`CQ-SYN1-M`, `CQ-SYN2-S`), De-ID export gate, A4 Print/Viva modes, `/api/v1` router, conflict-copy preservation, and migration `0001`.
