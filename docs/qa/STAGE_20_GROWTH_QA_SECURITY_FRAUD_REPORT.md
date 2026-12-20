# Stage 20 Growth Ecosystem — QA, Security, Anti-Fraud & Unit Economics Report

## 1. Unit Economics & Sensitivity Model (Illustrative Pre-Launch Governance)

| Plan | Monthly Gross (INR) | Ex-GST Net (~15.25% extraction) | Peer Reward (₹49 Wallet) | 20% Affiliate Commission | Post-Reward Gross Contribution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Starter (`₹49`) | ₹49.00 | ₹41.53 | ₹49.00 *(wallet credit offset on future upgrade)* | ₹8.30 | Healthy positive LTV on ≥2 months retention |
| Plus (`₹149`) | ₹149.00 | ₹126.27 | ₹49.00 | ₹25.25 | ₹101.02 ex-GST net after affiliate / ₹77.27 after peer wallet |
| Pro Yearly (`₹2,990`) | ₹2,990.00 | ₹2,533.90 | ₹49.00 *(if 1st paid)* | ₹506.78 | >₹2,027 ex-GST net; crosses ₹500 affiliate payout threshold in 1 annual sale |

> **Governance Guardrail:** Monthly referral cap (`20` qualified peers/month), max wallet balance (`₹5,000`), and per-conversion commission ceiling (`₹2,500`) protect cash margin under viral spikes. Zero live conversion rate or traffic projections are fabricated here.

## 2. Campaign Templates Seeded & Admin-Editable

1. `launch-peer-referral` — Launch Peer Referral Campaign (7-day Plus preview + ₹49 peer wallet credit post 14-day hold).
2. `clinical-posting-semester-start` — Clinical Posting Starter Campaign (Linked coupon `MBBSLAUNCH` for batch orientations).
3. `campus-ambassador-cohort-1` — Medical College Ambassador Cohort (Single-level ethical student demos).

## 3. Automated & Interactive Verification Matrix

| Check ID | Verification Scope | Outcome | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| `UNIT-GROWTH-01` | Pure integer-paise commission, net ex-GST, wallet clamp, viral K, conflict resolver, PII sanitizer, Zero-AI scan | **PASS** | `tests/unit/stage20-growth-calculations.test.ts` (7/7 tests passed) + `packages/config/src/growth.test.ts` (7/7 `node:test` assertions passed) |
| `SEC-GROWTH-02` | Unauth 401 fail-closed, self-referral 400 block, duplicate overwrite 409 block, webhook replay idempotency, refund reward clawback, ambassador cert 422 gate, Admin MFA/RBAC scope isolation, zero raw PII/PHI, Supabase 0005 SQL RLS | **PASS** | `tests/security/stage20-growth-fraud-rbac.test.ts` (5/5 tests passed) |
| `INT-GROWTH-03` | End-to-end Student Referral funnel (click -> claim -> 7d Plus preview entitlement -> 14d hold -> ₹49 unlock -> checkout wallet debit) + Affiliate approval + coupon sync + ₹500 payout threshold + live Admin config -> public sync | **PASS** | `tests/integration/stage20-growth-lifecycle.test.ts` (2/2 tests passed) |
| `REG-SUITE-04` | Full existing + Stage 20 regression suite (SEO 40 routes parity, Dexie offline, billing, RBAC, load concurrency) | **PASS** | `npx vitest run` — 29/29 test files, 170/170 tests passed |
| `TS-BUILD-05` | Production TypeScript strict check (`tsc --noEmit`) & Vite bundle (`compile_applet` + `lint_applet`) | **PASS** | Executed post-fix with zero errors |
| `UI-BROWSER-06` | Headless Chromium (`playwright-cli`) Desktop (`1440x900`) + Mobile (`390x844`) visual/DOM verification across Public Referral, Public Affiliate, Public Campus Ambassador, App Referrals Hub, Admin Growth & Marketing | **PASS** | Caught & fixed `?surface=app` routing alias 404 and mobile `390px` `"Activate 7-Day Preview"` button clipping; verified zero console errors and `scrollWidth <= clientWidth` |
| `LEGAL-REVIEW-07` | Qualified Indian legal, GST/TDS & NMC compliance sign-off before real INR affiliate payouts | **BLOCKED (PENDING COUNSEL)** | Explicitly marked `Draft v1.0` across UI & docs; automated payouts remain `false` |

## 4. Residual Risks & Operational Mitigations

- **Live Payment Webhook Gateway:** Live Razorpay payouts require setting `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in production secrets. Sandbox mode stays clearly labelled and manual payout batch review remains enforced.
- **Database Migration Deployment:** Apply `supabase/migrations/0005_growth_referral_affiliate_ambassador.sql` on staging/production PostgreSQL via CI before enabling live server persistence for growth records.
