# CaseQuill Viral Growth, Referral, Affiliate & Campus Ambassador Architecture (Stage 20)

## 1. Architectural Principles & Clinical Guardrails

- **Gate 0 Zero-AI Preserved:** Zero LLM SDK imports (`@google/genai`), zero automated messaging bots, and zero external clinical data egress across every growth surface.
- **Zero PHI / Zero PII in URLs & Ledgers:** Referral codes (`CQ-XXXXXX`) are opaque deterministic alphanumeric identifiers derived without usernames, phone numbers, email addresses, college roll numbers, or clinical content. `sanitizeShareMessageForClinicalPii()` blocks accidental UHID/MRN/IPD/OPD IDs, mobile numbers, and emails inside share drafts.
- **Integer INR Paise Arithmetic:** All wallet balances, referral rewards (`4900` = ₹49), affiliate commissions, GST exclusions, and minimum payout thresholds (`50000` = ₹500) execute strictly in integer paise (`Math.trunc` / `Math.floor`), never floating-point INR.
- **Single-Source-of-Truth Synchronisation:** Growth configuration lives in `@casequill/schemas` + `@casequill/config` + `ServerGrowthStore` (`apps/api/src/growth-store.ts`), synchronised cleanly with Supabase schema (`supabase/migrations/0005_growth_referral_affiliate_ambassador.sql`), Shared Coupons (`ServerBillingStore.coupons`), and Entitlements (`AccountEntitlementStore`).

## 2. Multi-Surface Integration

| Surface | Modules | Responsibilities |
| :--- | :--- | :--- |
| Public Website (`casequill.in`) | `apps/site/src/components/GrowthPublicPages.tsx`, `PublicSiteApp.tsx` | `/referral-programme`, `/affiliate`, `/campus-ambassador`, `/growth-terms` landing pages, commission estimator, partner applications, `?ref=` attribution capture |
| Private Clinical App (`app.casequill.in`) | `apps/app/src/features/ReferralsDashboardView.tsx`, `GrowthShareKit.tsx`, `UpgradeCheckoutModal.tsx`, `apps/app/src/lib/growth-store.ts` | Dedicated 5th tab (`Referrals & Wallet` / `/dashboard/referrals`), deterministic SVG QR & printable poster, PII-guarded share templates, 7-day Plus preview banner, optional wallet credit deduction at checkout |
| Admin Control Plane (`admin.casequill.in`) | `apps/admin/src/AdminGrowthView.tsx`, `apps/api/src/admin-router.ts` (Module O) | Dynamic rules & toggles, referral fraud review/reversal, affiliate approval & coupon binding, manual ≥₹500 payout batching, ambassador level/certificate governance, campaign & A/B experiment controls |
| Persistence & RLS | `supabase/migrations/0005_growth_referral_affiliate_ambassador.sql` | 14 PostgreSQL tables with strict Row-Level Security (`FORCE ROW LEVEL SECURITY`) and append-only triggers on ledgers and audit logs |

## 3. Data Flow: Attribution -> Qualification -> Redemption / Payout

1. **First-Party Attribution Capture:** `?ref=CQ-XXXXXX&cmp=<slug>` captures into local storage and fires `POST /api/v1/growth/click` without invasive browser fingerprinting.
2. **Friend Trial Claim (`POST /api/v1/growth/claim-referral`):** Blocks self-referrals (`SELF_REFERRAL_BLOCKED`), resolves attribution conflict rules (`resolveAttributionConflict`), and grants non-auto-converting 7-day Plus preview entitlements cleanly inside `AccountEntitlementStore`.
3. **Qualification & Refund Hold:** Paid upgrades (via Razorpay webhook or sandbox checkout) evaluate email verification, workspace onboarding, monthly cap (`20`), wallet ceiling (`₹5,000`), and the 14-day refund/chargeback hold window before settling `₹49` wallet credits or `pending` -> `approved` affiliate commissions (computed strictly excluding GST, refunds, and applied wallet credits).
4. **Refund Clawback & Idempotency:** Payment webhooks and internal reward settlement use deterministic idempotency keys (`ref_reward_<attrId>`, `comm_<txId>_<affId>`, `wallet_debit_<orderId>`). `refund.processed` events reverse both wallet credits and affiliate commissions atomically.
