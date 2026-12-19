import type {
  CouponDefinition,
  DynamicPlanConfig,
  FeatureDefinition,
  PlanTier,
  PricingCatalogueBundle,
  PricingDisplayCopy,
  TaxDisplayMode,
} from '@casequill/schemas';

export type PlanTierId = PlanTier;

export interface PlanEntitlementDefinition {
  id: PlanTierId;
  name: string;
  shortLabel: string;
  tagline: string;
  isEnabledInMvp: boolean;
  cloudSyncEnabled: boolean;
  cloudBackupEnabled: boolean;
  multiDeviceEnabled: boolean;
  maxActiveCases: number;
  maxLocalCasesSoftLimit: number;
  cloudStorageQuotaBytes: number;
  maxActiveDevices: number;
  localSnapshotLimitPerCase: number;
  cloudSnapshotLimitPerCase: number;
  backupRetentionDays: number;
  deletedRecoveryDays: number;
  advancedExportsEnabled: boolean;
  bulkExportEnabled: boolean;
  prioritySupportEnabled: boolean;
  highlights: string[];
}

export interface PlanLimitOverrides {
  maxActiveCases?: number;
  maxLocalCasesSoftLimit?: number;
  cloudStorageQuotaBytes?: number;
  maxActiveDevices?: number;
  backupRetentionDays?: number;
  localSnapshotLimitPerCase?: number;
}

export const MB = 1024 * 1024;
export const GB = 1024 * MB;

/**
 * Single authoritative feature catalogue keyed by reusable capability IDs.
 * Access control checks feature keys — NEVER raw display copy.
 * Features without live implementation/SLA (e.g. priority_support) stay honestly labeled 'planned'.
 */
export const DEFAULT_FEATURE_CATALOGUE: FeatureDefinition[] = [
  {
    id: 'feat_local_workspace',
    key: 'local_workspace',
    name: 'Local-first bedside workspace',
    description: '9 explicit clinical fact states, deterministic Case Sheet, ISBAR & viva cue cards with Gate 0 Zero-AI.',
    category: 'workspace',
    iconKey: 'stethoscope',
    unitLabel: 'included',
    enabled: true,
    availability: 'available',
    displayOrder: 1,
  },
  {
    id: 'feat_active_cases',
    key: 'active_cases',
    name: 'Active structured cases',
    description: 'Maximum active draft & clinical study cases tracked cleanly in your workspace.',
    category: 'workspace',
    iconKey: 'layers',
    unitLabel: 'cases',
    enabled: true,
    availability: 'available',
    displayOrder: 2,
  },
  {
    id: 'feat_offline_saving',
    key: 'offline_saving',
    name: 'Offline ward saving (IndexedDB)',
    description: 'Continue recording cases inside lifts and wards without signal; saves locally right away.',
    category: 'workspace',
    iconKey: 'wifi_off',
    unitLabel: 'included',
    enabled: true,
    availability: 'available',
    displayOrder: 3,
  },
  {
    id: 'feat_json_export_restore',
    key: 'json_export_restore',
    name: 'Portable JSON export & restore preview',
    description: 'SHA-256 checksummed local JSON export and conflict-safe restore preview — always free.',
    category: 'backup_recovery',
    iconKey: 'file_json',
    unitLabel: 'included',
    enabled: true,
    availability: 'available',
    displayOrder: 4,
  },
  {
    id: 'feat_cloud_storage',
    key: 'cloud_storage',
    name: 'Account-linked cloud storage',
    description: 'Encrypted-at-rest user-scoped cloud storage governed by strict Row Level Security.',
    category: 'storage_sync',
    iconKey: 'cloud',
    unitLabel: 'allowance',
    enabled: true,
    availability: 'available',
    displayOrder: 5,
  },
  {
    id: 'feat_cloud_sync',
    key: 'cloud_sync',
    name: 'Automatic cross-device sync',
    description: 'Version-checked background sync with explicit 4-choice conflict resolution (never silent overwrite).',
    category: 'storage_sync',
    iconKey: 'refresh',
    unitLabel: 'sync',
    enabled: true,
    availability: 'available',
    displayOrder: 6,
  },
  {
    id: 'feat_multi_device',
    key: 'multi_device_sync',
    name: 'Registered device sessions',
    description: 'Concurrent phone, tablet, and laptop sessions authorised under your account.',
    category: 'storage_sync',
    iconKey: 'smartphone',
    unitLabel: 'devices',
    enabled: true,
    availability: 'available',
    displayOrder: 7,
  },
  {
    id: 'feat_restore_points',
    key: 'restore_points',
    name: 'Cloud recovery & restore window',
    description: 'Automated & manual SHA-256 verified cloud restore points retained for recovery.',
    category: 'backup_recovery',
    iconKey: 'history',
    unitLabel: 'days',
    enabled: true,
    availability: 'available',
    displayOrder: 8,
  },
  {
    id: 'feat_version_history',
    key: 'version_history',
    name: 'Case milestone history per case',
    description: 'Per-case timeline snapshots allowing side-by-side inspection and safe restore.',
    category: 'backup_recovery',
    iconKey: 'clock',
    unitLabel: 'snapshots/case',
    enabled: true,
    availability: 'available',
    displayOrder: 9,
  },
  {
    id: 'feat_bulk_export',
    key: 'bulk_export',
    name: 'Bulk archive & advanced print exports',
    description: 'Batch checksummed archive export and multi-case clinical study compilation.',
    category: 'exports',
    iconKey: 'download',
    unitLabel: 'included',
    enabled: true,
    availability: 'available',
    displayOrder: 10,
  },
  {
    id: 'feat_priority_support',
    key: 'priority_support',
    name: 'Priority support SLA desk (Planned)',
    description: 'Dedicated support queue with guaranteed response SLA — planned once staffed post-beta.',
    category: 'support',
    iconKey: 'life_buoy',
    unitLabel: 'planned',
    enabled: false,
    availability: 'planned',
    displayOrder: 11,
  },
];

export const DEFAULT_PRICING_DISPLAY_COPY: PricingDisplayCopy = {
  heroHeadline: 'Simple, student-friendly pricing with honest offline freedom.',
  heroSubheadline:
    'Capture cases, organise clinical notes, and prepare confidently for rounds and vivas — free forever on your own device, or add affordable encrypted cloud backup when you want multi-device continuity.',
  valuePillars: [
    'Capture cases',
    'Organise clinical notes',
    'Prepare confidently',
    'Keep your work accessible',
  ],
  taxNotice:
    'Prices shown in Indian Rupees (INR). Applicable GST (18% when invoicing entity registration completes) is displayed clearly before checkout confirmation.',
  trustNotice:
    'Gate 0 Zero-AI clinical honesty: CaseQuill never charges for or uses AI diagnosis or clinical advice. Payments remain in Sandbox / Pending Provider Credentials until live Razorpay production verification.',
  comparisonFootnote:
    'Local JSON backups and read/export access to any data you created remain available even if you cancel or downgrade a paid plan.',
  closingCtaHeadline: 'Start drafting on your phone in 30 seconds — no card required.',
  closingCtaSubtext:
    'Begin with Free Local-First or try the interactive synthetic Medicine practice cases immediately.',
  faqs: [
    {
      id: 'faq_free_forever',
      question: 'Is the Free tier really usable on hospital wards without a card?',
      answer:
        'Yes. Free accounts work offline in IndexedDB with up to 15 active cases, all 9 explicit clinical fact states, deterministic Case Sheets, source-only ISBAR, viva cue cards, and SHA-256 JSON backups with zero credit card needed.',
      category: 'Plans',
    },
    {
      id: 'faq_local_vs_cloud',
      question: 'What is the difference between Local-Only (Free) and Cloud Sync (Starter / Plus / Pro)?',
      answer:
        'On Free, your notes stay strictly on this browser and never upload to CaseQuill servers. Upgrading to Starter, Plus, or Pro unlocks explicit-consent encrypted cloud storage, automatic conflict-safe sync across devices, and timed cloud restore points.',
      category: 'Storage',
    },
    {
      id: 'faq_cancel_downgrade',
      question: 'Will my existing cases be deleted if I cancel or downgrade?',
      answer:
        'Never. Cancelling or downgrading stops future renewal charges cleanly without deleting a single case. Prior cloud items remain readable and exportable, and local drafts stay on your phone.',
      category: 'Billing',
    },
    {
      id: 'faq_payment_methods',
      question: 'Which Indian payment methods are planned for checkout?',
      answer:
        'CaseQuill uses Razorpay integration architecture supporting UPI, RuPay/Visa/Mastercard cards, and NetBanking in INR. Checkout currently operates in verifiable Sandbox mode until live Razorpay merchant credentials are configured.',
      category: 'Payments',
    },
    {
      id: 'faq_patient_privacy',
      question: 'Do paid cloud plans allow storing identifiable patient hospital records?',
      answer:
        'No. CaseQuill is an educational documentation and viva preparation workspace — never a hospital EHR. Built-in de-identification checks guard exports on all plans, Free or Paid.',
      category: 'Privacy',
    },
  ],
};

export const DEFAULT_DYNAMIC_PLANS: DynamicPlanConfig[] = [
  {
    id: 'free',
    slug: 'free',
    name: 'Free · Local-First',
    shortLabel: 'Free',
    tagline: 'Everything needed to capture bedside notes offline on this device — ₹0 forever.',
    audienceSubtitle: 'Ideal for ward postings on one primary phone',
    badgeLabel: 'Forever Free',
    recommended: false,
    displayOrder: 1,
    visibility: 'published',
    isEnabledInMvp: true,
    ctaLabel: 'Start Free',
    pricing: {
      currency: 'INR',
      monthlyPriceInr: 0,
      yearlyPriceInr: 0,
      taxDisplayMode: 'tax_exempt',
      gstRatePct: 0,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null,
    },
    cloudSyncEnabled: false,
    cloudBackupEnabled: false,
    multiDeviceEnabled: false,
    maxActiveCases: 15,
    maxLocalCasesSoftLimit: 15,
    cloudStorageQuotaBytes: 0,
    maxActiveDevices: 1,
    localSnapshotLimitPerCase: 10,
    cloudSnapshotLimitPerCase: 0,
    backupRetentionDays: 0,
    deletedRecoveryDays: 30,
    advancedExportsEnabled: false,
    bulkExportEnabled: false,
    prioritySupportEnabled: false,
    highlights: [
      'Up to 15 active cases stored offline on this device',
      'Offline IndexedDB saving & basic case version history (10 milestones)',
      'Manual JSON export & SHA-256 restore preview — zero paywall',
      '100% local privacy (no card required, no cloud uploads)',
    ],
    featureEntitlements: {
      local_workspace: { featureKey: 'local_workspace', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      active_cases: { featureKey: 'active_cases', enabled: true, quotaValue: 15, quotaUnit: 'cases', retentionDays: null, displayValue: 'Up to 15 active' },
      offline_saving: { featureKey: 'offline_saving', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'IndexedDB offline' },
      json_export_restore: { featureKey: 'json_export_restore', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included forever' },
      cloud_storage: { featureKey: 'cloud_storage', enabled: false, quotaValue: 0, quotaUnit: 'MB', retentionDays: null, displayValue: 'Local only (0 MB)' },
      cloud_sync: { featureKey: 'cloud_sync', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Not included' },
      multi_device_sync: { featureKey: 'multi_device_sync', enabled: false, quotaValue: 1, quotaUnit: 'device', retentionDays: null, displayValue: '1 device' },
      restore_points: { featureKey: 'restore_points', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: 0, displayValue: 'Manual JSON only' },
      version_history: { featureKey: 'version_history', enabled: true, quotaValue: 10, quotaUnit: 'snapshots', retentionDays: null, displayValue: '10 per case' },
      bulk_export: { featureKey: 'bulk_export', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Not included' },
      priority_support: { featureKey: 'priority_support', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Community docs' },
    },
  },
  {
    id: 'starter',
    slug: 'starter',
    name: 'Starter · Cloud Continuity',
    shortLabel: 'Starter',
    tagline: 'Essential cloud sync across phone & laptop with 500 MB storage and 30-day recovery.',
    audienceSubtitle: 'Built for MBBS learners wanting automatic backup',
    badgeLabel: 'Student Entry',
    recommended: false,
    displayOrder: 2,
    visibility: 'published',
    isEnabledInMvp: true,
    ctaLabel: 'Choose Starter',
    pricing: {
      currency: 'INR',
      monthlyPriceInr: 49,
      yearlyPriceInr: 499,
      taxDisplayMode: 'exclusive_gst',
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null,
    },
    cloudSyncEnabled: true,
    cloudBackupEnabled: true,
    multiDeviceEnabled: true,
    maxActiveCases: 250,
    maxLocalCasesSoftLimit: 250,
    cloudStorageQuotaBytes: 500 * MB,
    maxActiveDevices: 2,
    localSnapshotLimitPerCase: 25,
    cloudSnapshotLimitPerCase: 25,
    backupRetentionDays: 30,
    deletedRecoveryDays: 30,
    advancedExportsEnabled: true,
    bulkExportEnabled: false,
    prioritySupportEnabled: false,
    highlights: [
      'Everything in Free, expanded up to 250 active cases',
      '500 MB account-linked cloud storage & automatic sync',
      'Up to 2 registered devices (e.g. ward phone + hostel laptop)',
      '30-day cloud recovery window & extended case history (25 snapshots)',
    ],
    featureEntitlements: {
      local_workspace: { featureKey: 'local_workspace', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      active_cases: { featureKey: 'active_cases', enabled: true, quotaValue: 250, quotaUnit: 'cases', retentionDays: null, displayValue: 'Up to 250 active' },
      offline_saving: { featureKey: 'offline_saving', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Offline + Cloud queue' },
      json_export_restore: { featureKey: 'json_export_restore', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      cloud_storage: { featureKey: 'cloud_storage', enabled: true, quotaValue: 500, quotaUnit: 'MB', retentionDays: null, displayValue: '500 MB' },
      cloud_sync: { featureKey: 'cloud_sync', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Automatic' },
      multi_device_sync: { featureKey: 'multi_device_sync', enabled: true, quotaValue: 2, quotaUnit: 'devices', retentionDays: null, displayValue: 'Up to 2 devices' },
      restore_points: { featureKey: 'restore_points', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 30, displayValue: '30-day recovery' },
      version_history: { featureKey: 'version_history', enabled: true, quotaValue: 25, quotaUnit: 'snapshots', retentionDays: null, displayValue: '25 per case' },
      bulk_export: { featureKey: 'bulk_export', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Single-case export' },
      priority_support: { featureKey: 'priority_support', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Standard support' },
    },
  },
  {
    id: 'plus',
    slug: 'plus',
    name: 'Plus · Multi-Device & Exam Ready',
    shortLabel: 'Plus',
    tagline: '2 GB cloud storage, 5 devices, 90-day restore points & bulk export for clinical postings.',
    audienceSubtitle: 'Recommended for CRRI interns & final-year postings',
    badgeLabel: 'Recommended',
    recommended: true,
    displayOrder: 3,
    visibility: 'published',
    isEnabledInMvp: true,
    ctaLabel: 'Upgrade to Plus',
    pricing: {
      currency: 'INR',
      monthlyPriceInr: 149,
      yearlyPriceInr: 1499,
      taxDisplayMode: 'exclusive_gst',
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null,
    },
    cloudSyncEnabled: true,
    cloudBackupEnabled: true,
    multiDeviceEnabled: true,
    maxActiveCases: 1000,
    maxLocalCasesSoftLimit: 1000,
    cloudStorageQuotaBytes: 2 * GB,
    maxActiveDevices: 5,
    localSnapshotLimitPerCase: 50,
    cloudSnapshotLimitPerCase: 50,
    backupRetentionDays: 90,
    deletedRecoveryDays: 60,
    advancedExportsEnabled: true,
    bulkExportEnabled: true,
    prioritySupportEnabled: false,
    highlights: [
      'Everything in Starter, expanded to 2 GB cloud storage & 1,000 active cases',
      'Up to 5 registered devices with enhanced sync conflict monitoring',
      '90-day restore-point retention & 50 version snapshots per case',
      'Checksummed bulk export & multi-case study packets',
    ],
    featureEntitlements: {
      local_workspace: { featureKey: 'local_workspace', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      active_cases: { featureKey: 'active_cases', enabled: true, quotaValue: 1000, quotaUnit: 'cases', retentionDays: null, displayValue: 'Up to 1,000 active' },
      offline_saving: { featureKey: 'offline_saving', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Offline + Cloud queue' },
      json_export_restore: { featureKey: 'json_export_restore', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      cloud_storage: { featureKey: 'cloud_storage', enabled: true, quotaValue: 2048, quotaUnit: 'MB', retentionDays: null, displayValue: '2 GB' },
      cloud_sync: { featureKey: 'cloud_sync', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Automatic + monitored' },
      multi_device_sync: { featureKey: 'multi_device_sync', enabled: true, quotaValue: 5, quotaUnit: 'devices', retentionDays: null, displayValue: 'Up to 5 devices' },
      restore_points: { featureKey: 'restore_points', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 90, displayValue: '90-day retention' },
      version_history: { featureKey: 'version_history', enabled: true, quotaValue: 50, quotaUnit: 'snapshots', retentionDays: null, displayValue: '50 per case' },
      bulk_export: { featureKey: 'bulk_export', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Bulk ZIP/JSON export' },
      priority_support: { featureKey: 'priority_support', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Standard support' },
    },
  },
  {
    id: 'pro',
    slug: 'pro',
    name: 'Pro · High-Volume Clinician & PG',
    shortLabel: 'Pro',
    tagline: '10 GB cloud allowance, 10 devices, 180-day restore retention & full version management.',
    audienceSubtitle: 'Designed for high-volume postings & multi-term archives',
    badgeLabel: 'Maximum Continuity',
    recommended: false,
    displayOrder: 4,
    visibility: 'published',
    isEnabledInMvp: true,
    ctaLabel: 'Upgrade to Pro',
    pricing: {
      currency: 'INR',
      monthlyPriceInr: 299,
      yearlyPriceInr: 2999,
      taxDisplayMode: 'exclusive_gst',
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null,
    },
    cloudSyncEnabled: true,
    cloudBackupEnabled: true,
    multiDeviceEnabled: true,
    maxActiveCases: 5000,
    maxLocalCasesSoftLimit: 5000,
    cloudStorageQuotaBytes: 10 * GB,
    maxActiveDevices: 10,
    localSnapshotLimitPerCase: 100,
    cloudSnapshotLimitPerCase: 100,
    backupRetentionDays: 180,
    deletedRecoveryDays: 90,
    advancedExportsEnabled: true,
    bulkExportEnabled: true,
    prioritySupportEnabled: false, // Planned SLA desk only — kept false until live support desk staffed
    highlights: [
      'Everything in Plus, expanded to 10 GB cloud storage & 5,000 active cases',
      'Up to 10 registered devices across ward tablets, phones & desktops',
      '180-day restore-point retention & 90-day Trash recovery',
      'Advanced exports & 100 protected milestone version snapshots per case',
    ],
    featureEntitlements: {
      local_workspace: { featureKey: 'local_workspace', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      active_cases: { featureKey: 'active_cases', enabled: true, quotaValue: 5000, quotaUnit: 'cases', retentionDays: null, displayValue: 'Up to 5,000 active' },
      offline_saving: { featureKey: 'offline_saving', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Offline + Cloud queue' },
      json_export_restore: { featureKey: 'json_export_restore', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Included' },
      cloud_storage: { featureKey: 'cloud_storage', enabled: true, quotaValue: 10240, quotaUnit: 'MB', retentionDays: null, displayValue: '10 GB' },
      cloud_sync: { featureKey: 'cloud_sync', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Priority integrity sync' },
      multi_device_sync: { featureKey: 'multi_device_sync', enabled: true, quotaValue: 10, quotaUnit: 'devices', retentionDays: null, displayValue: 'Up to 10 devices' },
      restore_points: { featureKey: 'restore_points', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 180, displayValue: '180-day retention' },
      version_history: { featureKey: 'version_history', enabled: true, quotaValue: 100, quotaUnit: 'snapshots', retentionDays: null, displayValue: '100 per case' },
      bulk_export: { featureKey: 'bulk_export', enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Advanced bulk + A4 suite' },
      priority_support: { featureKey: 'priority_support', enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: 'Planned (Pre-launch)' },
    },
  },
  {
    id: 'institution_future',
    slug: 'institution',
    name: 'Institution · Teaching Hospital (FUTURE)',
    shortLabel: 'Institution (Future)',
    tagline: 'Planned post-MVP college cohort licensing & institution templates. Private notes stay private.',
    audienceSubtitle: 'Post-MVP roadmap — disabled during individual launch',
    badgeLabel: 'Future Roadmap',
    recommended: false,
    displayOrder: 5,
    visibility: 'archived',
    isEnabledInMvp: false,
    ctaLabel: 'Future Roadmap',
    pricing: {
      currency: 'INR',
      monthlyPriceInr: 0,
      yearlyPriceInr: 0,
      taxDisplayMode: 'exclusive_gst',
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null,
    },
    cloudSyncEnabled: false,
    cloudBackupEnabled: false,
    multiDeviceEnabled: false,
    maxActiveCases: 5000,
    maxLocalCasesSoftLimit: 5000,
    cloudStorageQuotaBytes: 0,
    maxActiveDevices: 0,
    localSnapshotLimitPerCase: 10,
    cloudSnapshotLimitPerCase: 0,
    backupRetentionDays: 0,
    deletedRecoveryDays: 30,
    advancedExportsEnabled: false,
    bulkExportEnabled: false,
    prioritySupportEnabled: false,
    highlights: [
      'Not enabled in MVP (Planned post-launch roadmap)',
      'Managed medical college seat licensing & institution templates',
      'Private student notes remain invisible to faculty unless explicitly shared',
    ],
    featureEntitlements: {},
  },
];

export const DEFAULT_COUPONS: CouponDefinition[] = [
  {
    code: 'WARD15',
    description: '15% introductory learner launch discount on Starter, Plus, or Pro',
    discountType: 'percent',
    discountValue: 15,
    applicablePlans: ['starter', 'plus', 'pro'],
    applicableIntervals: ['monthly', 'yearly'],
    active: true,
    maxRedemptions: 500,
    redemptionCount: 0,
    validFrom: null,
    expiresAt: null,
  },
  {
    code: 'CRRI200',
    description: 'Flat ₹200 off yearly Plus or Pro plans for CRRI cohorts',
    discountType: 'flat_inr',
    discountValue: 200,
    applicablePlans: ['plus', 'pro'],
    applicableIntervals: ['yearly'],
    active: true,
    maxRedemptions: 250,
    redemptionCount: 0,
    validFrom: null,
    expiresAt: null,
  },
];

export function convertDynamicPlanToLegacyDefinition(
  plan: DynamicPlanConfig,
): PlanEntitlementDefinition {
  return {
    id: plan.id,
    name: plan.name,
    shortLabel: plan.shortLabel,
    tagline: plan.tagline,
    isEnabledInMvp: plan.isEnabledInMvp,
    cloudSyncEnabled: plan.cloudSyncEnabled,
    cloudBackupEnabled: plan.cloudBackupEnabled,
    multiDeviceEnabled: plan.multiDeviceEnabled,
    maxActiveCases: plan.maxActiveCases,
    maxLocalCasesSoftLimit: plan.maxLocalCasesSoftLimit,
    cloudStorageQuotaBytes: plan.cloudStorageQuotaBytes,
    maxActiveDevices: plan.maxActiveDevices,
    localSnapshotLimitPerCase: plan.localSnapshotLimitPerCase,
    cloudSnapshotLimitPerCase: plan.cloudSnapshotLimitPerCase,
    backupRetentionDays: plan.backupRetentionDays,
    deletedRecoveryDays: plan.deletedRecoveryDays,
    advancedExportsEnabled: plan.advancedExportsEnabled,
    bulkExportEnabled: plan.bulkExportEnabled,
    prioritySupportEnabled: plan.prioritySupportEnabled,
    highlights: [...plan.highlights],
  };
}

export const PLAN_CATALOG: Record<PlanTierId, PlanEntitlementDefinition> = {
  free: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[0]),
  starter: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[1]),
  plus: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[2]),
  pro: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[3]),
  institution_future: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[4]),
};

export const ACTIVE_MVP_PLANS: PlanEntitlementDefinition[] = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.starter,
  PLAN_CATALOG.plus,
  PLAN_CATALOG.pro,
];

export function createDefaultPricingCatalogueBundle(): PricingCatalogueBundle {
  const now = new Date().toISOString();
  return {
    publicationId: 'pub_default_v1',
    version: 1,
    status: 'published',
    publishedAt: now,
    updatedAt: now,
    updatedByHash: null,
    displayCopy: JSON.parse(JSON.stringify(DEFAULT_PRICING_DISPLAY_COPY)) as PricingDisplayCopy,
    plans: JSON.parse(JSON.stringify(DEFAULT_DYNAMIC_PLANS)) as DynamicPlanConfig[],
    features: JSON.parse(JSON.stringify(DEFAULT_FEATURE_CATALOGUE)) as FeatureDefinition[],
  };
}

export function getPlanDefinition(
  planId: PlanTierId,
  overrides?: Partial<Record<PlanTierId, PlanLimitOverrides>>,
  cataloguePlans?: DynamicPlanConfig[],
): PlanEntitlementDefinition {
  const foundDynamic = cataloguePlans?.find((p) => p.id === planId);
  const base = foundDynamic
    ? convertDynamicPlanToLegacyDefinition(foundDynamic)
    : PLAN_CATALOG[planId] ?? PLAN_CATALOG.free;
  const planOverride = overrides?.[planId];
  if (!planOverride) return base;
  return {
    ...base,
    maxActiveCases:
      typeof planOverride.maxActiveCases === 'number' && planOverride.maxActiveCases >= 1
        ? planOverride.maxActiveCases
        : base.maxActiveCases,
    maxLocalCasesSoftLimit:
      typeof planOverride.maxLocalCasesSoftLimit === 'number' &&
      planOverride.maxLocalCasesSoftLimit >= 5
        ? planOverride.maxLocalCasesSoftLimit
        : base.maxLocalCasesSoftLimit,
    cloudStorageQuotaBytes:
      base.cloudSyncEnabled && typeof planOverride.cloudStorageQuotaBytes === 'number'
        ? Math.max(0, planOverride.cloudStorageQuotaBytes)
        : base.cloudStorageQuotaBytes,
    maxActiveDevices:
      typeof planOverride.maxActiveDevices === 'number' && planOverride.maxActiveDevices >= 1
        ? planOverride.maxActiveDevices
        : base.maxActiveDevices,
    backupRetentionDays:
      base.cloudBackupEnabled && typeof planOverride.backupRetentionDays === 'number'
        ? Math.max(0, planOverride.backupRetentionDays)
        : base.backupRetentionDays,
    localSnapshotLimitPerCase:
      typeof planOverride.localSnapshotLimitPerCase === 'number' &&
      planOverride.localSnapshotLimitPerCase >= 5
        ? planOverride.localSnapshotLimitPerCase
        : base.localSnapshotLimitPerCase,
  };
}

export function formatStorageQuotaLabel(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  if (bytes >= GB) {
    const gb = bytes / GB;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  const mb = bytes / MB;
  if (mb >= 1) return `${Math.round(mb)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export function formatInr(amountInr: number): string {
  const safe = Number.isFinite(amountInr) ? Math.max(0, Math.round(amountInr)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export interface AnnualSavingsSummary {
  annualEquivalentInr: number;
  yearlyPriceInr: number;
  savingsInr: number;
  savingsPct: number;
  hasPositiveSavings: boolean;
}

/**
 * Computes annual vs 12x monthly savings transparently.
 * Never claims savings if monthly = 0 or yearly >= 12 * monthly.
 */
export function computeAnnualSavings(
  monthlyPriceInr: number,
  yearlyPriceInr: number,
): AnnualSavingsSummary {
  const monthly = Math.max(0, Number.isFinite(monthlyPriceInr) ? monthlyPriceInr : 0);
  const yearly = Math.max(0, Number.isFinite(yearlyPriceInr) ? yearlyPriceInr : 0);
  const annualEquivalentInr = Math.round(monthly * 12);
  const rawSavings = annualEquivalentInr - yearly;
  const hasPositiveSavings = annualEquivalentInr > 0 && rawSavings > 0;
  const savingsInr = hasPositiveSavings ? Math.round(rawSavings) : 0;
  const savingsPct = hasPositiveSavings
    ? Math.round((savingsInr / annualEquivalentInr) * 100)
    : 0;
  return {
    annualEquivalentInr,
    yearlyPriceInr: yearly,
    savingsInr,
    savingsPct,
    hasPositiveSavings,
  };
}

export interface CouponValidationResult {
  valid: boolean;
  reason: string | null;
  discountInr: number;
  appliedCoupon: CouponDefinition | null;
}

export function validateAndApplyCoupon(params: {
  baseAmountInr: number;
  coupon: CouponDefinition | null | undefined;
  planTier: PlanTierId;
  interval: 'monthly' | 'yearly';
  nowIso?: string;
}): CouponValidationResult {
  const { baseAmountInr, coupon, planTier, interval } = params;
  if (!coupon) {
    return { valid: false, reason: 'Coupon code not found.', discountInr: 0, appliedCoupon: null };
  }
  if (!coupon.active) {
    return { valid: false, reason: 'This coupon is currently inactive.', discountInr: 0, appliedCoupon: null };
  }
  if (baseAmountInr <= 0) {
    return { valid: false, reason: 'Coupons apply only to paid plans.', discountInr: 0, appliedCoupon: null };
  }
  const nowMs = params.nowIso ? Date.parse(params.nowIso) : Date.now();
  if (coupon.validFrom && Date.parse(coupon.validFrom) > nowMs) {
    return { valid: false, reason: 'This coupon is not active yet.', discountInr: 0, appliedCoupon: null };
  }
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) < nowMs) {
    return { valid: false, reason: 'This coupon has expired.', discountInr: 0, appliedCoupon: null };
  }
  if (
    coupon.maxRedemptions !== null &&
    coupon.redemptionCount >= coupon.maxRedemptions
  ) {
    return { valid: false, reason: 'Coupon redemption limit reached.', discountInr: 0, appliedCoupon: null };
  }
  if (!coupon.applicablePlans.includes(planTier)) {
    return {
      valid: false,
      reason: `Coupon ${coupon.code} does not apply to the ${planTier} plan.`,
      discountInr: 0,
      appliedCoupon: null,
    };
  }
  if (!coupon.applicableIntervals.includes(interval)) {
    return {
      valid: false,
      reason: `Coupon ${coupon.code} applies only to ${coupon.applicableIntervals.join('/')} billing.`,
      discountInr: 0,
      appliedCoupon: null,
    };
  }

  const rawDiscount =
    coupon.discountType === 'percent'
      ? Math.round((baseAmountInr * Math.min(90, Math.max(0, coupon.discountValue))) / 100)
      : Math.round(Math.max(0, coupon.discountValue));
  const discountInr = Math.min(baseAmountInr, rawDiscount);

  return {
    valid: true,
    reason: null,
    discountInr,
    appliedCoupon: coupon,
  };
}

export interface CheckoutQuoteBreakdown {
  planTier: PlanTierId;
  planName: string;
  interval: 'monthly' | 'yearly';
  currency: 'INR';
  listPriceInr: number;
  promoDiscountInr: number;
  couponDiscountInr: number;
  totalDiscountInr: number;
  subtotalAfterDiscountInr: number;
  taxDisplayMode: TaxDisplayMode;
  gstRatePct: number;
  taxAmountInr: number;
  totalPayableInr: number;
  renewalAmountInr: number;
  couponAppliedCode: string | null;
}

export function computeCheckoutBreakdown(params: {
  plan: DynamicPlanConfig;
  interval: 'monthly' | 'yearly';
  coupon?: CouponDefinition | null;
  nowIso?: string;
}): CheckoutQuoteBreakdown {
  const { plan, interval, coupon, nowIso } = params;
  const listPriceInr =
    interval === 'yearly' ? plan.pricing.yearlyPriceInr : plan.pricing.monthlyPriceInr;

  const nowMs = nowIso ? Date.parse(nowIso) : Date.now();
  const promoActive =
    plan.pricing.promoDiscountPct > 0 &&
    (!plan.pricing.promoExpiresAt || Date.parse(plan.pricing.promoExpiresAt) >= nowMs);
  const promoDiscountInr = promoActive
    ? Math.min(listPriceInr, Math.round((listPriceInr * plan.pricing.promoDiscountPct) / 100))
    : 0;
  const afterPromo = Math.max(0, listPriceInr - promoDiscountInr);

  const couponRes = coupon
    ? validateAndApplyCoupon({
        baseAmountInr: afterPromo,
        coupon,
        planTier: plan.id,
        interval,
        nowIso,
      })
    : { valid: false, discountInr: 0, appliedCoupon: null };

  const couponDiscountInr = couponRes.valid ? couponRes.discountInr : 0;
  const subtotalAfterDiscountInr = Math.max(0, afterPromo - couponDiscountInr);
  const totalDiscountInr = promoDiscountInr + couponDiscountInr;
  const gstPct = plan.pricing.taxDisplayMode === 'tax_exempt' ? 0 : plan.pricing.gstRatePct;

  let taxAmountInr = 0;
  let totalPayableInr = subtotalAfterDiscountInr;

  if (plan.pricing.taxDisplayMode === 'exclusive_gst' && gstPct > 0) {
    taxAmountInr = Math.round((subtotalAfterDiscountInr * gstPct) / 100);
    totalPayableInr = subtotalAfterDiscountInr + taxAmountInr;
  } else if (plan.pricing.taxDisplayMode === 'inclusive_gst' && gstPct > 0) {
    const baseWithoutTax = Math.round(subtotalAfterDiscountInr / (1 + gstPct / 100));
    taxAmountInr = Math.max(0, subtotalAfterDiscountInr - baseWithoutTax);
    totalPayableInr = subtotalAfterDiscountInr;
  }

  // Renewal at standard list price + tax rules (without one-time promo coupon)
  const renewalTax =
    plan.pricing.taxDisplayMode === 'exclusive_gst' && gstPct > 0
      ? Math.round((listPriceInr * gstPct) / 100)
      : 0;

  return {
    planTier: plan.id,
    planName: plan.name,
    interval,
    currency: 'INR',
    listPriceInr,
    promoDiscountInr,
    couponDiscountInr,
    totalDiscountInr,
    subtotalAfterDiscountInr,
    taxDisplayMode: plan.pricing.taxDisplayMode,
    gstRatePct: gstPct,
    taxAmountInr,
    totalPayableInr,
    renewalAmountInr: listPriceInr + renewalTax,
    couponAppliedCode: couponRes.valid && couponRes.appliedCoupon ? couponRes.appliedCoupon.code : null,
  };
}

export function validatePricingCatalogueBundle(bundle: PricingCatalogueBundle): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const publishedActivePlans = bundle.plans.filter(
    (p) => p.visibility !== 'archived' && p.isEnabledInMvp,
  );
  if (publishedActivePlans.length === 0) {
    errors.push('At least one active MVP plan must remain visible before publishing.');
  }

  const recommendedCount = publishedActivePlans.filter((p) => p.recommended).length;
  if (recommendedCount > 1) {
    errors.push('At most one active plan may be marked as Recommended at a time.');
  }

  const seenSlugs = new Set<string>();
  const seenOrders = new Set<number>();

  for (const plan of bundle.plans) {
    if (seenSlugs.has(plan.slug)) {
      errors.push(`Duplicate plan slug "${plan.slug}". Each plan slug must be unique.`);
    }
    seenSlugs.add(plan.slug);

    if (plan.visibility !== 'archived') {
      if (seenOrders.has(plan.displayOrder)) {
        errors.push(`Duplicate display order (${plan.displayOrder}) on plan "${plan.shortLabel}".`);
      }
      seenOrders.add(plan.displayOrder);
    }

    if (plan.pricing.monthlyPriceInr < 0 || plan.pricing.yearlyPriceInr < 0) {
      errors.push(`Plan "${plan.shortLabel}" has a negative price; negative prices are forbidden.`);
    }
    if (plan.id !== 'free' && plan.isEnabledInMvp && plan.visibility === 'published') {
      if (plan.pricing.monthlyPriceInr <= 0 && plan.pricing.yearlyPriceInr <= 0) {
        errors.push(`Paid MVP plan "${plan.shortLabel}" must have a positive monthly or yearly INR price.`);
      }
      if (
        plan.pricing.monthlyPriceInr > 0 &&
        plan.pricing.yearlyPriceInr > plan.pricing.monthlyPriceInr * 12
      ) {
        errors.push(
          `Plan "${plan.shortLabel}" yearly price (₹${plan.pricing.yearlyPriceInr}) exceeds 12× monthly price.`,
        );
      }
    }
    if (!plan.ctaLabel.trim()) {
      errors.push(`Plan "${plan.shortLabel}" requires a non-empty CTA label.`);
    }
    if (plan.maxActiveCases < 1) {
      errors.push(`Plan "${plan.shortLabel}" must allow at least 1 active case.`);
    }

    const savings = computeAnnualSavings(
      plan.pricing.monthlyPriceInr,
      plan.pricing.yearlyPriceInr,
    );
    if (
      plan.isEnabledInMvp &&
      plan.pricing.monthlyPriceInr > 0 &&
      !savings.hasPositiveSavings
    ) {
      warnings.push(
        `Plan "${plan.shortLabel}" has no annual discount over 12× monthly pricing; savings badge will be hidden automatically.`,
      );
    }
  }

  for (const feat of bundle.features) {
    if (feat.availability === 'planned' && feat.enabled) {
      errors.push(
        `Planned feature "${feat.name}" cannot be enabled as an active deliverable before readiness sign-off.`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
