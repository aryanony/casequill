# Admin Operations Handbook — Growth, Referrals, Affiliates & Campus Ambassadors

## 1. Least-Privilege Growth Operator Roles

| Role | Allowed Operations | Explicitly Blocked |
| :--- | :--- | :--- |
| `owner` / `super_administrator` | Full growth rules, fraud actions, affiliate/ambassador approvals, commissions, manual payout batches, experiments | N/A (all mutations require MFA + audit reason) |
| `platform_admin` / `growth_manager` | Growth rules, fraud flags, affiliate/ambassador reviews, certificates, campaigns, experiments | Direct commission overrides & payout execution (`finance` scope required) |
| `referral_manager` | Referral config, attribution flags/reversals, campaigns | Affiliate approvals, commission edits, payout batches |
| `affiliate_manager` | Affiliate & campus ambassador approvals, coupon binding, certificates, campaigns | Payout execution & wallet/commission overrides |
| `finance_operator` | Commission approve/reject/reverse, manual payout batching (`>= ₹500`), fraud flag review | Editing experiments or general campaigns |
| `support_readonly` | Read-only analytics & dispute inspection | All mutating actions |

## 2. Standard Operating Procedures (SOPs)

### Approving an Affiliate & Binding Their Tracking Coupon
1. Verify authentic medical educator channel, clear affiliate disclosure willingness, and valid masked payout onboarding.
2. Set tier (`campus_ambassador` 15%, `standard_affiliate` 20%, `approved_creator_partner` 25%, `institutional_partner` custom) and assign a unique `personalCouponCode` (e.g. `WARDKAVYA`).
3. Approving automatically syncs the coupon into `Coupons & Discounts` (`ServerBillingStore.coupons`) so learners immediately receive discount eligibility and clean conversion attribution.

### Processing Monthly Manual Affiliate Payouts (Minimum ₹500)
1. Confirm `commission_ledger` entries have cleared the 14-day refund hold (`status = 'approved'`) and verified payout KYC/UPI handle exists.
2. Select affiliate in **Admin -> Growth & Marketing -> Affiliates & Payouts** and trigger manual payout batch generation (`POST /api/v1/admin/growth/payouts`).
3. Reconcile statement number (`CQ-PAY-YYYY-NNNN`) offline via bank/UPI before toggling settlement status to `paid`. Automated payouts remain disabled (`autoPayoutsEnabled: false`).

### Reviewing Campus Ambassador Certificates
- Never issue `CQ-CERT-...` until the ambassador holds `status = 'approved'` and `demosConductedCount` + batch activation milestones are verified (`requirementsCompletedForCert = true`). The API rejects incomplete requests with HTTP `422 CERTIFICATE_REQUIREMENTS_INCOMPLETE`.

### Handling Fraud Flags & Refund Reversals
- Use `POST /api/v1/admin/growth/referrals/:id/action` (`flag` / `reverse`) with a clear audit reason (minimum 6 characters). Reversals claw back unsettled and active `referral_wallet_credit` entries cleanly in the append-only ledger.
