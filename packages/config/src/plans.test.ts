import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COUPONS,
  DEFAULT_DYNAMIC_PLANS,
  computeAnnualSavings,
  computeCheckoutBreakdown,
  createDefaultPricingCatalogueBundle,
  validateAndApplyCoupon,
  validatePricingCatalogueBundle,
} from './plans';

test('annual savings calculation hides badge when savings are zero or negative', () => {
  const plusSavings = computeAnnualSavings(149, 1499);
  assert.equal(plusSavings.hasPositiveSavings, true);
  assert.equal(plusSavings.annualEquivalentInr, 1788);
  assert.equal(plusSavings.savingsInr, 289);
  assert.equal(plusSavings.savingsPct, 16);

  const freeSavings = computeAnnualSavings(0, 0);
  assert.equal(freeSavings.hasPositiveSavings, false);
  assert.equal(freeSavings.savingsInr, 0);

  const overpricedSavings = computeAnnualSavings(100, 1200);
  assert.equal(overpricedSavings.hasPositiveSavings, false);
  assert.equal(overpricedSavings.savingsInr, 0);
});

test('checkout breakdown calculates exclusive_gst, inclusive_gst, and tax_exempt modes accurately', () => {
  const plusPlan = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'plus')!;
  const starterPlan = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'starter')!;
  const freePlan = DEFAULT_DYNAMIC_PLANS.find((p) => p.id === 'free')!;

  // Exclusive GST (18% on ₹149 = ₹27 -> ₹176)
  const exclQuote = computeCheckoutBreakdown({
    plan: plusPlan,
    interval: 'monthly',
  });
  assert.equal(exclQuote.listPriceInr, 149);
  assert.equal(exclQuote.taxAmountInr, 27);
  assert.equal(exclQuote.totalPayableInr, 176);

  // Inclusive GST
  const inclPlan = {
    ...starterPlan,
    pricing: { ...starterPlan.pricing, taxDisplayMode: 'inclusive_gst' as const, monthlyPriceInr: 118, gstRatePct: 18 },
  };
  const inclQuote = computeCheckoutBreakdown({ plan: inclPlan, interval: 'monthly' });
  assert.equal(inclQuote.totalPayableInr, 118);
  assert.equal(inclQuote.taxAmountInr, 18);

  // Free tax_exempt
  const freeQuote = computeCheckoutBreakdown({ plan: freePlan, interval: 'monthly' });
  assert.equal(freeQuote.totalPayableInr, 0);
  assert.equal(freeQuote.taxAmountInr, 0);
});

test('coupon engine applies WARD15 and CRRI200 with interval and plan restrictions', () => {
  const ward15 = DEFAULT_COUPONS.find((c) => c.code === 'WARD15')!;
  const crri200 = DEFAULT_COUPONS.find((c) => c.code === 'CRRI200')!;

  const starterMonthly = validateAndApplyCoupon({
    baseAmountInr: 49,
    coupon: ward15,
    planTier: 'starter',
    interval: 'monthly',
  });
  assert.equal(starterMonthly.valid, true);
  assert.equal(starterMonthly.discountInr, 7);

  // CRRI200 applies only to yearly Plus/Pro
  const invalidMonthly = validateAndApplyCoupon({
    baseAmountInr: 149,
    coupon: crri200,
    planTier: 'plus',
    interval: 'monthly',
  });
  assert.equal(invalidMonthly.valid, false);

  const validYearly = validateAndApplyCoupon({
    baseAmountInr: 1499,
    coupon: crri200,
    planTier: 'plus',
    interval: 'yearly',
  });
  assert.equal(validYearly.valid, true);
  assert.equal(validYearly.discountInr, 200);
});

test('pricing bundle validator rejects negative prices, duplicate slugs, multiple recommended plans, and enabled planned features', () => {
  const base = createDefaultPricingCatalogueBundle();
  assert.equal(validatePricingCatalogueBundle(base).valid, true);

  const badBundle = createDefaultPricingCatalogueBundle();
  badBundle.plans[1].pricing.monthlyPriceInr = -10;
  badBundle.plans[1].recommended = true; // Now Starter + Plus both recommended
  badBundle.plans[2].slug = 'starter'; // Duplicate slug
  badBundle.features[badBundle.features.length - 1].enabled = true; // Priority support planned but enabled

  const res = validatePricingCatalogueBundle(badBundle);
  assert.equal(res.valid, false);
  assert.ok(res.errors.length >= 4);
});
