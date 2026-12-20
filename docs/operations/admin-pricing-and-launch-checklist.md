# CaseQuill — Admin Pricing Control & Live Billing Launch Checklist

## 1. Admin Control Centre Operations (`Admin → Monetisation → Pricing & Plans`)

1. **Draft → Preview → Publish Workflow:**
   - Edit plan copy, prices (`monthlyPriceInr` / `yearlyPriceInr`), GST mode/rate, active case quota, storage allowance (`MB`), active devices, restore-point days, and feature entitlements inside the **Draft** editor.
   - Use **Open Live Preview** (Desktop & Mobile responsive toggle) to inspect `PricingPageSection` rendered against draft state before making changes public.
   - Click **Publish Live** with an explicit change reason; invalid configurations (negative prices, yearly price exceeding `12 × monthly`, duplicate slugs/orders, >1 `Recommended` badge, or enabled `'planned'` features) are rejected before publish.
2. **Coupons & Non-PHI Subscribers:**
   - Manage launch codes (`WARD15`, `CRRI200`, or create new codes) and toggle activation/caps cleanly.
   - Review hashed subscriber states (`userHash`) without any exposure of clinical case titles, patient notes, or raw emails.

---

## 2. Production Cutover Checklist (Before Disabling Sandbox Mode)

- [ ] **Supabase Schema:** Apply additive migration `supabase/migrations/0004_pricing_subscriptions_billing.sql` to staging/production and confirm all 14 tables have `FORCE ROW LEVEL SECURITY` enabled.
- [ ] **Razorpay KYC & Credentials:** Configure backend-only host secrets (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)—never expose secrets in Vite `VITE_*` variables or Admin UI responses.
- [ ] **Webhook Registration:** Point Razorpay dashboard webhooks (`payment.captured`, `subscription.charged`, `subscription.payment_failed`, `subscription.cancelled`, `refund.processed`) to `https://<api-origin>/api/v1/billing/webhooks/razorpay`.
- [ ] **Disable Sandbox Override:** Set `ENABLE_BILLING_SANDBOX_CHECKOUT=false` in production API environment so `/billing/checkout/sandbox-confirm` stays locked off.
- [ ] **GST Entity Review:** Confirm tax mode (`exclusive_gst` vs `inclusive_gst` vs `tax_exempt`) matches registered GSTIN invoicing requirements prior to live paid billing.
