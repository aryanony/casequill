import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COUPONS,
  DEFAULT_DYNAMIC_PLANS,
  GB,
  MB,
  computeAnnualSavings,
  computeCheckoutBreakdown,
  createDefaultPricingCatalogueBundle,
  formatInr,
  formatStorageQuotaLabel,
  validateAndApplyCoupon,
  validatePricingCatalogueBundle,
} from '@casequill/config';

describe('Stage 19 — Dynamic Pricing Engine, GST Breakdown, Coupons & Bundle Validation', () => {
  it('defines accurate student-friendly INR defaults and MVP availability for all tiers', () => {
    const free = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'free')!;
    const starter = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'starter')!;
    const plus = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'plus')!;
    const pro = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'pro')!;
    const future = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'institution_future')!;

    expect(free.pricing.monthlyPriceInr).toBe(0);
    expect(free.maxActiveCases).toBe(15);
    expect(free.cloudSyncEnabled).toBe(false);
    expect(free.maxActiveDevices).toBe(1);

    expect(starter.pricing.monthlyPriceInr).toBe(49);
    expect(starter.pricing.yearlyPriceInr).toBe(499);
    expect(starter.maxActiveCases).toBe(250);
    expect(starter.cloudStorageQuotaBytes).toBe(500 * MB);
    expect(starter.maxActiveDevices).toBe(2);
    expect(starter.backupRetentionDays).toBe(30);
    expect(starter.bulkExportEnabled).toBe(false);

    expect(plus.recommended).toBe(true);
    expect(plus.badgeLabel).toBe('Recommended');
    expect(plus.pricing.monthlyPriceInr).toBe(149);
    expect(plus.pricing.yearlyPriceInr).toBe(1499);
    expect(plus.maxActiveCases).toBe(1000);
    expect(plus.cloudStorageQuotaBytes).toBe(2 * GB);
    expect(plus.maxActiveDevices).toBe(5);
    expect(plus.backupRetentionDays).toBe(90);
    expect(plus.bulkExportEnabled).toBe(true);

    expect(pro.pricing.monthlyPriceInr).toBe(299);
    expect(pro.pricing.yearlyPriceInr).toBe(2999);
    expect(pro.maxActiveCases).toBe(5000);
    expect(pro.cloudStorageQuotaBytes).toBe(10 * GB);
    expect(pro.maxActiveDevices).toBe(10);
    expect(pro.backupRetentionDays).toBe(180);
    expect(pro.advancedExportsEnabled).toBe(true);
    expect(pro.prioritySupportEnabled).toBe(false); // Planned feature until live SLA staffed

    expect(future.isEnabledInMvp).toBe(false);
    expect(future.visibility).toBe('archived');
  });

  it('computes annual savings transparently and hides savings when zero or negative', () => {
    const starterSavings = computeAnnualSavings(49, 499);
    expect(starterSavings.hasPositiveSavings).toBe(true);
    expect(starterSavings.annualEquivalentInr).toBe(588);
    expect(starterSavings.savingsInr).toBe(89);
    expect(starterSavings.savingsPct).toBe(15);

    const zeroSavings = computeAnnualSavings(0, 0);
    expect(zeroSavings.hasPositiveSavings).toBe(false);

    const negativeSavings = computeAnnualSavings(49, 650);
    expect(negativeSavings.hasPositiveSavings).toBe(false);
    expect(negativeSavings.savingsInr).toBe(0);
    expect(negativeSavings.savingsPct).toBe(0);
  });

  it('calculates checkout breakdown accurately across GST display modes and coupon rules', () => {
    const plus = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'plus')!;
    const ward15 = DEFAULT_COUPONS.find((c) => c.code === 'WARD15')!;
    const crri200 = DEFAULT_COUPONS.find((c) => c.code === 'CRRI200')!;

    // Plus yearly ₹1,499 - ₹200 CRRI200 = ₹1,299 + 18% GST (₹234) = ₹1,533
    const yearlyWithCrri = computeCheckoutBreakdown({
      plan: plus,
      interval: 'yearly',
      coupon: crri200,
    });
    expect(yearlyWithCrri.listPriceInr).toBe(1499);
    expect(yearlyWithCrri.couponDiscountInr).toBe(200);
    expect(yearlyWithCrri.subtotalAfterDiscountInr).toBe(1299);
    expect(yearlyWithCrri.taxAmountInr).toBe(234);
    expect(yearlyWithCrri.totalPayableInr).toBe(1533);
    expect(yearlyWithCrri.couponAppliedCode).toBe('CRRI200');

    // WARD15 on Plus monthly: ₹149 - 15% (₹22) = ₹127 + 18% GST (₹23) = ₹150
    const monthlyWithWard15 = computeCheckoutBreakdown({
      plan: plus,
      interval: 'monthly',
      coupon: ward15,
    });
    expect(monthlyWithWard15.couponDiscountInr).toBe(22);
    expect(monthlyWithWard15.subtotalAfterDiscountInr).toBe(127);
    expect(monthlyWithWard15.taxAmountInr).toBe(23);
    expect(monthlyWithWard15.totalPayableInr).toBe(150);

    // Inclusive GST breakdown extracts GST portion cleanly without inflating total
    const inclusivePlan = {
      ...plus,
      pricing: {
        ...plus.pricing,
        monthlyPriceInr: 118,
        taxDisplayMode: 'inclusive_gst' as const,
        gstRatePct: 18,
      },
    };
    const inclusiveQuote = computeCheckoutBreakdown({ plan: inclusivePlan, interval: 'monthly' });
    expect(inclusiveQuote.totalPayableInr).toBe(118);
    expect(inclusiveQuote.taxAmountInr).toBe(18);

    // Expired or exhausted coupons are cleanly rejected
    const expiredCoupon = { ...ward15, expiresAt: '2020-01-01T00:00:00.000Z' };
    const expiredRes = validateAndApplyCoupon({
      baseAmountInr: 149,
      coupon: expiredCoupon,
      planTier: 'plus',
      interval: 'monthly',
      nowIso: '2026-06-01T00:00:00.000Z',
    });
    expect(expiredRes.valid).toBe(false);
    expect(expiredRes.discountInr).toBe(0);
  });

  it('rejects invalid catalogue changes and formats INR and storage quotas consistently', () => {
    const bundle = createDefaultPricingCatalogueBundle();
    expect(validatePricingCatalogueBundle(bundle).valid).toBe(true);

    // Reject duplicate slugs, negative prices, multiple recommended, yearly > 12x monthly, enabled planned feature
    const broken = createDefaultPricingCatalogueBundle();
    broken.plans[1].pricing.monthlyPriceInr = -1;
    broken.plans[1].recommended = true;
    broken.plans[2].slug = 'starter';
    broken.plans[3].pricing.yearlyPriceInr = broken.plans[3].pricing.monthlyPriceInr * 13;
    broken.features.find((f) => f.key === 'priority_support')!.enabled = true;

    const validation = validatePricingCatalogueBundle(broken);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThanOrEqual(5);

    expect(formatInr(1499)).toBe('₹1,499');
    expect(formatStorageQuotaLabel(500 * MB)).toBe('500 MB');
    expect(formatStorageQuotaLabel(2 * GB)).toBe('2 GB');
  });
});
