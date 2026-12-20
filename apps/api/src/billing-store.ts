/**
 * CaseQuill Server-Authoritative Billing, Pricing Catalogue, Coupon Engine,
 * GST-Ready Invoices, Non-PHI Subscriber Ops & Revenue Analytics Store.
 */

import crypto from 'node:crypto';
import {
  DEFAULT_COUPONS,
  computeCheckoutBreakdown,
  convertDynamicPlanToLegacyDefinition,
  createDefaultPricingCatalogueBundle,
  validateAndApplyCoupon,
  validatePricingCatalogueBundle,
  type CheckoutQuoteBreakdown,
  type PlanEntitlementDefinition,
  type PlanTierId,
} from '@casequill/config';
import type {
  BillingInterval,
  CouponDefinition,
  InvoiceRecord,
  PaymentTransactionRecord,
  PricingCatalogueBundle,
  SubscriptionStatus,
} from '@casequill/schemas';

export interface ServerSubscriptionRecord {
  subscriptionId: string;
  userId: string;
  userIdHash: string;
  planTier: PlanTierId;
  billingInterval: BillingInterval;
  status: SubscriptionStatus;
  cloudConsentGranted: boolean;
  cloudConsentGrantedAt: string | null;
  startedAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  provider: 'razorpay' | 'sandbox_mock' | 'free';
  providerSubscriptionRef: string | null;
  promoOverrideCode: string | null;
  updatedAt: string;
}

export interface PendingCheckoutOrder {
  orderId: string;
  userId: string;
  planTier: PlanTierId;
  billingInterval: BillingInterval;
  quote: CheckoutQuoteBreakdown;
  walletCreditAppliedPaise: number;
  gatewayMode: 'sandbox_mock' | 'razorpay_live';
  cloudConsentGranted: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface BillingAuditEvent {
  id: string;
  actorHash: string;
  action: string;
  targetRef: string;
  reason: string;
  outcome: 'allowed' | 'denied';
  createdAt: string;
}

function hashUser(userId: string): string {
  return `usr_${crypto.createHash('sha256').update(userId).digest('hex').slice(0, 10)}`;
}

function cloneJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export class ServerBillingStore {
  publishedCatalogue: PricingCatalogueBundle;
  draftCatalogue: PricingCatalogueBundle;
  coupons: CouponDefinition[];
  subscriptions = new Map<string, ServerSubscriptionRecord>();
  orders = new Map<string, PendingCheckoutOrder>();
  transactions: PaymentTransactionRecord[] = [];
  invoices: InvoiceRecord[] = [];
  billingAuditLogs: BillingAuditEvent[] = [];

  constructor() {
    this.publishedCatalogue = createDefaultPricingCatalogueBundle();
    this.draftCatalogue = {
      ...cloneJson(this.publishedCatalogue),
      status: 'draft',
    };
    this.coupons = cloneJson(DEFAULT_COUPONS);
  }

  getPublishedPlanDefinition(planId: PlanTierId): PlanEntitlementDefinition {
    const found =
      this.publishedCatalogue.plans.find((p) => p.id === planId) ??
      this.publishedCatalogue.plans.find((p) => p.id === 'free') ??
      this.publishedCatalogue.plans[0];
    return convertDynamicPlanToLegacyDefinition(found);
  }

  updateDraftCatalogue(nextDraft: PricingCatalogueBundle): {
    ok: true;
    draft: PricingCatalogueBundle;
    warnings: string[];
  } {
    const validation = validatePricingCatalogueBundle(nextDraft);
    const updated: PricingCatalogueBundle = {
      ...cloneJson(nextDraft),
      status: 'draft',
      updatedAt: new Date().toISOString(),
    };
    this.draftCatalogue = updated;
    return {
      ok: true,
      draft: updated,
      warnings: [...validation.errors, ...validation.warnings],
    };
  }

  publishDraftCatalogue(
    actorHash: string,
    draftInput?: PricingCatalogueBundle,
  ):
    | { ok: true; published: PricingCatalogueBundle; warnings: string[] }
    | { ok: false; errors: string[] } {
    const candidate = draftInput ? cloneJson(draftInput) : cloneJson(this.draftCatalogue);
    const now = new Date().toISOString();
    candidate.plans = candidate.plans.map((p) =>
      p.visibility === 'draft' ? { ...p, visibility: 'published', updatedAt: now } : p,
    );

    const validation = validatePricingCatalogueBundle(candidate);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const nextVer = (this.publishedCatalogue.version ?? 1) + 1;
    const published: PricingCatalogueBundle = {
      ...candidate,
      publicationId: `pub_v${nextVer}_${crypto.randomUUID().slice(0, 6)}`,
      version: nextVer,
      status: 'published',
      publishedAt: now,
      updatedAt: now,
      updatedByHash: actorHash,
    };
    this.publishedCatalogue = published;
    this.draftCatalogue = {
      ...cloneJson(published),
      status: 'draft',
    };
    return { ok: true, published, warnings: validation.warnings };
  }

  getOrInitSubscription(userId: string, defaultPlanTier: PlanTierId = 'free'): ServerSubscriptionRecord {
    const existing = this.subscriptions.get(userId);
    if (existing) return existing;
    const now = new Date().toISOString();
    const rec: ServerSubscriptionRecord = {
      subscriptionId: `sub_${crypto.randomUUID().slice(0, 12)}`,
      userId,
      userIdHash: hashUser(userId),
      planTier: defaultPlanTier,
      billingInterval: 'monthly',
      status: 'active',
      cloudConsentGranted: defaultPlanTier !== 'free',
      cloudConsentGrantedAt: defaultPlanTier !== 'free' ? now : null,
      startedAt: defaultPlanTier !== 'free' ? now : null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      provider: defaultPlanTier === 'free' ? 'free' : 'sandbox_mock',
      providerSubscriptionRef: null,
      promoOverrideCode: null,
      updatedAt: now,
    };
    this.subscriptions.set(userId, rec);
    return rec;
  }

  syncSubscriptionFromEntitlement(params: {
    userId: string;
    planTier: PlanTierId;
    status: SubscriptionStatus;
    interval?: BillingInterval;
    cloudConsentGranted?: boolean;
  }): ServerSubscriptionRecord {
    const cur = this.getOrInitSubscription(params.userId, params.planTier);
    const now = new Date().toISOString();
    const updated: ServerSubscriptionRecord = {
      ...cur,
      planTier: params.planTier,
      status: params.status,
      billingInterval: params.interval ?? cur.billingInterval,
      cloudConsentGranted:
        params.cloudConsentGranted !== undefined
          ? params.cloudConsentGranted
          : cur.cloudConsentGranted || params.planTier !== 'free',
      cloudConsentGrantedAt:
        cur.cloudConsentGrantedAt ?? (params.planTier !== 'free' ? now : null),
      updatedAt: now,
    };
    this.subscriptions.set(params.userId, updated);
    return updated;
  }

  validateCouponForPlan(params: {
    code: string;
    planTier: PlanTierId;
    interval: BillingInterval;
  }) {
    const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
    if (!plan) {
      return { valid: false, reason: 'Plan not found.', discountInr: 0, quote: null };
    }
    const coupon = this.coupons.find(
      (c) => c.code.toUpperCase() === params.code.trim().toUpperCase(),
    );
    const paidInterval: 'monthly' | 'yearly' =
      params.interval === 'yearly' ? 'yearly' : 'monthly';
    const quote = computeCheckoutBreakdown({
      plan,
      interval: paidInterval,
      coupon,
    });
    const baseAfterPromo = Math.max(0, quote.listPriceInr - quote.promoDiscountInr);
    const res = validateAndApplyCoupon({
      baseAmountInr: baseAfterPromo,
      coupon,
      planTier: plan.id,
      interval: paidInterval,
    });
    return {
      valid: res.valid,
      reason: res.reason,
      discountInr: res.discountInr,
      quote,
    };
  }

  createCheckoutOrder(params: {
    userId: string;
    planTier: PlanTierId;
    interval: BillingInterval;
    couponCode?: string;
    walletCreditAppliedPaise?: number;
    cloudConsentGranted: boolean;
    hasLiveGatewayCredentials: boolean;
    allowSandbox: boolean;
  }):
    | { ok: true; order: PendingCheckoutOrder }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
    if (!plan || !plan.isEnabledInMvp || plan.visibility !== 'published') {
      return {
        ok: false,
        httpStatus: 400,
        code: 'PLAN_UNAVAILABLE',
        message: 'Selected plan is not currently available for checkout.',
      };
    }

    if (plan.id !== 'free' && !params.cloudConsentGranted) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'CLOUD_CONSENT_REQUIRED',
        message: 'Explicit Cloud Upload Consent is required before activating cloud storage.',
      };
    }

    if (!params.hasLiveGatewayCredentials && !params.allowSandbox) {
      return {
        ok: false,
        httpStatus: 503,
        code: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
        message:
          'Razorpay merchant credentials are not configured in this environment. Live checkout is blocked cleanly.',
      };
    }

    const coupon = params.couponCode
      ? this.coupons.find((c) => c.code.toUpperCase() === params.couponCode?.trim().toUpperCase())
      : undefined;
    if (params.couponCode && !coupon) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'COUPON_INVALID',
        message: 'Provided coupon code is not recognised.',
      };
    }

    const paidInterval: 'monthly' | 'yearly' =
      params.interval === 'yearly' ? 'yearly' : 'monthly';
    const baseQuote = computeCheckoutBreakdown({
      plan,
      interval: paidInterval,
      coupon,
    });

    if (params.couponCode && !baseQuote.couponAppliedCode) {
      const check = this.validateCouponForPlan({
        code: params.couponCode,
        planTier: plan.id,
        interval: paidInterval,
      });
      return {
        ok: false,
        httpStatus: 400,
        code: 'COUPON_INVALID',
        message: check.reason ?? 'Coupon is not eligible for the selected plan or interval.',
      };
    }

    const maxPayablePaise = Math.max(0, Math.round(baseQuote.totalPayableInr * 100));
    const appliedWalletPaise = Math.min(
      maxPayablePaise,
      Math.max(0, Math.trunc(params.walletCreditAppliedPaise ?? 0)),
    );
    const appliedWalletInr = Math.floor(appliedWalletPaise / 100);
    const quote: CheckoutQuoteBreakdown =
      appliedWalletInr > 0
        ? {
            ...baseQuote,
            totalPayableInr: Math.max(0, baseQuote.totalPayableInr - appliedWalletInr),
          }
        : baseQuote;

    const order: PendingCheckoutOrder = {
      orderId: `ord_${crypto.randomUUID().slice(0, 12)}`,
      userId: params.userId,
      planTier: plan.id,
      billingInterval: params.interval,
      quote,
      walletCreditAppliedPaise: appliedWalletPaise,
      gatewayMode: params.hasLiveGatewayCredentials ? 'razorpay_live' : 'sandbox_mock',
      cloudConsentGranted: params.cloudConsentGranted,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    this.orders.set(order.orderId, order);
    return { ok: true, order };
  }

  completeOrderAndIssueInvoice(params: {
    orderId: string;
    userId: string;
    providerPaymentId?: string;
    isSandbox: boolean;
  }):
    | {
        ok: true;
        subscription: ServerSubscriptionRecord;
        transaction: PaymentTransactionRecord;
        invoice: InvoiceRecord;
      }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const order = this.orders.get(params.orderId);
    if (!order || order.userId !== params.userId) {
      return {
        ok: false,
        httpStatus: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Checkout order not found for this account.',
      };
    }
    if (order.completedAt) {
      return {
        ok: false,
        httpStatus: 409,
        code: 'ORDER_ALREADY_SETTLED',
        message: 'This checkout order has already been completed.',
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    order.completedAt = nowIso;

    if (order.quote.couponAppliedCode) {
      const coupon = this.coupons.find(
        (c) => c.code.toUpperCase() === order.quote.couponAppliedCode?.toUpperCase(),
      );
      if (coupon) {
        coupon.redemptionCount += 1;
      }
    }

    const sub = this.getOrInitSubscription(order.userId, 'free');
    const periodEnd = new Date(
      now.getTime() + (order.billingInterval === 'yearly' ? 365 : 30) * 86_400_000,
    ).toISOString();

    const nextSub: ServerSubscriptionRecord = {
      ...sub,
      planTier: order.planTier,
      billingInterval: order.billingInterval,
      status: 'active',
      cloudConsentGranted: order.cloudConsentGranted,
      cloudConsentGrantedAt: sub.cloudConsentGrantedAt ?? nowIso,
      startedAt: sub.startedAt ?? nowIso,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      provider: params.isSandbox ? 'sandbox_mock' : 'razorpay',
      updatedAt: nowIso,
    };
    this.subscriptions.set(order.userId, nextSub);

    const tx: PaymentTransactionRecord = {
      transactionId: `tx_${crypto.randomUUID().slice(0, 12)}`,
      ownerId: order.userId,
      subscriptionId: nextSub.subscriptionId,
      orderId: order.orderId,
      provider: params.isSandbox ? 'razorpay_sandbox' : 'razorpay_live',
      planTier: order.planTier,
      billingInterval: order.billingInterval,
      currency: 'INR',
      baseAmountInr: order.quote.listPriceInr,
      discountInr: order.quote.totalDiscountInr,
      taxInr: order.quote.taxAmountInr,
      totalAmountInr: order.quote.totalPayableInr,
      refundedAmountInr: 0,
      couponCode: order.quote.couponAppliedCode,
      status: 'captured',
      failureReason: null,
      createdAt: nowIso,
      settledAt: nowIso,
    };
    this.transactions.unshift(tx);

    const invoice: InvoiceRecord = {
      invoiceId: `inv_${crypto.randomUUID().slice(0, 10)}`,
      invoiceNumber: `CQ-INV-${now.getFullYear()}-${String(this.invoices.length + 1).padStart(4, '0')}`,
      ownerId: order.userId,
      transactionId: tx.transactionId,
      planTier: order.planTier,
      planName: order.quote.planName,
      billingInterval: order.billingInterval,
      currency: 'INR',
      subtotalInr: order.quote.listPriceInr,
      discountInr: order.quote.totalDiscountInr,
      taxInr: order.quote.taxAmountInr,
      totalInr: order.quote.totalPayableInr,
      taxMode: order.quote.taxDisplayMode,
      status: 'paid',
      issuedAt: nowIso,
    };
    this.invoices.unshift(invoice);

    return { ok: true, subscription: nextSub, transaction: tx, invoice };
  }

  recordWebhookTransactionEvent(params: {
    userId: string;
    planTier: PlanTierId;
    status: SubscriptionStatus;
    eventType: string;
    amountInr?: number;
    provider?: 'razorpay' | 'sandbox_mock';
    refundAmountInr?: number;
  }) {
    const sub = this.syncSubscriptionFromEntitlement({
      userId: params.userId,
      planTier: params.planTier,
      status: params.status,
    });
    const nowIso = new Date().toISOString();
    const mappedProvider =
      params.provider === 'sandbox_mock' ? 'razorpay_sandbox' : 'razorpay_live';

    if (params.eventType === 'payment.captured' || params.eventType === 'subscription.charged') {
      const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
      const amt = params.amountInr ?? plan?.pricing.monthlyPriceInr ?? 0;
      const tx: PaymentTransactionRecord = {
        transactionId: `tx_${crypto.randomUUID().slice(0, 12)}`,
        ownerId: params.userId,
        subscriptionId: sub.subscriptionId,
        orderId: `ord_wh_${crypto.randomUUID().slice(0, 8)}`,
        provider: mappedProvider,
        planTier: params.planTier,
        billingInterval: sub.billingInterval,
        currency: 'INR',
        baseAmountInr: amt,
        discountInr: 0,
        taxInr: 0,
        totalAmountInr: amt,
        refundedAmountInr: 0,
        couponCode: null,
        status: 'captured',
        failureReason: null,
        createdAt: nowIso,
        settledAt: nowIso,
      };
      this.transactions.unshift(tx);
    } else if (params.eventType === 'subscription.payment_failed') {
      const tx: PaymentTransactionRecord = {
        transactionId: `tx_${crypto.randomUUID().slice(0, 12)}`,
        ownerId: params.userId,
        subscriptionId: sub.subscriptionId,
        orderId: `ord_fail_${crypto.randomUUID().slice(0, 8)}`,
        provider: mappedProvider,
        planTier: params.planTier,
        billingInterval: sub.billingInterval,
        currency: 'INR',
        baseAmountInr: params.amountInr ?? 0,
        discountInr: 0,
        taxInr: 0,
        totalAmountInr: 0,
        refundedAmountInr: 0,
        couponCode: null,
        status: 'failed',
        failureReason: 'Payment authorisation failed',
        createdAt: nowIso,
        settledAt: null,
      };
      this.transactions.unshift(tx);
    } else if (params.eventType === 'refund.processed') {
      const latestCaptured = this.transactions.find(
        (t) => t.ownerId === params.userId && t.status === 'captured',
      );
      if (latestCaptured) {
        const refundAmt = params.refundAmountInr ?? latestCaptured.totalAmountInr;
        latestCaptured.status = 'refunded';
        latestCaptured.refundedAmountInr = refundAmt;
        const matchingInvoice = this.invoices.find(
          (inv) => inv.transactionId === latestCaptured.transactionId,
        );
        if (matchingInvoice) {
          matchingInvoice.status = 'refunded';
        }
      }
    }
    return sub;
  }

  getInvoicesForUser(userId: string): InvoiceRecord[] {
    return this.invoices.filter((inv) => inv.ownerId === userId);
  }

  getTransactionsForUser(userId: string): PaymentTransactionRecord[] {
    return this.transactions.filter((tx) => tx.ownerId === userId);
  }

  getAdminNonPhiSubscribers(): Array<{
    userHash: string;
    planTier: PlanTierId;
    billingInterval: BillingInterval;
    status: SubscriptionStatus;
    promoOverrideCode: string | null;
    totalPaidInr: number;
    refundedInr: number;
    updatedAt: string;
  }> {
    return Array.from(this.subscriptions.values()).map((sub) => {
      const userTx = this.transactions.filter((t) => t.ownerId === sub.userId);
      const totalPaidInr = userTx
        .filter((t) => t.status === 'captured' || t.status === 'refunded')
        .reduce((s, t) => s + t.totalAmountInr, 0);
      const refundedInr = userTx.reduce((s, t) => s + t.refundedAmountInr, 0);
      return {
        userHash: sub.userIdHash,
        planTier: sub.planTier,
        billingInterval: sub.billingInterval,
        status: sub.status,
        promoOverrideCode: sub.promoOverrideCode,
        totalPaidInr,
        refundedInr,
        updatedAt: sub.updatedAt,
      };
    });
  }

  getAdminBillingAnalytics() {
    const planDistribution: Record<PlanTierId, number> = {
      free: 0,
      starter: 0,
      plus: 0,
      pro: 0,
      institution_future: 0,
    };
    let activePaidCount = 0;
    let estimatedMrrInr = 0;
    let pastDueCount = 0;
    let cancelledCount = 0;

    for (const sub of this.subscriptions.values()) {
      planDistribution[sub.planTier] = (planDistribution[sub.planTier] ?? 0) + 1;
      if (sub.status === 'past_due') pastDueCount += 1;
      if (sub.status === 'cancelled' || sub.status === 'downgraded_read_only') {
        cancelledCount += 1;
      }
      if (sub.planTier !== 'free' && sub.status === 'active') {
        activePaidCount += 1;
        const plan = this.publishedCatalogue.plans.find((p) => p.id === sub.planTier);
        if (plan) {
          estimatedMrrInr +=
            sub.billingInterval === 'yearly'
              ? Math.round(plan.pricing.yearlyPriceInr / 12)
              : plan.pricing.monthlyPriceInr;
        }
      }
    }

    const grossCollectedInr = this.transactions
      .filter((t) => t.status === 'captured' || t.status === 'refunded')
      .reduce((sum, t) => sum + t.totalAmountInr, 0);
    const refundedInr = this.transactions.reduce((sum, t) => sum + t.refundedAmountInr, 0);
    const netCollectedInr = Math.max(0, grossCollectedInr - refundedInr);
    const failedPaymentCount = this.transactions.filter((t) => t.status === 'failed').length;
    const totalSubscribers = this.subscriptions.size;
    const conversionRatePct =
      totalSubscribers > 0 ? Number(((activePaidCount / totalSubscribers) * 100).toFixed(1)) : 0;

    return {
      privacyBoundary: 'NON_PHI_AGGREGATED_BILLING_ANALYTICS_ONLY',
      publicationVersion: this.publishedCatalogue.version,
      totalAccounts: totalSubscribers,
      paidAccounts: activePaidCount,
      conversionRatePct,
      estimatedMrrInr,
      estimatedArrInr: estimatedMrrInr * 12,
      grossCollectedInr,
      refundedInr,
      netCollectedInr,
      failedPaymentCount,
      pastDueCount,
      cancelledCount,
      arppuInr: activePaidCount > 0 ? Math.round(estimatedMrrInr / activePaidCount) : 0,
      planDistribution,
      totalCouponRedemptions: this.coupons.reduce((s, c) => s + c.redemptionCount, 0),
    };
  }
}
