import { ALL_TEMPLATES } from '@casequill/templates';
import {
  ALL_NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_META,
  type NotificationCategory,
  type NotificationIconKey,
  type NotificationPriority,
  type SoundCueKey,
} from '@casequill/ui';

export type AdminEnv = 'development' | 'staging' | 'production';
export type AdminRole =
  | 'owner'
  | 'platform_admin'
  | 'operations_admin'
  | 'security_admin'
  | 'clinical_reviewer'
  | 'support_readonly';

export type FeedbackWorkflowStatus =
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

export interface EnvConfigState {
  environment: AdminEnv;
  siteUrl: string;
  appUrl: string;
  apiUrl: string;
  adminUrl: string;
  supabaseRegion: string;
  maintenanceMode: boolean;
  maxSyncBatchSize: number;
  rateLimitPerMinute: number;
  corsOrigins: string[];
  updatedAt: string;
}

export interface CredentialRegistryItem {
  id: string;
  name: string;
  category: 'database' | 'auth' | 'hosting' | 'monitoring' | 'notifications' | 'email';
  environment: AdminEnv;
  envVarName: string;
  required: boolean;
  status: 'configured' | 'missing' | 'unknown';
  owner: string;
  rotationIntervalDays: number;
  providerConsoleUrl: string;
  lastVerifiedAt: string | null;
  guidance: string;
}

export interface FeatureFlagItem {
  key: string;
  label: string;
  description: string;
  lockedByGate0: boolean;
  values: Record<AdminEnv, boolean>;
}

export interface FeedbackItem {
  id: string;
  category: 'bug' | 'feature_request' | 'clinical_template' | 'usability' | 'praise_testimonial';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: FeedbackWorkflowStatus;
  title: string;
  summary: string;
  environment: AdminEnv;
  deviceSummary: string;
  explicitTestimonialConsent: boolean;
  publicTestimonialApproved: boolean;
  duplicateOfId: string | null;
  assigneeRole: string;
  internalNotes: string[];
  updatedAt: string;
}

export interface TemplateReviewItem {
  templateId: string;
  templateName: string;
  version: string;
  reviewStatus: 'draft_review_pending' | 'changes_requested' | 'clinician_approved';
  lastReviewedBy: string | null;
  lastReviewedAt: string | null;
  notes: string;
}

export interface SetupWizardStep {
  id: string;
  stepNumber: number;
  title: string;
  owner: string;
  status: 'completed' | 'blocked_external' | 'pending';
  summary: string;
  verificationCheck: string;
  docsRef: string;
}

export interface AdminAuditRecord {
  id: string;
  timestamp: string;
  actorRole: AdminRole;
  mfaVerified: boolean;
  action: string;
  target: string;
  environment: AdminEnv | 'global';
  reason: string;
  outcome: 'allowed' | 'denied';
}

export interface NotificationTemplateRule {
  category: NotificationCategory;
  label: string;
  templateTitle: string;
  templateBody: string;
  iconKey: NotificationIconKey;
  priority: NotificationPriority;
  defaultSound: SoundCueKey;
  enabled: boolean;
  channels: Array<'in_app' | 'web_push'>;
}

export interface FailedNotificationLogItem {
  id: string;
  category: NotificationCategory;
  channel: 'in_app' | 'web_push';
  reason: string;
  status: 'failed' | 'retried';
  timestamp: string;
}

export interface QuietHoursGovernancePolicy {
  defaultStartHHMM: string;
  defaultEndHHMM: string;
  allowUserOverride: boolean;
  enforceZeroClinicalText: true;
}

export const SETUP_WIZARD_STEPS: SetupWizardStep[] = [
  {
    id: 'wiz_1',
    stepNumber: 1,
    title: 'Select Target Environment & Subdomains',
    owner: 'Platform Admin',
    status: 'completed',
    summary:
      'Isolate development, staging, and production across separate hostnames (site, app, api, admin). Never share Supabase projects across environments.',
    verificationCheck: 'Separate Vercel projects & CORS allowlists configured for staging vs production.',
    docsRef: 'docs/operations/environment-setup-runbook.md',
  },
  {
    id: 'wiz_2',
    stepNumber: 2,
    title: 'Provision Regional Supabase Project (D-05)',
    owner: 'Owner / Platform Admin',
    status: 'blocked_external',
    summary:
      'Create dedicated Staging Supabase project in ap-south-1 (Mumbai) or approved D-05 region. Store SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly in host secret manager.',
    verificationCheck: 'GET /readyz reports database: connected without exposing credentials.',
    docsRef: 'docs/architecture/environment-management.md',
  },
  {
    id: 'wiz_3',
    stepNumber: 3,
    title: 'Configure Auth Providers & Admin MFA',
    owner: 'Security Admin',
    status: 'blocked_external',
    summary:
      'Enable Google OAuth & Email Magic Link redirect URLs for staging app; require TOTP/WebAuthn MFA for all admin_role_bindings accounts.',
    verificationCheck: 'Unauthenticated & non-MFA admin write requests fail closed with 401/403.',
    docsRef: 'docs/security/admin-security-model.md',
  },
  {
    id: 'wiz_4',
    stepNumber: 4,
    title: 'Apply Schema 0001 & Review Proposal 0002',
    owner: 'Platform Admin',
    status: 'blocked_external',
    summary:
      'Apply 0001_initial_core_schema.sql to staging, run live RLS verification tests, and seek explicit D-13 sign-off before applying additive proposal 0002_admin_operations_feedback.sql.',
    verificationCheck: 'FORCE ROW LEVEL SECURITY active; User A cannot read/write User B rows.',
    docsRef: 'supabase/migrations/0002_admin_operations_feedback.sql',
  },
  {
    id: 'wiz_5',
    stepNumber: 5,
    title: 'Verify Scrubbed Monitoring & Optional Push',
    owner: 'Operations Admin',
    status: 'pending',
    summary:
      'Configure scrubbed error reporting (zero clinical text) and optional VAPID keys if generic zero-clinical-text reminders are desired.',
    verificationCheck: 'Telemetry smoke test confirms request bodies & clinical fields are stripped.',
    docsRef: 'docs/security/secrets-management-policy.md',
  },
  {
    id: 'wiz_6',
    stepNumber: 6,
    title: 'Complete Clinical Review & Legal Sign-Off (D-02 / Gate 0)',
    owner: 'Clinical Reviewer + Owner',
    status: 'blocked_external',
    summary:
      'Obtain General Medicine faculty sign-off on Draft v1 templates and DPDP legal counsel approval before enabling production sign-ups. Keep AI locked off under Gate 0.',
    verificationCheck: 'All 3 templates clinician_approved; AI flag remains permanently disabled.',
    docsRef: 'docs/qa/staging/staging-release-readiness-report.md',
  },
];

export function createInitialAdminWorkspaceState() {
  const now = new Date().toISOString();

  const environments: Record<AdminEnv, EnvConfigState> = {
    development: {
      environment: 'development',
      siteUrl: 'http://localhost:3001',
      appUrl: 'http://localhost:3000',
      apiUrl: 'http://localhost:3000/api/v1',
      adminUrl: 'http://localhost:3000/?surface=admin',
      supabaseRegion: 'local-contract-only',
      maintenanceMode: false,
      maxSyncBatchSize: 50,
      rateLimitPerMinute: 120,
      corsOrigins: ['http://localhost:3000'],
      updatedAt: now,
    },
    staging: {
      environment: 'staging',
      siteUrl: 'https://staging.casequill.in',
      appUrl: 'https://app-staging.casequill.in',
      apiUrl: 'https://api-staging.casequill.in',
      adminUrl: 'https://admin-staging.casequill.in',
      supabaseRegion: 'ap-south-1 (Mumbai — provisional D-05)',
      maintenanceMode: false,
      maxSyncBatchSize: 50,
      rateLimitPerMinute: 60,
      corsOrigins: ['https://app-staging.casequill.in', 'https://admin-staging.casequill.in'],
      updatedAt: now,
    },
    production: {
      environment: 'production',
      siteUrl: 'https://casequill.in',
      appUrl: 'https://app.casequill.in',
      apiUrl: 'https://api.casequill.in',
      adminUrl: 'https://admin.casequill.in',
      supabaseRegion: 'ap-south-1 (Mumbai — locked until D-05)',
      maintenanceMode: true,
      maxSyncBatchSize: 50,
      rateLimitPerMinute: 60,
      corsOrigins: ['https://app.casequill.in', 'https://admin.casequill.in'],
      updatedAt: now,
    },
  };

  const credentials: CredentialRegistryItem[] = [
    {
      id: 'cred_supa_url',
      name: 'Supabase Staging Project URL',
      category: 'database',
      environment: 'staging',
      envVarName: 'SUPABASE_URL',
      required: true,
      status: 'missing',
      owner: 'Platform Engineering',
      rotationIntervalDays: 180,
      providerConsoleUrl: 'https://supabase.com/dashboard',
      lastVerifiedAt: null,
      guidance: 'Set in Vercel/host environment variables. Non-secret endpoint.',
    },
    {
      id: 'cred_supa_anon',
      name: 'Supabase Staging Public Anon Key',
      category: 'auth',
      environment: 'staging',
      envVarName: 'VITE_SUPABASE_ANON_KEY',
      required: true,
      status: 'missing',
      owner: 'Platform Engineering',
      rotationIntervalDays: 180,
      providerConsoleUrl: 'https://supabase.com/dashboard',
      lastVerifiedAt: null,
      guidance: 'Public RLS-bound client key only. Never bypasses PostgreSQL RLS.',
    },
    {
      id: 'cred_supa_srv',
      name: 'Supabase Server Service Credential',
      category: 'database',
      environment: 'staging',
      envVarName: 'SUPABASE_SERVICE_ROLE_KEY',
      required: true,
      status: 'missing',
      owner: 'Security Admin',
      rotationIntervalDays: 90,
      providerConsoleUrl: 'https://supabase.com/dashboard',
      lastVerifiedAt: null,
      guidance: 'Server secret store ONLY. Zero raw value storage or display in Admin UI.',
    },
    {
      id: 'cred_google_oauth',
      name: 'Google OAuth Provider Config',
      category: 'auth',
      environment: 'staging',
      envVarName: 'GOOGLE_OAUTH_CLIENT_ID',
      required: true,
      status: 'missing',
      owner: 'Security Admin',
      rotationIntervalDays: 180,
      providerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
      lastVerifiedAt: null,
      guidance: 'Configure client secret directly inside Supabase Auth console.',
    },
    {
      id: 'cred_sentry',
      name: 'Scrubbed Error Monitoring DSN',
      category: 'monitoring',
      environment: 'staging',
      envVarName: 'SENTRY_DSN_BACKEND',
      required: false,
      status: 'missing',
      owner: 'Operations Admin',
      rotationIntervalDays: 180,
      providerConsoleUrl: 'https://sentry.io/',
      lastVerifiedAt: null,
      guidance: 'Configure beforeSend scrubber so clinical payloads never leave the API.',
    },
    {
      id: 'cred_vapid',
      name: 'Web Push VAPID Key Pair (Optional)',
      category: 'notifications',
      environment: 'staging',
      envVarName: 'VITE_VAPID_PUBLIC_KEY',
      required: false,
      status: 'missing',
      owner: 'Operations Admin',
      rotationIntervalDays: 365,
      providerConsoleUrl: 'https://vercel.com/dashboard',
      lastVerifiedAt: null,
      guidance: 'Optional; only generic zero-clinical-text notifications are permitted.',
    },
    {
      id: 'cred_ga4',
      name: 'Google Analytics 4 Measurement ID (Public Site Only)',
      category: 'monitoring',
      environment: 'staging',
      envVarName: 'VITE_GA4_MEASUREMENT_ID',
      required: false,
      status: 'missing',
      owner: 'Operations Admin',
      rotationIntervalDays: 365,
      providerConsoleUrl: 'https://analytics.google.com/',
      lastVerifiedAt: null,
      guidance:
        'Optional. Consent Mode v2 gated (default denied). Strictly isolated to Public Website & Docs; never loads in Private Clinical App or Admin.',
    },
    {
      id: 'cred_gtm',
      name: 'Google Tag Manager Container ID (Public Site Only)',
      category: 'monitoring',
      environment: 'staging',
      envVarName: 'VITE_GTM_CONTAINER_ID',
      required: false,
      status: 'missing',
      owner: 'Operations Admin',
      rotationIntervalDays: 365,
      providerConsoleUrl: 'https://tagmanager.google.com/',
      lastVerifiedAt: null,
      guidance:
        'Optional. Strictly validated (^GTM-...) and loaded only after explicit public_analytics consent on public surfaces.',
    },
    {
      id: 'cred_gsc',
      name: 'Google Search Console Verification Token',
      category: 'hosting',
      environment: 'staging',
      envVarName: 'VITE_GSC_VERIFICATION_TOKEN',
      required: false,
      status: 'missing',
      owner: 'Operations Admin',
      rotationIntervalDays: 365,
      providerConsoleUrl: 'https://search.google.com/search-console',
      lastVerifiedAt: null,
      guidance:
        'Injects google-site-verification meta tag for public domain ownership and /sitemap.xml indexing verification.',
    },
  ];

  const flags: FeatureFlagItem[] = [
    {
      key: 'ai_assistance_enabled',
      label: 'AI Wording Assistance (Gate 0 Hard Lock)',
      description:
        'Permanently locked OFF across all environments under Gate 0 / D-04 until legal, zero-training provider terms, and clinical evaluation gates pass.',
      lockedByGate0: true,
      values: { development: false, staging: false, production: false },
    },
    {
      key: 'cloud_sync_enabled',
      label: 'Multi-Device Cloud Sync (D-02 Gate)',
      description: 'Activates Supabase Auth & /api/v1/sync/operations after D-02 sign-off.',
      lockedByGate0: false,
      values: { development: false, staging: false, production: false },
    },
    {
      key: 'pwa_ios_install_hint',
      label: 'iOS Home Screen Subtle Hint (2nd+ Visit)',
      description: 'Shows non-blocking dismissible Safari Add to Home Screen hint starting visit #2.',
      lockedByGate0: false,
      values: { development: true, staging: true, production: false },
    },
    {
      key: 'optional_generic_notifications',
      label: 'Optional Zero-Clinical-Text Notifications',
      description: 'Allows opt-in generic browser reminders once VAPID keys are configured.',
      lockedByGate0: false,
      values: { development: false, staging: false, production: false },
    },
    {
      key: 'snapshot_sharing_enabled',
      label: 'Explicit De-Identified Snapshot Sharing (V2)',
      description: 'Deferred to V2; never allows faculty browsing of private notes.',
      lockedByGate0: false,
      values: { development: false, staging: false, production: false },
    },
  ];

  const feedback: FeedbackItem[] = [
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
      updatedAt: now,
    },
    {
      id: 'fb_002',
      category: 'usability',
      severity: 'low',
      status: 'planned',
      title: 'Quick toggle for Live Case Sheet while capturing on desktop',
      summary: 'Desktop study users requested an on-demand split preview toggle without crowding the capture form.',
      environment: 'development',
      deviceSummary: 'Desktop Chrome (1440px)',
      explicitTestimonialConsent: false,
      publicTestimonialApproved: false,
      duplicateOfId: null,
      assigneeRole: 'platform_admin',
      internalNotes: ['Shipped XL+ Live Case Sheet toggle in Stage 9A.'],
      updatedAt: now,
    },
    {
      id: 'fb_003',
      category: 'praise_testimonial',
      severity: 'low',
      status: 'accepted',
      title: 'Explicit Negative vs Not Examined prevents accidental normal claims',
      summary: '9-state capture made bedside ward presentations far more defensible during viva rounds.',
      environment: 'staging',
      deviceSummary: 'Android Chrome (390px)',
      explicitTestimonialConsent: true,
      publicTestimonialApproved: false,
      duplicateOfId: null,
      assigneeRole: 'operations_admin',
      internalNotes: ['User explicitly opted into public testimonial review.'],
      updatedAt: now,
    },
  ];

  const templates: TemplateReviewItem[] = ALL_TEMPLATES.map((t) => ({
    templateId: t.templateId,
    templateName: t.name,
    version: `v${t.version}`,
    reviewStatus: 'draft_review_pending',
    lastReviewedBy: null,
    lastReviewedAt: null,
    notes: 'Draft v1 — awaiting General Medicine faculty clinical reviewer sign-off.',
  }));

  const auditLog: AdminAuditRecord[] = [
    {
      id: 'aaud_init01',
      timestamp: now,
      actorRole: 'security_admin',
      mfaVerified: true,
      action: 'admin.control_plane_initialized',
      target: 'gate_0_policy',
      environment: 'global',
      reason: 'Stage 9C control plane initialized with Gate 0 AI lock and zero secret storage.',
      outcome: 'allowed',
    },
  ];

  const notificationTemplates: NotificationTemplateRule[] = ALL_NOTIFICATION_CATEGORIES.map((cat) => {
    const meta = NOTIFICATION_CATEGORY_META[cat];
    return {
      category: cat,
      label: meta.label,
      templateTitle: `CaseQuill ${meta.shortLabel} Update`,
      templateBody: `Generic zero-clinical-text update for ${meta.label.toLowerCase()} events.`,
      iconKey: meta.iconKey,
      priority: meta.defaultPriority,
      defaultSound: meta.defaultSound,
      enabled: true,
      channels: cat === 'sync_offline' || cat === 'update_release' ? ['in_app', 'web_push'] : ['in_app'],
    };
  });

  const failedNotificationEvents: FailedNotificationLogItem[] = [
    {
      id: 'fnotif_01',
      category: 'sync_offline',
      channel: 'web_push',
      reason: 'VAPID public/private keypair not provisioned in staging environment (expected pre-launch state).',
      status: 'failed',
      timestamp: now,
    },
    {
      id: 'fnotif_02',
      category: 'update_release',
      channel: 'in_app',
      reason: 'Client tab entered background before service worker confirmation; eligible for safe retry.',
      status: 'failed',
      timestamp: now,
    },
  ];

  const quietHoursPolicy: QuietHoursGovernancePolicy = {
    defaultStartHHMM: '22:00',
    defaultEndHHMM: '07:00',
    allowUserOverride: true,
    enforceZeroClinicalText: true,
  };

  return {
    environments,
    credentials,
    flags,
    feedback,
    templates,
    auditLog,
    notificationTemplates,
    failedNotificationEvents,
    quietHoursPolicy,
  };
}
