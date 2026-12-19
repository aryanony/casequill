<div align="center">

![CaseQuill — Offline-First Clinical Documentation, Learning & Presentation Workspace](./public/brand/readme-hero.svg)

<p>
  <a href="#-architecture-at-a-glance"><img alt="Stack" src="https://img.shields.io/badge/Stack-React%2019%20%C2%B7%20Vite%208%20%C2%B7%20Express%20%C2%B7%20Supabase-0F6B66?style=flat-square" /></a>
  <a href="#-verified-platform-inventory"><img alt="Specialties" src="https://img.shields.io/badge/Specialties-9%20Published%20%C2%B7%2013%20Templates-084E4A?style=flat-square" /></a>
  <a href="#-governance--hard-invariants"><img alt="AI Lock" src="https://img.shields.io/badge/Gate%200-Zero--AI%20Clinical%20Lock-C98A2B?style=flat-square" /></a>
  <a href="./docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md"><img alt="Deploy" src="https://img.shields.io/badge/Deploy-Vercel%20Combined%20%2B%20Supabase-172B36?style=flat-square" /></a>
  <a href="#-quality--verification-matrix"><img alt="Tests" src="https://img.shields.io/badge/Tests-33%20Suites%20%C2%B7%200%20Vulns-1F6B4E?style=flat-square" /></a>
</p>

<p>
  <strong>Offline-first bedside case documentation, deterministic Case Sheets, ISBAR handovers, 30-second Viva Cue Cards &amp; A4 print — engineered for Indian MBBS students, interns, and clinical learners.</strong>
</p>

<p>
  <a href="#-quick-start-local">Quick Start</a> •
  <a href="#-deploy-combined-frontend--backend-on-vercel--supabase">Vercel + Supabase Launch</a> •
  <a href="#-architecture-at-a-glance">Architecture</a> •
  <a href="#-interactive-surfaces--sitemap">Sitemap</a> •
  <a href="./docs/README.md">Documentation Hub</a> •
  <a href="./docs/roadmap/master-roadmap-and-changelog.md">Roadmap</a>
</p>

</div>

---

> **Honest Pre-Launch Governance Notice:**
> - **Gate 0 Zero-AI Clinical Lock is active.** CaseQuill produces deterministic outputs only — zero invented findings, diagnoses, doses, or clinical recommendations.
> - **Clinical Templates** carry `Draft template — clinical review pending` until independent Indian clinical faculty sign-off.
> - **Legal & Privacy Notices** carry `Draft v1.0 — Pending Qualified Indian Legal Review`.
> - **Live Backend Status:** This repository is fully code-ready for combined **Vercel (Frontend + Serverless API)** deployment and **Supabase (Auth + Postgres + RLS)** connection. Protected routes fail closed (`401`/`503`) until your environment variables are configured.

---

## ✨ Why CaseQuill?

Clinical learners in hospital wards work on low-connectivity devices with zero margin for fabricated clinical findings. CaseQuill separates **what was actually asked or examined** from **what was not examined or not available** using **9 explicit fact states**, then compiles every bedside sheet deterministically into:

- **Structured Case Sheet** (full long/short/quick history & examination)
- **ISBAR Clinical Handover** (ready for ward rounds & shift transitions)
- **30-Second Viva Cue Card** (focused examiner presentation summary)
- **Print-Ready A4 Clinical Sheet** (clean zero-noise print stylesheet)

All while staying **Free local-only by default** (IndexedDB via Dexie) with optional opt-in cloud sync via Supabase once connected.

---

## 📊 Verified Platform Inventory

| Capability | Verified Repository Count / Status |
| :--- | :--- |
| **Published Specialties** | **9** (General Medicine, Surgery, OBG, Paediatrics, Orthopaedics, Psychiatry, ENT, Ophthalmology, Dermatology) + **11 planned** |
| **Structured Templates** | **13** templates · **64** sections · **151** validated fields |
| **Public Sitemap URLs** | **40** canonical indexable routes synced from `PRODUCT_ROUTE_REGISTRY` |
| **Private / Restricted Surfaces** | Clinical App (`/app`), Admin (`/admin`), Auth (`/auth`), System (`/system`), API (`/api/*`) — **strictly `noindex`** |
| **Database Migrations** | **6** SQL migrations (`0001`–`0005` active core + `0006` proposed AI Gateway/BYOK) |
| **Automated Test Suites** | **33** Vitest suites + `packages/config` unit suite |
| **Dependency Health** | Lockfile-pinned (`bun.lock`) · combined Vercel Node 20+ serverless API handler |
| **AI Governance** | **Gate 0 Locked** — Multi-Provider AI Gateway + AES-256-GCM BYOK vault wired server-side, disabled by default |

---

## 🏗 Architecture at a Glance

```mermaid
flowchart LR
    Repo["Git Repository<br/>(bun.lock)"] -->|Push / PR| Vercel["Vercel Project (Combined)"]

    subgraph VercelRuntime["Vercel Production / Preview"]
      SPA["Static SPA (dist/)<br/>Public Site · /docs · /pricing<br/>/roadmap · /sitemap · /app · /admin"]
      API["Serverless Function (api/index.ts)<br/>Express /api/v1/* · /healthz · /readyz"]
      SW["Static-Only Service Worker<br/>(sw.js — zero clinical cache)"]
    end

    Vercel --> SPA
    Vercel --> API
    SPA --> SW

    SPA <-->|Offline-First Local Storage| Dexie["Browser Dexie / IndexedDB<br/>(Free Local-Only Core)"]
    SPA -->|HTTPS / JWT| API
    API -->|User JWT + RLS| Supabase["Supabase Postgres + Auth<br/>(Migrations 0001–0006)"]
    API -->|Raw-Body HMAC| Razorpay["Razorpay Webhooks<br/>(Server-Only Secret)"]
    API -.->|Gate 0 Locked · Default OFF| AIGW["Multi-Provider AI Gateway<br/>(BYOK AES-256-GCM Vault)"]
```

### Combined Routing Map (`vercel.json`)

| Request Path | Target | Notes |
| :--- | :--- | :--- |
| `/api/*`, `/healthz`, `/readyz` | `api/index.ts` (Node Serverless) | `Cache-Control: no-store`, `maxDuration: 30s`, `512MB` |
| `/assets/*`, `/brand/*`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/sw.js`, `/manifest.webmanifest` | Static `dist/` output | Served directly with immutable/safe cache rules |
| All other SPA routes (`/`, `/pricing`, `/roadmap`, `/sitemap`, `/docs`, `/app`, `/admin`) | `dist/index.html` | Strict CSP, HSTS, `X-Frame-Options`, `nosniff` headers |

---

## 🚀 Quick Start (Local)

```bash
# 1. Install pinned dependencies (Bun lockfile)
bun install --frozen-lockfile

# 2. Optional: copy env template (app runs offline-first even without Supabase)
cp .env.example .env.local

# 3. Start Vite dev server on http://localhost:3000
bun run dev

# 4. Run full typecheck + production build check
bun run build:check
```

---

## ☁️ Deploy Combined Frontend + Backend on Vercel + Supabase

This repository is ready to connect directly from **Git → Vercel** with zero extra splitting required. Full instructions live in **[`docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md`](./docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md)**.

<details>
<summary><strong>1. Connect Git Repository to Vercel (2 minutes)</strong></summary>

1. Push this repository to GitHub / GitLab / Bitbucket.
2. Import the repository as a **single Vercel project**.
3. Keep the auto-detected settings from `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Install Command:** `bun install --frozen-lockfile`
   - **Build Command:** `bun run build`
   - **Output Directory:** `dist`
   - **Node.js Version:** `20.x` or newer (`engines.node >= 20.0.0`)
4. Deploy — the Public Site, `/docs`, `/roadmap`, `/sitemap`, Clinical App, and `/api/v1/*` + `/healthz` will all deploy together.

</details>

<details>
<summary><strong>2. Connect Supabase &amp; Run Migrations (0001–0006)</strong></summary>

Run these SQL files in order inside your **Supabase SQL Editor** (or via Supabase CLI against your staging/production project):

1. `supabase/migrations/0001_initial_core_schema.sql` — Core tables & RLS policies
2. `supabase/migrations/0002_admin_operations_feedback.sql` — Admin control plane & feedback intake
3. `supabase/migrations/0003_storage_history_backups_entitlements.sql` — Snapshots, backups & entitlements
4. `supabase/migrations/0004_pricing_subscriptions_billing.sql` — Dynamic plans, pricing & subscriptions
5. `supabase/migrations/0005_growth_referral_affiliate_ambassador.sql` — Referral, affiliate & ambassador ledger
6. `supabase/migrations/0006_ai_gateway_byok_proposed.sql` — Multi-Provider AI Gateway & BYOK encrypted key vault *(apply when ready to enable admin/BYOK persistence)*

</details>

<details>
<summary><strong>3. Configure Vercel Environment Variables (Server-Only vs Public)</strong></summary>

**Never expose server-only secrets with `VITE_`.** See `.env.example` for the full annotated template.

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Server | Supabase project URL for `/api/index.ts` JWT verification & `/readyz` |
| `SUPABASE_ANON_KEY` | Server | Supabase anon key for user-scoped RLS queries |
| `VITE_SUPABASE_URL` | Browser | Public Supabase project URL for client auth & sync |
| `VITE_SUPABASE_ANON_KEY` | Browser | Public Supabase anon key (protected by RLS) |
| `VITE_API_BASE_URL` | Browser | Optional — leave blank for same-origin `/api/v1` on Vercel |
| `VITE_PERSONALIZED_AUTH_ENABLED` | Browser | Keep `false` until legal counsel approves personalised onboarding |
| `API_ALLOWED_ORIGINS` | Server | Exact comma-separated origins (Vercel prod/preview URLs auto-allowed) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Server | Optional live billing checkout credentials |
| `RAZORPAY_WEBHOOK_SECRET` | Server | Raw-body HMAC verification for `/api/v1/billing/webhooks/razorpay` |
| `CASEQUILL_AI_ENABLED` / `VITE_AI_ENABLED` | Server / Browser | Keep `false` (Gate 0 Zero-AI Clinical Lock) |
| `AI_CREDENTIAL_ENCRYPTION_KEY` | Server | 32-byte key (AES-256-GCM) for BYOK vault encryption if AI is enabled later |

</details>

<details>
<summary><strong>4. Post-Deploy Smoke Check Commands</strong></summary>

```bash
export DEPLOY_URL="https://your-project.vercel.app"

# Liveness (always 200)
curl -sf "$DEPLOY_URL/healthz"

# Database readiness (503 until Supabase env is set, 200 once connected)
curl -i "$DEPLOY_URL/readyz"

# Public clinical catalogue (20 departments: 9 published, 11 planned)
curl -sf "$DEPLOY_URL/api/v1/departments"

# Protected route must fail closed (401 without valid JWT)
curl -i "$DEPLOY_URL/api/v1/cases"

# SEO artifacts
curl -sf "$DEPLOY_URL/sitemap.xml" | head -n 20
curl -sf "$DEPLOY_URL/robots.txt"
```

</details>

---

## 🗺 Interactive Surfaces & Sitemap

| Route | Surface | Indexable? | Description |
| :--- | :--- | :---: | :--- |
| `/` | Public Website | Yes | Product overview, clinical workflow previews, pricing teaser |
| `/pricing` | Public Website | Yes | Transparent plans, comparison matrix, billing cycle toggle |
| `/roadmap` | Public Website | Yes | **Interactive** dependency-gated `NOW / NEXT / LATER` roadmap with horizon filters & track progress bars |
| `/sitemap` | Public Website | Yes | **Interactive** visual master sitemap with live search, surface filters, copy-URL buttons & crawler rules |
| `/status` | Public Website | Yes | Honest pre-launch readiness gates & clinical/legal status |
| `/docs` | Visual Knowledge Hub | Yes | 3-layer beginner-friendly visual guides, diagrams & install steps |
| `/referral`, `/affiliate`, `/ambassadors` | Growth Programmes | Yes | Public programme overviews & draft terms |
| `/app` | Clinical Workspace | `noindex` | Offline-first case capture, ISBAR, Viva, A4 print & BYOK settings |
| `/admin` | Admin Control Centre | `noindex` | RBAC/MFA console for pricing, growth, AI Gate 0 & operations |
| `/api/v1/*` | Serverless API | `noindex` | Express contract router mounted at `api/index.ts` |

---

## 🛡 Governance & Hard Invariants

1. **Zero Fabricated Clinical Facts:** 9 explicit fact states ensure *Not Examined* never turns into *Normal*.
2. **Gate 0 Zero-AI Lock:** Deterministic clinical outputs by default. The optional Multi-Provider AI Gateway (`apps/api/src/ai-gateway.ts`) and BYOK vault remain disabled behind `CASEQUILL_AI_ENABLED="false"` and `VITE_AI_ENABLED="false"`.
3. **Fail-Closed Backend:** Without Supabase credentials, `/readyz` returns `503` and authenticated `/api/v1/*` routes return `401`. No mock admin bypass or self-service tier escalation exists.
4. **Raw-Body Billing Webhooks:** Razorpay/payment webhook signatures verify against raw request bytes via HMAC before any entitlement change.
5. **De-Identification & Static-Only Service Worker:** `sw.js` caches only static assets (never clinical payloads or auth tokens). Public `robots.txt` isolates `/api/`, `/app/`, `/admin/`, `/auth/`, and `/system/`.

---

## 📂 Monorepo Structure

```text
.
├── api/                         # Combined Vercel Serverless entry point (index.ts)
├── apps/
│   ├── api/                     # Express /api/v1 router, billing, growth, AI gateway & sync
│   ├── app/                     # Offline-first Clinical Workspace PWA (Dexie + React 19)
│   ├── admin/                   # Isolated RBAC/MFA Admin Control Centre
│   ├── site/                    # Public Website, Interactive Roadmap/Sitemap & /docs Hub
│   └── mobile/                  # Mobile shell foundation (future evaluation)
├── packages/
│   ├── composer/                # Deterministic Case Sheet, ISBAR & Viva generators
│   ├── config/                  # Route registry, pricing plans, feature gates & env config
│   ├── domain/                  # Core clinical entities & fact-state rules
│   ├── i18n/                    # Localization scaffolding
│   ├── schemas/                 # Shared Zod validation schemas
│   ├── templates/               # 9 specialties, 13 templates (151 fields) & synthetic cases
│   └── ui/                      # Shared accessible Teal design system components
├── supabase/migrations/         # Ordered SQL migrations 0001–0006 with RLS
├── docs/                        # 80+ internal architecture, QA, security, legal & ops docs
├── tests/                       # 33 Vitest unit, integration, security & load suites
├── public/                      # Shared static brand assets, robots.txt & sitemap.xml
├── vercel.json                  # Combined frontend + backend Vercel deployment config
└── .env.example                 # Redacted environment variable template
```

---

## 🧪 Quality & Verification Matrix

```bash
bun run lint              # TypeScript check across app, site, admin, api, packages & api/index.ts
bun run build:check       # Full typecheck + Vite production build into dist/
bun run test              # All 33 Vitest unit, integration, security & load suites
bun run test:security     # API boundary, RLS & Gate 0 invariant tests
```

---

## 📚 Essential Documentation

- **[Master Documentation Hub (`docs/README.md`)](./docs/README.md)** — Complete categorized index of all 80+ repository docs
- **[Vercel + Supabase Launch Guide](./docs/operations/VERCEL_SUPABASE_LAUNCH_GUIDE.md)** — Exact deployment, env var, migration & smoke-test checklist
- **[Master Roadmap & Changelog](./docs/roadmap/master-roadmap-and-changelog.md)** — 7-track dependency-gated roadmap & full changelog
- **[System Integration & AI Readiness Report](./docs/qa/SYSTEM_INTEGRATION_AND_AI_READINESS_REPORT.md)** — Security audit, AI gateway readiness & launch actions
- **[Core Clinical Documentation Report](./docs/qa/CORE_CLINICAL_DOCUMENTATION_REPORT.md)** — Verified specialty, template, section & field counts
