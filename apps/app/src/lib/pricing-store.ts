/**
 * Shared Dynamic Pricing Catalogue, Coupon Engine, Sandbox Account Subscription,
 * Non-PHI Subscriber Preview Ledger, and Real-Time Cross-Surface Sync Store.
 *
 * Syncs Admin Draft -> Published Pricing changes immediately to the Public Website (/pricing)
 * and Clinical App (quotas, checkout modal, Account Storage & Billing) via localStorage
 * and BroadcastChannel, while optionally hydrating/syncing with /api/v1/pricing when online.
 */

import { useEffect, useState } from 'react';
import {
  DEFAULT_COUPONS,
  computeCheckoutBreakdown,
  convertDynamicPlanToLegacyDefinition,
  createDefaultPricingCatalogueBundle,
  validatePricingCatalogueBundle,
  type CheckoutQuoteBreakdown,
  type PlanEntitlementDefinition,
  type PlanTierId,
} from '@casequill/config';
import type {
  BillingInterval,
  CouponDefinition,
  DynamicPlanConfig,
  InvoiceRecord,
  PaymentTransactionRecord,
  PricingCatalogueBundle,
  SubscriptionStatus,
} from '@casequill/schemas';
import {
  computeLocalWalletSummary,
  debitLocalWalletCredit,
  readGrowthState,
} from './growth-store.ts';

const PUBLISHED_CATALOGUE_KEY = 'casequill.pricing.published.v2';
const DRAFT_CATALOGUE_KEY = 'casequill.pricing.draft.v2';
const COUPONS_STORAGE_KEY = 'casequill.pricing.coupons.v2';
const ACCOUNT_SUBSCRIPTION_KEY = 'casequill.account.subscription.v1';
const SUBSCRIBER_LEDGER_KEY = 'casequill.admin.subscribers_ledger.v1';
const PRICING_CHANNEL_NAME = 'casequill-pricing-sync';
const PRICING_EVENT_NAME = 'casequill:pricing-updated';

export interface AccountSubscriptionState {
  planTier: PlanTierId;
  billingInterval: BillingInterval;
  status: SubscriptionStatus;
  cloudConsentGranted: boolean;
  cloudConsentGrantedAt: string | null;
  startedAt: string | null;
  renewalDate: string | null;
  cancelAtPeriodEnd: boolean;
  lastCouponCode: string | null;
  gatewayMode: 'sandbox_mock_no_credentials' | 'razorpay_live';
  transactions: PaymentTransactionRecord[];
  invoices: InvoiceRecord[];
}

export interface NonPhiSubscriberEntry {
  userHash: string;
  planTier: PlanTierId;
  billingInterval: BillingInterval;
  status: SubscriptionStatus;
  activeCaseCount: number;
  cloudBytesUsed: number;
  deviceCount: number;
  latestInvoiceNumber: string | null;
  latestPaidInr: number;
  promoOverrideCode: string | null;
  updatedAt: string;
}

export interface LiveBillingAnalyticsSummary {
  ledgerMode: 'SANDBOX_PREVIEW_NO_GATEWAY_CREDENTIALS' | 'LIVE_GATEWAY';
  disclaimer: string;
  totalAccounts: number;
  paidAccounts: number;
  freeAccounts: number;
  conversionRatePct: number;
  estimatedMrrInr: number;
  estimatedArrInr: number;
  grossBilledInr: number;
  netCollectedInr: number;
  refundedInr: number;
  failedPaymentCount: number;
  pastDueCount: number;
  cancelledCount: number;
  totalCouponRedemptions: number;
  arppuInr: number;
  planDistribution: Record<PlanTierId, number>;
  revenueByPlanInr: Record<PlanTierId, number>;
  storageBytesByPlan: Record<PlanTierId, number>;
}

function canUseDomStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function emitPricingBroadcast(reason: string) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(PRICING_EVENT_NAME, { detail: { reason } }));
  } catch {
    // Ignore event errors
  }
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(PRICING_CHANNEL_NAME);
      ch.postMessage({ reason, at: Date.now() });
      ch.close();
    }
  } catch {
    // BroadcastChannel unavailable in restricted contexts
  }
}

export function readPublishedPricingCatalogue(): PricingCatalogueBundle {
  if (!canUseDomStorage()) return createDefaultPricingCatalogueBundle();
  try {
    const raw = window.localStorage.getItem(PUBLISHED_CATALOGUE_KEY);
    if (!raw) return createDefaultPricingCatalogueBundle();
    const parsed = JSON.parse(raw) as PricingCatalogueBundle;
    if (!parsed || !Array.isArray(parsed.plans) || parsed.plans.length === 0) {
      return createDefaultPricingCatalogueBundle();
    }
    return parsed;
  } catch {
    return createDefaultPricingCatalogueBundle();
  }
}

export function readDraftPricingCatalogue(): PricingCatalogueBundle {
  if (!canUseDomStorage()) return createDefaultPricingCatalogueBundle();
  try {
    const raw = window.localStorage.getItem(DRAFT_CATALOGUE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PricingCatalogueBundle;
      if (parsed && Array.isArray(parsed.plans) && parsed.plans.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to published
  }
  const pub = readPublishedPricingCatalogue();
  return {
    ...cloneJson(pub),
    status: 'draft',
  };
}

export function saveDraftPricingCatalogue(draft: PricingCatalogueBundle): PricingCatalogueBundle {
  const next: PricingCatalogueBundle = {
    ...cloneJson(draft),
    status: 'draft',
    updatedAt: new Date().toISOString(),
  };
  if (canUseDomStorage()) {
    window.localStorage.setItem(DRAFT_CATALOGUE_KEY, JSON.stringify(next));
  }
  emitPricingBroadcast('draft_saved');
  return next;
}

export function publishDraftPricingCatalogue(
  draft: PricingCatalogueBundle,
  actorHash = 'adm_local_ops',
): { ok: true; published: PricingCatalogueBundle } | { ok: false; errors: string[] } {
  const validation = validatePricingCatalogueBundle({
    ...draft,
    plans: draft.plans.map((p) =>
      p.visibility === 'draft' ? { ...p, visibility: 'published' } : p,
    ),
  });
  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  const prev = readPublishedPricingCatalogue();
  const now = new Date().toISOString();
  const published: PricingCatalogueBundle = {
    ...cloneJson(draft),
    publicationId: `pub_v${(prev.version ?? 1) + 1}_${Date.now().toString(36)}`,
    version: (prev.version ?? 1) + 1,
    status: 'published',
    publishedAt: now,
    updatedAt: now,
    updatedByHash: actorHash,
    plans: draft.plans.map((p) =>
      p.visibility === 'draft' ? { ...p, visibility: 'published', updatedAt: now } : { ...p, updatedAt: now },
    ),
  };

  if (canUseDomStorage()) {
    window.localStorage.setItem(PUBLISHED_CATALOGUE_KEY, JSON.stringify(published));
    window.localStorage.setItem(
      DRAFT_CATALOGUE_KEY,
      JSON.stringify({ ...cloneJson(published), status: 'draft' }),
    );
  }
  emitPricingBroadcast('published');
  return { ok: true, published };
}

export function resetPublishedPricingFromDefaults(): PricingCatalogueBundle {
  const defaults = createDefaultPricingCatalogueBundle();
  if (canUseDomStorage()) {
    window.localStorage.setItem(PUBLISHED_CATALOGUE_KEY, JSON.stringify(defaults));
    window.localStorage.setItem(
      DRAFT_CATALOGUE_KEY,
      JSON.stringify({ ...cloneJson(defaults), status: 'draft' }),
    );
  }
  emitPricingBroadcast('reset_defaults');
  return defaults;
}

export function readCouponsStore(): CouponDefinition[] {
  if (!canUseDomStorage()) return cloneJson(DEFAULT_COUPONS);
  try {
    const raw = window.localStorage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) return cloneJson(DEFAULT_COUPONS);
    const parsed = JSON.parse(raw) as CouponDefinition[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : cloneJson(DEFAULT_COUPONS);
  } catch {
    return cloneJson(DEFAULT_COUPONS);
  }
}

export function saveCouponsStore(coupons: CouponDefinition[]): CouponDefinition[] {
  const normalized = coupons.map((c) => ({
    ...c,
    code: c.code.trim().toUpperCase(),
  }));
  if (canUseDomStorage()) {
    window.localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(normalized));
  }
  emitPricingBroadcast('coupons_updated');
  return normalized;
}

export function findCouponByCode(code: string): CouponDefinition | null {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return null;
  return readCouponsStore().find((c) => c.code.toUpperCase() === trimmed) ?? null;
}

export function buildDefaultAccountSubscription(): AccountSubscriptionState {
  return {
    planTier: 'free',
    billingInterval: 'monthly',
    status: 'active',
    cloudConsentGranted: false,
    cloudConsentGrantedAt: null,
    startedAt: null,
    renewalDate: null,
    cancelAtPeriodEnd: false,
    lastCouponCode: null,
    gatewayMode: 'sandbox_mock_no_credentials',
    transactions: [],
    invoices: [],
  };
}

export function readAccountSubscriptionState(): AccountSubscriptionState {
  if (!canUseDomStorage()) return buildDefaultAccountSubscription();
  try {
    const raw = window.localStorage.getItem(ACCOUNT_SUBSCRIPTION_KEY);
    if (!raw) return buildDefaultAccountSubscription();
    const parsed = JSON.parse(raw) as AccountSubscriptionState;
    if (!parsed || !parsed.planTier) return buildDefaultAccountSubscription();
    return parsed;
  } catch {
    return buildDefaultAccountSubscription();
  }
}

export function saveAccountSubscriptionState(
  next: AccountSubscriptionState,
): AccountSubscriptionState {
  if (canUseDomStorage()) {
    window.localStorage.setItem(ACCOUNT_SUBSCRIPTION_KEY, JSON.stringify(next));
  }
  emitPricingBroadcast('subscription_updated');
  return next;
}

function buildInitialSubscribersLedger(): NonPhiSubscriberEntry[] {
  const now = new Date().toISOString();
  return [
    {
      userHash: 'usr_9a8f12c4',
      planTier: 'free',
      billingInterval: 'monthly',
      status: 'active',
      activeCaseCount: 6,
      cloudBytesUsed: 0,
      deviceCount: 1,
      latestInvoiceNumber: null,
      latestPaidInr: 0,
      promoOverrideCode: null,
      updatedAt: now,
    },
    {
      userHash: 'usr_41b7e029',
      planTier: 'free',
      billingInterval: 'monthly',
      status: 'active',
      activeCaseCount: 12,
      cloudBytesUsed: 0,
      deviceCount: 1,
      latestInvoiceNumber: null,
      latestPaidInr: 0,
      promoOverrideCode: null,
      updatedAt: now,
    },
    {
      userHash: 'usr_7c22d910',
      planTier: 'starter',
      billingInterval: 'monthly',
      status: 'active',
      activeCaseCount: 18,
      cloudBytesUsed: 4_820_000,
      deviceCount: 2,
      latestInvoiceNumber: 'CQ-INV-2026-0001',
      latestPaidInr: 49,
      promoOverrideCode: null,
      updatedAt: now,
    },
    {
      userHash: 'usr_2e55a198',
      planTier: 'plus',
      billingInterval: 'yearly',
      status: 'active',
      activeCaseCount: 42,
      cloudBytesUsed: 24_600_000,
      deviceCount: 3,
      latestInvoiceNumber: 'CQ-INV-2026-0002',
      latestPaidInr: 1499,
      promoOverrideCode: null,
      updatedAt: now,
    },
  ];
}

export function readSubscribersLedger(): NonPhiSubscriberEntry[] {
  if (!canUseDomStorage()) return buildInitialSubscribersLedger();
  try {
    const raw = window.localStorage.getItem(SUBSCRIBER_LEDGER_KEY);
    if (!raw) return buildInitialSubscribersLedger();
    const parsed = JSON.parse(raw) as NonPhiSubscriberEntry[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildInitialSubscribersLedger();
  } catch {
    return buildInitialSubscribersLedger();
  }
}

export function saveSubscribersLedger(entries: NonPhiSubscriberEntry[]): NonPhiSubscriberEntry[] {
  if (canUseDomStorage()) {
    window.localStorage.setItem(SUBSCRIBER_LEDGER_KEY, JSON.stringify(entries));
  }
  emitPricingBroadcast('ledger_updated');
  return entries;
}

export function checkoutSandboxSubscription(params: {
  targetPlan: PlanTierId;
  interval: BillingInterval;
  couponCode?: string;
  applyWalletCredit?: boolean;
  cloudConsentGranted: boolean;
}): {
  ok: true;
  subscription: AccountSubscriptionState;
  quote: CheckoutQuoteBreakdown;
  invoice: InvoiceRecord | null;
} | {
  ok: false;
  message: string;
} {
  const bundle = readPublishedPricingCatalogue();
  const plan = bundle.plans.find((p) => p.id === params.targetPlan);
  if (!plan || !plan.isEnabledInMvp || plan.visibility === 'archived') {
    return { ok: false, message: 'Selected plan is unavailable in the published catalogue.' };
  }
  if (plan.id !== 'free' && !params.cloudConsentGranted) {
    return {
      ok: false,
      message: 'Explicit Cloud Upload Consent is required before enabling paid cloud sync.',
    };
  }

  const paidInterval: 'monthly' | 'yearly' = params.interval === 'yearly' ? 'yearly' : 'monthly';
  const coupon = params.couponCode ? findCouponByCode(params.couponCode) : null;
  const rawQuote = computeCheckoutBreakdown({
    plan,
    interval: paidInterval,
    coupon,
  });

  const walletSummary = computeLocalWalletSummary(readGrowthState());
  const requestedWalletPaise =
    params.applyWalletCredit && walletSummary.availableBalanceInrPaise > 0
      ? Math.min(walletSummary.availableBalanceInrPaise, Math.max(0, rawQuote.totalPayableInr * 100))
      : 0;
  const appliedWalletInr =
    requestedWalletPaise > 0
      ? Math.floor(debitLocalWalletCredit(requestedWalletPaise, `Applied at ${plan.shortLabel} checkout`) / 100)
      : 0;
  const finalPayableInr = Math.max(0, rawQuote.totalPayableInr - appliedWalletInr);

  const quote: CheckoutQuoteBreakdown = {
    ...rawQuote,
    totalDiscountInr: rawQuote.totalDiscountInr + appliedWalletInr,
    totalPayableInr: finalPayableInr,
  };

  const now = new Date();
  const nowIso = now.toISOString();
  const renewal = new Date(
    now.getTime() + (params.interval === 'yearly' ? 365 : 30) * 86_400_000,
  ).toISOString();

  const current = readAccountSubscriptionState();

  if (plan.id === 'free') {
    const nextFree: AccountSubscriptionState = {
      ...current,
      planTier: 'free',
      billingInterval: 'monthly',
      status: current.planTier === 'free' ? 'active' : 'downgraded_read_only',
      cancelAtPeriodEnd: false,
      renewalDate: null,
    };
    saveAccountSubscriptionState(nextFree);
    return { ok: true, subscription: nextFree, quote, invoice: null };
  }

  if (quote.couponAppliedCode) {
    const coupons = readCouponsStore().map((c) =>
      c.code.toUpperCase() === quote.couponAppliedCode?.toUpperCase()
        ? { ...c, redemptionCount: c.redemptionCount + 1 }
        : c,
    );
    saveCouponsStore(coupons);
  }

  const txId = `tx_sbx_${Date.now().toString(36)}`;
  const invId = `inv_${Date.now().toString(36)}`;
  const invNumber = `CQ-SBX-${now.getFullYear()}-${String(current.invoices.length + 1).padStart(4, '0')}`;

  const tx: PaymentTransactionRecord = {
    transactionId: txId,
    ownerId: 'usr_local_device',
    subscriptionId: 'sub_local_preview',
    orderId: `order_sbx_${Date.now().toString(36)}`,
    provider: 'razorpay_sandbox',
    planTier: plan.id,
    billingInterval: params.interval,
    currency: 'INR',
    baseAmountInr: quote.listPriceInr,
    discountInr: quote.totalDiscountInr,
    taxInr: quote.taxAmountInr,
    totalAmountInr: quote.totalPayableInr,
    refundedAmountInr: 0,
    couponCode: quote.couponAppliedCode,
    status: 'captured',
    failureReason: null,
    createdAt: nowIso,
    settledAt: nowIso,
  };

  const invoice: InvoiceRecord = {
    invoiceId: invId,
    invoiceNumber: invNumber,
    ownerId: 'usr_local_device',
    transactionId: txId,
    planTier: plan.id,
    planName: plan.name,
    billingInterval: params.interval,
    currency: 'INR',
    subtotalInr: quote.listPriceInr,
    discountInr: quote.totalDiscountInr,
    taxInr: quote.taxAmountInr,
    totalInr: quote.totalPayableInr,
    taxMode: quote.taxDisplayMode,
    status: 'paid',
    issuedAt: nowIso,
  };

  const nextState: AccountSubscriptionState = {
    planTier: plan.id,
    billingInterval: params.interval,
    status: 'active',
    cloudConsentGranted: true,
    cloudConsentGrantedAt: current.cloudConsentGrantedAt ?? nowIso,
    startedAt: current.startedAt ?? nowIso,
    renewalDate: renewal,
    cancelAtPeriodEnd: false,
    lastCouponCode: quote.couponAppliedCode,
    gatewayMode: 'sandbox_mock_no_credentials',
    transactions: [tx, ...current.transactions],
    invoices: [invoice, ...current.invoices],
  };
  saveAccountSubscriptionState(nextState);

  // Reflect local preview user inside admin sandbox subscriber ledger
  const ledger = readSubscribersLedger();
  const idx = ledger.findIndex((s) => s.userHash === 'usr_local_device');
  const ledgerEntry: NonPhiSubscriberEntry = {
    userHash: 'usr_local_device',
    planTier: plan.id,
    billingInterval: params.interval,
    status: 'active',
    activeCaseCount: idx >= 0 ? ledger[idx].activeCaseCount : 1,
    cloudBytesUsed: idx >= 0 ? ledger[idx].cloudBytesUsed : 12_400,
    deviceCount: 1,
    latestInvoiceNumber: invNumber,
    latestPaidInr: quote.totalPayableInr,
    promoOverrideCode: quote.couponAppliedCode,
    updatedAt: nowIso,
  };
  if (idx >= 0) {
    ledger[idx] = ledgerEntry;
  } else {
    ledger.unshift(ledgerEntry);
  }
  saveSubscribersLedger(ledger);

  return { ok: true, subscription: nextState, quote, invoice };
}

export function cancelAccountSubscriptionLocally(mode: 'at_period_end' | 'immediate_downgrade'): AccountSubscriptionState {
  const current = readAccountSubscriptionState();
  const nowIso = new Date().toISOString();
  const next: AccountSubscriptionState =
    mode === 'immediate_downgrade'
      ? {
          ...current,
          planTier: 'free',
          billingInterval: 'monthly',
          status: 'downgraded_read_only',
          cancelAtPeriodEnd: false,
          renewalDate: null,
        }
      : {
          ...current,
          status: 'cancelled',
          cancelAtPeriodEnd: true,
        };
  saveAccountSubscriptionState(next);

  const ledger = readSubscribersLedger().map((s) =>
    s.userHash === 'usr_local_device'
      ? {
          ...s,
          planTier: next.planTier,
          status: next.status,
          updatedAt: nowIso,
        }
      : s,
  );
  saveSubscribersLedger(ledger);
  return next;
}

export function applyAdminSubscriberAction(params: {
  userHash: string;
  action: 'set_plan' | 'grant_promo' | 'cancel_revoke' | 'record_refund';
  planTier?: PlanTierId;
  promoCode?: string;
}): NonPhiSubscriberEntry[] {
  const nowIso = new Date().toISOString();
  const ledger = readSubscribersLedger().map((entry) => {
    if (entry.userHash !== params.userHash) return entry;
    if (params.action === 'set_plan' && params.planTier) {
      return {
        ...entry,
        planTier: params.planTier,
        status: (params.planTier === 'free' ? 'downgraded_read_only' : 'active') as SubscriptionStatus,
        updatedAt: nowIso,
      };
    }
    if (params.action === 'grant_promo') {
      return {
        ...entry,
        promoOverrideCode: (params.promoCode || 'ADMIN_GRANT').toUpperCase(),
        updatedAt: nowIso,
      };
    }
    if (params.action === 'cancel_revoke') {
      return {
        ...entry,
        planTier: 'free' as PlanTierId,
        status: 'downgraded_read_only' as SubscriptionStatus,
        updatedAt: nowIso,
      };
    }
    if (params.action === 'record_refund') {
      return {
        ...entry,
        planTier: 'free' as PlanTierId,
        status: 'cancelled' as SubscriptionStatus,
        latestPaidInr: 0,
        updatedAt: nowIso,
      };
    }
    return entry;
  });
  return saveSubscribersLedger(ledger);
}

export function computeLiveBillingAnalytics(): LiveBillingAnalyticsSummary {
  const bundle = readPublishedPricingCatalogue();
  const ledger = readSubscribersLedger();
  const coupons = readCouponsStore();
  const accountSub = readAccountSubscriptionState();

  const planById = new Map<PlanTierId, DynamicPlanConfig>();
  for (const p of bundle.plans) {
    planById.set(p.id, p);
  }

  const planDistribution: Record<PlanTierId, number> = {
    free: 0,
    starter: 0,
    plus: 0,
    pro: 0,
    institution_future: 0,
  };
  const revenueByPlanInr: Record<PlanTierId, number> = {
    free: 0,
    starter: 0,
    plus: 0,
    pro: 0,
    institution_future: 0,
  };
  const storageBytesByPlan: Record<PlanTierId, number> = {
    free: 0,
    starter: 0,
    plus: 0,
    pro: 0,
    institution_future: 0,
  };

  let paidAccounts = 0;
  let freeAccounts = 0;
  let estimatedMrrInr = 0;
  let pastDueCount = 0;
  let cancelledCount = 0;

  for (const entry of ledger) {
    planDistribution[entry.planTier] = (planDistribution[entry.planTier] ?? 0) + 1;
    storageBytesByPlan[entry.planTier] =
      (storageBytesByPlan[entry.planTier] ?? 0) + Math.max(0, entry.cloudBytesUsed);

    if (entry.status === 'past_due') pastDueCount += 1;
    if (entry.status === 'cancelled' || entry.status === 'downgraded_read_only') {
      cancelledCount += 1;
    }

    if (entry.planTier !== 'free' && entry.status === 'active') {
      paidAccounts += 1;
      const planCfg = planById.get(entry.planTier);
      const monthlyContrib =
        entry.billingInterval === 'yearly'
          ? Math.round((planCfg?.pricing.yearlyPriceInr ?? entry.latestPaidInr) / 12)
          : (planCfg?.pricing.monthlyPriceInr ?? entry.latestPaidInr);
      estimatedMrrInr += monthlyContrib;
      revenueByPlanInr[entry.planTier] += entry.latestPaidInr;
    } else if (entry.planTier === 'free') {
      freeAccounts += 1;
    }
  }

  let grossBilledInr = 0;
  let netCollectedInr = 0;
  let refundedInr = 0;
  let failedPaymentCount = 0;

  for (const entry of ledger) {
    if (entry.latestPaidInr > 0) {
      grossBilledInr += entry.latestPaidInr;
      if (entry.status === 'active') {
        netCollectedInr += entry.latestPaidInr;
      }
    }
  }

  for (const tx of accountSub.transactions) {
    if (tx.status === 'failed') failedPaymentCount += 1;
    if (tx.refundedAmountInr > 0) refundedInr += tx.refundedAmountInr;
  }

  const totalAccounts = ledger.length;
  const conversionRatePct =
    totalAccounts > 0 ? Number(((paidAccounts / totalAccounts) * 100).toFixed(1)) : 0;
  const arppuInr = paidAccounts > 0 ? Math.round(estimatedMrrInr / paidAccounts) : 0;
  const totalCouponRedemptions = coupons.reduce((sum, c) => sum + c.redemptionCount, 0);

  return {
    ledgerMode: 'SANDBOX_PREVIEW_NO_GATEWAY_CREDENTIALS',
    disclaimer:
      'Figures reflect actual Sandbox Ledger & configured catalogue only. Live Razorpay settlement requires merchant credentials.',
    totalAccounts,
    paidAccounts,
    freeAccounts,
    conversionRatePct,
    estimatedMrrInr,
    estimatedArrInr: estimatedMrrInr * 12,
    grossBilledInr,
    netCollectedInr,
    refundedInr,
    failedPaymentCount,
    pastDueCount,
    cancelledCount,
    totalCouponRedemptions,
    arppuInr,
    planDistribution,
    revenueByPlanInr,
    storageBytesByPlan,
  };
}

export function getPublishedPlanEntitlement(
  tier: PlanTierId,
  bundle?: PricingCatalogueBundle,
): PlanEntitlementDefinition {
  const source = bundle ?? readPublishedPricingCatalogue();
  const matched = source.plans.find((p) => p.id === tier) ?? source.plans.find((p) => p.id === 'free');
  if (matched) {
    return convertDynamicPlanToLegacyDefinition(matched);
  }
  const fallback = createDefaultPricingCatalogueBundle().plans[0];
  return convertDynamicPlanToLegacyDefinition(fallback);
}

/**
 * React hook subscribed to live Published Pricing Catalogue & Account Subscription state.
 * Updates automatically across components & tabs whenever Admin publishes a plan/price change.
 */
export function usePublishedPricingState() {
  const [catalogue, setCatalogue] = useState<PricingCatalogueBundle>(() =>
    readPublishedPricingCatalogue(),
  );
  const [coupons, setCoupons] = useState<CouponDefinition[]>(() => readCouponsStore());
  const [subscription, setSubscription] = useState<AccountSubscriptionState>(() =>
    readAccountSubscriptionState(),
  );

  useEffect(() => {
    const syncAll = () => {
      setCatalogue(readPublishedPricingCatalogue());
      setCoupons(readCouponsStore());
      setSubscription(readAccountSubscriptionState());
    };

    const onStorage = (ev: StorageEvent) => {
      if (
        !ev.key ||
        ev.key.startsWith('casequill.pricing.') ||
        ev.key === ACCOUNT_SUBSCRIPTION_KEY
      ) {
        syncAll();
      }
    };

    window.addEventListener(PRICING_EVENT_NAME, syncAll);
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(PRICING_CHANNEL_NAME);
        channel.onmessage = () => syncAll();
      }
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener(PRICING_EVENT_NAME, syncAll);
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, []);

  const growthState = readGrowthState();
  const activePreviewTier =
    subscription.planTier === 'free' &&
    growthState.activeFriendPreview &&
    growthState.activeFriendPreview.expiresAt > new Date().toISOString()
      ? growthState.activeFriendPreview.planTier
      : null;

  const effectiveTier = activePreviewTier ?? subscription.planTier;

  const currentPlanConfig =
    catalogue.plans.find((p) => p.id === effectiveTier) ??
    catalogue.plans.find((p) => p.id === 'free') ??
    catalogue.plans[0];

  const currentLimits = getPublishedPlanEntitlement(effectiveTier, catalogue);

  return {
    catalogue,
    coupons,
    subscription,
    currentPlanConfig,
    currentLimits,
    activePreviewTier,
  };
}
