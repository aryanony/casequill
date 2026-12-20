# CaseQuill — Pricing Strategy, Tier Entitlements & Unit Economics Architecture (Stage 19)

**Status:** Implemented (Local Sandbox & Contract Verified; Live Razorpay Production Settlement Awaiting Merchant KYC/Secrets)  
**Currency Baseline:** Indian Rupees (INR / ₹) · India-First Medical Student & Clinician Access

---

## 1. Strategic Monetisation Philosophy

1. **Always-Usable Free Local-First Foundation (`free`):**  
   Medical students and interns on low-connectivity hospital wards can capture structured clinical study cases offline in browser IndexedDB without a credit card. Core clinical safety workflows—all 9 explicit fact states, source-bound Case Sheets, source-only ISBAR, viva cue cards, Gate 0 Zero-AI honesty, and portable SHA-256 JSON export/restore preview—are never paywalled.
2. **Value Anchored Around Cloud Continuity, Scale & Exam Archive Retention:**  
   Paid tiers (`starter`, `plus`, `pro`) unlock explicit-consent encrypted cloud storage, cross-device conflict-safe sync, automated restore-point retention windows, higher case & device limits, and bulk archive exports.
3. **Non-Destructive Lifecycle Guarantee:**  
   Cancelling, refunding, or downgrading a paid subscription transitions future write sync to `downgraded_read_only` while preserving full read and JSON export access to existing records. No user case is ever deleted on cancellation.

---

## 2. Launch Tiers, Quotas & Entitlement Matrix (`@casequill/config`)

| Plan | Monthly INR | Yearly INR | Active Cases | Cloud Allowance | Devices | Restore Retention | Version Snapshots / Case | Bulk Export | MVP Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Free · Local-First** | ₹0 | ₹0 | 15 | Local only (0 MB) | 1 (this browser) | Manual JSON only | 10 | No | Published |
| **Starter · Cloud Continuity** | ₹49 | ₹499 (Save ~15%) | 250 | 500 MB | 2 | 30 days | 25 | No | Published |
| **Plus · Multi-Device & Exam Ready** *(Recommended)* | ₹149 | ₹1,499 (Save ~16%) | 1,000 | 2 GB | 5 | 90 days | 50 | Yes | Published |
| **Pro · High-Volume Clinician & PG** | ₹299 | ₹2,999 (Save ~16%) | 5,000 | 10 GB | 10 | 180 days | 100 | Yes (Advanced) | Published |
| **Institution · Teaching Hospital** | TBD | TBD | — | — | — | — | — | — | Archived (`isEnabledInMvp: false`) |

*Note on `priority_support`: Marked `'planned'` and `enabled: false` across all MVP plans until dedicated support SLA staffing is in place.*

---

## 3. GST Display, Promotions & Coupon Rules

- **GST Modes (`TaxDisplayMode`):** Supports `exclusive_gst` (default 18% GST calculated explicitly at checkout), `inclusive_gst` (GST portion transparently extracted), and `tax_exempt` (₹0 Free tier).
- **Default Launch Coupons:**
  - `WARD15`: 15% off Monthly/Yearly on `starter`, `plus`, and `pro` (max 500 redemptions).
  - `CRRI200`: Flat ₹200 off Yearly on `plus` and `pro` (max 250 redemptions).
- **Annual Savings Transparency (`computeAnnualSavings`):** Savings pills are rendered strictly when `annualEquivalentInr > 0 && annualEquivalentInr - yearlyPriceInr > 0`.

---

## 4. Conservative Infrastructure Margin & Projection Note (Labeled Estimate)

- **Free Tier Marginal Cost:** ₹0 cloud DB cost (100% browser IndexedDB).
- **Paid Tier Storage Overhead:** Case text + compressed snapshots average ~8–25 KB per structured case (~25 MB for 1,000 cases). Even at conservative Postgres + WAL/PITR replication overhead (~₹20–₹35/GB-month equivalent in `ap-south-1`), Starter (₹49), Plus (₹149), and Pro (₹299) maintain sustainable gross infrastructure margins before Razorpay fees (~2% + GST).
- All Admin Revenue/Conversion analytics remain aggregated and hashed (`NON_PHI_AGGREGATED_BILLING_ANALYTICS_ONLY`) with zero clinical text exposure.
