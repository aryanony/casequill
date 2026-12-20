# CaseQuill — Master End-to-End System Integration, Security & Multi-AI Readiness Report

**Date:** 2026-12-19  
**Launch Readiness Decision:** **NOT READY FOR PRODUCTION** *(local contract, security, sync, and multi-provider AI gateway layers verified; external staging/production infrastructure credentials, legal D-02 approval, clinician template sign-off, and live provider probes remain pending).*

---

## 1. System Dependency & Lifecycle Map

`Frontend (apps/app, apps/site, apps/admin)`  
→ `Auth Client (apps/app/src/lib/supabase-client.ts — PKCE, D-02 gated, zero service-role key)`  
→ `Versioned API Router (apps/api/src/router.ts + admin-router.ts — strict Zod, CORS allowlist, sliding-window rate limit, raw-body HMAC)`  
→ `Backend Stores & Modular AI Gateway (apps/api/src/entitlements.ts, billing-store.ts, growth-store.ts, ai-gateway/*)`  
→ `Database Schema & RLS Policies (supabase/migrations/0001–0005 untouched; 0006 proposed only with FORCE RLS)`  
→ `Offline-First Local Storage & Sync (apps/app/src/lib/dexie-db.ts, sync-engine.ts — Free local-only, conflict-copy preservation)`

---

## 2. Issue Register & Fixes Applied

| ID | Severity | Area | Root Cause | Resolution | Status |
|---|---|---|---|---|---|
| `ISS-001` | CRITICAL | Billing / Privilege Escalation | `POST /api/v1/billing/subscription/change-plan` allowed direct `free → pro` upgrade without payment verification | Blocked paid self-service upgrades (`402 PAID_UPGRADE_REQUIRES_CHECKOUT`); downgrade to `free` remains non-destructive | **FIXED & VERIFIED** |
| `ISS-002` | HIGH | Default Entitlements | `createCaseQuillApiApp` defaulted omitted `defaultPlanTier` to `'plus'` | Changed default to fail-closed `'free'`; updated 3 explicit test fixtures | **FIXED & VERIFIED** |
| `ISS-003` | HIGH | Departments & Template Parity | `GET /api/v1/departments` hardcoded only `general-medicine`; case create/sync ignored `templateId` | Served all 20 specialties (9 published) from `DEPARTMENTS_CATALOGUE`; added optional `templateId` to API and `sync-engine.ts` | **FIXED & VERIFIED** |
| `ISS-004` | HIGH | Payment Webhooks | HMAC computed over `JSON.stringify(req.body)` instead of raw bytes | Captured `req.rawBody` via `express.json({ verify })` for exact HMAC verification | **FIXED & VERIFIED** |
| `ISS-005` | HIGH | Sandbox Checkout Guard | Sandbox checkout defaulted open unless env var explicitly `'false'` | Hard-blocked sandbox confirm when `environment === 'production'` | **FIXED & VERIFIED** |
| `ISS-006` | MEDIUM | Referral Self-Attestation | `claim-referral` trusted client `emailVerified` and `onboardingActivated` flags | Derived verification flags server-side from verified principal & environment | **FIXED & VERIFIED** |
| `ISS-007` | MEDIUM | Admin Database View | Migrations list omitted `0005` (and new `0006`) | Added `0005_growth_referral_affiliate_ambassador.sql` and `0006_ai_gateway_byok_proposed.sql` | **FIXED & VERIFIED** |
| `ISS-008` | MEDIUM | Auth Lifecycle Helpers | `supabase-client.ts` lacked email/password signup, login, reset, update, resend verification, and global sign-out | Added full D-02 gated helper set with non-enumerating safe messages | **FIXED & VERIFIED** |
| `ISS-009` | MEDIUM | Vercel Staging Config | `vercel.app.staging.json` specifies `installCommand: "npm ci"` while repo uses `bun.lock` | Documented discrepancy below; update before first Vercel staging deploy | **OPEN (DEPLOY CONFIG)** |
| `ISS-010` | NEW | Multi-Provider AI & BYOK | No modular backend AI gateway, Admin AI panel, or encrypted BYOK UI existed | Built native `fetch` gateway (`google_gemini`, `openai`, `anthropic`, `openai_compatible`), AES-256-GCM vault, URL guard, Admin AI Centre, BYOK Settings UI, and proposed migration `0006` | **IMPLEMENTED (GATE 0 LOCKED)** |

---

## 3. Feature Integration Matrix (Evidence-Backed)

| Module | Local / Contract Status | Live External Status | Evidence |
|---|---|---|---|
| Public Website & Legal Routes | **PASS** | NOT DEPLOYED | Vitest route/SEO suite passing |
| Auth Helpers (OAuth, Magic Link, Password, Reset, Verify, Global Sign-Out) | **PASS** | **BLOCKED** (no staging Supabase/SMTP/OAuth creds) | Code hardened, D-02 gated, non-enumerating |
| 9 Published Clinical Departments / 13 Templates / 151 Fields | **PASS** | Clinician review pending | API `/departments`, `/cases`, and sync parity tests pass |
| Offline-First Dexie Storage & Multi-Device Sync | **PASS** | **BLOCKED** (no live staging Postgres) | `multi-device-sync.test.ts` + conflict-copy preservation |
| Billing, Coupons, Invoices & Webhooks | **PASS** | **BLOCKED** (no live Razorpay merchant keys) | Self-service escalation blocked, raw-body HMAC tested |
| Growth, Referrals, Affiliates & Campus Ambassadors | **PASS** | **BLOCKED** (live payouts manual/off) | Stage 20 tests passing; client flags removed |
| Admin Control Centre & RBAC/MFA | **PASS** | **BLOCKED** (no live admin auth binding) | Stage 17/21 RBAC+MFA+audit tests passing |
| Admin AI Management Centre | **PASS** | **BLOCKED** (no live provider server keys) | `AdminAiManagementView.tsx` + `/admin/ai/*` RBAC tests |
| User BYOK AI Settings (`Settings → AI Settings → Connect Your AI`) | **PASS** | **BLOCKED** (no live staging API/keys) | `AiSettingsView.tsx` + AES-256-GCM vault & isolation tests |
| Multi-Provider AI Adapters (`gemini`, `openai`, `anthropic`, `openai_compatible`) | **PASS** (mocked) | **BLOCKED** (no live API keys; Gate 0 clinical lock ON) | Error normalization (`401`, `404`, `429`, malformed JSON, timeout) verified |
| Database Migrations `0001`–`0005` + Proposed `0006` | **PASS** (static SQL/RLS checks) | **BLOCKED** (no live Supabase DB / `psql`) | `0006` has 5 tables, 5 `ENABLE/FORCE RLS` |
| Dependency Security Audit | **PASS** | — | `bun audit`: 0 vulnerabilities (249 packages) |

---

## 4. Multi-Provider AI Gateway & Environment Configuration (Redacted)

| Provider ID | Adapter Type | Server Env Var | Clinical Data Allowed | Status |
|---|---|---|---|---|
| `google_gemini_default` | `google_gemini` (REST `fetch`) | `GEMINI_API_KEY` | **NO — Gate 0 Locked** | Disabled until configured |
| `openai_default` | `openai` (REST `fetch`) | `OPENAI_API_KEY` | **NO — Gate 0 Locked** | Disabled until configured |
| `anthropic_default` | `anthropic` (REST `fetch`) | `ANTHROPIC_API_KEY` | **NO — Gate 0 Locked** | Disabled until configured |
| `openai_compatible_custom` | `openai_compatible` (HTTPS only) | BYOK / custom | **NO — Gate 0 Locked** | Blocks internal/loopback/metadata URLs |

**New Server-Only `.env.example` Placeholders (never expose with `VITE_`):**
- `AI_CREDENTIAL_ENCRYPTION_KEY=` *(required in staging/production for persistent AES-256-GCM BYOK encryption)*
- `OPENAI_API_KEY=` *(optional)*
- `ANTHROPIC_API_KEY=` *(optional)*

---

## 5. Required Actions Before Staging & Production Launch

1. Provision dedicated Supabase staging project, apply migrations `0001`–`0006` in order, and run live `pgTAP` RLS verification.
2. Configure Google OAuth redirect URLs, SMTP sender credentials, and obtain Indian legal counsel sign-off for D-02 (`VITE_PERSONALIZED_AUTH_ENABLED`).
3. Configure Razorpay merchant keys & webhook secret and set `ENABLE_BILLING_SANDBOX_CHECKOUT="false"` (production already fails closed regardless).
4. Set `AI_CREDENTIAL_ENCRYPTION_KEY` (32+ random chars) and optional provider keys on the API host; keep `CASEQUILL_AI_ENABLED="false"` and clinical AI locked until zero-training, legal, and evaluation gates pass.
5. Align `vercel.app.staging.json` `installCommand` with `bun.lock` (`bun install --frozen-lockfile`) or commit a synchronized `package-lock.json`.
6. Complete clinician review sign-off for all 13 clinical templates before lifting the `draft_review_pending` banner.
