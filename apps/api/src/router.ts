/**
 * CaseQuill Versioned /api/v1 Contract Router (PRD §11.11, §14, §20, ADR-001).
 *
 * Security & clinical-safety guarantees enforced at the API boundary:
 * - Fail-closed Bearer token verification (sync or async Supabase JWT verification);
 *   ownerId always derived from verified token claims.
 * - Strict Zod schemas (.strict()) rejecting mass-assignment attempts (ownerId, role, isAdmin, etc.).
 * - Ownership check on every case/fact/output/sync query (returns 404 on cross-user access).
 * - Optimistic concurrency control: stale updates preserve conflicting changes as a duplicate copy
 *   (saveState: 'conflict_saved_as_copy') and return 409 CASE_VERSION_CONFLICT — never silent overwrite.
 * - Per-user idempotency key deduplication on POST /api/v1/sync/operations.
 * - Sliding-window per-account rate limiting returning 429 RATE_LIMITED.
 * - Operational health endpoints (/healthz, /readyz, /api/v1/status), maintenance mode guard,
 *   oversized/malformed JSON guards, strict security headers, allowlisted CORS, and zero-payload logging.
 * - AI remains 100% disabled (Gate 0); zero external clinical transmission.
 */

import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import { ACTIVE_MVP_PLANS, PLAN_CATALOG, type PlanTierId } from '@casequill/config';
import {
  AiFeedbackEventSchema,
  AiUserPreferencesSchema,
  BillingIntervalSchema,
  CaseFactSchema,
  CaseStatusSchema,
  CaseTypeSchema,
  CaseVersionSnapshotSchema,
  FactStateSchema,
  FactValueSchema,
  LocalCaseRecordSchema,
  LocalDeletedCaseSchema,
  PlanTierSchema,
  UserRoleSchema,
  type CaseFact,
  type CaseType,
  type LocalCaseRecord,
} from '@casequill/schemas';
import { composeCaseSheet, composeCueCard, composeISBAR } from '@casequill/composer';
import { generateCaseRef } from '@casequill/domain';
import {
  ALL_TEMPLATES,
  DEPARTMENTS_CATALOGUE,
  getTemplateById,
  MEDICINE_LONG_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  MEDICINE_SHORT_CASE_V1,
} from '@casequill/templates';
import {
  createAdminV1Router,
  type AdminTokenVerifier,
  type InMemoryAdminStore,
} from './admin-router.ts';
import {
  AccountEntitlementStore,
  verifyPaymentWebhookSignature,
} from './entitlements.ts';
import { ServerBillingStore } from './billing-store.ts';
import { ServerGrowthStore } from './growth-store.ts';
import { AiProviderGateway } from './ai-gateway/gateway.ts';
import { createLibraryRouters, type InMemoryLibraryStore } from './library-router.ts';

export interface AuthPrincipal {
  userId: string;
  role: 'student' | 'intern' | 'postgraduate' | 'doctor';
  displayName?: string;
  emailVerified?: boolean;
}

export type TokenVerifier = (
  token: string,
) => AuthPrincipal | null | Promise<AuthPrincipal | null>;

export interface StructuredApiLog {
  timestamp: string;
  requestId: string;
  method: string;
  path: string;
  status: number;
  userIdHash: string | null;
  errorCode?: string;
}

export interface ApiRouterOptions {
  verifyToken: TokenVerifier;
  verifyAdminToken?: AdminTokenVerifier;
  probeIntegrationEnv?: (envVarName: string) => boolean;
  defaultPlanTier?: PlanTierId;
  paymentWebhookSecret?: string;
  allowedOrigins?: string[];
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  environment?: 'local' | 'staging' | 'production';
  releaseVersion?: string;
  maintenanceMode?: () => boolean;
  checkDatabaseReady?: () => Promise<boolean>;
  aiFetchImpl?: typeof fetch;
  aiGatewayEnabled?: boolean;
  supabaseConfigured?: boolean;
  aiConfigured?: boolean;
  onLog?: (entry: StructuredApiLog) => void;
}

export interface ServerCaseRecord extends LocalCaseRecord {
  ownerId: string;
  version: number;
  deletedAt?: string | null;
}

interface StoredProfile {
  userId: string;
  displayName: string;
  academicRole: AuthPrincipal['role'];
  updatedAt: string;
}

interface StoredRevision {
  id: string;
  caseId: string;
  ownerId: string;
  fieldId: string;
  revisionNumber: number;
  factState: CaseFact['factState'];
  value: CaseFact['value'];
  detailNote?: string;
  unit?: string;
  source: 'user_manual';
  createdAt: string;
}

interface StoredAuditEvent {
  id: string;
  ownerId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  createdAt: string;
}

const CreateCaseBodySchema = z
  .object({
    caseType: CaseTypeSchema,
    templateId: z.string().trim().min(2).max(120).optional(),
    title: z.string().max(200).optional(),
    caseRef: z
      .string()
      .regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/)
      .optional(),
    facts: z.record(z.string(), CaseFactSchema).optional(),
  })
  .strict();

const PatchCaseBodySchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    title: z.string().max(200).optional(),
    status: CaseStatusSchema.optional(),
    acknowledgedMissingInfo: z.boolean().optional(),
    openedCaseSheet: z.boolean().optional(),
  })
  .strict();

const PatchProfileBodySchema = z
  .object({
    displayName: z.string().min(1).max(120).optional(),
    academicRole: UserRoleSchema.optional(),
  })
  .strict();

const PutFactBodySchema = z
  .object({
    expectedVersion: z.number().int().min(1).optional(),
    factState: FactStateSchema,
    value: FactValueSchema,
    detailNote: z.string().max(500).optional(),
    unit: z.string().max(32).optional(),
  })
  .strict();

const ComposeBodySchema = z
  .object({
    outputType: z.enum(['case_sheet', 'isbar', 'viva_cue_card']).default('case_sheet'),
  })
  .strict();

const SyncOperationItemSchema = z
  .object({
    idempotencyKey: z.string().min(8).max(128),
    caseId: z.string().min(1).max(64),
    baseVersion: z.number().int().min(0),
    operation: z.enum([
      'create_case',
      'update_title',
      'upsert_fact',
      'upsert_case_snapshot',
      'archive_case',
      'restore_case',
    ]),
    payload: z
      .object({
        caseType: CaseTypeSchema.optional(),
        templateId: z.string().trim().min(2).max(120).optional(),
        caseRef: z
          .string()
          .regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/)
          .optional(),
        title: z.string().max(200).optional(),
        status: CaseStatusSchema.optional(),
        fieldId: z.string().min(1).max(100).optional(),
        factState: FactStateSchema.optional(),
        value: FactValueSchema.optional(),
        detailNote: z.string().max(500).optional(),
        unit: z.string().max(32).optional(),
        facts: z.record(z.string(), CaseFactSchema).optional(),
      })
      .strict(),
  })
  .strict();

const SyncBatchBodySchema = z
  .object({
    operations: z.array(SyncOperationItemSchema).min(1).max(50),
  })
  .strict();

const DeleteAccountBodySchema = z
  .object({
    confirmPhrase: z.literal('DELETE MY ACCOUNT'),
  })
  .strict();

const RegisterDeviceBodySchema = z
  .object({
    deviceId: z.string().min(4).max(80),
    deviceName: z.string().min(1).max(120),
    platform: z.string().min(1).max(60),
    browser: z.string().min(1).max(60),
  })
  .strict();

const CreateCloudBackupBodySchema = z
  .object({
    snapshots: z.array(CaseVersionSnapshotSchema).max(500).optional(),
    deletedCases: z.array(LocalDeletedCaseSchema).max(200).optional(),
  })
  .strict();

const PaymentWebhookBodySchema = z
  .object({
    eventId: z.string().min(6).max(120),
    provider: z.string().min(2).max(40),
    eventType: z.enum([
      'payment.captured',
      'subscription.activated',
      'subscription.upgraded',
      'subscription.charged',
      'subscription.payment_failed',
      'subscription.cancelled',
      'subscription.expired',
      'subscription.downgraded',
      'refund.processed',
    ]),
    userId: z.string().min(3).max(80),
    targetPlan: z.enum(['free', 'starter', 'plus', 'pro']).optional(),
    amountInr: z.number().int().min(0).optional(),
    taxInrPaise: z.number().int().min(0).optional(),
    daysSincePayment: z.number().int().min(0).max(365).optional(),
    refundAmountInr: z.number().int().min(0).optional(),
  })
  .strict();

const CouponValidateBodySchema = z
  .object({
    code: z.string().trim().min(2).max(32),
    planTier: PlanTierSchema,
    interval: BillingIntervalSchema,
  })
  .strict();

const CheckoutOrderBodySchema = z
  .object({
    planTier: PlanTierSchema,
    interval: BillingIntervalSchema,
    couponCode: z.string().trim().max(32).optional(),
    useWalletCredit: z.boolean().optional(),
    cloudConsentGranted: z.boolean(),
  })
  .strict();

const CheckoutSandboxConfirmBodySchema = z
  .object({
    orderId: z.string().min(6).max(80),
    simulateDaysElapsed: z.number().int().min(0).max(60).optional(),
  })
  .strict();

const GrowthClickBodySchema = z
  .object({
    code: z.string().trim().min(3).max(32),
    campaignSlug: z.string().trim().max(64).optional().nullable(),
  })
  .strict();

const ClaimReferralBodySchema = z
  .object({
    code: z.string().trim().min(3).max(32),
    campaignSlug: z.string().trim().max(64).optional().nullable(),
    emailVerified: z.boolean().optional(),
    onboardingActivated: z.boolean().optional(),
  })
  .strict();

const AffiliateApplyBodySchema = z
  .object({
    displayName: z.string().trim().min(2).max(100),
    channelName: z.string().trim().min(2).max(120),
    channelType: z.enum([
      'youtube',
      'instagram',
      'telegram_discord',
      'medical_blog',
      'newsletter',
      'student_org',
      'education_partner',
    ]),
    channelUrl: z.string().trim().max(240),
    tier: z
      .enum(['campus_ambassador', 'standard_affiliate', 'approved_creator_partner', 'institutional_partner'])
      .optional(),
    requestedCouponCode: z.string().trim().max(16).optional(),
    disclosureAccepted: z.boolean(),
  })
  .strict();

const AmbassadorApplyBodySchema = z
  .object({
    applicantName: z.string().trim().min(2).max(100),
    medicalCollege: z.string().trim().min(3).max(160),
    cityState: z.string().trim().min(2).max(100),
    academicCohort: z.enum(['mbbs_year_1_2', 'mbbs_year_3_final', 'intern_crri', 'pg_student', 'club_lead']),
    complianceConfirmed: z.boolean(),
  })
  .strict();

const GrowthDisputeBodySchema = z
  .object({
    category: z.enum(['missing_referral', 'pending_wallet_credit', 'commission_query', 'ambassador_certificate']),
    summary: z.string().trim().min(10).max(500),
  })
  .strict();

const SubscriptionCancelBodySchema = z
  .object({
    mode: z.enum(['at_period_end', 'immediate_downgrade']).default('at_period_end'),
  })
  .strict();

const SubscriptionChangePlanBodySchema = z
  .object({
    targetPlan: z.enum(['free', 'starter', 'plus', 'pro']),
    interval: BillingIntervalSchema.default('monthly'),
  })
  .strict();

function hashUserId(userId: string): string {
  return crypto.createHash('sha256').update(userId).digest('hex').slice(0, 12);
}

function resolveTemplateForType(caseType: CaseType, templateId?: string) {
  if (templateId) {
    const exact = ALL_TEMPLATES.find((t) => t.templateId === templateId);
    if (exact) return exact;
  }
  if (caseType === 'quick') return MEDICINE_QUICK_NOTE_V1;
  if (caseType === 'short') return MEDICINE_SHORT_CASE_V1;
  return MEDICINE_LONG_CASE_V1;
}

/**
 * In-memory contract repository used for local automated contract, security,
 * multi-device sync, and concurrency tests.
 * Live staging/production Postgres persistence uses Supabase RLS (requires staging credentials).
 */
export class InMemoryCaseContractStore {
  cases = new Map<string, ServerCaseRecord>();
  profiles = new Map<string, StoredProfile>();
  revisions: StoredRevision[] = [];
  auditEvents: StoredAuditEvent[] = [];
  idempotencyCache = new Map<string, { status: number; body: Record<string, unknown> }>();
  deletionRequests = new Map<string, { requestedAt: string; status: 'scheduled' }>();

  listCasesByOwner(ownerId: string, includeArchived = false): ServerCaseRecord[] {
    return Array.from(this.cases.values()).filter(
      (c) =>
        c.ownerId === ownerId &&
        !c.deletedAt &&
        (includeArchived || c.status !== 'archived'),
    );
  }

  getOwnedCase(ownerId: string, caseId: string): ServerCaseRecord | null {
    const found = this.cases.get(caseId);
    if (!found || found.ownerId !== ownerId || found.deletedAt) {
      return null;
    }
    return found;
  }

  getOrCreateProfile(principal: AuthPrincipal): StoredProfile {
    const existing = this.profiles.get(principal.userId);
    if (existing) return existing;
    const created: StoredProfile = {
      userId: principal.userId,
      displayName: principal.displayName ?? 'Clinician',
      academicRole: principal.role,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(principal.userId, created);
    return created;
  }

  recordAudit(ownerId: string, action: string, resourceType: string, resourceId: string) {
    this.auditEvents.push({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      ownerId,
      action,
      resourceType,
      resourceId,
      createdAt: new Date().toISOString(),
    });
  }
}

export function createCaseQuillApiApp(options: ApiRouterOptions): {
  app: express.Express;
  router: Router;
  store: InMemoryCaseContractStore;
  adminStore: InMemoryAdminStore;
  entitlementStore: AccountEntitlementStore;
  billingStore: ServerBillingStore;
  growthStore: ServerGrowthStore;
  aiGateway: AiProviderGateway;
  libraryStore: InMemoryLibraryStore;
} {
  const store = new InMemoryCaseContractStore();
  const billingStore = new ServerBillingStore();
  const entitlementStore = new AccountEntitlementStore(
    options.defaultPlanTier ?? 'free',
    billingStore,
  );
  const growthStore = new ServerGrowthStore(billingStore, entitlementStore);
  const aiGateway = new AiProviderGateway({
    probeEnv: options.probeIntegrationEnv,
    fetchImpl: options.aiFetchImpl,
    initialGatewayEnabled: options.aiGatewayEnabled,
  });
  const { router: adminRouter, store: adminStore } = createAdminV1Router({
    verifyAdminToken: options.verifyAdminToken,
    allowedOrigins: options.allowedOrigins,
    rateLimitMax: options.rateLimitMax,
    rateLimitWindowMs: options.rateLimitWindowMs,
    probeIntegrationEnv: options.probeIntegrationEnv,
    entitlementStore,
    billingStore,
    growthStore,
    aiGateway,
    getCasesForMetrics: () => Array.from(store.cases.values()).filter((c) => !c.deletedAt),
  });
  const allowedOrigins = new Set(
    options.allowedOrigins ?? ['http://localhost:3000', 'https://app-staging.casequill.in'],
  );
  const rateLimitMax = options.rateLimitMax ?? 60;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 60_000;
  const environment = options.environment ?? 'local';
  const releaseVersion = options.releaseVersion ?? '0.1.0-local';
  const isMaintenance = options.maintenanceMode ?? (() => false);
  const rateBuckets = new Map<string, number[]>();

  const app = express();
  app.disable('x-powered-by');
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    }),
  );

  // Operational liveness & readiness probes (non-sensitive, never expose secrets or clinical data)
  app.get('/healthz', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      service: 'casequill-api',
      environment,
      releaseVersion,
      aiGate: 'GATE_0_DISABLED',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/readyz', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isMaintenance()) {
      res.status(503).json({
        status: 'maintenance',
        ready: false,
        environment,
        releaseVersion,
      });
      return;
    }
    const dbReady = options.checkDatabaseReady ? await options.checkDatabaseReady() : true;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ready' : 'degraded',
      ready: dbReady,
      database: dbReady ? 'connected' : 'unavailable',
      environment,
      releaseVersion,
      aiGate: 'GATE_0_DISABLED',
    });
  });

  const router = express.Router();

  // Request ID, strict security headers, strict CORS, and zero-payload logging
  router.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = `req_${crypto.randomUUID().slice(0, 12)}`;
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");

    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    res.on('finish', () => {
      if (options.onLog) {
        const principal = res.locals.principal as AuthPrincipal | undefined;
        options.onLog({
          timestamp: new Date().toISOString(),
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          userIdHash: principal ? hashUserId(principal.userId) : null,
          errorCode: res.locals.errorCode as string | undefined,
        });
      }
    });

    next();
  });

  // Public operational status, department & template catalog (strictly non-sensitive)
  router.get('/status', (_req, res) => {
    const supabaseConfigured = Boolean(options.supabaseConfigured);
    const aiConfigured = Boolean(options.aiConfigured);
    res.json({
      status: isMaintenance() ? 'maintenance' : 'operational',
      environment,
      releaseVersion,
      operationMode: supabaseConfigured ? 'supabase_connected' : 'local_first',
      readiness: {
        localFirst: true,
        supabaseConfigured,
        aiConfigured,
        modeCLocked: true,
      },
      aiPolicy: {
        enabled: false,
        gate: 'GATE_0_DISABLED',
      },
    });
  });

  router.get('/departments', (_req, res) => {
    res.json({
      departments: DEPARTMENTS_CATALOGUE.map((d) => ({
        id: d.slug,
        slug: d.slug,
        name: d.name,
        shortLabel: d.shortLabel,
        status: d.status,
        reviewStatus:
          ALL_TEMPLATES.find((t) => t.departmentSlug === d.slug)?.reviewStatus ??
          'draft_review_pending',
        templateCount: ALL_TEMPLATES.filter((t) => t.departmentSlug === d.slug).length,
      })),
    });
  });

  router.get('/templates', (_req, res) => {
    res.json({
      templates: ALL_TEMPLATES.map((t) => ({
        templateId: t.templateId,
        version: t.version,
        name: t.name,
        caseType: t.caseType,
        reviewStatus: t.reviewStatus,
        reviewNotice: t.reviewNotice,
        sectionCount: t.sections.length,
        fieldCount: t.fields.length,
      })),
    });
  });

  // Strict privacy-scrubbed aggregate telemetry endpoint (consent-gated, zero PII/clinical text)
  const ALLOWED_TELEMETRY_EVENTS = new Set([
    'page_view',
    'surface_switch',
    'public_cta_clicked',
    'utm_landing_captured',
    'onboarding_started',
    'onboarding_completed',
    'onboarding_skipped',
    'sample_case_explored',
    'case_created_type',
    'workspace_tab_viewed',
    'export_action_completed',
    'pwa_install_prompt_shown',
    'pwa_install_accepted',
    'pwa_install_dismissed',
    'pwa_standalone_launched',
    'ios_install_guide_opened',
    'offline_mode_entered',
    'web_vital_measured',
    'compatibility_fallback_active',
    'client_error_scrubbed',
    'consent_updated',
  ]);
  const TELEMETRY_FORBIDDEN_KEY_RX =
    /^(notes?|facts?|case_?id|case_?ref|patient.*|name|email|phone|mobile|uhid|mrn|aadhaar|token|jwt|auth.*|password|secret|diagnosis|complaint.*|text|body|content|lat|lng|latitude|longitude|ip.*|user_?id)$/i;
  const TELEMETRY_PII_VALUE_RX =
    /(\bCQ-[A-Z0-9]{2,8}-[A-Z0-9]\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(?:\+91[\s-]?)?[6-9]\d{9}\b|\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b|\b(?:UHID|MRN|IPD|OPD)[\s:#-]*[A-Z0-9-]{4,}\b)/i;

  const TelemetryIngestSchema = z
    .object({
      event: z.string().min(2).max(60),
      surface: z.enum(['site', 'docs', 'clinical', 'states']),
      consentGranted: z.literal(true),
      browserName: z.string().min(1).max(40).default('Unknown'),
      osName: z.string().min(1).max(40).default('Unknown'),
      deviceCategory: z.enum(['mobile', 'tablet', 'desktop']).default('desktop'),
      resolutionBucket: z.string().max(40).optional(),
      props: z.record(z.string(), z.union([z.string().max(120), z.number().finite(), z.boolean()])).optional(),
    })
    .strict();

  const telemetryRingBuffer: Array<{
    timestamp: string;
    event: string;
    surface: string;
    browserName: string;
    osName: string;
    deviceCategory: string;
    props: Record<string, string | number | boolean>;
  }> = [];

  router.post('/telemetry', (req, res) => {
    const parsed = TelemetryIngestSchema.safeParse(req.body);
    if (!parsed.success || !ALLOWED_TELEMETRY_EVENTS.has(parsed.data.event)) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Telemetry payload rejected: only allowlisted non-PII events with explicit consent are accepted.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const props = parsed.data.props ?? {};
    for (const [k, v] of Object.entries(props)) {
      if (TELEMETRY_FORBIDDEN_KEY_RX.test(k) || (typeof v === 'string' && TELEMETRY_PII_VALUE_RX.test(v))) {
        res.locals.errorCode = 'CASE_VALIDATION_FAILED';
        res.status(400).json({
          error: {
            code: 'CASE_VALIDATION_FAILED',
            message: 'Telemetry payload rejected by HealthTech PII/clinical leakage filter.',
            requestId: res.locals.requestId,
          },
        });
        return;
      }
    }

    telemetryRingBuffer.unshift({
      timestamp: new Date().toISOString(),
      event: parsed.data.event,
      surface: parsed.data.surface,
      browserName: parsed.data.browserName,
      osName: parsed.data.osName,
      deviceCategory: parsed.data.deviceCategory,
      props,
    });
    if (telemetryRingBuffer.length > 500) {
      telemetryRingBuffer.length = 500;
    }

    res.status(202).json({
      accepted: true,
      storedEventsInWindow: telemetryRingBuffer.length,
    });
  });

  // GET /api/v1/pricing (Public dynamic published plans, feature catalogue, and display copy)
  router.get('/pricing', (_req, res) => {
    const probe = options.probeIntegrationEnv ?? ((name: string) => Boolean(process.env[name]?.trim()));
    const hasLiveRazorpay = probe('RAZORPAY_KEY_ID') && probe('RAZORPAY_KEY_SECRET');
    res.json({
      catalogue: billingStore.publishedCatalogue,
      gatewayStatus: hasLiveRazorpay ? 'razorpay_live' : 'sandbox_mock_awaiting_credentials',
      currency: 'INR',
      activePromoCount: billingStore.coupons.filter((c) => c.active).length,
    });
  });

  // POST /api/v1/billing/coupons/validate (Public quote validation without secret coupon dump)
  router.post('/billing/coupons/validate', (req, res) => {
    const parsed = CouponValidateBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Coupon code, plan tier, and billing interval are required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const result = billingStore.validateCouponForPlan(parsed.data);
    res.status(result.valid ? 200 : 400).json(result);
  });

  // GET /api/v1/growth/public-config (Public growth programme config & active campaigns — Zero PII)
  router.get('/growth/public-config', (_req, res) => {
    res.json({
      config: {
        referralProgrammeEnabled: growthStore.config.referralProgrammeEnabled,
        affiliateProgrammeEnabled: growthStore.config.affiliateProgrammeEnabled,
        ambassadorProgrammeEnabled: growthStore.config.ambassadorProgrammeEnabled,
        friendPreviewDays: growthStore.config.friendPreviewDays,
        friendPreviewPlanTier: growthStore.config.friendPreviewPlanTier,
        referrerRewardInrPaise: growthStore.config.referrerRewardInrPaise,
        refundReviewHoldDays: growthStore.config.refundReviewHoldDays,
        monthlyReferralRewardCapCount: growthStore.config.monthlyReferralRewardCapCount,
        referralAttributionWindowDays: growthStore.config.referralAttributionWindowDays,
        affiliateAttributionWindowDays: growthStore.config.affiliateAttributionWindowDays,
        defaultCommissionBpsByTier: growthStore.config.defaultCommissionBpsByTier,
        defaultCommissionDurationMonths: growthStore.config.defaultCommissionDurationMonths,
        minimumPayoutInrPaise: growthStore.config.minimumPayoutInrPaise,
        payoutCycleLabel: growthStore.config.payoutCycleLabel,
        milestones: growthStore.config.milestones.filter((m) => m.active),
      },
      activeCampaigns: growthStore.campaigns.filter((c) => c.status === 'active'),
    });
  });

  // POST /api/v1/growth/click (Anonymous first-party referral/campaign click counter — zero fingerprinting)
  router.post('/growth/click', (req, res) => {
    const parsed = GrowthClickBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid referral code required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const outcome = growthStore.recordClick(parsed.data);
    res.status(outcome.recorded ? 202 : 404).json(outcome);
  });

  // POST /api/v1/billing/webhooks/payment & /billing/webhooks/razorpay (HMAC-SHA256 authenticated; idempotent)
  const handlePaymentWebhook = (req: Request, res: Response) => {
    const secret =
      options.paymentWebhookSecret ??
      process.env.RAZORPAY_WEBHOOK_SECRET ??
      process.env.PAYMENT_WEBHOOK_SECRET ??
      '';
    if (!secret) {
      res.locals.errorCode = 'WEBHOOK_SECRET_NOT_CONFIGURED';
      res.status(503).json({
        error: {
          code: 'WEBHOOK_SECRET_NOT_CONFIGURED',
          message: 'Payment webhook processor is not configured in this environment.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const signature =
      req.headers['x-casequill-webhook-signature'] ?? req.headers['x-razorpay-signature'];
    const sigStr = typeof signature === 'string' ? signature : undefined;
    const rawBody =
      (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    if (!verifyPaymentWebhookSignature(rawBody, sigStr, secret)) {
      res.locals.errorCode = 'WEBHOOK_SIGNATURE_INVALID';
      res.status(401).json({
        error: {
          code: 'WEBHOOK_SIGNATURE_INVALID',
          message: 'Invalid or missing webhook HMAC signature.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const parsed = PaymentWebhookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Malformed payment webhook payload.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const outcome = entitlementStore.applyPaymentWebhook(parsed.data);
    let growthResult: Record<string, unknown> | null = null;
    if (!outcome.deduplicated) {
      if (
        parsed.data.eventType === 'payment.captured' ||
        parsed.data.eventType === 'subscription.activated' ||
        parsed.data.eventType === 'subscription.upgraded' ||
        parsed.data.eventType === 'subscription.charged'
      ) {
        const sub = billingStore.getOrInitSubscription(parsed.data.userId, outcome.entitlement.planTier);
        const grossPaise = (parsed.data.amountInr ?? 149) * 100;
        const taxPaise =
          parsed.data.taxInrPaise ??
          Math.floor((grossPaise * 18) / 118); // Default 18% GST extract if tax not explicitly itemized
        growthResult = growthStore.onPaymentCaptured({
          userId: parsed.data.userId,
          transactionId: parsed.data.eventId,
          planTier: outcome.entitlement.planTier,
          billingInterval: sub.billingInterval,
          grossCollectedInrPaise: grossPaise,
          taxInrPaise: taxPaise,
          daysSincePayment: parsed.data.daysSincePayment ?? 0,
        });
      } else if (parsed.data.eventType === 'refund.processed') {
        growthResult = growthStore.onPaymentRefunded({
          userId: parsed.data.userId,
          reason: `Webhook ${parsed.data.eventId}`,
        });
      }
    }
    store.recordAudit(
      parsed.data.userId,
      `billing.${parsed.data.eventType}`,
      'entitlement',
      parsed.data.eventId,
    );
    res.status(200).json({
      processed: true,
      deduplicated: outcome.deduplicated,
      entitlement: outcome.entitlement,
      growthImpact: growthResult,
    });
  };

  router.post('/billing/webhooks/payment', handlePaymentWebhook);
  router.post('/billing/webhooks/razorpay', handlePaymentWebhook);

  // Maintenance mode guard on mutating requests
  router.use((req: Request, res: Response, next: NextFunction) => {
    if (isMaintenance() && req.method !== 'GET' && req.method !== 'HEAD') {
      res.locals.errorCode = 'INTERNAL_ERROR';
      res.status(503).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Service is temporarily in maintenance mode. Local drafts remain safe on your device.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next();
  });

  // Auth middleware (fail-closed; supports async Supabase auth.getUser)
  const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.locals.errorCode = 'AUTH_REQUIRED';
      res.status(401).json({
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Valid Bearer authentication is required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    let principal: AuthPrincipal | null = null;
    try {
      principal = await options.verifyToken(token);
    } catch {
      principal = null;
    }

    if (!principal) {
      res.locals.errorCode = 'AUTH_INVALID';
      res.status(401).json({
        error: {
          code: 'AUTH_INVALID',
          message: 'Authentication token is invalid or expired.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    res.locals.principal = principal;

    // Sliding-window rate limit per verified account
    const now = Date.now();
    const bucketKey = `user:${principal.userId}`;
    const existing = (rateBuckets.get(bucketKey) ?? []).filter(
      (ts) => now - ts < rateLimitWindowMs,
    );
    if (existing.length >= rateLimitMax) {
      res.setHeader('Retry-After', String(Math.ceil(rateLimitWindowMs / 1000)));
      res.locals.errorCode = 'RATE_LIMITED';
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait before retrying.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    existing.push(now);
    rateBuckets.set(bucketKey, existing);
    next();
  };

  router.use((req, res, next) => {
    void requireAuth(req, res, next);
  });

  // GET /api/v1/me
  router.get('/me', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const profile = store.getOrCreateProfile(principal);
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      user: {
        id: profile.userId,
        role: profile.academicRole,
        displayName: profile.displayName,
      },
      plan: {
        tier: ent.account.planTier,
        subscriptionStatus: ent.account.subscriptionStatus,
        cloudSyncEnabled: ent.limits.cloudSyncEnabled,
        cloudBackupEnabled: ent.limits.cloudBackupEnabled,
      },
      aiPolicy: {
        enabled: false,
        gate: 'GATE_0_DISABLED',
      },
    });
  });

  // GET /api/v1/entitlements (Server-authoritative plan tier, quotas, device usage & sync pause state)
  router.get('/entitlements', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const usedBytes = entitlementStore.getCloudUsageBytes(principal.userId, ownedCases);
    const activeDeviceCount = entitlementStore
      .listDevices(principal.userId)
      .filter((d) => !d.revokedAt).length;

    res.json({
      account: ent.account,
      limits: ent.limits,
      readAndExportAllowed: ent.readAndExportAllowed,
      usage: {
        cloudBytesUsed: usedBytes,
        cloudQuotaBytes: ent.limits.cloudStorageQuotaBytes,
        cloudCaseCount: ownedCases.length,
        activeCaseCount: ownedCases.filter((c) => c.status !== 'archived').length,
        maxActiveCases: ent.limits.maxActiveCases,
        activeDeviceCount,
        maxActiveDevices: ent.limits.maxActiveDevices,
      },
      controls: {
        pauseCloudSync: entitlementStore.controls.pauseCloudSync,
        pauseCloudUploads: entitlementStore.controls.pauseCloudUploads,
        pauseReason: entitlementStore.controls.pauseReason,
      },
      catalog: [...ACTIVE_MVP_PLANS, PLAN_CATALOG.institution_future],
    });
  });

  // Authenticated Billing & Subscription Endpoints
  router.get('/billing/me', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    const sub = billingStore.syncSubscriptionFromEntitlement({
      userId: principal.userId,
      planTier: ent.account.planTier,
      status: ent.account.subscriptionStatus,
    });
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const usedBytes = entitlementStore.getCloudUsageBytes(principal.userId, ownedCases);
    const activeDevices = entitlementStore
      .listDevices(principal.userId)
      .filter((d) => !d.revokedAt).length;

    res.json({
      subscription: sub,
      limits: ent.limits,
      usage: {
        activeCaseCount: ownedCases.filter((c) => c.status !== 'archived').length,
        maxActiveCases: ent.limits.maxActiveCases,
        cloudBytesUsed: usedBytes,
        cloudQuotaBytes: ent.limits.cloudStorageQuotaBytes,
        activeDeviceCount: activeDevices,
        maxActiveDevices: ent.limits.maxActiveDevices,
      },
      invoices: billingStore.getInvoicesForUser(principal.userId),
      transactions: billingStore.getTransactionsForUser(principal.userId),
    });
  });

  router.post('/billing/checkout/order', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = CheckoutOrderBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid checkout order payload.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const probe = options.probeIntegrationEnv ?? ((name: string) => Boolean(process.env[name]?.trim()));
    const hasLiveGatewayCredentials = probe('RAZORPAY_KEY_ID') && probe('RAZORPAY_KEY_SECRET');
    const allowSandbox =
      environment !== 'production' && process.env.ENABLE_BILLING_SANDBOX_CHECKOUT !== 'false';

    const walletSummary = parsed.data.useWalletCredit
      ? growthStore.getWalletSummary(principal.userId)
      : null;

    const orderResult = billingStore.createCheckoutOrder({
      userId: principal.userId,
      planTier: parsed.data.planTier,
      interval: parsed.data.interval,
      couponCode: parsed.data.couponCode,
      walletCreditAppliedPaise: walletSummary?.availableBalanceInrPaise ?? 0,
      cloudConsentGranted: parsed.data.cloudConsentGranted,
      hasLiveGatewayCredentials,
      allowSandbox,
    });
    if (!orderResult.ok) {
      res.locals.errorCode = orderResult.code;
      res.status(orderResult.httpStatus).json({
        error: {
          code: orderResult.code,
          message: orderResult.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    res.status(201).json({ order: orderResult.order });
  });

  router.post('/billing/checkout/sandbox-confirm', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    if (environment === 'production' || process.env.ENABLE_BILLING_SANDBOX_CHECKOUT === 'false') {
      res.locals.errorCode = 'SANDBOX_CHECKOUT_DISABLED';
      res.status(403).json({
        error: {
          code: 'SANDBOX_CHECKOUT_DISABLED',
          message: 'Sandbox payment confirmation is disabled in this environment.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const parsed = CheckoutSandboxConfirmBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid orderId is required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const order = billingStore.orders.get(parsed.data.orderId);
    if (order && order.gatewayMode === 'razorpay_live') {
      res.locals.errorCode = 'SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER';
      res.status(403).json({
        error: {
          code: 'SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER',
          message: 'Live Razorpay orders must settle via verified Razorpay webhook signatures.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const result = billingStore.completeOrderAndIssueInvoice({
      orderId: parsed.data.orderId,
      userId: principal.userId,
      isSandbox: true,
    });
    if (!result.ok) {
      res.locals.errorCode = result.code;
      res.status(result.httpStatus).json({
        error: {
          code: result.code,
          message: result.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    let walletDebitPaise = 0;
    if (order && order.walletCreditAppliedPaise > 0) {
      const debited = growthStore.debitWalletForOrder({
        userId: principal.userId,
        orderId: order.orderId,
        requestedAmountInrPaise: order.walletCreditAppliedPaise,
      });
      walletDebitPaise = debited.appliedWalletInrPaise;
    }

    entitlementStore.setAccountPlan(
      principal.userId,
      result.subscription.planTier,
      result.subscription.status,
      null,
    );
    const growthImpact = growthStore.onPaymentCaptured({
      userId: principal.userId,
      transactionId: result.transaction.transactionId,
      planTier: result.subscription.planTier,
      billingInterval: result.subscription.billingInterval,
      grossCollectedInrPaise: result.transaction.totalAmountInr * 100 + walletDebitPaise,
      taxInrPaise: result.transaction.taxInr * 100,
      walletCreditAppliedInrPaise: walletDebitPaise,
      couponCodeUsed: result.transaction.couponCode,
      daysSincePayment: parsed.data.simulateDaysElapsed ?? 0,
    });

    store.recordAudit(
      principal.userId,
      'billing.sandbox_checkout_confirmed',
      'subscription',
      result.subscription.subscriptionId,
    );
    res.json({ ...result, growthImpact });
  });

  // =========================================================================
  // Stage 20 Authenticated Growth, Referral, Affiliate & Ambassador APIs
  // =========================================================================
  router.get('/growth/dashboard', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    growthStore.markUserVerifiedAndActivated(principal.userId, true, true);
    res.json(growthStore.getUserReferralDashboard(principal.userId));
  });

  router.post('/growth/claim-referral', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = ClaimReferralBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid referral code required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const serverEmailVerified =
      principal.emailVerified ?? environment !== 'production';
    const outcome = growthStore.claimReferralAttribution({
      referredUserId: principal.userId,
      code: parsed.data.code,
      campaignSlug: parsed.data.campaignSlug,
      emailVerified: serverEmailVerified,
      onboardingActivated: environment !== 'production',
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: {
          code: outcome.code,
          message: outcome.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    res.status(201).json(outcome);
  });

  router.post('/growth/affiliate/apply', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = AffiliateApplyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid affiliate application details and disclosure confirmation required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const outcome = growthStore.applyAffiliate({
      userId: principal.userId,
      ...parsed.data,
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: { code: outcome.code, message: outcome.message, requestId: res.locals.requestId },
      });
      return;
    }
    res.status(201).json({ affiliate: outcome.affiliate });
  });

  router.get('/growth/affiliate/me', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const data = growthStore.getAffiliateDashboardForUser(principal.userId);
    res.json({ enrolled: Boolean(data), dashboard: data });
  });

  router.post('/growth/ambassador/apply', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = AmbassadorApplyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid medical college ambassador details and pledge confirmation required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const outcome = growthStore.applyAmbassador({
      userId: principal.userId,
      ...parsed.data,
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: { code: outcome.code, message: outcome.message, requestId: res.locals.requestId },
      });
      return;
    }
    res.status(201).json({ ambassador: outcome.ambassador });
  });

  router.get('/growth/ambassador/me', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const data = growthStore.getAmbassadorHubForUser(principal.userId);
    res.json({ enrolled: Boolean(data), hub: data });
  });

  router.post('/growth/disputes', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = GrowthDisputeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid dispute category and summary (10–500 chars) required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const dispute = {
      disputeId: `dsp_${crypto.randomUUID().slice(0, 10)}`,
      userIdHash: `usr_${crypto.createHash('sha256').update(principal.userId).digest('hex').slice(0, 10)}`,
      category: parsed.data.category,
      summary: parsed.data.summary,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    growthStore.disputes.unshift(dispute);
    res.status(201).json({ dispute });
  });

  router.post('/billing/subscription/cancel', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SubscriptionCancelBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid cancellation request.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const cur = billingStore.getOrInitSubscription(principal.userId);
    if (parsed.data.mode === 'immediate_downgrade') {
      const ent = entitlementStore.setAccountPlan(
        principal.userId,
        'free',
        'downgraded_read_only',
        null,
      );
      const sub = billingStore.syncSubscriptionFromEntitlement({
        userId: principal.userId,
        planTier: 'free',
        status: 'downgraded_read_only',
      });
      sub.cancelAtPeriodEnd = false;
      store.recordAudit(principal.userId, 'billing.downgraded_non_destructive', 'subscription', sub.subscriptionId);
      res.json({
        subscription: sub,
        entitlement: ent,
        existingDataPreserved: true,
        message: 'Downgraded cleanly. Existing cloud cases remain readable and exportable.',
      });
      return;
    }

    cur.status = 'cancelled';
    cur.cancelAtPeriodEnd = true;
    cur.updatedAt = new Date().toISOString();
    store.recordAudit(principal.userId, 'billing.cancelled_at_period_end', 'subscription', cur.subscriptionId);
    res.json({
      subscription: cur,
      existingDataPreserved: true,
      message: 'Auto-renewal cancelled cleanly. No existing cases or backups were deleted.',
    });
  });

  router.post('/billing/subscription/change-plan', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SubscriptionChangePlanBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Valid targetPlan and interval required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    if (parsed.data.targetPlan !== 'free') {
      res.locals.errorCode = 'PAID_UPGRADE_REQUIRES_CHECKOUT';
      res.status(402).json({
        error: {
          code: 'PAID_UPGRADE_REQUIRES_CHECKOUT',
          message:
            'Paid plan upgrades require a verified payment checkout and webhook confirmation. Use /api/v1/billing/checkout/order.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const ent = entitlementStore.setAccountPlan(
      principal.userId,
      'free',
      'downgraded_read_only',
      null,
    );
    const sub = billingStore.syncSubscriptionFromEntitlement({
      userId: principal.userId,
      planTier: 'free',
      status: 'downgraded_read_only',
      interval: parsed.data.interval,
    });
    store.recordAudit(principal.userId, 'billing.plan_changed', 'subscription', sub.subscriptionId);
    res.json({
      subscription: sub,
      entitlement: ent,
      existingDataPreserved: true,
    });
  });

  router.get('/billing/invoices', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    res.json({
      invoices: billingStore.getInvoicesForUser(principal.userId),
      transactions: billingStore.getTransactionsForUser(principal.userId),
    });
  });

  // GET/POST/DELETE /api/v1/devices
  router.get('/devices', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      maxActiveDevices: ent.limits.maxActiveDevices,
      devices: entitlementStore.listDevices(principal.userId),
    });
  });

  router.post('/devices/register', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = RegisterDeviceBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid device registration payload.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const result = entitlementStore.registerDevice(principal.userId, parsed.data);
    if (!result.ok) {
      res.locals.errorCode = result.code;
      res.status(403).json({
        error: {
          code: result.code,
          message: result.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    res.status(200).json({ device: result.device });
  });

  router.delete('/devices/:deviceId', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const revoked = entitlementStore.revokeDevice(principal.userId, req.params.deviceId);
    if (!revoked) {
      res.locals.errorCode = 'RESOURCE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'RESOURCE_NOT_FOUND',
          message: 'Device not found for this account.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    store.recordAudit(principal.userId, 'device.revoked', 'device', revoked.deviceId);
    res.json({ device: revoked });
  });

  // GET/POST /api/v1/backups & POST /api/v1/backups/:backupId/restore (Paid tiers only; SHA-256 verified)
  router.get('/backups', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      cloudBackupEnabled: ent.limits.cloudBackupEnabled,
      retentionDays: ent.limits.backupRetentionDays,
      backups: entitlementStore.listCloudBackups(principal.userId),
    });
  });

  router.post('/backups', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = CreateCloudBackupBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid cloud backup request.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const created = entitlementStore.createCloudBackup({
      userId: principal.userId,
      casesOwned: ownedCases,
      snapshots: parsed.data.snapshots,
      deletedCases: parsed.data.deletedCases,
    });
    if (!created.ok) {
      res.locals.errorCode = created.code;
      res.status(created.httpStatus).json({
        error: {
          code: created.code,
          message: created.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    store.recordAudit(principal.userId, 'backup.created', 'cloud_backup', created.backup.backupId);
    const { cases: _c, deletedCases: _d, snapshots: _s, ...meta } = created.backup;
    res.status(201).json({ backup: meta });
  });

  router.post('/backups/:backupId/restore', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const result = entitlementStore.restoreCloudBackup(principal.userId, req.params.backupId);
    if (!result.ok) {
      res.locals.errorCode = result.code;
      res.status(result.httpStatus).json({
        error: {
          code: result.code,
          message: result.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    // Restore cases safely into account store without deleting newer non-overlapping cloud cases
    let restoredCount = 0;
    for (const rawCase of result.backup.cases) {
      const { ownerId: _o, version: rawVer, deletedAt: _d, ...caseFields } = rawCase as LocalCaseRecord & {
        ownerId?: string;
        version?: number;
        deletedAt?: string | null;
      };
      const safe = LocalCaseRecordSchema.parse(caseFields);
      const nextVer = Math.max(1, rawVer ?? safe.serverVersion ?? 1);
      store.cases.set(safe.id, {
        ...safe,
        ownerId: principal.userId,
        serverVersion: nextVer,
        version: nextVer,
        deletedAt: null,
      });
      restoredCount += 1;
    }
    store.recordAudit(principal.userId, 'backup.restored', 'cloud_backup', result.backup.backupId);
    res.json({
      restored: true,
      backupId: result.backup.backupId,
      integritySha256: result.backup.integritySha256,
      restoredCaseCount: restoredCount,
      cases: result.backup.cases,
    });
  });

  // GET /api/v1/profile
  router.get('/profile', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    res.json({ profile: store.getOrCreateProfile(principal) });
  });

  // PATCH /api/v1/profile
  router.patch('/profile', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = PatchProfileBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid profile update payload.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const existing = store.getOrCreateProfile(principal);
    const updated: StoredProfile = {
      ...existing,
      displayName: parsed.data.displayName ?? existing.displayName,
      academicRole: parsed.data.academicRole ?? existing.academicRole,
      updatedAt: new Date().toISOString(),
    };
    store.profiles.set(principal.userId, updated);
    store.recordAudit(principal.userId, 'profile.updated', 'profile', principal.userId);
    res.json({ profile: updated });
  });

  // GET /api/v1/cases
  router.get('/cases', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const includeArchived = req.query.includeArchived === 'true';
    const items = store.listCasesByOwner(principal.userId, includeArchived);
    res.json({ cases: items });
  });

  // POST /api/v1/cases
  router.post('/cases', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = CreateCaseBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid case payload or disallowed fields.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const incomingBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    const eligibility = entitlementStore.checkSyncWriteEligibility({
      userId: principal.userId,
      casesOwned: ownedCases,
      incomingBytes,
      creatingNewCaseCount: 1,
      deviceId: typeof req.headers['x-device-id'] === 'string' ? req.headers['x-device-id'] : undefined,
    });
    if (!eligibility.allowed) {
      res.locals.errorCode = eligibility.code;
      res.status(eligibility.httpStatus).json({
        error: {
          code: eligibility.code,
          message: eligibility.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const template = resolveTemplateForType(parsed.data.caseType, parsed.data.templateId);
    const existingRefs = new Set(
      store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef),
    );
    const now = new Date().toISOString();
    const record: ServerCaseRecord = {
      id: `case_${crypto.randomUUID().slice(0, 12)}`,
      ownerId: principal.userId,
      caseRef: parsed.data.caseRef ?? generateCaseRef(parsed.data.caseType, existingRefs),
      templateId: template.templateId,
      templateVersion: template.version,
      caseType: parsed.data.caseType,
      title: (parsed.data.title ?? '').trim().slice(0, 200),
      status: 'draft',
      saveState: 'synced',
      isSyntheticSample: false,
      derivedFromSampleId: null,
      localRevision: 1,
      serverVersion: 1,
      version: 1,
      facts: parsed.data.facts ?? {},
      acknowledgedMissingInfo: false,
      openedCaseSheet: false,
      exportedOrCopied: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    store.cases.set(record.id, record);
    store.recordAudit(principal.userId, 'case.created', 'case', record.id);
    res.status(201).json({ case: record });
  });

  // GET /api/v1/cases/:id
  router.get('/cases/:id', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = 'CASE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'CASE_NOT_FOUND',
          message: 'Case not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    res.json({ case: record });
  });

  // PATCH /api/v1/cases/:id (optimistic concurrency conflict-copy preservation)
  router.patch('/cases/:id', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = 'CASE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'CASE_NOT_FOUND',
          message: 'Case not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const parsed = PatchCaseBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid case update payload.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const now = new Date().toISOString();
    if (parsed.data.expectedVersion !== record.version) {
      const existingRefs = new Set(
        store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef),
      );
      const copy: ServerCaseRecord = {
        ...record,
        id: `case_${crypto.randomUUID().slice(0, 12)}`,
        caseRef: generateCaseRef(record.caseType, existingRefs),
        title: (parsed.data.title ?? record.title
          ? `${parsed.data.title ?? record.title} (Conflict Copy)`
          : `${record.caseRef} (Conflict Copy)`
        ).slice(0, 200),
        status: parsed.data.status ?? record.status,
        saveState: 'conflict_saved_as_copy',
        localRevision: 1,
        serverVersion: 1,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      store.cases.set(copy.id, copy);
      store.recordAudit(principal.userId, 'case.conflict_copy_created', 'case', copy.id);
      res.locals.errorCode = 'CASE_VERSION_CONFLICT';
      res.status(409).json({
        error: {
          code: 'CASE_VERSION_CONFLICT',
          message: 'Case version conflict detected. Conflicting edits preserved as a duplicate copy.',
          requestId: res.locals.requestId,
        },
        currentCase: record,
        conflictCopy: copy,
      });
      return;
    }

    const nextVersion = record.version + 1;
    const updated: ServerCaseRecord = {
      ...record,
      title: parsed.data.title !== undefined ? parsed.data.title.slice(0, 200) : record.title,
      status: parsed.data.status ?? record.status,
      acknowledgedMissingInfo:
        parsed.data.acknowledgedMissingInfo ?? record.acknowledgedMissingInfo,
      openedCaseSheet: parsed.data.openedCaseSheet ?? record.openedCaseSheet,
      localRevision: record.localRevision + 1,
      serverVersion: nextVersion,
      version: nextVersion,
      saveState: 'synced',
      updatedAt: now,
    };
    store.cases.set(updated.id, updated);
    store.recordAudit(principal.userId, 'case.updated', 'case', updated.id);
    res.json({ case: updated });
  });

  // DELETE /api/v1/cases/:id (soft delete)
  router.delete('/cases/:id', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = 'CASE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'CASE_NOT_FOUND',
          message: 'Case not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const now = new Date().toISOString();
    store.cases.set(record.id, { ...record, deletedAt: now, updatedAt: now });
    store.recordAudit(principal.userId, 'case.deleted', 'case', record.id);
    res.status(200).json({ deleted: true, caseId: record.id });
  });

  // PUT /api/v1/cases/:id/facts/:fieldId (validated against template + append-only revision)
  router.put('/cases/:id/facts/:fieldId', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = 'CASE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'CASE_NOT_FOUND',
          message: 'Case not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const template = getTemplateById(record.templateId);
    const fieldDef = template.fields.find((f) => f.id === req.params.fieldId);
    if (!fieldDef) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Field does not exist in the case template.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const parsed = PutFactBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'FACT_STATE_INVALID';
      res.status(400).json({
        error: {
          code: 'FACT_STATE_INVALID',
          message: 'Invalid fact state or value.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const now = new Date().toISOString();
    const nextFact: CaseFact = {
      fieldId: fieldDef.id,
      factState: parsed.data.factState,
      value: parsed.data.value,
      detailNote: parsed.data.detailNote,
      unit: parsed.data.unit ?? fieldDef.unit,
      source: 'user_manual',
      updatedAt: now,
    };

    if (
      parsed.data.expectedVersion !== undefined &&
      parsed.data.expectedVersion !== record.version
    ) {
      const existingRefs = new Set(
        store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef),
      );
      const conflictCopy: ServerCaseRecord = {
        ...record,
        id: `case_${crypto.randomUUID().slice(0, 12)}`,
        caseRef: generateCaseRef(record.caseType, existingRefs),
        title: `${record.title || record.caseRef} (Conflict Copy)`.slice(0, 200),
        facts: { ...record.facts, [fieldDef.id]: nextFact },
        saveState: 'conflict_saved_as_copy',
        localRevision: 1,
        serverVersion: 1,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      store.cases.set(conflictCopy.id, conflictCopy);
      store.recordAudit(principal.userId, 'case.fact_conflict_copy', 'case', conflictCopy.id);
      res.locals.errorCode = 'CASE_VERSION_CONFLICT';
      res.status(409).json({
        error: {
          code: 'CASE_VERSION_CONFLICT',
          message: 'Fact update conflicted with a newer version. Preserved as conflict copy.',
          requestId: res.locals.requestId,
        },
        currentCase: record,
        conflictCopy,
      });
      return;
    }

    const nextVersion = record.version + 1;
    const updated: ServerCaseRecord = {
      ...record,
      facts: {
        ...record.facts,
        [fieldDef.id]: nextFact,
      },
      localRevision: record.localRevision + 1,
      serverVersion: nextVersion,
      version: nextVersion,
      saveState: 'synced',
      updatedAt: now,
    };
    store.cases.set(updated.id, updated);

    const priorCount = store.revisions.filter(
      (r) => r.caseId === record.id && r.fieldId === fieldDef.id,
    ).length;
    store.revisions.push({
      id: `rev_${crypto.randomUUID().slice(0, 10)}`,
      caseId: record.id,
      ownerId: principal.userId,
      fieldId: fieldDef.id,
      revisionNumber: priorCount + 1,
      factState: nextFact.factState,
      value: nextFact.value,
      detailNote: nextFact.detailNote,
      unit: nextFact.unit,
      source: 'user_manual',
      createdAt: now,
    });

    res.json({ case: updated, fact: nextFact });
  });

  // POST /api/v1/cases/:id/outputs/compose (strictly deterministic, zero AI)
  router.post('/cases/:id/outputs/compose', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = 'CASE_NOT_FOUND';
      res.status(404).json({
        error: {
          code: 'CASE_NOT_FOUND',
          message: 'Case not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const parsed = ComposeBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid compose request.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const template = getTemplateById(record.templateId);

    if (parsed.data.outputType === 'isbar') {
      res.json({
        outputType: 'isbar',
        sourceMode: 'deterministic_manual',
        output: composeISBAR(record, template),
      });
      return;
    }
    if (parsed.data.outputType === 'viva_cue_card') {
      res.json({
        outputType: 'viva_cue_card',
        sourceMode: 'deterministic_manual',
        output: composeCueCard(record, template),
      });
      return;
    }
    res.json({
      outputType: 'case_sheet',
      sourceMode: 'deterministic_manual',
      output: composeCaseSheet(record, template),
    });
  });

  // POST /api/v1/sync/operations (idempotent replay + create_case + optimistic conflict copy + plan/quota gate)
  router.post('/sync/operations', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SyncBatchBodySchema.safeParse(req.body);
    if (!parsed.success) {
      entitlementStore.metrics.syncFailureCount += 1;
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid sync operations batch.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const incomingBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    const newCaseCreateCount = parsed.data.operations.filter(
      (op) => op.operation === 'create_case' && !store.getOwnedCase(principal.userId, op.caseId),
    ).length;
    const eligibility = entitlementStore.checkSyncWriteEligibility({
      userId: principal.userId,
      casesOwned: ownedCases,
      incomingBytes,
      creatingNewCaseCount: newCaseCreateCount,
      deviceId: typeof req.headers['x-device-id'] === 'string' ? req.headers['x-device-id'] : undefined,
    });
    if (!eligibility.allowed) {
      entitlementStore.metrics.syncFailureCount += 1;
      res.locals.errorCode = eligibility.code;
      res.status(eligibility.httpStatus).json({
        error: {
          code: eligibility.code,
          message: eligibility.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const results: Array<Record<string, unknown>> = [];

    for (const op of parsed.data.operations) {
      const cacheKey = `${principal.userId}:${op.idempotencyKey}`;
      const cached = store.idempotencyCache.get(cacheKey);
      if (cached) {
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: 'duplicate_replayed',
          ...cached.body,
        });
        continue;
      }

      const now = new Date().toISOString();

      // Handle offline-created case registration idempotently
      if (op.operation === 'create_case') {
        const existingOwned = store.getOwnedCase(principal.userId, op.caseId);
        if (existingOwned) {
          const appliedBody = {
            caseId: existingOwned.id,
            newVersion: existingOwned.version,
          };
          store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody });
          results.push({
            idempotencyKey: op.idempotencyKey,
            status: 'applied',
            ...appliedBody,
          });
          continue;
        }
        const caseType = op.payload.caseType ?? 'long';
        const template = resolveTemplateForType(caseType, op.payload.templateId);
        const existingRefs = new Set(
          store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef),
        );
        const created: ServerCaseRecord = {
          id: op.caseId,
          ownerId: principal.userId,
          caseRef: op.payload.caseRef ?? generateCaseRef(caseType, existingRefs),
          templateId: template.templateId,
          templateVersion: template.version,
          caseType,
          title: (op.payload.title ?? '').slice(0, 200),
          status: op.payload.status ?? 'draft',
          saveState: 'synced',
          isSyntheticSample: false,
          derivedFromSampleId: null,
          localRevision: 1,
          serverVersion: 1,
          version: 1,
          facts: op.payload.facts ?? {},
          acknowledgedMissingInfo: false,
          openedCaseSheet: false,
          exportedOrCopied: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        };
        store.cases.set(created.id, created);
        store.recordAudit(principal.userId, 'case.created_via_sync', 'case', created.id);
        const appliedBody = { caseId: created.id, newVersion: created.version };
        store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody });
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: 'applied',
          ...appliedBody,
        });
        continue;
      }

      const record = store.getOwnedCase(principal.userId, op.caseId);
      if (!record) {
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: 'error',
          code: 'CASE_NOT_FOUND',
        });
        continue;
      }

      if (op.baseVersion !== record.version) {
        const existingRefs = new Set(
          store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef),
        );
        const conflictFacts = { ...record.facts };
        if (op.payload.facts) {
          Object.assign(conflictFacts, op.payload.facts);
        }
        if (op.payload.fieldId && op.payload.factState) {
          conflictFacts[op.payload.fieldId] = {
            fieldId: op.payload.fieldId,
            factState: op.payload.factState,
            value: op.payload.value ?? null,
            detailNote: op.payload.detailNote,
            unit: op.payload.unit,
            source: 'user_manual',
            updatedAt: now,
          };
        }
        const conflictCopy: ServerCaseRecord = {
          ...record,
          id: `case_${crypto.randomUUID().slice(0, 12)}`,
          caseRef: generateCaseRef(record.caseType, existingRefs),
          title: `${op.payload.title || record.title || record.caseRef} (Conflict Copy)`.slice(
            0,
            200,
          ),
          facts: conflictFacts,
          saveState: 'conflict_saved_as_copy',
          localRevision: 1,
          serverVersion: 1,
          version: 1,
          createdAt: now,
          updatedAt: now,
        };
        store.cases.set(conflictCopy.id, conflictCopy);
        store.recordAudit(principal.userId, 'case.sync_conflict_copy', 'case', conflictCopy.id);
        const conflictBody = {
          caseId: record.id,
          code: 'CASE_VERSION_CONFLICT',
          conflictCopyId: conflictCopy.id,
          conflictCopy,
          currentCase: record,
        };
        store.idempotencyCache.set(cacheKey, { status: 409, body: conflictBody });
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: 'conflict_saved_as_copy',
          ...conflictBody,
        });
        continue;
      }

      const updated: ServerCaseRecord = { ...record };
      if (op.operation === 'update_title' && op.payload.title !== undefined) {
        updated.title = op.payload.title.slice(0, 200);
      } else if (op.operation === 'archive_case') {
        updated.status = 'archived';
      } else if (op.operation === 'restore_case') {
        updated.status = 'in_progress';
      } else if (op.operation === 'upsert_case_snapshot') {
        if (op.payload.title !== undefined) updated.title = op.payload.title.slice(0, 200);
        if (op.payload.status) updated.status = op.payload.status;
        if (op.payload.facts) {
          updated.facts = { ...record.facts, ...op.payload.facts };
        }
      } else if (
        op.operation === 'upsert_fact' &&
        op.payload.fieldId &&
        op.payload.factState
      ) {
        updated.facts = {
          ...record.facts,
          [op.payload.fieldId]: {
            fieldId: op.payload.fieldId,
            factState: op.payload.factState,
            value: op.payload.value ?? null,
            detailNote: op.payload.detailNote,
            unit: op.payload.unit,
            source: 'user_manual',
            updatedAt: now,
          },
        };
      }

      updated.version = record.version + 1;
      updated.serverVersion = updated.version;
      updated.localRevision = record.localRevision + 1;
      updated.updatedAt = now;
      updated.saveState = 'synced';
      store.cases.set(updated.id, updated);

      const appliedBody = {
        caseId: updated.id,
        newVersion: updated.version,
      };
      store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody });
      results.push({
        idempotencyKey: op.idempotencyKey,
        status: 'applied',
        ...appliedBody,
      });
    }

    for (const r of results) {
      if (r.status === 'applied') entitlementStore.metrics.syncSuccessCount += 1;
      else if (r.status === 'conflict_saved_as_copy') entitlementStore.metrics.syncConflictCount += 1;
      else if (r.status === 'error') entitlementStore.metrics.syncFailureCount += 1;
    }

    res.json({ results });
  });

  // POST /api/v1/account/export (Standard JSON backup ALWAYS free; ?format=bulk gated to Plus/Pro)
  router.post('/account/export', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    if (req.query.format === 'bulk') {
      const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
      if (!ent.limits.bulkExportEnabled) {
        res.locals.errorCode = 'FEATURE_NOT_INCLUDED';
        res.status(403).json({
          error: {
            code: 'FEATURE_NOT_INCLUDED',
            message: 'Bulk multi-case archive export requires Plus or Pro. Standard portable JSON export remains free.',
            requestId: res.locals.requestId,
          },
        });
        return;
      }
    }
    const cases = store.listCasesByOwner(principal.userId, true);
    store.recordAudit(principal.userId, 'account.export_requested', 'account', principal.userId);
    res.json({
      exportedAt: new Date().toISOString(),
      ownerId: principal.userId,
      caseCount: cases.length,
      cases,
      disclaimer:
        'Educational case documentation export. Contains only records owned by the authenticated account.',
    });
  });

  // POST /api/v1/account/delete-request
  router.post('/account/delete-request', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = DeleteAccountBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Explicit confirmation phrase "DELETE MY ACCOUNT" is required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const requestedAt = new Date().toISOString();
    store.deletionRequests.set(principal.userId, { requestedAt, status: 'scheduled' });
    store.recordAudit(principal.userId, 'account.delete_requested', 'account', principal.userId);
    res.status(202).json({
      status: 'scheduled',
      requestedAt,
      message: 'Account deletion request recorded.',
    });
  });

  // =========================================================================
  // Multi-Provider AI Gateway, Encrypted BYOK Vault & User AI Preferences
  // (Gate 0 hard-locked OFF for clinical data; zero raw secrets returned)
  // =========================================================================
  const SaveByokBodySchema = z
    .object({
      providerId: z.string().trim().min(2).max(64),
      apiKey: z.string().trim().min(10).max(512),
      selectedModel: z.string().trim().min(2).max(120),
      customBaseUrl: z.string().trim().max(240).nullable().optional(),
    })
    .strict();

  const SyntheticGenerateBodySchema = z
    .object({
      providerId: z.string().trim().min(2).max(64).optional(),
      scope: z.enum(['synthetic_study_preview', 'template_formatting_preview', 'onboarding_help_preview']),
      prompt: z.string().trim().min(3).max(1500),
      containsClinicalPatientData: z.literal(false),
      allowFallback: z.boolean().optional(),
    })
    .strict();

  router.get('/ai/providers', (_req, res) => {
    res.json({
      controls: {
        gatewayEnabled: aiGateway.controls.gatewayEnabled,
        clinicalDataAiEnabled: false,
        syntheticPreviewEnabled: aiGateway.controls.syntheticPreviewEnabled,
        byokConnectionsAllowed: aiGateway.controls.byokConnectionsAllowed,
      },
      providers: aiGateway.listProvidersPublic().map((p) => ({
        providerId: p.providerId,
        providerType: p.providerType,
        displayName: p.displayName,
        defaultModel: p.defaultModel,
        allowedModels: p.allowedModels,
        byokAllowed: p.byokAllowed,
        officialDocsUrl: p.officialDocsUrl,
        apiKeyPortalUrl: p.apiKeyPortalUrl,
        keyFormatHint: p.keyFormatHint,
        billingResponsibilityNotice: p.billingResponsibilityNotice,
        serverEnabledForSynthetic: p.enabled && p.serverKeyConfigured,
      })),
    });
  });

  router.get('/ai/byok', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    res.json({
      connections: aiGateway.listUserByokPublic(principal.userId),
      gatePolicy: {
        clinicalDataAiEnabled: false,
        encryptionNote:
          'Keys are encrypted with AES-256-GCM bound to your account and never exposed in browser storage or API responses.',
      },
    });
  });

  router.post('/ai/byok', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SaveByokBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'CASE_VALIDATION_FAILED';
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Provide a valid provider, model, and API key (10–512 characters).',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const saved = aiGateway.saveUserByokConnection({
      ownerUserId: principal.userId,
      providerId: parsed.data.providerId,
      apiKey: parsed.data.apiKey,
      selectedModel: parsed.data.selectedModel,
      customBaseUrl: parsed.data.customBaseUrl ?? null,
    });
    if (!saved.ok) {
      res.locals.errorCode = saved.code;
      res.status(saved.httpStatus).json({
        error: {
          code: saved.code,
          message: saved.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    store.recordAudit(principal.userId, 'ai.byok_saved', 'ai_connection', saved.connection.connectionId);
    res.status(201).json({ connection: saved.connection });
  });

  router.post('/ai/byok/:connectionId/test', async (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const outcome = await aiGateway.testUserByokConnection(principal.userId, req.params.connectionId);
    if (!outcome.ok) {
      res.locals.errorCode = outcome.code;
      res.status(outcome.httpStatus).json({
        error: {
          code: outcome.code,
          message: outcome.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    store.recordAudit(principal.userId, 'ai.byok_tested', 'ai_connection', req.params.connectionId);
    res.json(outcome);
  });

  router.delete('/ai/byok/:connectionId', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const removed = aiGateway.deleteUserByokConnection(principal.userId, req.params.connectionId);
    if (!removed) {
      res.status(404).json({
        error: {
          code: 'BYOK_NOT_FOUND',
          message: 'Connected AI provider not found.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    store.recordAudit(principal.userId, 'ai.byok_deleted', 'ai_connection', req.params.connectionId);
    res.json({ deleted: true, connectionId: req.params.connectionId });
  });

  router.get('/ai/preferences', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    res.json({ preferences: aiGateway.getUserPreferences(principal.userId) });
  });

  router.put('/ai/preferences', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = AiUserPreferencesSchema.omit({ updatedAt: true }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Invalid AI preference settings.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const saved = aiGateway.updateUserPreferences(principal.userId, parsed.data);
    res.json({ preferences: saved });
  });

  router.delete('/ai/preferences', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    res.json({ preferences: aiGateway.resetUserPreferences(principal.userId) });
  });

  router.post('/ai/feedback', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = AiFeedbackEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'CASE_VALIDATION_FAILED',
          message: 'Provide metadata-only AI feedback (zero clinical text allowed).',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const saved = aiGateway.recordFeedback(principal.userId, parsed.data);
    res.status(201).json({ feedback: saved });
  });

  router.post('/ai/generate', async (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SyntheticGenerateBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = 'GATE_0_CLINICAL_DATA_BLOCKED';
      res.status(403).json({
        error: {
          code: 'GATE_0_CLINICAL_DATA_BLOCKED',
          message:
            'Clinical patient data cannot be sent to external AI providers under Gate 0 policy.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    const result = await aiGateway.runSyntheticRequest({
      userId: principal.userId,
      providerId: parsed.data.providerId,
      allowFallback: parsed.data.allowFallback,
      request: {
        systemPrompt:
          'You are a careful medical education formatting assistant. Never invent findings or give patient advice.',
        userPrompt: parsed.data.prompt,
        scope: parsed.data.scope,
        containsClinicalPatientData: false,
      },
    });
    if (!result.ok) {
      res.locals.errorCode = result.errorCode;
      res.status(result.httpStatus).json({
        error: {
          code: result.errorCode,
          message: result.message,
          requestId: res.locals.requestId,
          retryable: result.retryable,
        },
      });
      return;
    }
    res.json({ result });
  });

  const { libraryStore, libraryRouter, ragRouter, adminLibraryRouter } = createLibraryRouters({
    verifyToken: options.verifyToken,
    verifyAdminToken: options.verifyAdminToken,
  });

  app.use('/api/v1/admin/library', adminLibraryRouter);
  app.use('/api/v1/library', libraryRouter);
  app.use('/api/v1/rag', ragRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1', router);

  // Genuine HTTP 404 for unknown API paths (never return 200 on missing API routes)
  app.use('/api', (_req: Request, res: Response) => {
    const requestId = (res.locals.requestId as string | undefined) ?? `req_${crypto.randomUUID().slice(0, 12)}`;
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.status(404).json({
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: 'The requested API endpoint does not exist.',
        requestId,
      },
    });
  });

  // Strict malformed JSON, oversized body (413), and generic scrubbed error handler
  app.use(
    (
      err: { status?: number; type?: string },
      _req: Request,
      res: Response,
      _next: NextFunction,
    ) => {
      const requestId = (res.locals.requestId as string | undefined) ?? `req_${crypto.randomUUID().slice(0, 12)}`;
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        res.locals.errorCode = 'CASE_VALIDATION_FAILED';
        res.status(413).json({
          error: {
            code: 'CASE_VALIDATION_FAILED',
            message: 'Request payload exceeds maximum allowed size (256 KB).',
            requestId,
          },
        });
        return;
      }
      if (err?.type === 'entity.parse.failed' || err?.status === 400) {
        res.locals.errorCode = 'CASE_VALIDATION_FAILED';
        res.status(400).json({
          error: {
            code: 'CASE_VALIDATION_FAILED',
            message: 'Malformed JSON request body.',
            requestId,
          },
        });
        return;
      }
      res.locals.errorCode = 'INTERNAL_ERROR';
      res.status(500).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred.',
          requestId,
        },
      });
    },
  );

  return { app, router, store, adminStore, entitlementStore, billingStore, growthStore, aiGateway, libraryStore };
}
