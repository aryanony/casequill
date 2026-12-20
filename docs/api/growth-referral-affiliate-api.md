# CaseQuill Growth, Referral, Affiliate & Ambassador API Reference (Stage 20)

All endpoints return structured JSON with zero PII/PHI exposure and standard CaseQuill error envelopes (`{ error: { code, message, requestId } }`).

## Public Endpoints (No Auth Required, Rate-Limited)

- `GET /api/v1/growth/public-config`
  - Returns currently active published programme toggles, `friendPreviewDays`, `referrerRewardInrPaise`, `refundReviewHoldDays`, `monthlyReferralRewardCapCount`, `defaultCommissionBpsByTier`, `minimumPayoutInrPaise`, active milestones, and active campaigns.
- `POST /api/v1/growth/click`
  - Body: `{ code: string, campaignSlug?: string | null }`
  - Records anonymous first-party click (`202 Accepted`) for valid active referral/affiliate/ambassador codes (`404` if unrecognised).

## Authenticated Learner & Partner Endpoints (`Bearer` Auth)

- `GET /api/v1/growth/dashboard`
  - Issues or returns caller's opaque `CQ-XXXXXX` code, anonymized peer referral pipeline (`Peer-XXXX`, zero email/PHI), active 7-day Plus preview state, milestone progress, and integer-paise wallet ledger.
- `POST /api/v1/growth/claim-referral`
  - Body: `{ code: string, campaignSlug?: string | null, emailVerified?: boolean, onboardingActivated?: boolean }`
  - Enforces self-referral block (`400 SELF_REFERRAL_BLOCKED`), conflict policy (`409 ATTRIBUTION_ALREADY_RECORDED`), and grants 7-day Plus preview.
- `POST /api/v1/growth/affiliate/apply`
  - Body: `{ displayName, channelName, channelType, channelUrl, tier?, requestedCouponCode?, disclosureAccepted }`
  - Creates a `pending` affiliate application requiring Admin approval and advertising disclosure pledge.
- `GET /api/v1/growth/affiliate/me`
  - Returns partner funnel metrics (`referredVisitors`, `registeredUsers`, `payingCustomers`, integer-paise `pending/approved/paidCommissionInrPaise`, `minimumPayoutThresholdInrPaise`), commission ledger, and payout records.
- `POST /api/v1/growth/ambassador/apply`
  - Body: `{ applicantName, medicalCollege, cityState, academicCohort, complianceConfirmed }`
  - Creates a `pending` Campus Ambassador record gated on ethical single-level compliance pledge.
- `GET /api/v1/growth/ambassador/me`
  - Returns ambassador level progression, verified demo count, and certificate eligibility/ID (`CQ-CERT-...` once issued).
- `POST /api/v1/growth/disputes`
  - Body: `{ category, summary }`
  - Opens a non-PHI attribution or commission inquiry reviewed by Growth Operations.

## Billing & Webhook Integration Hooks

- `POST /api/v1/billing/checkout/order` supports optional `useWalletCredit: boolean`, clamping CaseQuill wallet deductions to available non-expired balance and payable INR total.
- `POST /api/v1/billing/webhooks/payment` & `/api/v1/billing/webhooks/razorpay` (HMAC-SHA256 verified):
  - `payment.captured` / `subscription.*`: credits referrer wallet rewards & ex-GST affiliate commissions idempotently.
  - `refund.processed`: reverses credited referral rewards and partner commissions atomically.

## Admin Growth Control Plane (`/api/v1/admin/growth/*` — Role + MFA + Reason Required)

- `GET /api/v1/admin/growth/overview?campaignId=&channel=`
- `PUT /api/v1/admin/growth/config`
- `POST /api/v1/admin/growth/referrals/:attributionId/action` (`flag | clear_flag | reverse | approve_pending`)
- `POST /api/v1/admin/growth/affiliates/:affiliateId/review` (binds `personalCouponCode` directly into shared `ServerBillingStore.coupons`)
- `POST /api/v1/admin/growth/commissions/:entryId/action` (`approve | reject | reverse` — restricted to Owner / `finance_operator`)
- `POST /api/v1/admin/growth/payouts` (enforces `>= minimumPayoutInrPaise` and manual review status)
- `POST /api/v1/admin/growth/ambassadors/:ambassadorId/review` (enforces `422 CERTIFICATE_REQUIREMENTS_INCOMPLETE` until approved and requirements verified)
- `POST /api/v1/admin/growth/campaigns`, `PATCH /api/v1/admin/growth/campaigns/:campaignId`
- `PATCH /api/v1/admin/growth/experiments/:experimentId`
