# CaseQuill — Billing, Dynamic Pricing & Subscription API Specification (`/api/v1`)

All endpoints enforce strict Zod `.strict()` schemas, security response headers (`Cache-Control: no-store, private`, `X-Robots-Tag: noindex, nofollow`), server-derived `ownerId` from verified Bearer tokens, and non-PHI admin separation.

---

## 1. Public Catalogue & Quote Endpoints (Unauthenticated, Read-Only / Quote-Only)

| Method & Path | Description | Notes |
| --- | --- | --- |
| `GET /api/v1/pricing` | Returns published `PricingCatalogueBundle`, `gatewayStatus` (`razorpay_live` or `sandbox_mock_awaiting_credentials`), `currency: "INR"`, and active promo count. | Never exposes admin drafts, coupon code dumps, or secrets. |
| `POST /api/v1/billing/coupons/validate` | Validates `{ code, planTier, interval }` against active published prices and returns `CheckoutQuoteBreakdown` (discount + GST breakdown). | Returns `400` with human-readable reason if expired, wrong interval, or ineligible plan. |

---

## 2. Authenticated Clinician / Learner Billing Endpoints (`Authorization: Bearer <token>`)

| Method & Path | Description | Key Guarantees |
| --- | --- | --- |
| `GET /api/v1/billing/me` | Returns active `subscription`, server-authoritative `limits`, live `usage`, `invoices`, and `transactions`. | Authoritative source for quotas; ignores spoofed client headers. |
| `GET /api/v1/billing/invoices` | Lists account-owned `InvoiceRecord[]` and `PaymentTransactionRecord[]`. | Filtered strictly by verified `ownerId`. |
| `POST /api/v1/billing/checkout/order` | Creates pending checkout order `{ planTier, interval, couponCode?, cloudConsentGranted }`. | Paid tiers require `cloudConsentGranted: true` (`400 CLOUD_CONSENT_REQUIRED`). Fails cleanly with `503 PAYMENT_GATEWAY_NOT_CONFIGURED` if live gateway env vars are absent and `ENABLE_BILLING_SANDBOX_CHECKOUT === 'false'`. |
| `POST /api/v1/billing/checkout/sandbox-confirm` | Settles a sandbox order (`gatewayMode: 'sandbox_mock'`), activates subscription, and issues invoice receipt. | Blocked (`403 SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER`) on live orders; disabled when `ENABLE_BILLING_SANDBOX_CHECKOUT=false`. |
| `POST /api/v1/billing/subscription/cancel` | Cancels auto-renewal (`at_period_end`) or immediately downgrades (`immediate_downgrade`). | Non-destructive: preserves read and JSON export access (`existingDataPreserved: true`). |
| `POST /api/v1/billing/subscription/change-plan` | Switches account tier/interval or transitions cleanly to `free`. | Audited in server audit stream. |

---

## 3. Payment Gateway Webhooks (HMAC-SHA256 Verified & Idempotent)

- **Routes:** `POST /api/v1/billing/webhooks/payment` and `POST /api/v1/billing/webhooks/razorpay`
- **Verification:** `timingSafeEqual` HMAC-SHA256 check on `X-CaseQuill-Webhook-Signature` or `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET` / `PAYMENT_WEBHOOK_SECRET`. Returns `401 WEBHOOK_SIGNATURE_INVALID` on mismatch, `503 WEBHOOK_SECRET_NOT_CONFIGURED` if unconfigured.
- **Deduplication:** Duplicate `eventId` deliveries return `200` with `deduplicated: true`.
- **Supported Events:** `payment.captured`, `subscription.activated`, `subscription.upgraded`, `subscription.charged`, `subscription.payment_failed` (sets 7-day grace `past_due`), `subscription.cancelled`, `subscription.downgraded`, `subscription.expired`, `refund.processed`.

---

## 4. Privileged Admin Monetisation Endpoints (`/api/v1/admin/*`, RBAC + MFA)

| Method & Path | Required Roles & MFA | Purpose |
| --- | --- | --- |
| `GET /api/v1/admin/pricing` | `owner`, `platform_admin`, `operations_admin`, `security_admin`, `support_readonly` | Reads published bundle, draft bundle, coupons, and validation errors/warnings. |
| `PUT /api/v1/admin/pricing/draft` | `owner`, `platform_admin` (+ MFA + `reason`) | Saves draft catalogue changes without changing public pricing. |
| `POST /api/v1/admin/pricing/publish` | `owner`, `platform_admin` (+ MFA + `reason`) | Validates invariants and publishes atomically (`422 PRICING_VALIDATION_FAILED` on invalid draft). |
| `POST /api/v1/admin/pricing/coupons` | `owner`, `platform_admin`, `operations_admin` (+ MFA + `reason`) | Creates promo coupon (`409 COUPON_EXISTS` on duplicate code). |
| `PATCH /api/v1/admin/pricing/coupons/:code` | `owner`, `platform_admin`, `operations_admin` (+ MFA + `reason`) | Toggles coupon activity, value, or redemption cap. |
| `GET /api/v1/admin/billing/subscribers` | Read roles above | Zero-PHI hashed account metadata (`userHash`, tier, status, totals). |
| `POST /api/v1/admin/billing/subscribers/:userIdHash/action` | `owner`, `platform_admin`, `operations_admin` (+ MFA + `reason`) | Non-destructive `set_plan`, `grant_promo`, `cancel_revoke`, or `record_refund`. |
| `GET /api/v1/admin/billing/analytics` | Read roles above | Non-PHI aggregated MRR, ARR, ARPA/ARPPU, distribution, and redemptions. |
