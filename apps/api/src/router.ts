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
import {
  CaseFactSchema,
  CaseStatusSchema,
  CaseTypeSchema,
  FactStateSchema,
  FactValueSchema,
  UserRoleSchema,
  type CaseFact,
  type CaseType,
  type LocalCaseRecord,
} from '@casequill/schemas';
import { composeCaseSheet, composeCueCard, composeISBAR } from '@casequill/composer';
import { generateCaseRef } from '@casequill/domain';
import {
  ALL_TEMPLATES,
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

export interface AuthPrincipal {
  userId: string;
  role: 'student' | 'intern' | 'postgraduate' | 'doctor';
  displayName?: string;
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
  allowedOrigins?: string[];
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  environment?: 'local' | 'staging' | 'production';
  releaseVersion?: string;
  maintenanceMode?: () => boolean;
  checkDatabaseReady?: () => Promise<boolean>;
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

function hashUserId(userId: string): string {
  return crypto.createHash('sha256').update(userId).digest('hex').slice(0, 12);
}

function resolveTemplateForType(caseType: CaseType) {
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
} {
  const store = new InMemoryCaseContractStore();
  const { router: adminRouter, store: adminStore } = createAdminV1Router({
    verifyAdminToken: options.verifyAdminToken,
    allowedOrigins: options.allowedOrigins,
    rateLimitMax: options.rateLimitMax,
    rateLimitWindowMs: options.rateLimitWindowMs,
    probeIntegrationEnv: options.probeIntegrationEnv,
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
  app.use(express.json({ limit: '256kb' }));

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
    res.json({
      status: isMaintenance() ? 'maintenance' : 'operational',
      environment,
      releaseVersion,
      aiPolicy: {
        enabled: false,
        gate: 'GATE_0_DISABLED',
      },
    });
  });

  router.get('/departments', (_req, res) => {
    res.json({
      departments: [
        {
          id: 'general-medicine',
          name: 'General Medicine',
          status: 'draft_review_pending',
        },
      ],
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
    res.json({
      user: {
        id: profile.userId,
        role: profile.academicRole,
        displayName: profile.displayName,
      },
      aiPolicy: {
        enabled: false,
        gate: 'GATE_0_DISABLED',
      },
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

    const template = resolveTemplateForType(parsed.data.caseType);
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

  // POST /api/v1/sync/operations (idempotent replay + create_case + optimistic conflict copy)
  router.post('/sync/operations', (req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
    const parsed = SyncBatchBodySchema.safeParse(req.body);
    if (!parsed.success) {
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
        const template = resolveTemplateForType(caseType);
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

    res.json({ results });
  });

  // POST /api/v1/account/export
  router.post('/account/export', (_req, res) => {
    const principal = res.locals.principal as AuthPrincipal;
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

  return { app, router, store, adminStore };
}
