/**
 * CaseQuill Privileged Admin Control Plane API Router (/api/v1/admin/*).
 *
 * Security & Governance Guarantees:
 * - Fail-closed server-side admin verification (NEVER trusts user-editable profile role or client headers).
 * - Least-privilege RBAC across 6 roles:
 *   owner, platform_admin, operations_admin, security_admin, clinical_reviewer, support_readonly.
 * - Mandatory MFA check on every sensitive mutation.
 * - Production extra confirmation gate (confirmProduction: true + confirmationPhrase).
 * - Credential Registry NEVER accepts, stores, or returns raw secret values.
 * - Gate 0 AI hard lock: ai_assistance_enabled cannot be enabled by any role (403 GATE_0_LOCKED).
 * - Separation of duties: clinical template sign-off requires clinical_reviewer + MFA.
 * - ZERO private clinical case bodies, ZERO user impersonation, ZERO arbitrary SQL execution.
 * - Append-only scrubbed admin audit log on every sensitive mutation.
 */

import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import { ALL_TEMPLATES } from '@casequill/templates';
import {
  CouponDefinitionSchema,
  GrowthCampaignSchema,
  GrowthExperimentSchema,
  GrowthProgrammeConfigSchema,
  PlanTierSchema,
  PricingCatalogueBundleSchema,
  type LocalCaseRecord,
} from '@casequill/schemas';
import {
  validatePricingCatalogueBundle,
  type GrowthOperatorRole,
} from '@casequill/config';
import type { AccountEntitlementStore } from './entitlements.ts';
import type { ServerBillingStore } from './billing-store.ts';
import { hasGrowthPermission, type ServerGrowthStore } from './growth-store.ts';
import type { AiProviderGateway } from './ai-gateway/gateway.ts';

export type AdminRole =
  | 'owner'
  | 'platform_admin'
  | 'operations_admin'
  | 'security_admin'
  | 'clinical_reviewer'
  | 'support_readonly';

export type AdminEnvironment = 'development' | 'staging' | 'production';

export interface AdminPrincipal {
  userId: string;
  emailMasked: string;
  adminRole: AdminRole;
  growthRole?: GrowthOperatorRole;
  mfaVerified: boolean;
  sessionId: string;
}

export type AdminTokenVerifier = (
  token: string,
) => AdminPrincipal | null | Promise<AdminPrincipal | null>;

export interface EnvironmentConfigRecord {
  environment: AdminEnvironment;
  siteUrl: string;
  appUrl: string;
  apiUrl: string;
  adminUrl: string;
  supabaseRegion: string;
  allowedCorsOrigins: string[];
  maintenanceMode: boolean;
  maxSyncBatchSize: number;
  rateLimitPerMinute: number;
  updatedAt: string;
}

export interface IntegrationRegistryEntry {
  id: string;
  name: string;
  category: 'database' | 'auth' | 'hosting' | 'monitoring' | 'notifications' | 'email';
  environment: AdminEnvironment;
  envVarName: string;
  required: boolean;
  status: 'configured' | 'missing' | 'unknown';
  providerConsoleUrl: string;
  owner: string;
  rotationIntervalDays: number;
  lastVerifiedAt: string | null;
  notes: string;
}

export interface FeatureFlagRecord {
  key: string;
  label: string;
  description: string;
  lockedByGate0: boolean;
  values: Record<AdminEnvironment, boolean>;
  updatedAt: string;
}

export type FeedbackStatus =
  | 'new'
  | 'under_review'
  | 'needs_info'
  | 'accepted'
  | 'planned'
  | 'in_progress'
  | 'resolved'
  | 'released'
  | 'rejected'
  | 'duplicate'
  | 'closed';

export interface AdminFeedbackItem {
  id: string;
  category: 'bug' | 'feature_request' | 'clinical_template' | 'usability' | 'praise_testimonial';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: FeedbackStatus;
  title: string;
  summary: string;
  environment: AdminEnvironment;
  deviceSummary: string;
  explicitTestimonialConsent: boolean;
  publicTestimonialApproved: boolean;
  duplicateOfId: string | null;
  assigneeRole: string | null;
  internalNotes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TemplateReviewRecord {
  templateId: string;
  templateName: string;
  version: string;
  reviewStatus: 'draft_review_pending' | 'changes_requested' | 'clinician_approved';
  lastReviewedByHash: string | null;
  lastReviewedAt: string | null;
  clinicalNotes: string;
}

export interface AdminUserMetadataRecord {
  userIdHash: string;
  academicRole: 'student' | 'intern' | 'postgraduate' | 'doctor';
  accountStatus: 'active' | 'deletion_scheduled' | 'suspended';
  consentAnalytics: boolean;
  consentNotifications: boolean;
  createdAt: string;
  lastActiveAt: string;
}

export interface PrivacyRequestRecord {
  id: string;
  userIdHash: string;
  requestType: 'data_export' | 'account_deletion' | 'consent_withdrawal';
  status: 'queued' | 'in_review' | 'completed';
  requestedAt: string;
  slaDueAt: string;
}

export interface IncidentRecord {
  id: string;
  environment: AdminEnvironment;
  severity: 'sev3_minor' | 'sev2_major' | 'sev1_critical';
  status: 'open' | 'mitigated' | 'resolved';
  title: string;
  publicBannerText: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actorUserIdHash: string;
  actorRole: AdminRole;
  mfaVerified: boolean;
  action: string;
  resourceType: string;
  resourceId: string;
  environment: AdminEnvironment | 'global';
  reason: string;
  outcome: 'allowed' | 'denied';
}

export interface AdminRouterOptions {
  verifyAdminToken?: AdminTokenVerifier;
  allowedOrigins?: string[];
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  probeIntegrationEnv?: (envVarName: string) => boolean;
  entitlementStore?: AccountEntitlementStore;
  billingStore?: ServerBillingStore;
  growthStore?: ServerGrowthStore;
  aiGateway?: AiProviderGateway;
  getCasesForMetrics?: () => LocalCaseRecord[];
}

const DISALLOWED_SECRET_KEYS =
  /(secret|api[_-]?key|service[_-]?role|password|private[_-]?key|token|dsn|jwt|credential)/i;

const EnvParamSchema = z.enum(['development', 'staging', 'production']);

const PatchEnvConfigSchema = z
  .object({
    siteUrl: z.string().url().max(200).optional(),
    appUrl: z.string().url().max(200).optional(),
    apiUrl: z.string().url().max(200).optional(),
    adminUrl: z.string().url().max(200).optional(),
    allowedCorsOrigins: z.array(z.string().url().max(200)).max(20).optional(),
    maintenanceMode: z.boolean().optional(),
    maxSyncBatchSize: z.number().int().min(10).max(100).optional(),
    rateLimitPerMinute: z.number().int().min(20).max(600).optional(),
    reason: z.string().trim().min(8).max(300),
    confirmProduction: z.boolean().optional(),
    confirmationPhrase: z.string().optional(),
  })
  .strict();

const PatchFeatureFlagSchema = z
  .object({
    environment: EnvParamSchema,
    enabled: z.boolean(),
    reason: z.string().trim().min(8).max(300),
    confirmProduction: z.boolean().optional(),
    confirmationPhrase: z.string().optional(),
  })
  .strict();

const PatchFeedbackSchema = z
  .object({
    status: z
      .enum([
        'new',
        'under_review',
        'needs_info',
        'accepted',
        'planned',
        'in_progress',
        'resolved',
        'released',
        'rejected',
        'duplicate',
        'closed',
      ])
      .optional(),
    severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    assigneeRole: z.string().max(64).nullable().optional(),
    duplicateOfId: z.string().max(64).nullable().optional(),
    internalNote: z.string().trim().min(1).max(400).optional(),
    publicTestimonialApproved: z.boolean().optional(),
    reason: z.string().trim().min(4).max(300),
  })
  .strict();

const ClinicalReviewBodySchema = z
  .object({
    decision: z.enum(['clinician_approved', 'changes_requested']),
    clinicalNotes: z.string().trim().min(10).max(800),
  })
  .strict();

const RoleAssignmentBodySchema = z
  .object({
    targetUserIdHash: z.string().min(6).max(64),
    newRole: z.enum([
      'platform_admin',
      'operations_admin',
      'security_admin',
      'clinical_reviewer',
      'support_readonly',
    ]),
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

const CreateIncidentSchema = z
  .object({
    environment: EnvParamSchema,
    severity: z.enum(['sev3_minor', 'sev2_major', 'sev1_critical']),
    title: z.string().trim().min(5).max(160),
    publicBannerText: z.string().trim().min(5).max(280),
    reason: z.string().trim().min(8).max(300),
    confirmProduction: z.boolean().optional(),
    confirmationPhrase: z.string().optional(),
  })
  .strict();

const StorageControlsBodySchema = z
  .object({
    pauseCloudSync: z.boolean().optional(),
    pauseCloudUploads: z.boolean().optional(),
    pauseReason: z.string().max(240).nullable().optional(),
    planTier: z.enum(['free', 'starter', 'plus', 'pro']).optional(),
    maxLocalCasesSoftLimit: z.number().int().min(5).max(10000).optional(),
    cloudStorageQuotaBytes: z.number().int().min(0).max(20 * 1024 * 1024 * 1024).optional(),
    backupRetentionDays: z.number().int().min(0).max(365).optional(),
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

const AdminPricingSaveBodySchema = z
  .object({
    bundle: PricingCatalogueBundleSchema,
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

const AdminCouponCreateSchema = z
  .object({
    coupon: CouponDefinitionSchema,
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

const AdminCouponPatchSchema = z
  .object({
    active: z.boolean().optional(),
    discountValue: z.number().int().min(0).optional(),
    maxRedemptions: z.number().int().min(1).nullable().optional(),
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

const AdminSubscriberActionSchema = z
  .object({
    action: z.enum(['set_plan', 'grant_promo', 'cancel_revoke', 'record_refund']),
    planTier: PlanTierSchema.optional(),
    promoCode: z.string().trim().max(32).optional(),
    reason: z.string().trim().min(8).max(300),
  })
  .strict();

function hashId(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);
}

function containsDisallowedSecretField(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  for (const key of Object.keys(body as Record<string, unknown>)) {
    if (DISALLOWED_SECRET_KEYS.test(key)) return true;
  }
  return false;
}

export class InMemoryAdminStore {
  environments: Record<AdminEnvironment, EnvironmentConfigRecord>;
  integrations: IntegrationRegistryEntry[];
  featureFlags: FeatureFlagRecord[];
  feedback: AdminFeedbackItem[];
  templateReviews: TemplateReviewRecord[];
  usersMetadata: AdminUserMetadataRecord[];
  privacyRequests: PrivacyRequestRecord[];
  incidents: IncidentRecord[];
  auditLog: AdminAuditEntry[] = [];
  roleBindings: Array<{ userIdHash: string; role: AdminRole; mfaEnrolled: boolean; updatedAt: string }>;
  failedAuthCount24h = 0;

  constructor(probeEnv: (envVarName: string) => boolean) {
    const now = new Date().toISOString();

    this.environments = {
      development: {
        environment: 'development',
        siteUrl: 'http://localhost:3001',
        appUrl: 'http://localhost:3000',
        apiUrl: 'http://localhost:3000/api/v1',
        adminUrl: 'http://localhost:3000/?surface=admin',
        supabaseRegion: 'local-contract-only',
        allowedCorsOrigins: ['http://localhost:3000'],
        maintenanceMode: false,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 120,
        updatedAt: now,
      },
      staging: {
        environment: 'staging',
        siteUrl: 'https://staging.casequill.in',
        appUrl: 'https://app-staging.casequill.in',
        apiUrl: 'https://api-staging.casequill.in',
        adminUrl: 'https://admin-staging.casequill.in',
        supabaseRegion: 'ap-south-1 (Mumbai — D-05 provisional)',
        allowedCorsOrigins: ['https://app-staging.casequill.in', 'https://admin-staging.casequill.in'],
        maintenanceMode: false,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 60,
        updatedAt: now,
      },
      production: {
        environment: 'production',
        siteUrl: 'https://casequill.in',
        appUrl: 'https://app.casequill.in',
        apiUrl: 'https://api.casequill.in',
        adminUrl: 'https://admin.casequill.in',
        supabaseRegion: 'ap-south-1 (Mumbai — locked until D-05 sign-off)',
        allowedCorsOrigins: ['https://app.casequill.in', 'https://admin.casequill.in'],
        maintenanceMode: true,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 60,
        updatedAt: now,
      },
    };

    const statusFor = (envVar: string): 'configured' | 'missing' =>
      probeEnv(envVar) ? 'configured' : 'missing';

    this.integrations = [
      {
        id: 'int_supabase_url',
        name: 'Supabase Project Endpoint (Staging)',
        category: 'database',
        environment: 'staging',
        envVarName: 'SUPABASE_URL',
        required: true,
        status: statusFor('SUPABASE_URL'),
        providerConsoleUrl: 'https://supabase.com/dashboard',
        owner: 'Platform Engineering',
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: 'Non-secret project URL configured via hosting environment variables.',
      },
      {
        id: 'int_supabase_anon',
        name: 'Supabase Public Client Key (Staging)',
        category: 'auth',
        environment: 'staging',
        envVarName: 'VITE_SUPABASE_ANON_KEY',
        required: true,
        status: statusFor('VITE_SUPABASE_ANON_KEY'),
        providerConsoleUrl: 'https://supabase.com/dashboard',
        owner: 'Platform Engineering',
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: 'RLS-constrained browser client key only. Never bypasses PostgreSQL RLS.',
      },
      {
        id: 'int_supabase_service',
        name: 'Supabase Server Credential (Backend Only)',
        category: 'database',
        environment: 'staging',
        envVarName: 'SUPABASE_SERVICE_ROLE_KEY',
        required: true,
        status: statusFor('SUPABASE_SERVICE_ROLE_KEY'),
        providerConsoleUrl: 'https://supabase.com/dashboard',
        owner: 'Security Admin',
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: 'Strictly server-side secret managed in host secret store. Never exposed in Admin UI or client bundles.',
      },
      {
        id: 'int_google_oauth',
        name: 'Google OAuth Provider (Staging)',
        category: 'auth',
        environment: 'staging',
        envVarName: 'GOOGLE_OAUTH_CLIENT_ID',
        required: true,
        status: statusFor('GOOGLE_OAUTH_CLIENT_ID'),
        providerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
        owner: 'Security Admin',
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: 'OAuth client secret stays exclusively inside Supabase Auth provider configuration.',
      },
      {
        id: 'int_sentry',
        name: 'Error Monitoring (Zero-Payload Scrubbed)',
        category: 'monitoring',
        environment: 'staging',
        envVarName: 'SENTRY_DSN_BACKEND',
        required: false,
        status: statusFor('SENTRY_DSN_BACKEND'),
        providerConsoleUrl: 'https://sentry.io/',
        owner: 'Operations Admin',
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: 'Must enforce beforeSend scrubbing to strip request bodies and clinical text.',
      },
      {
        id: 'int_vapid',
        name: 'Optional Web Push VAPID Public Key',
        category: 'notifications',
        environment: 'staging',
        envVarName: 'VITE_VAPID_PUBLIC_KEY',
        required: false,
        status: statusFor('VITE_VAPID_PUBLIC_KEY'),
        providerConsoleUrl: 'https://vercel.com/dashboard',
        owner: 'Operations Admin',
        rotationIntervalDays: 365,
        lastVerifiedAt: null,
        notes: 'Optional; generic zero-clinical-text reminders only. Private VAPID key stays in backend secret manager.',
      },
      {
        id: 'int_razorpay_key_id',
        name: 'Razorpay Merchant Key ID (INR Billing)',
        category: 'hosting',
        environment: 'staging',
        envVarName: 'RAZORPAY_KEY_ID',
        required: false,
        status: statusFor('RAZORPAY_KEY_ID'),
        providerConsoleUrl: 'https://dashboard.razorpay.com/',
        owner: 'Platform Engineering',
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: 'Public/merchant identifier stored in server env. Live checkout switches from Sandbox once configured.',
      },
      {
        id: 'int_razorpay_key_secret',
        name: 'Razorpay API Secret (Backend Only)',
        category: 'hosting',
        environment: 'staging',
        envVarName: 'RAZORPAY_KEY_SECRET',
        required: false,
        status: statusFor('RAZORPAY_KEY_SECRET'),
        providerConsoleUrl: 'https://dashboard.razorpay.com/',
        owner: 'Security Admin',
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: 'Strictly server-side payment gateway secret; never exposed in Admin UI or browser bundles.',
      },
      {
        id: 'int_razorpay_webhook_secret',
        name: 'Razorpay Webhook HMAC Secret (Backend Only)',
        category: 'hosting',
        environment: 'staging',
        envVarName: 'RAZORPAY_WEBHOOK_SECRET',
        required: false,
        status: statusFor('RAZORPAY_WEBHOOK_SECRET'),
        providerConsoleUrl: 'https://dashboard.razorpay.com/',
        owner: 'Security Admin',
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: 'Used to verify x-razorpay-signature HMAC-SHA256 webhook payloads before mutating plans.',
      },
    ];

    this.featureFlags = [
      {
        key: 'ai_assistance_enabled',
        label: 'AI Wording Assistance (Gate 0 Hard Lock)',
        description:
          'Permanently locked OFF across all environments under Gate 0 / D-04 until legal, zero-training provider terms, and clinical evaluation gates pass.',
        lockedByGate0: true,
        values: { development: false, staging: false, production: false },
        updatedAt: now,
      },
      {
        key: 'cloud_sync_enabled',
        label: 'Multi-Device Cloud Sync (D-02 Gate)',
        description:
          'Enables Supabase Auth + /api/v1/sync/operations only after D-02 privacy & eligibility gates are approved.',
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now,
      },
      {
        key: 'pwa_ios_install_hint',
        label: 'iOS Home Screen Subtle Hint (2nd+ Visit)',
        description:
          'Shows a dismissible non-blocking Add to Home Screen hint on iOS Safari starting on the second visit.',
        lockedByGate0: false,
        values: { development: true, staging: true, production: false },
        updatedAt: now,
      },
      {
        key: 'optional_generic_notifications',
        label: 'Optional Zero-Clinical-Text Notifications',
        description:
          'Allows users to opt into generic sync/reminder notifications when VAPID push backend is configured.',
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now,
      },
      {
        key: 'snapshot_sharing_enabled',
        label: 'Explicit De-Identified Snapshot Sharing (V2)',
        description: 'Deferred to V2 after clinician review and authenticated workspace launch.',
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now,
      },
    ];

    this.feedback = [
      {
        id: 'fb_001',
        category: 'clinical_template',
        severity: 'medium',
        status: 'under_review',
        title: 'Add explicit JVP waveform prompt in General Examination',
        summary: 'Synthetic pilot tester requested a structured JVP note prompt under General Physical Examination.',
        environment: 'staging',
        deviceSummary: 'iPhone Safari (390px) • Standalone PWA',
        explicitTestimonialConsent: false,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: 'clinical_reviewer',
        internalNotes: ['Queued for Medicine Long Case v1.1 clinician review.'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'fb_002',
        category: 'usability',
        severity: 'low',
        status: 'planned',
        title: 'Keyboard shortcut to jump between Capture and Live Case Sheet on desktop',
        summary: 'Desktop study users want quick toggling of the deterministic Case Sheet preview while writing viva notes.',
        environment: 'development',
        deviceSummary: 'Desktop Chrome (1440px)',
        explicitTestimonialConsent: false,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: 'platform_admin',
        internalNotes: ['Implemented split toggle in Stage 9A; track shortcut polish in next milestone.'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'fb_003',
        category: 'praise_testimonial',
        severity: 'low',
        status: 'accepted',
        title: 'Clear separation of Negative vs Not Examined during ward rounds',
        summary: 'Explicit 9-state fact capture helped avoid accidental normal exam claims during bedside viva prep.',
        environment: 'staging',
        deviceSummary: 'Android Chrome (390px)',
        explicitTestimonialConsent: true,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: 'operations_admin',
        internalNotes: ['User explicitly opted into public testimonial review. Pending marketing review.'],
        createdAt: now,
        updatedAt: now,
      },
    ];

    this.templateReviews = ALL_TEMPLATES.map((t) => ({
      templateId: t.templateId,
      templateName: t.name,
      version: `v${t.version}`,
      reviewStatus: 'draft_review_pending',
      lastReviewedByHash: null,
      lastReviewedAt: null,
      clinicalNotes:
        'Draft v1 — awaiting General Medicine faculty clinician sign-off before public release.',
    }));

    this.usersMetadata = [
      {
        userIdHash: 'usr_a19f4e02',
        academicRole: 'student',
        accountStatus: 'active',
        consentAnalytics: false,
        consentNotifications: false,
        createdAt: now,
        lastActiveAt: now,
      },
      {
        userIdHash: 'usr_b73c9d11',
        academicRole: 'intern',
        accountStatus: 'active',
        consentAnalytics: true,
        consentNotifications: false,
        createdAt: now,
        lastActiveAt: now,
      },
    ];

    this.privacyRequests = [
      {
        id: 'priv_001',
        userIdHash: 'usr_a19f4e02',
        requestType: 'data_export',
        status: 'completed',
        requestedAt: now,
        slaDueAt: now,
      },
    ];

    this.incidents = [
      {
        id: 'inc_001',
        environment: 'staging',
        severity: 'sev3_minor',
        status: 'open',
        title: 'Remote Supabase Staging Project Provisioning Pending',
        publicBannerText: 'Staging cloud sync is inactive while remote Supabase project setup is pending.',
        createdAt: now,
        updatedAt: now,
      },
    ];

    this.roleBindings = [
      { userIdHash: 'adm_owner001', role: 'owner', mfaEnrolled: true, updatedAt: now },
      { userIdHash: 'adm_sec00001', role: 'security_admin', mfaEnrolled: true, updatedAt: now },
      { userIdHash: 'adm_clin0001', role: 'clinical_reviewer', mfaEnrolled: true, updatedAt: now },
      { userIdHash: 'adm_sup00001', role: 'support_readonly', mfaEnrolled: true, updatedAt: now },
    ];
  }

  recordAudit(entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>): AdminAuditEntry {
    const created: AdminAuditEntry = {
      id: `aaud_${crypto.randomUUID().slice(0, 10)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.auditLog.unshift(created);
    return created;
  }
}

export function createAdminV1Router(options: AdminRouterOptions = {}): {
  router: Router;
  store: InMemoryAdminStore;
} {
  const probeEnv =
    options.probeIntegrationEnv ?? ((envVarName: string) => Boolean(process.env[envVarName]?.trim()));
  const store = new InMemoryAdminStore(probeEnv);
  const router = express.Router();
  const rateBuckets = new Map<string, number[]>();
  const rateLimitMax = options.rateLimitMax ?? 60;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 60_000;

  // Strict security headers on every admin endpoint
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    next();
  });

  // Fail-closed admin authentication (NEVER trusts x-admin-role or regular user tokens)
  const requireAdminAuth = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      store.failedAuthCount24h += 1;
      res.status(401).json({
        error: {
          code: 'ADMIN_AUTH_REQUIRED',
          message: 'Privileged administrator authentication is required.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!options.verifyAdminToken) {
      store.failedAuthCount24h += 1;
      res.status(403).json({
        error: {
          code: 'ADMIN_ACCESS_DISABLED',
          message: 'Admin verifier is not configured; failing closed.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    let principal: AdminPrincipal | null = null;
    try {
      principal = await options.verifyAdminToken(token);
    } catch {
      principal = null;
    }

    if (!principal) {
      store.failedAuthCount24h += 1;
      res.status(403).json({
        error: {
          code: 'ADMIN_FORBIDDEN',
          message: 'Authenticated account does not hold a valid admin role.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }

    res.locals.adminPrincipal = principal;

    const now = Date.now();
    const bucketKey = `admin:${principal.userId}`;
    const hits = (rateBuckets.get(bucketKey) ?? []).filter((ts) => now - ts < rateLimitWindowMs);
    if (hits.length >= rateLimitMax) {
      res.status(429).json({
        error: {
          code: 'ADMIN_RATE_LIMITED',
          message: 'Admin rate limit exceeded. Wait before retrying.',
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    hits.push(now);
    rateBuckets.set(bucketKey, hits);
    next();
  };

  router.use((req, res, next) => {
    void requireAdminAuth(req, res, next);
  });

  const requireRoleAndMfa = (
    allowedRoles: AdminRole[],
    requireMfa: boolean,
    action: string,
    resourceType: string,
  ) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      if (!allowedRoles.includes(principal.adminRole)) {
        store.recordAudit({
          actorUserIdHash: hashId(principal.userId),
          actorRole: principal.adminRole,
          mfaVerified: principal.mfaVerified,
          action,
          resourceType,
          resourceId: req.params.id ?? req.params.env ?? req.params.key ?? 'n/a',
          environment: 'global',
          reason: 'Denied by least-privilege RBAC policy',
          outcome: 'denied',
        });
        res.status(403).json({
          error: {
            code: 'ADMIN_ROLE_FORBIDDEN',
            message: 'Your admin role is not permitted to perform this operation.',
            requestId: res.locals.requestId,
          },
        });
        return;
      }
      if (requireMfa && !principal.mfaVerified) {
        store.recordAudit({
          actorUserIdHash: hashId(principal.userId),
          actorRole: principal.adminRole,
          mfaVerified: false,
          action,
          resourceType,
          resourceId: req.params.id ?? req.params.env ?? req.params.key ?? 'n/a',
          environment: 'global',
          reason: 'Denied because MFA verification is required for this mutation',
          outcome: 'denied',
        });
        res.status(403).json({
          error: {
            code: 'ADMIN_MFA_REQUIRED',
            message: 'Verified multi-factor authentication (MFA) is required for this action.',
            requestId: res.locals.requestId,
          },
        });
        return;
      }
      next();
    };
  };

  // Module A: Overview & Command Centre
  router.get('/overview', (_req, res) => {
    const principal = res.locals.adminPrincipal as AdminPrincipal;
    res.json({
      actor: {
        role: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        emailMasked: principal.emailMasked,
      },
      aiPolicy: { enabled: false, gate: 'GATE_0_DISABLED' },
      readinessSummary: {
        development: 'LOCAL_WORKING',
        staging: 'BLOCKED_EXTERNAL_PROVISIONING',
        production: 'NOT_READY',
      },
      counts: {
        openFeedback: store.feedback.filter((f) => f.status !== 'closed' && f.status !== 'released').length,
        pendingTemplateReviews: store.templateReviews.filter(
          (t) => t.reviewStatus !== 'clinician_approved',
        ).length,
        openIncidents: store.incidents.filter((i) => i.status !== 'resolved').length,
        pendingPrivacyRequests: store.privacyRequests.filter((p) => p.status !== 'completed').length,
        configuredIntegrations: store.integrations.filter((i) => i.status === 'configured').length,
        totalIntegrations: store.integrations.length,
      },
      auditCount: store.auditLog.length,
    });
  });

  // Module B: Environment & Configuration Management
  router.get('/environments', (_req, res) => {
    res.json({ environments: Object.values(store.environments) });
  });

  router.patch(
    '/environments/:env/config',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'environment.update', 'environment'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const envParsed = EnvParamSchema.safeParse(req.params.env);
      if (!envParsed.success) {
        res.status(400).json({
          error: { code: 'INVALID_ENVIRONMENT', message: 'Environment must be development, staging, or production.' },
        });
        return;
      }

      if (containsDisallowedSecretField(req.body)) {
        res.status(400).json({
          error: {
            code: 'SECRET_STORAGE_FORBIDDEN',
            message: 'Raw secrets or credentials cannot be submitted or stored through environment config.',
          },
        });
        return;
      }

      const parsed = PatchEnvConfigSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid environment configuration payload.' },
        });
        return;
      }

      const env = envParsed.data;
      if (
        env === 'production' &&
        (!parsed.data.confirmProduction ||
          parsed.data.confirmationPhrase !== 'CONFIRM PRODUCTION CHANGE')
      ) {
        res.status(400).json({
          error: {
            code: 'PRODUCTION_CONFIRMATION_REQUIRED',
            message:
              'Production mutations require confirmProduction: true and exact confirmationPhrase "CONFIRM PRODUCTION CHANGE".',
          },
        });
        return;
      }

      const current = store.environments[env];
      const updated: EnvironmentConfigRecord = {
        ...current,
        siteUrl: parsed.data.siteUrl ?? current.siteUrl,
        appUrl: parsed.data.appUrl ?? current.appUrl,
        apiUrl: parsed.data.apiUrl ?? current.apiUrl,
        adminUrl: parsed.data.adminUrl ?? current.adminUrl,
        allowedCorsOrigins: parsed.data.allowedCorsOrigins ?? current.allowedCorsOrigins,
        maintenanceMode: parsed.data.maintenanceMode ?? current.maintenanceMode,
        maxSyncBatchSize: parsed.data.maxSyncBatchSize ?? current.maxSyncBatchSize,
        rateLimitPerMinute: parsed.data.rateLimitPerMinute ?? current.rateLimitPerMinute,
        updatedAt: new Date().toISOString(),
      };
      store.environments[env] = updated;

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'environment.config_updated',
        resourceType: 'environment',
        resourceId: env,
        environment: env,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.json({ environment: updated });
    },
  );

  // Module C: Integrations & Credential Registry (ZERO raw secrets!)
  router.get('/integrations', (_req, res) => {
    res.json({
      secretDisclosurePolicy: 'METADATA_ONLY_ZERO_RAW_SECRETS',
      integrations: store.integrations,
    });
  });

  router.post(
    '/integrations/:id/test',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin', 'security_admin'], true, 'integration.test', 'integration'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const entry = store.integrations.find((i) => i.id === req.params.id);
      if (!entry) {
        res.status(404).json({ error: { code: 'INTEGRATION_NOT_FOUND', message: 'Integration not found.' } });
        return;
      }

      const isPresent = probeEnv(entry.envVarName);
      entry.status = isPresent ? 'configured' : 'missing';
      entry.lastVerifiedAt = new Date().toISOString();

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'integration.connectivity_tested',
        resourceType: 'integration',
        resourceId: entry.id,
        environment: entry.environment,
        reason: 'Operator triggered non-secret environment variable verification',
        outcome: 'allowed',
      });

      res.json({
        integration: entry,
        result: isPresent ? 'CONFIGURED_ENV_PRESENT' : 'MISSING_ENV_VAR',
        secretReturned: false,
      });
    },
  );

  // Module F: Feature Flags (AI Gate 0 HARD-LOCKED)
  router.get('/feature-flags', (_req, res) => {
    res.json({
      aiGateStatus: 'GATE_0_LOCKED_DISABLED',
      flags: store.featureFlags,
    });
  });

  router.patch(
    '/feature-flags/:key',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'feature_flag.update', 'feature_flag'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const flag = store.featureFlags.find((f) => f.key === req.params.key);
      if (!flag) {
        res.status(404).json({ error: { code: 'FLAG_NOT_FOUND', message: 'Feature flag not found.' } });
        return;
      }

      const parsed = PatchFeatureFlagSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid feature flag payload.' },
        });
        return;
      }

      if (flag.lockedByGate0 && parsed.data.enabled) {
        store.recordAudit({
          actorUserIdHash: hashId(principal.userId),
          actorRole: principal.adminRole,
          mfaVerified: principal.mfaVerified,
          action: 'feature_flag.gate0_override_blocked',
          resourceType: 'feature_flag',
          resourceId: flag.key,
          environment: parsed.data.environment,
          reason: parsed.data.reason,
          outcome: 'denied',
        });
        res.status(403).json({
          error: {
            code: 'GATE_0_LOCKED',
            message:
              'AI features remain permanently locked off under Gate 0 / D-04 until legal, zero-training provider terms, and clinical evaluation gates pass.',
          },
        });
        return;
      }

      if (
        parsed.data.environment === 'production' &&
        (!parsed.data.confirmProduction ||
          parsed.data.confirmationPhrase !== 'CONFIRM PRODUCTION CHANGE')
      ) {
        res.status(400).json({
          error: {
            code: 'PRODUCTION_CONFIRMATION_REQUIRED',
            message: 'Production flag changes require explicit production confirmation phrase.',
          },
        });
        return;
      }

      flag.values[parsed.data.environment] = parsed.data.enabled;
      flag.updatedAt = new Date().toISOString();

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'feature_flag.updated',
        resourceType: 'feature_flag',
        resourceId: flag.key,
        environment: parsed.data.environment,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.json({ flag });
    },
  );

  // Module D: Deployment & Release Management
  router.get('/deployments', (_req, res) => {
    res.json({
      services: [
        { name: 'apps/site', version: '0.1.0-stage9', stagingStatus: 'NOT_DEPLOYED_YET', productionStatus: 'NOT_READY' },
        { name: 'apps/app', version: '0.1.0-stage9', stagingStatus: 'LOCAL_BUILD_VERIFIED', productionStatus: 'NOT_READY' },
        { name: 'apps/api', version: '0.1.0-stage9', stagingStatus: 'CONTRACT_VERIFIED_LOCAL', productionStatus: 'NOT_READY' },
        { name: 'apps/admin', version: '0.1.0-stage9', stagingStatus: 'LOCAL_BUILD_VERIFIED', productionStatus: 'NOT_READY' },
      ],
      rollbackReadiness: {
        apiRevertCommand: 'Redeploy previous immutable Vercel/Node release artifact',
        schemaRollbackRule: 'Forward-only additive migrations; never run destructive DROP on live data',
      },
    });
  });

  // Module E: Database Operations (Strictly NO arbitrary SQL editor!)
  router.get('/database', (_req, res) => {
    res.json({
      sqlExecutionAllowed: false,
      migrations: [
        {
          file: 'supabase/migrations/0001_initial_core_schema.sql',
          status: 'AUTHORED_UNTOUCHED_AWAITING_STAGING_SUPABASE',
          rlsProtected: true,
        },
        {
          file: 'supabase/migrations/0002_admin_operations_feedback.sql',
          status: 'PROPOSED_ADDITIVE_NOT_APPLIED',
          rlsProtected: true,
        },
        {
          file: 'supabase/migrations/0003_storage_history_backups_entitlements.sql',
          status: 'PROPOSED_ADDITIVE_NOT_APPLIED',
          rlsProtected: true,
        },
        {
          file: 'supabase/migrations/0004_pricing_subscriptions_billing.sql',
          status: 'PROPOSED_ADDITIVE_NOT_APPLIED',
          rlsProtected: true,
        },
        {
          file: 'supabase/migrations/0005_growth_referral_affiliate_ambassador.sql',
          status: 'PROPOSED_ADDITIVE_NOT_APPLIED',
          rlsProtected: true,
        },
        {
          file: 'supabase/migrations/0006_ai_gateway_byok_proposed.sql',
          status: 'PROPOSED_ADDITIVE_NOT_APPLIED',
          rlsProtected: true,
        },
      ],
      rlsVerificationStatus: 'BLOCKED_NO_LIVE_SUPABASE_PROJECT',
      backupPolicy: 'Daily PITR + encrypted snapshot verification required before production launch.',
    });
  });

  // Module M: Storage, Backups, Sync Queue & Cost Operations (Zero PHI)
  router.get(
    '/storage',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'storage.ops_read',
      'storage_ops',
    ),
    (_req, res) => {
      const casesList = options.getCasesForMetrics ? options.getCasesForMetrics() : [];
      if (!options.entitlementStore) {
        res.json({
          privacyBoundary: 'AGGREGATED_NON_PHI_METADATA_ONLY',
          planDistribution: { free: 0, starter: 0, plus: 0, pro: 0, institution_future: 0 },
          totalCloudCases: casesList.length,
          totalCloudBackups: 0,
          totalCloudStorageBytes: 0,
          totalBackupsBytes: 0,
          syncMetrics: null,
          controls: null,
          unitEconomicsEstimate: null,
        });
        return;
      }
      res.json(options.entitlementStore.getAdminStorageOpsSummary(casesList));
    },
  );

  router.post(
    '/storage/controls',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'storage.controls_update', 'storage_ops'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = StorageControlsBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid storage control payload.' },
        });
        return;
      }
      if (!options.entitlementStore) {
        res.status(503).json({
          error: { code: 'ENTITLEMENT_STORE_UNAVAILABLE', message: 'Storage controller not attached.' },
        });
        return;
      }

      const controls = options.entitlementStore.controls;
      if (parsed.data.pauseCloudSync !== undefined) {
        controls.pauseCloudSync = parsed.data.pauseCloudSync;
      }
      if (parsed.data.pauseCloudUploads !== undefined) {
        controls.pauseCloudUploads = parsed.data.pauseCloudUploads;
      }
      if (parsed.data.pauseReason !== undefined) {
        controls.pauseReason = parsed.data.pauseReason;
      }
      if (parsed.data.planTier) {
        const currentOverride = controls.planOverrides[parsed.data.planTier] ?? {};
        controls.planOverrides[parsed.data.planTier] = {
          ...currentOverride,
          ...(parsed.data.maxLocalCasesSoftLimit !== undefined
            ? { maxLocalCasesSoftLimit: parsed.data.maxLocalCasesSoftLimit }
            : {}),
          ...(parsed.data.cloudStorageQuotaBytes !== undefined
            ? { cloudStorageQuotaBytes: parsed.data.cloudStorageQuotaBytes }
            : {}),
          ...(parsed.data.backupRetentionDays !== undefined
            ? { backupRetentionDays: parsed.data.backupRetentionDays }
            : {}),
        };
      }
      controls.updatedAt = new Date().toISOString();
      controls.updatedByHash = hashId(principal.userId);

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'storage.controls_updated',
        resourceType: 'storage_ops',
        resourceId: parsed.data.planTier ?? 'global_sync_controls',
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      const casesList = options.getCasesForMetrics ? options.getCasesForMetrics() : [];
      res.json(options.entitlementStore.getAdminStorageOpsSummary(casesList));
    },
  );

  // Module H: Feedback Intelligence & Triage
  router.get('/feedback', (_req, res) => {
    res.json({ items: store.feedback });
  });

  router.patch(
    '/feedback/:id',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin', 'clinical_reviewer'], true, 'feedback.triage', 'feedback'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const item = store.feedback.find((f) => f.id === req.params.id);
      if (!item) {
        res.status(404).json({ error: { code: 'FEEDBACK_NOT_FOUND', message: 'Feedback item not found.' } });
        return;
      }

      const parsed = PatchFeedbackSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid feedback triage update.' },
        });
        return;
      }

      if (parsed.data.publicTestimonialApproved && !item.explicitTestimonialConsent) {
        res.status(400).json({
          error: {
            code: 'TESTIMONIAL_CONSENT_REQUIRED',
            message: 'Private feedback cannot be marked as a public testimonial without explicit user consent.',
          },
        });
        return;
      }

      if (parsed.data.status) item.status = parsed.data.status;
      if (parsed.data.severity) item.severity = parsed.data.severity;
      if (parsed.data.assigneeRole !== undefined) item.assigneeRole = parsed.data.assigneeRole;
      if (parsed.data.duplicateOfId !== undefined) item.duplicateOfId = parsed.data.duplicateOfId;
      if (parsed.data.publicTestimonialApproved !== undefined) {
        item.publicTestimonialApproved = parsed.data.publicTestimonialApproved;
      }
      if (parsed.data.internalNote) {
        item.internalNotes.push(parsed.data.internalNote);
      }
      item.updatedAt = new Date().toISOString();

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'feedback.triaged',
        resourceType: 'feedback',
        resourceId: item.id,
        environment: item.environment,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.json({ item });
    },
  );

  // Module I: Clinical Content Governance (Strict separation of duties: clinical_reviewer only!)
  router.get('/templates', (_req, res) => {
    res.json({ templates: store.templateReviews });
  });

  router.post('/templates/:id/review', (req, res) => {
    const principal = res.locals.adminPrincipal as AdminPrincipal;
    if (principal.adminRole !== 'clinical_reviewer') {
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'template.clinical_review_blocked',
        resourceType: 'template',
        resourceId: req.params.id,
        environment: 'global',
        reason: 'Separation of duties: only clinical_reviewer may submit clinical sign-off',
        outcome: 'denied',
      });
      res.status(403).json({
        error: {
          code: 'CLINICAL_REVIEWER_REQUIRED',
          message:
            'Separation of duties enforced: only a verified clinical_reviewer account may approve or request changes on clinical templates.',
        },
      });
      return;
    }

    if (!principal.mfaVerified) {
      res.status(403).json({
        error: {
          code: 'ADMIN_MFA_REQUIRED',
          message: 'MFA verification is required for clinical template review sign-off.',
        },
      });
      return;
    }

    const template = store.templateReviews.find((t) => t.templateId === req.params.id);
    if (!template) {
      res.status(404).json({ error: { code: 'TEMPLATE_NOT_FOUND', message: 'Template not found.' } });
      return;
    }

    const parsed = ClinicalReviewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Clinical review decision and notes (>= 10 chars) are required.' },
      });
      return;
    }

    template.reviewStatus = parsed.data.decision;
    template.lastReviewedByHash = hashId(principal.userId);
    template.lastReviewedAt = new Date().toISOString();
    template.clinicalNotes = parsed.data.clinicalNotes;

    store.recordAudit({
      actorUserIdHash: hashId(principal.userId),
      actorRole: principal.adminRole,
      mfaVerified: principal.mfaVerified,
      action: `template.${parsed.data.decision}`,
      resourceType: 'template',
      resourceId: template.templateId,
      environment: 'global',
      reason: 'Clinician template review recorded',
      outcome: 'allowed',
    });

    res.json({ template });
  });

  // Module J: User & Privacy Operations (Metadata ONLY — ZERO private clinical case text or impersonation!)
  router.get('/users', (_req, res) => {
    res.json({
      privacyBoundary: 'METADATA_ONLY_NO_PRIVATE_CLINICAL_CASES_NO_IMPERSONATION',
      users: store.usersMetadata,
    });
  });

  router.get('/privacy-requests', (_req, res) => {
    res.json({ requests: store.privacyRequests });
  });

  // Module G: Security & Access Governance
  router.get('/security', (_req, res) => {
    res.json({
      mfaRequiredForMutations: true,
      impersonationAllowed: false,
      privateCaseBrowsingAllowed: false,
      failedAuthCount24h: store.failedAuthCount24h,
      roleBindings: store.roleBindings,
    });
  });

  router.post(
    '/security/roles/assign',
    requireRoleAndMfa(['owner', 'security_admin'], true, 'rbac.role_assign', 'admin_role'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = RoleAssignmentBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid role assignment payload.' },
        });
        return;
      }

      if (parsed.data.targetUserIdHash === hashId(principal.userId)) {
        res.status(403).json({
          error: { code: 'SELF_ESCALATION_BLOCKED', message: 'Admins cannot modify their own role binding.' },
        });
        return;
      }

      const now = new Date().toISOString();
      const existing = store.roleBindings.find((b) => b.userIdHash === parsed.data.targetUserIdHash);
      if (existing) {
        existing.role = parsed.data.newRole;
        existing.updatedAt = now;
      } else {
        store.roleBindings.push({
          userIdHash: parsed.data.targetUserIdHash,
          role: parsed.data.newRole,
          mfaEnrolled: true,
          updatedAt: now,
        });
      }

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'rbac.role_assigned',
        resourceType: 'admin_role',
        resourceId: parsed.data.targetUserIdHash,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.json({ roleBindings: store.roleBindings });
    },
  );

  // Module K: Monitoring, Alerts & Incidents
  router.get('/incidents', (_req, res) => {
    res.json({ incidents: store.incidents });
  });

  router.post(
    '/incidents',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin', 'security_admin'], true, 'incident.create', 'incident'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = CreateIncidentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid incident payload.' },
        });
        return;
      }

      if (
        parsed.data.environment === 'production' &&
        (!parsed.data.confirmProduction ||
          parsed.data.confirmationPhrase !== 'CONFIRM PRODUCTION CHANGE')
      ) {
        res.status(400).json({
          error: {
            code: 'PRODUCTION_CONFIRMATION_REQUIRED',
            message: 'Production incident banners require explicit production confirmation.',
          },
        });
        return;
      }

      const now = new Date().toISOString();
      const incident: IncidentRecord = {
        id: `inc_${crypto.randomUUID().slice(0, 8)}`,
        environment: parsed.data.environment,
        severity: parsed.data.severity,
        status: 'open',
        title: parsed.data.title,
        publicBannerText: parsed.data.publicBannerText,
        createdAt: now,
        updatedAt: now,
      };
      store.incidents.unshift(incident);

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'incident.created',
        resourceType: 'incident',
        resourceId: incident.id,
        environment: incident.environment,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.status(201).json({ incident });
    },
  );

  // Module L: Role-Gated Aggregated Analytics & Integration Health (Zero PII / Zero Private Clinical Cases)
  router.get(
    '/analytics/summary',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'analytics.summary_read',
      'analytics',
    ),
    (_req, res) => {
      const probe = options.probeIntegrationEnv ?? ((name: string) => Boolean(process.env[name]));
      const ga4Configured = probe('VITE_GA4_MEASUREMENT_ID');
      const gtmConfigured = probe('VITE_GTM_CONTAINER_ID');
      const gscConfigured = probe('VITE_GSC_VERIFICATION_TOKEN');
      res.json({
        privacyBoundary: {
          privateClinicalDataIncluded: false,
          thirdPartyTrackersOnClinicalApp: false,
          thirdPartyTrackersOnAdmin: false,
          consentModeDefault: 'denied',
          aiGate0Locked: true,
        },
        googleIntegrations: {
          ga4Configured,
          gtmConfigured,
          gscConfigured,
          missingEnvVars: [
            ...(!ga4Configured ? ['VITE_GA4_MEASUREMENT_ID'] : []),
            ...(!gtmConfigured ? ['VITE_GTM_CONTAINER_ID'] : []),
            ...(!gscConfigured ? ['VITE_GSC_VERIFICATION_TOKEN'] : []),
          ],
        },
      });
    },
  );

  // Module N: Monetisation, Dynamic Pricing, Coupons & Non-PHI Billing Operations
  router.get(
    '/pricing',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'pricing.read',
      'pricing_catalogue',
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.status(503).json({
          error: { code: 'BILLING_STORE_UNAVAILABLE', message: 'Billing store is not attached.' },
        });
        return;
      }
      res.json({
        published: options.billingStore.publishedCatalogue,
        draft: options.billingStore.draftCatalogue,
        coupons: options.billingStore.coupons,
        validation: validatePricingCatalogueBundle(options.billingStore.draftCatalogue),
      });
    },
  );

  router.put(
    '/pricing/draft',
    requireRoleAndMfa(['owner', 'platform_admin'], true, 'pricing.draft_save', 'pricing_catalogue'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = AdminPricingSaveBodySchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid pricing draft bundle payload.' },
        });
        return;
      }
      const saved = options.billingStore.updateDraftCatalogue(parsed.data.bundle);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'pricing.draft_saved',
        resourceType: 'pricing_catalogue',
        resourceId: saved.draft.publicationId,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json(saved);
    },
  );

  router.post(
    '/pricing/publish',
    requireRoleAndMfa(['owner', 'platform_admin'], true, 'pricing.publish', 'pricing_catalogue'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = AdminPricingSaveBodySchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Valid pricing bundle and audit reason are required to publish.' },
        });
        return;
      }
      const actorHash = hashId(principal.userId);
      const result = options.billingStore.publishDraftCatalogue(actorHash, parsed.data.bundle);
      if (!result.ok) {
        store.recordAudit({
          actorUserIdHash: actorHash,
          actorRole: principal.adminRole,
          mfaVerified: principal.mfaVerified,
          action: 'pricing.publish_rejected',
          resourceType: 'pricing_catalogue',
          resourceId: 'draft',
          environment: 'global',
          reason: result.errors.join(' | '),
          outcome: 'denied',
        });
        res.status(422).json({
          error: {
            code: 'PRICING_VALIDATION_FAILED',
            message: result.errors.join(' '),
            errors: result.errors,
          },
        });
        return;
      }
      store.recordAudit({
        actorUserIdHash: actorHash,
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'pricing.published',
        resourceType: 'pricing_catalogue',
        resourceId: result.published.publicationId,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ published: result.published, warnings: result.warnings });
    },
  );

  router.post(
    '/pricing/coupons',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'pricing.coupon_create', 'coupon'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = AdminCouponCreateSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid coupon payload.' },
        });
        return;
      }
      const codeUpper = parsed.data.coupon.code.trim().toUpperCase();
      if (options.billingStore.coupons.some((c) => c.code.toUpperCase() === codeUpper)) {
        res.status(409).json({
          error: { code: 'COUPON_EXISTS', message: `Coupon ${codeUpper} already exists.` },
        });
        return;
      }
      const created = { ...parsed.data.coupon, code: codeUpper };
      options.billingStore.coupons.unshift(created);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'pricing.coupon_created',
        resourceType: 'coupon',
        resourceId: created.code,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.status(201).json({ coupon: created });
    },
  );

  router.patch(
    '/pricing/coupons/:code',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'pricing.coupon_update', 'coupon'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = AdminCouponPatchSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid coupon update payload.' },
        });
        return;
      }
      const target = options.billingStore.coupons.find(
        (c) => c.code.toUpperCase() === req.params.code.trim().toUpperCase(),
      );
      if (!target) {
        res.status(404).json({ error: { code: 'COUPON_NOT_FOUND', message: 'Coupon not found.' } });
        return;
      }
      if (parsed.data.active !== undefined) target.active = parsed.data.active;
      if (parsed.data.discountValue !== undefined) target.discountValue = parsed.data.discountValue;
      if (parsed.data.maxRedemptions !== undefined) target.maxRedemptions = parsed.data.maxRedemptions;

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'pricing.coupon_updated',
        resourceType: 'coupon',
        resourceId: target.code,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ coupon: target });
    },
  );

  router.get(
    '/billing/subscribers',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'billing.subscribers_read',
      'subscriber_billing',
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.json({ privacyBoundary: 'ZERO_PHI_HASHED_METADATA_ONLY', subscribers: [] });
        return;
      }
      res.json({
        privacyBoundary: 'ZERO_PHI_HASHED_METADATA_ONLY',
        subscribers: options.billingStore.getAdminNonPhiSubscribers(),
      });
    },
  );

  router.post(
    '/billing/subscribers/:userIdHash/action',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'billing.subscriber_action', 'subscriber_billing'),
    (req, res) => {
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const parsed = AdminSubscriberActionSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore || !options.entitlementStore) {
        res.status(400).json({
          error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid subscriber billing action payload.' },
        });
        return;
      }

      const targetSub = Array.from(options.billingStore.subscriptions.values()).find(
        (s) => s.userIdHash === req.params.userIdHash,
      );
      if (!targetSub) {
        res.status(404).json({
          error: { code: 'SUBSCRIBER_NOT_FOUND', message: 'Subscriber record not found.' },
        });
        return;
      }

      const nowIso = new Date().toISOString();
      if (parsed.data.action === 'set_plan' && parsed.data.planTier) {
        const nextStatus = parsed.data.planTier === 'free' ? 'downgraded_read_only' : 'active';
        options.entitlementStore.setAccountPlan(targetSub.userId, parsed.data.planTier, nextStatus, null);
        options.billingStore.syncSubscriptionFromEntitlement({
          userId: targetSub.userId,
          planTier: parsed.data.planTier,
          status: nextStatus,
        });
      } else if (parsed.data.action === 'grant_promo') {
        targetSub.promoOverrideCode = (parsed.data.promoCode || 'ADMIN_GRANT').toUpperCase();
        targetSub.updatedAt = nowIso;
      } else if (parsed.data.action === 'cancel_revoke') {
        options.entitlementStore.setAccountPlan(targetSub.userId, 'free', 'downgraded_read_only', null);
        options.billingStore.syncSubscriptionFromEntitlement({
          userId: targetSub.userId,
          planTier: 'free',
          status: 'downgraded_read_only',
        });
      } else if (parsed.data.action === 'record_refund') {
        options.entitlementStore.setAccountPlan(targetSub.userId, 'free', 'downgraded_read_only', null);
        options.billingStore.recordWebhookTransactionEvent({
          userId: targetSub.userId,
          planTier: 'free',
          status: 'downgraded_read_only',
          eventType: 'refund.processed',
        });
      }

      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: `billing.${parsed.data.action}`,
        resourceType: 'subscriber_billing',
        resourceId: targetSub.userIdHash,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });

      res.json({
        subscriber: options.billingStore.getAdminNonPhiSubscribers().find(
          (s) => s.userHash === req.params.userIdHash,
        ),
      });
    },
  );

  router.get(
    '/billing/analytics',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'billing.analytics_read',
      'billing_analytics',
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.status(503).json({
          error: { code: 'BILLING_STORE_UNAVAILABLE', message: 'Billing store is not attached.' },
        });
        return;
      }
      res.json(options.billingStore.getAdminBillingAnalytics());
    },
  );

  // Module O: Viral Growth, Referral, Affiliate, Campus Ambassador, Payouts & Experiments
  const requireGrowthScope = (
    req: Request,
    res: Response,
    scope: 'referral' | 'affiliate' | 'finance' | 'analytics',
  ): boolean => {
    const principal = res.locals.adminPrincipal as AdminPrincipal;
    if (!hasGrowthPermission(principal.adminRole, principal.growthRole, scope)) {
      res.status(403).json({
        error: {
          code: 'GROWTH_PERMISSION_DENIED',
          message: `Role (${principal.adminRole}) lacks "${scope}" growth permission.`,
        },
      });
      return false;
    }
    return true;
  };

  router.get(
    '/growth/overview',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'growth.overview_read',
      'growth_ecosystem',
    ),
    (req, res) => {
      if (!options.growthStore) {
        res.status(503).json({ error: { code: 'GROWTH_STORE_UNAVAILABLE', message: 'Growth store unavailable.' } });
        return;
      }
      const campaignId = typeof req.query.campaignId === 'string' ? req.query.campaignId : undefined;
      const channel =
        req.query.channel === 'referral' ||
        req.query.channel === 'affiliate' ||
        req.query.channel === 'campus_ambassador' ||
        req.query.channel === 'campaign'
          ? req.query.channel
          : undefined;
      res.json({
        privacyBoundary: 'ZERO_PHI_AGGREGATED_GROWTH_ONLY',
        config: options.growthStore.config,
        campaigns: options.growthStore.campaigns,
        affiliates: options.growthStore.affiliates,
        ambassadors: options.growthStore.ambassadors,
        attributions: options.growthStore.attributions,
        rewardLedger: options.growthStore.rewardLedger,
        commissionLedger: options.growthStore.commissionLedger,
        payouts: options.growthStore.payoutRecords,
        experiments: options.growthStore.experiments,
        disputes: options.growthStore.disputes,
        auditLogs: options.growthStore.auditLogs,
        analytics: options.growthStore.getAdminGrowthAnalytics({ campaignId, channel }),
      });
    },
  );

  router.put(
    '/growth/config',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.config_update', 'growth_config'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'referral') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          config: GrowthProgrammeConfigSchema,
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid growth programme configuration.' } });
        return;
      }
      const actorHash = hashId(principal.userId);
      const next = {
        ...parsed.data.config,
        version: options.growthStore.config.version + 1,
        updatedAt: new Date().toISOString(),
        updatedByHash: actorHash,
      };
      options.growthStore.config = next;
      options.growthStore.recordGrowthAudit({
        actorHash,
        actorRole: principal.adminRole,
        action: 'growth.config_updated',
        resourceType: 'growth_config',
        resourceId: `v${next.version}`,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      store.recordAudit({
        actorUserIdHash: actorHash,
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: 'growth.config_updated',
        resourceType: 'growth_config',
        resourceId: `v${next.version}`,
        environment: 'global',
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ config: next });
    },
  );

  router.post(
    '/growth/referrals/:attributionId/action',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.referral_action', 'referral_attribution'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'referral') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          action: z.enum(['flag', 'clear_flag', 'reverse', 'approve_pending']),
          riskFlag: z.string().trim().max(64).optional(),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid referral action payload.' } });
        return;
      }
      const attr = options.growthStore.attributions.find((a) => a.attributionId === req.params.attributionId);
      if (!attr) {
        res.status(404).json({ error: { code: 'ATTRIBUTION_NOT_FOUND', message: 'Referral attribution not found.' } });
        return;
      }
      const actorHash = hashId(principal.userId);
      const nowIso = new Date().toISOString();
      if (parsed.data.action === 'flag') {
        attr.status = 'flagged_review';
        attr.riskFlags = Array.from(new Set([...attr.riskFlags, parsed.data.riskFlag || 'manual_flag']));
      } else if (parsed.data.action === 'clear_flag') {
        attr.riskFlags = [];
        attr.status = attr.qualifiedPaidAmountInrPaise > 0 ? 'qualified' : 'verified_onboarded';
      } else if (parsed.data.action === 'approve_pending') {
        attr.status = 'qualified';
        attr.qualifiedAt = attr.qualifiedAt ?? nowIso;
        for (const r of options.growthStore.rewardLedger) {
          if (r.sourceAttributionId === attr.attributionId && r.status === 'pending') {
            r.status = 'approved';
            r.approvedAt = nowIso;
          }
        }
        for (const c of options.growthStore.commissionLedger) {
          if (c.status === 'pending') {
            c.status = 'approved';
            c.approvedAt = nowIso;
          }
        }
      } else if (parsed.data.action === 'reverse') {
        attr.status = 'reversed';
        attr.riskFlags = Array.from(new Set([...attr.riskFlags, 'admin_reversed']));
        for (const r of options.growthStore.rewardLedger) {
          if (r.sourceAttributionId === attr.attributionId && r.status !== 'reversed') {
            r.status = 'reversed';
            r.reversalRefId = `rev_${crypto.randomUUID().slice(0, 8)}`;
          }
        }
      }

      options.growthStore.recordGrowthAudit({
        actorHash,
        actorRole: principal.adminRole,
        action: `referral.${parsed.data.action}`,
        resourceType: 'referral_attribution',
        resourceId: attr.attributionId,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ attribution: attr });
    },
  );

  router.post(
    '/growth/affiliates/:affiliateId/review',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.affiliate_review', 'affiliate_profile'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'affiliate') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          decision: z.enum(['approved', 'paused', 'rejected', 'terminated']),
          tier: z.enum(['campus_ambassador', 'standard_affiliate', 'approved_creator_partner', 'institutional_partner']).optional(),
          commissionBps: z.number().int().min(0).max(6000).optional(),
          commissionDurationMonths: z.number().int().min(1).max(36).optional(),
          personalCouponCode: z.string().trim().max(16).nullable().optional(),
          payoutMethodVerified: z.boolean().optional(),
          payoutMethodType: z.enum(['upi', 'bank_neft', 'pending_verification']).optional(),
          payoutHandleMasked: z.string().trim().max(64).optional(),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid affiliate review payload.' } });
        return;
      }
      const resAff = options.growthStore.adminReviewAffiliate({
        affiliateId: req.params.affiliateId,
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
      });
      if (!resAff.ok) {
        res.status(resAff.httpStatus).json({ error: { code: resAff.code, message: resAff.message } });
        return;
      }
      res.json({ affiliate: resAff.affiliate });
    },
  );

  router.post(
    '/growth/commissions/:entryId/action',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.commission_action', 'commission_ledger'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'finance') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          action: z.enum(['approve', 'reject', 'reverse']),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid commission action.' } });
        return;
      }
      const entry = options.growthStore.commissionLedger.find((c) => c.entryId === req.params.entryId);
      if (!entry) {
        res.status(404).json({ error: { code: 'COMMISSION_NOT_FOUND', message: 'Commission entry not found.' } });
        return;
      }
      const nowIso = new Date().toISOString();
      if (parsed.data.action === 'approve') {
        entry.status = 'approved';
        entry.approvedAt = nowIso;
      } else if (parsed.data.action === 'reject') {
        entry.status = 'rejected';
      } else {
        entry.status = 'reversed';
        entry.reversalRefId = `rev_${crypto.randomUUID().slice(0, 8)}`;
      }
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: `commission.${parsed.data.action}`,
        resourceType: 'commission_ledger',
        resourceId: entry.entryId,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ entry });
    },
  );

  router.post(
    '/growth/payouts',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.payout_create', 'payout_record'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'finance') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          affiliateId: z.string().min(4).max(64),
          periodLabel: z.string().trim().min(3).max(40),
          payoutMethod: z.enum(['upi', 'bank_neft']),
          destinationMasked: z.string().trim().min(3).max(80),
          markPaidImmediately: z.boolean().optional(),
          notes: z.string().max(240).optional(),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid payout batch payload.' } });
        return;
      }
      const resPay = options.growthStore.adminProcessPayoutBatch({
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
      });
      if (!resPay.ok) {
        res.status(resPay.httpStatus).json({ error: { code: resPay.code, message: resPay.message } });
        return;
      }
      res.status(201).json({ payout: resPay.payout });
    },
  );

  router.post(
    '/growth/ambassadors/:ambassadorId/review',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.ambassador_review', 'ambassador_profile'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'affiliate') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          decision: z.enum(['approved', 'paused', 'rejected']).optional(),
          level: z.enum(['campus_representative', 'campus_ambassador', 'senior_campus_ambassador', 'regional_ambassador']).optional(),
          commissionBps: z.number().int().min(0).max(5000).optional(),
          demosConductedCount: z.number().int().min(0).optional(),
          requirementsCompletedForCert: z.boolean().optional(),
          issueCertificate: z.boolean().optional(),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid ambassador review payload.' } });
        return;
      }
      const resAmb = options.growthStore.adminReviewAmbassador({
        ambassadorId: req.params.ambassadorId,
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
      });
      if (!resAmb.ok) {
        res.status(resAmb.httpStatus).json({ error: { code: resAmb.code, message: resAmb.message } });
        return;
      }
      res.json({ ambassador: resAmb.ambassador });
    },
  );

  router.post(
    '/growth/campaigns',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.campaign_create', 'growth_campaign'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'referral') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z.object({ campaign: GrowthCampaignSchema, reason: z.string().trim().min(6).max(300) }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid campaign payload.' } });
        return;
      }
      options.growthStore.campaigns.unshift(parsed.data.campaign);
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: 'campaign.created',
        resourceType: 'growth_campaign',
        resourceId: parsed.data.campaign.id,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.status(201).json({ campaign: parsed.data.campaign });
    },
  );

  router.patch(
    '/growth/campaigns/:campaignId',
    requireRoleAndMfa(['owner', 'platform_admin', 'operations_admin'], true, 'growth.campaign_update', 'growth_campaign'),
    (req, res) => {
      if (!requireGrowthScope(req, res, 'referral') || !options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          status: z.enum(['active', 'paused', 'expired']).optional(),
          rewardValue: z.number().int().min(0).optional(),
          budgetInrPaise: z.number().int().min(0).optional(),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid campaign update.' } });
        return;
      }
      const cmp = options.growthStore.campaigns.find((c) => c.id === req.params.campaignId);
      if (!cmp) {
        res.status(404).json({ error: { code: 'CAMPAIGN_NOT_FOUND', message: 'Campaign not found.' } });
        return;
      }
      if (parsed.data.status) cmp.status = parsed.data.status;
      if (parsed.data.rewardValue !== undefined) cmp.rewardValue = parsed.data.rewardValue;
      if (parsed.data.budgetInrPaise !== undefined) cmp.budgetInrPaise = parsed.data.budgetInrPaise;
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: 'campaign.updated',
        resourceType: 'growth_campaign',
        resourceId: cmp.id,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ campaign: cmp });
    },
  );

  router.patch(
    '/growth/experiments/:experimentId',
    requireRoleAndMfa(['owner', 'platform_admin'], true, 'growth.experiment_update', 'growth_experiment'),
    (req, res) => {
      if (!options.growthStore) return;
      const principal = res.locals.adminPrincipal as AdminPrincipal;
      const BodySchema = z
        .object({
          status: z.enum(['draft', 'running', 'rolled_out', 'rolled_back']),
          reason: z.string().trim().min(6).max(300),
        })
        .strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid experiment status.' } });
        return;
      }
      const exp = options.growthStore.experiments.find((e) => e.experimentId === req.params.experimentId);
      if (!exp) {
        res.status(404).json({ error: { code: 'EXPERIMENT_NOT_FOUND', message: 'Experiment not found.' } });
        return;
      }
      exp.status = parsed.data.status;
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: `experiment.${exp.status}`,
        resourceType: 'growth_experiment',
        resourceId: exp.experimentId,
        reason: parsed.data.reason,
        outcome: 'allowed',
      });
      res.json({ experiment: exp });
    },
  );

  // =========================================================================
  // Module R: Multi-Provider AI Management Centre (Gate 0 Locked for Clinical)
  // =========================================================================
  router.get(
    '/ai/providers',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'ai.providers_read',
      'ai_gateway',
    ),
    (_req, res) => {
      if (!options.aiGateway) {
        res.json({ providers: [], controls: null, metrics: null });
        return;
      }
      res.json({
        providers: options.aiGateway.listProvidersPublic(),
        controls: options.aiGateway.controls,
        metrics: options.aiGateway.getAggregatedMetrics(),
        promptRegistry: options.aiGateway.promptRegistry,
      });
    },
  );

  router.post(
    '/ai/providers',
    requireRoleAndMfa(['owner', 'platform_admin', 'security_admin'], true, 'ai.provider_create', 'ai_gateway'),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: 'AI_GATEWAY_UNAVAILABLE', message: 'AI gateway not initialized.' } });
        return;
      }
      const CreateCustomProviderSchema = z
        .object({
          providerId: z.string().regex(/^[a-z0-9_]{3,60}$/),
          displayName: z.string().trim().min(2).max(80),
          apiBaseUrl: z.string().trim().min(8).max(240),
          defaultModel: z.string().trim().min(2).max(120),
          allowedModels: z.array(z.string().trim().min(2).max(120)).default([]),
          timeoutMs: z.number().int().min(1000).max(60_000).default(20_000),
          priority: z.number().int().min(1).max(100).default(10),
          reason: z.string().trim().min(8).max(300),
        })
        .strict();
      const parsed = CreateCustomProviderSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid custom AI provider payload.' } });
        return;
      }
      const outcome = options.aiGateway.upsertCustomProvider(parsed.data);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.status(201).json({ provider: outcome.provider });
    },
  );

  router.patch(
    '/ai/providers/:providerId',
    requireRoleAndMfa(['owner', 'platform_admin', 'security_admin'], true, 'ai.provider_update', 'ai_gateway'),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: 'AI_GATEWAY_UNAVAILABLE', message: 'AI gateway not initialized.' } });
        return;
      }
      const PatchProviderSchema = z
        .object({
          displayName: z.string().trim().min(2).max(80).optional(),
          enabled: z.boolean().optional(),
          apiBaseUrl: z.string().trim().min(8).max(240).optional(),
          defaultModel: z.string().trim().min(2).max(120).optional(),
          allowedModels: z.array(z.string().trim().min(2).max(120)).min(1).optional(),
          timeoutMs: z.number().int().min(1000).max(60_000).optional(),
          maxRetries: z.number().int().min(0).max(3).optional(),
          priority: z.number().int().min(1).max(100).optional(),
          allowFallbackFrom: z.boolean().optional(),
          byokAllowed: z.boolean().optional(),
          reason: z.string().trim().min(8).max(300),
        })
        .strict();
      const parsed = PatchProviderSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid AI provider update.' } });
        return;
      }
      const { reason: _reason, ...patch } = parsed.data;
      const outcome = options.aiGateway.updateProviderConfig(req.params.providerId, patch);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.json({ provider: outcome.provider });
    },
  );

  router.post(
    '/ai/providers/:providerId/test',
    requireRoleAndMfa(['owner', 'platform_admin', 'security_admin', 'operations_admin'], true, 'ai.provider_test', 'ai_gateway'),
    async (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: 'AI_GATEWAY_UNAVAILABLE', message: 'AI gateway not initialized.' } });
        return;
      }
      const result = await options.aiGateway.testAdminProvider(req.params.providerId);
      res.json({ test: result, provider: options.aiGateway.getProviderPublic(req.params.providerId) });
    },
  );

  router.get(
    '/ai/controls',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'operations_admin', 'security_admin', 'support_readonly'],
      false,
      'ai.controls_read',
      'ai_gateway',
    ),
    (_req, res) => {
      if (!options.aiGateway) {
        res.json({ controls: null });
        return;
      }
      res.json({ controls: options.aiGateway.controls });
    },
  );

  router.patch(
    '/ai/controls',
    requireRoleAndMfa(['owner', 'platform_admin', 'security_admin'], true, 'ai.controls_update', 'ai_gateway'),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: 'AI_GATEWAY_UNAVAILABLE', message: 'AI gateway not initialized.' } });
        return;
      }
      const ControlsPatchSchema = z
        .object({
          gatewayEnabled: z.boolean().optional(),
          syntheticPreviewEnabled: z.boolean().optional(),
          byokConnectionsAllowed: z.boolean().optional(),
          clinicalDataAiEnabled: z.boolean().optional(),
          reason: z.string().trim().min(8).max(300),
        })
        .strict();
      const parsed = ControlsPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'ADMIN_VALIDATION_FAILED', message: 'Invalid AI control payload.' } });
        return;
      }
      const { reason: _reason, ...patch } = parsed.data;
      const outcome = options.aiGateway.updateControls(patch);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.json({ controls: outcome.controls });
    },
  );

  router.get(
    '/ai/logs',
    requireRoleAndMfa(
      ['owner', 'platform_admin', 'security_admin', 'operations_admin', 'support_readonly'],
      false,
      'ai.logs_read',
      'ai_gateway',
    ),
    (_req, res) => {
      if (!options.aiGateway) {
        res.json({ logs: [], feedback: [] });
        return;
      }
      res.json({
        logs: options.aiGateway.usageLogs,
        feedback: options.aiGateway.feedbackEvents,
      });
    },
  );

  // Append-Only Audit Log (read-only via API; no delete/update routes exist)
  router.get('/audit', (_req, res) => {
    res.json({ entries: store.auditLog });
  });

  return { router, store };
}
