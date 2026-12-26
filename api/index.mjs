// apps/api/src/router.ts
import crypto8 from "node:crypto";
import express3 from "express";
import { z as z5 } from "zod";

// packages/config/src/plans.ts
var MB = 1024 * 1024;
var GB = 1024 * MB;
var DEFAULT_FEATURE_CATALOGUE = [
  {
    id: "feat_local_workspace",
    key: "local_workspace",
    name: "Local-first bedside workspace",
    description: "9 explicit clinical fact states, deterministic Case Sheet, ISBAR & viva cue cards with Gate 0 Zero-AI.",
    category: "workspace",
    iconKey: "stethoscope",
    unitLabel: "included",
    enabled: true,
    availability: "available",
    displayOrder: 1
  },
  {
    id: "feat_active_cases",
    key: "active_cases",
    name: "Active structured cases",
    description: "Maximum active draft & clinical study cases tracked cleanly in your workspace.",
    category: "workspace",
    iconKey: "layers",
    unitLabel: "cases",
    enabled: true,
    availability: "available",
    displayOrder: 2
  },
  {
    id: "feat_offline_saving",
    key: "offline_saving",
    name: "Offline ward saving (IndexedDB)",
    description: "Continue recording cases inside lifts and wards without signal; saves locally right away.",
    category: "workspace",
    iconKey: "wifi_off",
    unitLabel: "included",
    enabled: true,
    availability: "available",
    displayOrder: 3
  },
  {
    id: "feat_json_export_restore",
    key: "json_export_restore",
    name: "Portable JSON export & restore preview",
    description: "SHA-256 checksummed local JSON export and conflict-safe restore preview \u2014 always free.",
    category: "backup_recovery",
    iconKey: "file_json",
    unitLabel: "included",
    enabled: true,
    availability: "available",
    displayOrder: 4
  },
  {
    id: "feat_cloud_storage",
    key: "cloud_storage",
    name: "Account-linked cloud storage",
    description: "Encrypted-at-rest user-scoped cloud storage governed by strict Row Level Security.",
    category: "storage_sync",
    iconKey: "cloud",
    unitLabel: "allowance",
    enabled: true,
    availability: "available",
    displayOrder: 5
  },
  {
    id: "feat_cloud_sync",
    key: "cloud_sync",
    name: "Automatic cross-device sync",
    description: "Version-checked background sync with explicit 4-choice conflict resolution (never silent overwrite).",
    category: "storage_sync",
    iconKey: "refresh",
    unitLabel: "sync",
    enabled: true,
    availability: "available",
    displayOrder: 6
  },
  {
    id: "feat_multi_device",
    key: "multi_device_sync",
    name: "Registered device sessions",
    description: "Concurrent phone, tablet, and laptop sessions authorised under your account.",
    category: "storage_sync",
    iconKey: "smartphone",
    unitLabel: "devices",
    enabled: true,
    availability: "available",
    displayOrder: 7
  },
  {
    id: "feat_restore_points",
    key: "restore_points",
    name: "Cloud recovery & restore window",
    description: "Automated & manual SHA-256 verified cloud restore points retained for recovery.",
    category: "backup_recovery",
    iconKey: "history",
    unitLabel: "days",
    enabled: true,
    availability: "available",
    displayOrder: 8
  },
  {
    id: "feat_version_history",
    key: "version_history",
    name: "Case milestone history per case",
    description: "Per-case timeline snapshots allowing side-by-side inspection and safe restore.",
    category: "backup_recovery",
    iconKey: "clock",
    unitLabel: "snapshots/case",
    enabled: true,
    availability: "available",
    displayOrder: 9
  },
  {
    id: "feat_bulk_export",
    key: "bulk_export",
    name: "Bulk archive & advanced print exports",
    description: "Batch checksummed archive export and multi-case clinical study compilation.",
    category: "exports",
    iconKey: "download",
    unitLabel: "included",
    enabled: true,
    availability: "available",
    displayOrder: 10
  },
  {
    id: "feat_priority_support",
    key: "priority_support",
    name: "Priority support SLA desk (Planned)",
    description: "Dedicated support queue with guaranteed response SLA \u2014 planned once staffed post-beta.",
    category: "support",
    iconKey: "life_buoy",
    unitLabel: "planned",
    enabled: false,
    availability: "planned",
    displayOrder: 11
  }
];
var DEFAULT_PRICING_DISPLAY_COPY = {
  heroHeadline: "Built for MBBS postings \u2014 less than two chai a week to never lose a case.",
  heroSubheadline: "Draft cases offline in lifts & wards free forever, or pick \u20B949 Starter or \u20B9149 Plus for instant phone-to-laptop backup, viva-ready packets, and residency-scale history.",
  valuePillars: [
    "\u20B90 forever on device",
    "No card for Free",
    "Works offline in wards",
    "Cancel anytime, keep notes"
  ],
  taxNotice: "Transparent INR pricing. Applicable GST (18% once invoicing registration completes) is shown before checkout confirmation.",
  trustNotice: "Gate 0 Zero-AI clinical honesty: CaseQuill never charges for or uses AI diagnosis or clinical advice. Payments remain in Sandbox / Pending Provider Credentials until live Razorpay production verification.",
  comparisonFootnote: "Your local JSON backups and read/export access stay unlocked forever \u2014 even if you cancel or downgrade.",
  closingCtaHeadline: "Ready before your next morning round \u2014 start in 30 seconds.",
  closingCtaSubtext: "Draft free with zero card, or explore a synthetic Medicine Long Case right away.",
  faqs: [
    {
      id: "faq_free_forever",
      question: "Is the Free tier really usable on hospital wards without a card?",
      answer: "Yes. Free accounts work offline in IndexedDB with up to 15 active cases, all 9 explicit clinical fact states, deterministic Case Sheets, source-only ISBAR, viva cue cards, and SHA-256 JSON backups with zero credit card needed.",
      category: "Plans"
    },
    {
      id: "faq_local_vs_cloud",
      question: "Should I pick Free, Starter (\u20B949), or Plus (\u20B9149)?",
      answer: "Free (\u20B90) is great on one phone for initial ward postings. Starter (\u20B949/mo \xB7 ~\u20B91.6/day) adds encrypted sync between your ward phone and hostel laptop (2 devices, 250 cases). Plus (\u20B9149/mo \xB7 ~\u20B95/day) is built for Final MBBS, CRRI interns & PG residents \u2014 1,000 cases, 5 devices, 2 GB cloud vault, 90-day restore points, and bulk ZIP/A4 study packets.",
      category: "Plans"
    },
    {
      id: "faq_cancel_downgrade",
      question: "Will my existing cases be deleted if I cancel or downgrade?",
      answer: "Never. Cancelling or downgrading stops future renewal charges cleanly without deleting a single case. Prior cloud items remain readable and exportable, and local drafts stay on your phone.",
      category: "Billing"
    },
    {
      id: "faq_payment_methods",
      question: "Which Indian payment methods are planned for checkout?",
      answer: "CaseQuill uses Razorpay integration architecture supporting UPI, RuPay/Visa/Mastercard cards, and NetBanking in INR. Checkout currently operates in verifiable Sandbox mode until live Razorpay merchant credentials are configured.",
      category: "Payments"
    },
    {
      id: "faq_patient_privacy",
      question: "Do paid cloud plans allow storing identifiable patient hospital records?",
      answer: "No. CaseQuill is an educational documentation and viva preparation workspace \u2014 never a hospital EHR. Built-in de-identification checks guard exports on all plans, Free or Paid.",
      category: "Privacy"
    }
  ]
};
var DEFAULT_DYNAMIC_PLANS = [
  {
    id: "free",
    slug: "free",
    name: "Free \xB7 Local-First",
    shortLabel: "Free",
    tagline: "Your first ward notebook \u2014 draft cases offline on one phone, \u20B90 forever.",
    audienceSubtitle: "Try CaseQuill on one phone \xB7 1st\u20132nd Yr postings",
    badgeLabel: "Forever Free",
    recommended: false,
    displayOrder: 1,
    visibility: "published",
    isEnabledInMvp: true,
    ctaLabel: "Start Free \u2014 \u20B90",
    pricing: {
      currency: "INR",
      monthlyPriceInr: 0,
      yearlyPriceInr: 0,
      taxDisplayMode: "tax_exempt",
      gstRatePct: 0,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null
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
      "15 active structured cases across all 9 clinical departments",
      "Works 100% offline inside lifts & wards (IndexedDB saving)",
      "Instant Case Sheet, source-only ISBAR & timed viva cue cards",
      "Free SHA-256 JSON export & restore \u2014 zero card required"
    ],
    featureEntitlements: {
      local_workspace: { featureKey: "local_workspace", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      active_cases: { featureKey: "active_cases", enabled: true, quotaValue: 15, quotaUnit: "cases", retentionDays: null, displayValue: "Up to 15 active" },
      offline_saving: { featureKey: "offline_saving", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "IndexedDB offline" },
      json_export_restore: { featureKey: "json_export_restore", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included forever" },
      cloud_storage: { featureKey: "cloud_storage", enabled: false, quotaValue: 0, quotaUnit: "MB", retentionDays: null, displayValue: "Local only (0 MB)" },
      cloud_sync: { featureKey: "cloud_sync", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Not included" },
      multi_device_sync: { featureKey: "multi_device_sync", enabled: false, quotaValue: 1, quotaUnit: "device", retentionDays: null, displayValue: "1 device" },
      restore_points: { featureKey: "restore_points", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: 0, displayValue: "Manual JSON only" },
      version_history: { featureKey: "version_history", enabled: true, quotaValue: 10, quotaUnit: "snapshots", retentionDays: null, displayValue: "10 per case" },
      bulk_export: { featureKey: "bulk_export", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Not included" },
      priority_support: { featureKey: "priority_support", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Community docs" }
    }
  },
  {
    id: "starter",
    slug: "starter",
    name: "Starter \xB7 Cloud Continuity",
    shortLabel: "Starter",
    tagline: "Never lose a bedside case \u2014 auto-sync ward phone to hostel laptop for ~\u20B91.6/day.",
    audienceSubtitle: "For MBBS 2nd\u2013Final Yr students in daily wards",
    badgeLabel: "Less than 2 Chai/Wk",
    recommended: false,
    displayOrder: 2,
    visibility: "published",
    isEnabledInMvp: true,
    ctaLabel: "Start Starter \xB7 \u20B949",
    pricing: {
      currency: "INR",
      monthlyPriceInr: 49,
      yearlyPriceInr: 499,
      taxDisplayMode: "exclusive_gst",
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null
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
      "250 active cases \u2014 covers every MBBS ward posting cleanly",
      "Auto-backup & sync: ward phone + hostel laptop (2 devices)",
      "500 MB encrypted cloud vault & 30-day accidental-delete safety",
      "25 version snapshots per case \u2014 roll back edits anytime"
    ],
    featureEntitlements: {
      local_workspace: { featureKey: "local_workspace", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      active_cases: { featureKey: "active_cases", enabled: true, quotaValue: 250, quotaUnit: "cases", retentionDays: null, displayValue: "Up to 250 active" },
      offline_saving: { featureKey: "offline_saving", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Offline + Cloud queue" },
      json_export_restore: { featureKey: "json_export_restore", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      cloud_storage: { featureKey: "cloud_storage", enabled: true, quotaValue: 500, quotaUnit: "MB", retentionDays: null, displayValue: "500 MB" },
      cloud_sync: { featureKey: "cloud_sync", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Automatic" },
      multi_device_sync: { featureKey: "multi_device_sync", enabled: true, quotaValue: 2, quotaUnit: "devices", retentionDays: null, displayValue: "Up to 2 devices" },
      restore_points: { featureKey: "restore_points", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 30, displayValue: "30-day recovery" },
      version_history: { featureKey: "version_history", enabled: true, quotaValue: 25, quotaUnit: "snapshots", retentionDays: null, displayValue: "25 per case" },
      bulk_export: { featureKey: "bulk_export", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Single-case export" },
      priority_support: { featureKey: "priority_support", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Standard support" }
    }
  },
  {
    id: "plus",
    slug: "plus",
    name: "Plus \xB7 Multi-Device & Exam Ready",
    shortLabel: "Plus",
    tagline: "Full practical, CRRI & PG residency shield \u2014 1,000 cases, 5 devices & bulk exam packets.",
    audienceSubtitle: "Most chosen by Final Yr MBBS, CRRI interns & residents",
    badgeLabel: "Recommended",
    recommended: true,
    displayOrder: 3,
    visibility: "published",
    isEnabledInMvp: true,
    ctaLabel: "Go Plus \xB7 Exam Ready",
    pricing: {
      currency: "INR",
      monthlyPriceInr: 149,
      yearlyPriceInr: 1499,
      taxDisplayMode: "exclusive_gst",
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null
    },
    cloudSyncEnabled: true,
    cloudBackupEnabled: true,
    multiDeviceEnabled: true,
    maxActiveCases: 1e3,
    maxLocalCasesSoftLimit: 1e3,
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
      "1,000 active cases \u2014 full MBBS, CRRI & PG rotation archive",
      "Up to 5 devices: ward phone, tablet, hostel laptop & home PC",
      "2 GB encrypted cloud vault & 90-day restore-point protection",
      "Bulk ZIP/JSON + multi-case viva & logbook study packets"
    ],
    featureEntitlements: {
      local_workspace: { featureKey: "local_workspace", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      active_cases: { featureKey: "active_cases", enabled: true, quotaValue: 1e3, quotaUnit: "cases", retentionDays: null, displayValue: "Up to 1,000 active" },
      offline_saving: { featureKey: "offline_saving", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Offline + Cloud queue" },
      json_export_restore: { featureKey: "json_export_restore", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      cloud_storage: { featureKey: "cloud_storage", enabled: true, quotaValue: 2048, quotaUnit: "MB", retentionDays: null, displayValue: "2 GB" },
      cloud_sync: { featureKey: "cloud_sync", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Automatic + monitored" },
      multi_device_sync: { featureKey: "multi_device_sync", enabled: true, quotaValue: 5, quotaUnit: "devices", retentionDays: null, displayValue: "Up to 5 devices" },
      restore_points: { featureKey: "restore_points", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 90, displayValue: "90-day retention" },
      version_history: { featureKey: "version_history", enabled: true, quotaValue: 50, quotaUnit: "snapshots", retentionDays: null, displayValue: "50 per case" },
      bulk_export: { featureKey: "bulk_export", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Bulk ZIP/JSON export" },
      priority_support: { featureKey: "priority_support", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Standard support" }
    }
  },
  {
    id: "pro",
    slug: "pro",
    name: "Pro \xB7 High-Volume Clinician & PG",
    shortLabel: "Pro",
    tagline: "10 GB cloud allowance, 10 devices, 180-day restore retention & full version management.",
    audienceSubtitle: "Temporarily paused \u2014 consolidated into Starter (\u20B949) & Plus (\u20B9149)",
    badgeLabel: "Paused",
    recommended: false,
    displayOrder: 4,
    visibility: "archived",
    isEnabledInMvp: false,
    ctaLabel: "Paused",
    pricing: {
      currency: "INR",
      monthlyPriceInr: 299,
      yearlyPriceInr: 2999,
      taxDisplayMode: "exclusive_gst",
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null
    },
    cloudSyncEnabled: true,
    cloudBackupEnabled: true,
    multiDeviceEnabled: true,
    maxActiveCases: 5e3,
    maxLocalCasesSoftLimit: 5e3,
    cloudStorageQuotaBytes: 10 * GB,
    maxActiveDevices: 10,
    localSnapshotLimitPerCase: 100,
    cloudSnapshotLimitPerCase: 100,
    backupRetentionDays: 180,
    deletedRecoveryDays: 90,
    advancedExportsEnabled: true,
    bulkExportEnabled: true,
    prioritySupportEnabled: false,
    // Planned SLA desk only — kept false until live support desk staffed
    highlights: [
      "Everything in Plus, expanded to 10 GB cloud storage & 5,000 active cases",
      "Up to 10 registered devices across ward tablets, phones & desktops",
      "180-day restore-point retention & 90-day Trash recovery",
      "Advanced exports & 100 protected milestone version snapshots per case"
    ],
    featureEntitlements: {
      local_workspace: { featureKey: "local_workspace", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      active_cases: { featureKey: "active_cases", enabled: true, quotaValue: 5e3, quotaUnit: "cases", retentionDays: null, displayValue: "Up to 5,000 active" },
      offline_saving: { featureKey: "offline_saving", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Offline + Cloud queue" },
      json_export_restore: { featureKey: "json_export_restore", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Included" },
      cloud_storage: { featureKey: "cloud_storage", enabled: true, quotaValue: 10240, quotaUnit: "MB", retentionDays: null, displayValue: "10 GB" },
      cloud_sync: { featureKey: "cloud_sync", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Priority integrity sync" },
      multi_device_sync: { featureKey: "multi_device_sync", enabled: true, quotaValue: 10, quotaUnit: "devices", retentionDays: null, displayValue: "Up to 10 devices" },
      restore_points: { featureKey: "restore_points", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: 180, displayValue: "180-day retention" },
      version_history: { featureKey: "version_history", enabled: true, quotaValue: 100, quotaUnit: "snapshots", retentionDays: null, displayValue: "100 per case" },
      bulk_export: { featureKey: "bulk_export", enabled: true, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Advanced bulk + A4 suite" },
      priority_support: { featureKey: "priority_support", enabled: false, quotaValue: null, quotaUnit: null, retentionDays: null, displayValue: "Planned (Pre-launch)" }
    }
  },
  {
    id: "institution_future",
    slug: "institution",
    name: "Institution \xB7 Teaching Hospital (FUTURE)",
    shortLabel: "Institution (Future)",
    tagline: "Planned post-MVP college cohort licensing & institution templates. Private notes stay private.",
    audienceSubtitle: "Post-MVP roadmap \u2014 disabled during individual launch",
    badgeLabel: "Future Roadmap",
    recommended: false,
    displayOrder: 5,
    visibility: "archived",
    isEnabledInMvp: false,
    ctaLabel: "Future Roadmap",
    pricing: {
      currency: "INR",
      monthlyPriceInr: 0,
      yearlyPriceInr: 0,
      taxDisplayMode: "exclusive_gst",
      gstRatePct: 18,
      promoLabel: null,
      promoDiscountPct: 0,
      promoExpiresAt: null
    },
    cloudSyncEnabled: false,
    cloudBackupEnabled: false,
    multiDeviceEnabled: false,
    maxActiveCases: 5e3,
    maxLocalCasesSoftLimit: 5e3,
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
      "Not enabled in MVP (Planned post-launch roadmap)",
      "Managed medical college seat licensing & institution templates",
      "Private student notes remain invisible to faculty unless explicitly shared"
    ],
    featureEntitlements: {}
  }
];
var DEFAULT_COUPONS = [
  {
    code: "WARD15",
    description: "15% student launch discount on Starter (\u20B949) or Plus (\u20B9149)",
    discountType: "percent",
    discountValue: 15,
    applicablePlans: ["starter", "plus"],
    applicableIntervals: ["monthly", "yearly"],
    active: true,
    maxRedemptions: 500,
    redemptionCount: 0,
    validFrom: null,
    expiresAt: null
  },
  {
    code: "CRRI200",
    description: "Flat \u20B9200 off yearly Plus plan (\u20B91,499/yr) for interns & residents",
    discountType: "flat_inr",
    discountValue: 200,
    applicablePlans: ["plus"],
    applicableIntervals: ["yearly"],
    active: true,
    maxRedemptions: 250,
    redemptionCount: 0,
    validFrom: null,
    expiresAt: null
  }
];
function convertDynamicPlanToLegacyDefinition(plan) {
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
    highlights: [...plan.highlights]
  };
}
var PLAN_CATALOG = {
  free: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[0]),
  starter: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[1]),
  plus: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[2]),
  pro: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[3]),
  institution_future: convertDynamicPlanToLegacyDefinition(DEFAULT_DYNAMIC_PLANS[4])
};
var ACTIVE_MVP_PLANS = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.starter,
  PLAN_CATALOG.plus
];
function createDefaultPricingCatalogueBundle() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    publicationId: "pub_default_v1",
    version: 1,
    status: "published",
    publishedAt: now,
    updatedAt: now,
    updatedByHash: null,
    displayCopy: JSON.parse(JSON.stringify(DEFAULT_PRICING_DISPLAY_COPY)),
    plans: JSON.parse(JSON.stringify(DEFAULT_DYNAMIC_PLANS)),
    features: JSON.parse(JSON.stringify(DEFAULT_FEATURE_CATALOGUE))
  };
}
function getPlanDefinition(planId, overrides, cataloguePlans) {
  const foundDynamic = cataloguePlans?.find((p) => p.id === planId);
  const base = foundDynamic ? convertDynamicPlanToLegacyDefinition(foundDynamic) : PLAN_CATALOG[planId] ?? PLAN_CATALOG.free;
  const planOverride = overrides?.[planId];
  if (!planOverride) return base;
  return {
    ...base,
    maxActiveCases: typeof planOverride.maxActiveCases === "number" && planOverride.maxActiveCases >= 1 ? planOverride.maxActiveCases : base.maxActiveCases,
    maxLocalCasesSoftLimit: typeof planOverride.maxLocalCasesSoftLimit === "number" && planOverride.maxLocalCasesSoftLimit >= 5 ? planOverride.maxLocalCasesSoftLimit : base.maxLocalCasesSoftLimit,
    cloudStorageQuotaBytes: base.cloudSyncEnabled && typeof planOverride.cloudStorageQuotaBytes === "number" ? Math.max(0, planOverride.cloudStorageQuotaBytes) : base.cloudStorageQuotaBytes,
    maxActiveDevices: typeof planOverride.maxActiveDevices === "number" && planOverride.maxActiveDevices >= 1 ? planOverride.maxActiveDevices : base.maxActiveDevices,
    backupRetentionDays: base.cloudBackupEnabled && typeof planOverride.backupRetentionDays === "number" ? Math.max(0, planOverride.backupRetentionDays) : base.backupRetentionDays,
    localSnapshotLimitPerCase: typeof planOverride.localSnapshotLimitPerCase === "number" && planOverride.localSnapshotLimitPerCase >= 5 ? planOverride.localSnapshotLimitPerCase : base.localSnapshotLimitPerCase
  };
}
function computeAnnualSavings(monthlyPriceInr, yearlyPriceInr) {
  const monthly = Math.max(0, Number.isFinite(monthlyPriceInr) ? monthlyPriceInr : 0);
  const yearly = Math.max(0, Number.isFinite(yearlyPriceInr) ? yearlyPriceInr : 0);
  const annualEquivalentInr = Math.round(monthly * 12);
  const rawSavings = annualEquivalentInr - yearly;
  const hasPositiveSavings = annualEquivalentInr > 0 && rawSavings > 0;
  const savingsInr = hasPositiveSavings ? Math.round(rawSavings) : 0;
  const savingsPct = hasPositiveSavings ? Math.round(savingsInr / annualEquivalentInr * 100) : 0;
  return {
    annualEquivalentInr,
    yearlyPriceInr: yearly,
    savingsInr,
    savingsPct,
    hasPositiveSavings
  };
}
function validateAndApplyCoupon(params) {
  const { baseAmountInr, coupon, planTier, interval } = params;
  if (!coupon) {
    return { valid: false, reason: "Coupon code not found.", discountInr: 0, appliedCoupon: null };
  }
  if (!coupon.active) {
    return { valid: false, reason: "This coupon is currently inactive.", discountInr: 0, appliedCoupon: null };
  }
  if (baseAmountInr <= 0) {
    return { valid: false, reason: "Coupons apply only to paid plans.", discountInr: 0, appliedCoupon: null };
  }
  const nowMs = params.nowIso ? Date.parse(params.nowIso) : Date.now();
  if (coupon.validFrom && Date.parse(coupon.validFrom) > nowMs) {
    return { valid: false, reason: "This coupon is not active yet.", discountInr: 0, appliedCoupon: null };
  }
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) < nowMs) {
    return { valid: false, reason: "This coupon has expired.", discountInr: 0, appliedCoupon: null };
  }
  if (coupon.maxRedemptions !== null && coupon.redemptionCount >= coupon.maxRedemptions) {
    return { valid: false, reason: "Coupon redemption limit reached.", discountInr: 0, appliedCoupon: null };
  }
  if (!coupon.applicablePlans.includes(planTier)) {
    return {
      valid: false,
      reason: `Coupon ${coupon.code} does not apply to the ${planTier} plan.`,
      discountInr: 0,
      appliedCoupon: null
    };
  }
  if (!coupon.applicableIntervals.includes(interval)) {
    return {
      valid: false,
      reason: `Coupon ${coupon.code} applies only to ${coupon.applicableIntervals.join("/")} billing.`,
      discountInr: 0,
      appliedCoupon: null
    };
  }
  const rawDiscount = coupon.discountType === "percent" ? Math.round(baseAmountInr * Math.min(90, Math.max(0, coupon.discountValue)) / 100) : Math.round(Math.max(0, coupon.discountValue));
  const discountInr = Math.min(baseAmountInr, rawDiscount);
  return {
    valid: true,
    reason: null,
    discountInr,
    appliedCoupon: coupon
  };
}
function computeCheckoutBreakdown(params) {
  const { plan, interval, coupon, nowIso } = params;
  const listPriceInr = interval === "yearly" ? plan.pricing.yearlyPriceInr : plan.pricing.monthlyPriceInr;
  const nowMs = nowIso ? Date.parse(nowIso) : Date.now();
  const promoActive = plan.pricing.promoDiscountPct > 0 && (!plan.pricing.promoExpiresAt || Date.parse(plan.pricing.promoExpiresAt) >= nowMs);
  const promoDiscountInr = promoActive ? Math.min(listPriceInr, Math.round(listPriceInr * plan.pricing.promoDiscountPct / 100)) : 0;
  const afterPromo = Math.max(0, listPriceInr - promoDiscountInr);
  const couponRes = coupon ? validateAndApplyCoupon({
    baseAmountInr: afterPromo,
    coupon,
    planTier: plan.id,
    interval,
    nowIso
  }) : { valid: false, discountInr: 0, appliedCoupon: null };
  const couponDiscountInr = couponRes.valid ? couponRes.discountInr : 0;
  const subtotalAfterDiscountInr = Math.max(0, afterPromo - couponDiscountInr);
  const totalDiscountInr = promoDiscountInr + couponDiscountInr;
  const gstPct = plan.pricing.taxDisplayMode === "tax_exempt" ? 0 : plan.pricing.gstRatePct;
  let taxAmountInr = 0;
  let totalPayableInr = subtotalAfterDiscountInr;
  if (plan.pricing.taxDisplayMode === "exclusive_gst" && gstPct > 0) {
    taxAmountInr = Math.round(subtotalAfterDiscountInr * gstPct / 100);
    totalPayableInr = subtotalAfterDiscountInr + taxAmountInr;
  } else if (plan.pricing.taxDisplayMode === "inclusive_gst" && gstPct > 0) {
    const baseWithoutTax = Math.round(subtotalAfterDiscountInr / (1 + gstPct / 100));
    taxAmountInr = Math.max(0, subtotalAfterDiscountInr - baseWithoutTax);
    totalPayableInr = subtotalAfterDiscountInr;
  }
  const renewalTax = plan.pricing.taxDisplayMode === "exclusive_gst" && gstPct > 0 ? Math.round(listPriceInr * gstPct / 100) : 0;
  return {
    planTier: plan.id,
    planName: plan.name,
    interval,
    currency: "INR",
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
    couponAppliedCode: couponRes.valid && couponRes.appliedCoupon ? couponRes.appliedCoupon.code : null
  };
}
function validatePricingCatalogueBundle(bundle) {
  const errors = [];
  const warnings = [];
  const publishedActivePlans = bundle.plans.filter(
    (p) => p.visibility !== "archived" && p.isEnabledInMvp
  );
  if (publishedActivePlans.length === 0) {
    errors.push("At least one active MVP plan must remain visible before publishing.");
  }
  const recommendedCount = publishedActivePlans.filter((p) => p.recommended).length;
  if (recommendedCount > 1) {
    errors.push("At most one active plan may be marked as Recommended at a time.");
  }
  const seenSlugs = /* @__PURE__ */ new Set();
  const seenOrders = /* @__PURE__ */ new Set();
  for (const plan of bundle.plans) {
    if (seenSlugs.has(plan.slug)) {
      errors.push(`Duplicate plan slug "${plan.slug}". Each plan slug must be unique.`);
    }
    seenSlugs.add(plan.slug);
    if (plan.visibility !== "archived") {
      if (seenOrders.has(plan.displayOrder)) {
        errors.push(`Duplicate display order (${plan.displayOrder}) on plan "${plan.shortLabel}".`);
      }
      seenOrders.add(plan.displayOrder);
    }
    if (plan.pricing.monthlyPriceInr < 0 || plan.pricing.yearlyPriceInr < 0) {
      errors.push(`Plan "${plan.shortLabel}" has a negative price; negative prices are forbidden.`);
    }
    if (plan.id !== "free" && plan.isEnabledInMvp && plan.visibility === "published") {
      if (plan.pricing.monthlyPriceInr <= 0 && plan.pricing.yearlyPriceInr <= 0) {
        errors.push(`Paid MVP plan "${plan.shortLabel}" must have a positive monthly or yearly INR price.`);
      }
      if (plan.pricing.monthlyPriceInr > 0 && plan.pricing.yearlyPriceInr > plan.pricing.monthlyPriceInr * 12) {
        errors.push(
          `Plan "${plan.shortLabel}" yearly price (\u20B9${plan.pricing.yearlyPriceInr}) exceeds 12\xD7 monthly price.`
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
      plan.pricing.yearlyPriceInr
    );
    if (plan.isEnabledInMvp && plan.pricing.monthlyPriceInr > 0 && !savings.hasPositiveSavings) {
      warnings.push(
        `Plan "${plan.shortLabel}" has no annual discount over 12\xD7 monthly pricing; savings badge will be hidden automatically.`
      );
    }
  }
  for (const feat of bundle.features) {
    if (feat.availability === "planned" && feat.enabled) {
      errors.push(
        `Planned feature "${feat.name}" cannot be enabled as an active deliverable before readiness sign-off.`
      );
    }
  }
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// packages/config/src/growth.ts
var DEFAULT_REFERRAL_MILESTONES = [
  {
    threshold: 1,
    title: "First Peer Inviter",
    badgeCode: "PEER_STARTER",
    bonusPreviewDays: 0,
    bonusWalletInrPaise: 0,
    campusRecognitionLabel: "First Qualified Batch Referral",
    earlyAccessEnabled: false,
    active: true
  },
  {
    threshold: 3,
    title: "Ward Study Circle",
    badgeCode: "WARD_CIRCLE_3",
    bonusPreviewDays: 7,
    bonusWalletInrPaise: 2500,
    // ₹25 milestone bonus credit
    campusRecognitionLabel: null,
    earlyAccessEnabled: false,
    active: true
  },
  {
    threshold: 5,
    title: "Batch Connector",
    badgeCode: "BATCH_CONNECTOR_5",
    bonusPreviewDays: 14,
    bonusWalletInrPaise: 5e3,
    // ₹50 milestone bonus credit
    campusRecognitionLabel: "Recognised Batch Contributor",
    earlyAccessEnabled: true,
    active: true
  },
  {
    threshold: 10,
    title: "Clinical Peer Advocate",
    badgeCode: "CLINICAL_ADVOCATE_10",
    bonusPreviewDays: 21,
    bonusWalletInrPaise: 1e4,
    // ₹100 milestone bonus credit
    campusRecognitionLabel: "Campus Contributor Spotlight Eligible",
    earlyAccessEnabled: true,
    active: true
  },
  {
    threshold: 25,
    title: "College Community Builder",
    badgeCode: "COLLEGE_BUILDER_25",
    bonusPreviewDays: 30,
    bonusWalletInrPaise: 25e3,
    // ₹250 milestone bonus credit
    campusRecognitionLabel: "Priority Campus Ambassador Fast-Track",
    earlyAccessEnabled: true,
    active: true
  },
  {
    threshold: 50,
    title: "Senior Medical Network Lead",
    badgeCode: "NETWORK_LEAD_50",
    bonusPreviewDays: 45,
    bonusWalletInrPaise: 5e4,
    // ₹500 milestone bonus credit
    campusRecognitionLabel: "Eligible for Approved Partner Track Review",
    earlyAccessEnabled: true,
    active: true
  }
];
function createDefaultGrowthProgrammeConfig() {
  return {
    version: 1,
    referralProgrammeEnabled: true,
    affiliateProgrammeEnabled: true,
    ambassadorProgrammeEnabled: true,
    friendPreviewDays: 7,
    friendPreviewPlanTier: "plus",
    referrerRewardInrPaise: 4900,
    // ₹49 non-withdrawable CaseQuill subscription wallet credit
    requireEmailVerification: true,
    requireActivationBeforeReward: true,
    requireFirstPaidForWalletReward: true,
    refundReviewHoldDays: 14,
    monthlyReferralRewardCapCount: 20,
    maxWalletBalanceInrPaise: 5e5,
    // ₹5,000 cap
    walletCreditExpiryDays: 180,
    referralAttributionWindowDays: 30,
    affiliateAttributionWindowDays: 30,
    attributionConflictPolicy: "referral_for_preview_affiliate_for_sale",
    defaultCommissionBpsByTier: {
      campus_ambassador: 1500,
      // 15.00%
      standard_affiliate: 2e3,
      // 20.00%
      approved_creator_partner: 2500,
      // 25.00% editable custom agreement
      institutional_partner: 2e3
      // custom negotiated in individual agreement
    },
    defaultCommissionDurationMonths: 6,
    minimumPayoutInrPaise: 5e4,
    // ₹500 minimum payout threshold
    payoutCycleLabel: "Monthly review (1st\u20137th working days)",
    maxCommissionPerConversionInrPaise: 25e4,
    // ₹2,500 safety cap per transaction
    eligibleCommissionPlans: ["starter", "plus", "pro"],
    eligibleCommissionIntervals: ["monthly", "yearly"],
    autoPayoutsEnabled: false,
    programmeBudgetCapInrPaise: 1e8,
    // ₹10,00,000 governance ceiling
    milestones: DEFAULT_REFERRAL_MILESTONES.map((m) => ({ ...m })),
    updatedAt: "2026-04-01T00:00:00.000Z",
    updatedByHash: "sys_default"
  };
}
var AFFILIATE_TIER_METADATA = {
  campus_ambassador: {
    label: "Campus Ambassador",
    suggestedRewardSummary: "15% net commission for 6 months (editable)",
    defaultCommissionBps: 1500,
    defaultDurationMonths: 6,
    notes: "MBBS students, CRRIs, and student club leads organising voluntary campus workshops."
  },
  standard_affiliate: {
    label: "Standard Affiliate",
    suggestedRewardSummary: "20% net commission for first 6 months (editable)",
    defaultCommissionBps: 2e3,
    defaultDurationMonths: 6,
    notes: "Medical educators, MBBS study creators, and community moderators."
  },
  approved_creator_partner: {
    label: "Approved Creator Partner",
    suggestedRewardSummary: "Custom negotiated rate & co-branded educational assets",
    defaultCommissionBps: 2500,
    defaultDurationMonths: 6,
    notes: "Established medical YouTube channels, newsletters, and exam-prep educators."
  },
  institutional_partner: {
    label: "Institutional Partner",
    suggestedRewardSummary: "Individually approved institutional agreement",
    defaultCommissionBps: 2e3,
    defaultDurationMonths: 12,
    notes: "Medical student associations and recognised education organisations (subject to formal approval)."
  }
};
var AMBASSADOR_LEVEL_METADATA = {
  campus_representative: {
    label: "Campus Representative",
    progressionCriteria: "Verified MBBS/CRRI status, compliance pledge accepted, and onboarding walkthrough completed.",
    benefitsSummary: "Official referral kit, 15% eligible commission, and campus Q&A materials."
  },
  campus_ambassador: {
    label: "Campus Ambassador",
    progressionCriteria: "At least 1 voluntary educational demo + 3 verified activated learners + zero spam complaints.",
    benefitsSummary: "Verified Campus Ambassador certificate eligibility + Plus plan access credit + feedback channel."
  },
  senior_campus_ambassador: {
    label: "Senior Campus Ambassador",
    progressionCriteria: "Consistent ethical campus onboarding across a semester + 10 qualified learners + peer feedback sessions.",
    benefitsSummary: "Letter of recognition, early feature preview, and priority support during college drives."
  },
  regional_ambassador: {
    label: "Regional Ambassador",
    progressionCriteria: "Multi-college academic mentoring and editorial template feedback across regional student groups (strictly zero MLM recruitment commissions).",
    benefitsSummary: "Custom partner terms & regional academic workshop support \u2014 no override on other ambassadors."
  }
};
var DEFAULT_GROWTH_CAMPAIGNS = [
  {
    id: "cmp_launch_referral",
    slug: "launch-peer-referral",
    name: "Launch Peer Referral Campaign",
    description: "Invited peers receive a 7-day Plus preview (no card required). Referrers earn \u20B949 CaseQuill wallet credit after friend activation & first paid verification.",
    campaignType: "launch_referral",
    audience: "Verified MBBS Students & Interns",
    targetInstitution: null,
    startAt: "2026-04-01T00:00:00.000Z",
    endAt: null,
    rewardType: "wallet_credit_paise",
    rewardValue: 4900,
    budgetInrPaise: 25e6,
    spentInrPaise: 0,
    maxRewards: 5e3,
    issuedRewardsCount: 0,
    eligiblePlans: ["starter", "plus", "pro"],
    linkedCouponCode: null,
    status: "active",
    createdAt: "2026-04-01T00:00:00.000Z"
  },
  {
    id: "cmp_semester_start",
    slug: "clinical-posting-semester-start",
    name: "Clinical Posting Starter Campaign",
    description: "Batch-level ethical sharing at clinical posting orientation with structured synthetic demo links and offline PWA guides.",
    campaignType: "semester_start",
    audience: "3rd & Final Year MBBS Clinical Batches",
    targetInstitution: null,
    startAt: "2026-04-01T00:00:00.000Z",
    endAt: "2026-10-31T23:59:59.000Z",
    rewardType: "plus_preview_days",
    rewardValue: 7,
    budgetInrPaise: 1e7,
    spentInrPaise: 0,
    maxRewards: 2500,
    issuedRewardsCount: 0,
    eligiblePlans: ["plus", "pro"],
    linkedCouponCode: "MBBSLAUNCH",
    status: "active",
    createdAt: "2026-04-01T00:00:00.000Z"
  },
  {
    id: "cmp_campus_ambassador",
    slug: "campus-ambassador-cohort-1",
    name: "Medical College Ambassador Cohort",
    description: "Approved student representatives organising voluntary bedside workflow walkthroughs across Indian medical colleges.",
    campaignType: "campus_ambassador",
    audience: "Medical College Representatives & CRRIs",
    targetInstitution: null,
    startAt: "2026-04-01T00:00:00.000Z",
    endAt: null,
    rewardType: "affiliate_bonus_bps",
    rewardValue: 1500,
    budgetInrPaise: 15e6,
    spentInrPaise: 0,
    maxRewards: 1500,
    issuedRewardsCount: 0,
    eligiblePlans: ["starter", "plus", "pro"],
    linkedCouponCode: null,
    status: "active",
    createdAt: "2026-04-01T00:00:00.000Z"
  }
];
var DEFAULT_GROWTH_EXPERIMENTS = [
  {
    experimentId: "exp_cta_placement_v1",
    name: "Post-Case-Export Referral CTA vs Sidebar Entry",
    hypothesis: "Surfacing a subtle non-intrusive peer invite link right after a successful Case Sheet export yields higher genuine invites without interrupting ward capture.",
    principalVariable: "referral_cta_placement",
    audience: "Active MBBS learners with >= 1 completed Case Sheet export",
    primaryMetric: "Referral invitation rate (% exporting users generating link)",
    controlLabel: "Sidebar Referrals Tab Only",
    variantLabel: "Sidebar + Subtle Post-Export Card",
    evaluationWindowDays: 21,
    status: "running",
    controlExposures: 0,
    controlConversions: 0,
    variantExposures: 0,
    variantConversions: 0,
    createdAt: "2026-04-01T00:00:00.000Z"
  },
  {
    experimentId: "exp_share_copy_v1",
    name: "Batchmate Practical Prep vs Neutral Documentation Copy",
    hypothesis: "Defaulting share copy to ward presentation & Case Sheet readiness improves click-to-signup rate among clinical-year MBBS students.",
    principalVariable: "share_message_wording",
    audience: "Logged-in referral dashboard visitors",
    primaryMetric: "Click-to-verified-registration conversion rate",
    controlLabel: "Neutral Workspace Copy",
    variantLabel: "Batchmate Ward Prep Copy",
    evaluationWindowDays: 21,
    status: "draft",
    controlExposures: 0,
    controlConversions: 0,
    variantExposures: 0,
    variantConversions: 0,
    createdAt: "2026-04-01T00:00:00.000Z"
  }
];
function formatInrFromPaise(amountPaise) {
  const safe = Math.trunc(amountPaise);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const rupeeFormatted = rupees.toLocaleString("en-IN");
  if (paise === 0) {
    return `${sign}\u20B9${rupeeFormatted}`;
  }
  return `${sign}\u20B9${rupeeFormatted}.${String(paise).padStart(2, "0")}`;
}
function computeNetCommissionablePaise(params) {
  const gross = Math.max(0, Math.trunc(params.grossCollectedInrPaise));
  const tax = Math.max(0, Math.trunc(params.taxInrPaise));
  const walletCredit = Math.max(0, Math.trunc(params.walletCreditAppliedInrPaise ?? 0));
  const refunded = Math.max(0, Math.trunc(params.refundedInrPaise ?? 0));
  return Math.max(0, gross - tax - walletCredit - refunded);
}
function computeAffiliateCommissionPaise(params) {
  const net = Math.max(0, Math.trunc(params.netCommissionableInrPaise));
  const bps = Math.max(0, Math.min(6e3, Math.trunc(params.commissionBps)));
  const cap = Math.max(0, Math.trunc(params.maxCommissionPerConversionInrPaise));
  const raw = Math.floor(net * bps / 1e4);
  return cap > 0 ? Math.min(raw, cap) : raw;
}
function computeViralCoefficient(params) {
  const invites = Math.max(0, params.invitationsSent);
  const active = Math.max(0, params.activeUsersCount);
  const activated = Math.max(0, params.activatedReferredUsersCount);
  if (active === 0 || invites === 0) return 0;
  const avgInvitesPerActive = invites / active;
  const inviteToActivatedRate = Math.min(1, activated / invites);
  return Number((avgInvitesPerActive * inviteToActivatedRate).toFixed(4));
}
function resolveAttributionConflict(params) {
  if (params.candidateReferrerUserId && params.candidateReferrerUserId === params.referredUserId) {
    return {
      accepted: false,
      action: "reject_self_referral",
      reason: "Self-referrals are prohibited under programme rules."
    };
  }
  const existing = params.existingAttribution;
  if (!existing) {
    return {
      accepted: true,
      action: "create_new",
      reason: "First explicit verified attribution recorded cleanly."
    };
  }
  if (existing.status === "qualified" || existing.status === "paid_pending_review" || existing.status === "reversed" || existing.status === "flagged_review") {
    return {
      accepted: false,
      action: "preserve_existing",
      reason: `Existing attribution (${existing.codeUsed}) already entered protected status "${existing.status}" and cannot be overwritten.`
    };
  }
  const expired = existing.expiresAt <= params.nowIso || existing.status === "expired";
  if (expired) {
    return {
      accepted: true,
      action: "create_new",
      reason: "Previous attribution window expired; new explicit attribution recorded."
    };
  }
  if (params.policy === "first_touch_preserved") {
    return {
      accepted: false,
      action: "preserve_existing",
      reason: `First-touch policy preserved existing attribution (${existing.codeUsed}).`
    };
  }
  if (params.policy === "referral_for_preview_affiliate_for_sale" && existing.sourceChannel === "referral" && (params.candidateSourceChannel === "affiliate" || params.candidateSourceChannel === "campus_ambassador") && existing.qualifiedPaidAmountInrPaise === 0) {
    return {
      accepted: true,
      action: "upgrade_affiliate_attribution",
      reason: "Preserved friend preview attribution while attributing paid partner coupon/link per overlap policy."
    };
  }
  if (params.policy === "explicit_last_touch_pre_signup" && existing.status === "clicked") {
    return {
      accepted: true,
      action: "create_new",
      reason: "Updated pre-signup attribution from explicit user-clicked code."
    };
  }
  return {
    accepted: false,
    action: "preserve_existing",
    reason: `Existing pre-conversion attribution (${existing.codeUsed}) preserved.`
  };
}
function checkReferralQualificationEligibility(input) {
  const blockedReasons = [];
  let pendingReviewReason = null;
  if (!input.config.referralProgrammeEnabled) {
    blockedReasons.push("Referral programme is currently paused by administration.");
  }
  if (input.config.requireEmailVerification && !input.emailVerified) {
    blockedReasons.push("Invited user must verify their email before rewards unlock.");
  }
  if (input.config.requireActivationBeforeReward && !input.onboardingActivated) {
    blockedReasons.push("Invited user must complete workspace onboarding activation.");
  }
  if (input.hasFraudHoldFlags) {
    blockedReasons.push("Attribution is flagged for manual anti-fraud review.");
  }
  const friendPreviewEligible = input.config.referralProgrammeEnabled && input.config.friendPreviewDays > 0 && (!input.config.requireEmailVerification || input.emailVerified) && !input.hasFraudHoldFlags;
  if (input.config.requireFirstPaidForWalletReward && input.paidAmountInrPaise <= 0) {
    blockedReasons.push("Referrer wallet credit requires a completed qualifying paid subscription.");
  }
  if (input.paidAmountInrPaise > 0 && !input.config.eligibleCommissionPlans.includes(input.planTier)) {
    blockedReasons.push(`Selected plan "${input.planTier}" is not in eligible referral reward plans.`);
  }
  if (input.monthlySettledCountForReferrer >= input.config.monthlyReferralRewardCapCount) {
    blockedReasons.push(
      `Monthly reward cap (${input.config.monthlyReferralRewardCapCount} qualified referrals/month) reached.`
    );
  }
  if (input.currentReferrerWalletBalancePaise + input.config.referrerRewardInrPaise > input.config.maxWalletBalanceInrPaise) {
    blockedReasons.push(
      `Referrer wallet ceiling (${formatInrFromPaise(input.config.maxWalletBalanceInrPaise)}) reached.`
    );
  }
  if (blockedReasons.length === 0 && input.daysSincePayment < input.config.refundReviewHoldDays) {
    pendingReviewReason = `Payment verified; awaiting ${input.config.refundReviewHoldDays}-day refund/chargeback review window (${input.daysSincePayment}/${input.config.refundReviewHoldDays} days elapsed).`;
  }
  return {
    friendPreviewEligible,
    referrerWalletEligibleNow: blockedReasons.length === 0 && pendingReviewReason === null,
    pendingReviewReason,
    blockedReasons
  };
}
function generateDeterministicReferralCode(seed, prefix = "CQ") {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = "";
  let state = hash >>> 0;
  for (let i = 0; i < 6; i++) {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    out += alphabet[state % alphabet.length];
  }
  return `${prefix}-${out}`;
}

// packages/config/src/clinical-reasoning.ts
import { z } from "zod";
var CLINICAL_DEPARTMENT_IDS = [
  "general_medicine",
  "general_surgery",
  "obgyn",
  "paediatrics",
  "orthopaedics",
  "ent",
  "ophthalmology",
  "dermatology",
  "psychiatry",
  "respiratory_medicine",
  "cardiology",
  "neurology",
  "urology",
  "emergency_medicine"
];
var SHARED_FORBIDDEN_ROUTINE_PROMPTS = [
  "blood pressure reading (mmHg)",
  "pulse / heart rate value (bpm)",
  "respiratory rate value (/min)",
  "measured temperature value (\xB0F/\xB0C)",
  "oxygen saturation / SpO2 value (%)",
  "CBC / blood test / lab values",
  "imaging / X-ray / USG / CT / MRI report results",
  "urine routine / culture report values"
];
var CLINICAL_DEPARTMENTS = [
  {
    id: "general_medicine",
    name: "General Medicine",
    shortName: "Medicine",
    iconKey: "stethoscope",
    accentHex: "#0F6B66",
    tagline: "Systemic syndromes, comorbidities, organ involvement & complications",
    reasoningFocus: "Integrate multi-symptom clusters chronologically to identify the primary organ system, discriminating historical clues, predisposing comorbidities, prior similar episodes, and serious infectious or metabolic complications.",
    historyPhases: [
      "Presenting Complaint Characterisation",
      "System-Specific Associated Symptoms",
      "Chronology & Previous Episodes",
      "Comorbidities & Predisposing Risk Factors",
      "Complication & Red-Flag Screening",
      "Focused Differential Narrowing"
    ],
    keyRiskFactors: [
      "Diabetes mellitus & glycaemic control history",
      "Immunosuppression / steroids / chemotherapy",
      "Chronic kidney, liver, or cardiac disease",
      "Prior hospitalisations, recurrent infections, or recent antibiotic use",
      "Urinary obstruction, stones, catheterisation, or instrumentation",
      "Smoking, alcohol, occupational & travel exposure",
      "Current medications & recent drug changes"
    ],
    complicationSignals: [
      "Sepsis symptoms (rigors, confusion, extreme prostration, reduced urine output)",
      "Complicated / obstructive infection (emphysematous pyelonephritis, renal/perinephric abscess risk in diabetics)",
      "Acute organ dysfunction (oliguria, altered sensorium, orthopnoea)",
      "Persistent worsening despite prior treatment"
    ],
    vivaDomains: [
      "Syndromic localisation",
      "Aetiology & risk stratification",
      "Complication recognition",
      "Targeted first-line vs confirmatory investigations",
      "Management principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Internal Medicine professor. Cluster all complaints together (e.g., right-sided abdominal pain + dysuria + prior fever -> focus immediately on renal/urinary tract pathology such as acute pyelonephritis vs complicated UTI/obstructive uropathy, NOT generic abdominal pain!). Probe pain site/radiation, urinary symptoms, fever pattern/chills/rigors, prior UTI/antibiotic history, targeted predisposing comorbidities (diabetes, CKD, stones, catheter, pregnancy, immunosuppression), and serious complications (renal abscess, emphysematous pyelonephritis, obstruction) before considering relevant alternatives (ureteric calculus, appendicitis).",
    exampleScenarios: [
      {
        label: "Right flank pain, dysuria & prior fever",
        complaints: ["Right-sided abdominal pain", "Dysuria", "History of fever a few days ago"],
        duration: "4 days",
        associatedSymptoms: "Pain seems to sit near the right loin/flank",
        ageSex: "48-year-old female"
      },
      {
        label: "Joint pain with morning stiffness",
        complaints: ["Multiple small joint pain", "Morning stiffness"],
        duration: "8 weeks",
        associatedSymptoms: "Swelling over hands and wrists",
        ageSex: "36-year-old female"
      }
    ]
  },
  {
    id: "general_surgery",
    name: "General Surgery",
    shortName: "Surgery",
    iconKey: "scissors",
    accentHex: "#B64A42",
    tagline: "Surgical pain, obstruction, inflammation, trauma & acute abdomen",
    reasoningFocus: "Localise surgical pathology via exact pain chronology/shift, peritoneal vs colicky character, bowel/flatus passage (obstruction), vomiting sequence, swellings/hernia reducibility, GI bleed, trauma mechanism, and surgical red flags.",
    historyPhases: [
      "Pain Characterisation & Migration",
      "Bowel, Flatus & Vomiting Profile",
      "Associated Surgical / Constitutional Symptoms",
      "Past Surgeries & Risk Factors",
      "Peritonitis / Strangulation / Bleeding Screening",
      "Surgical Differential Narrowing"
    ],
    keyRiskFactors: [
      "Previous abdominal/pelvic surgeries (adhesions)",
      "Known hernias, gallstones, peptic ulcer disease, or chronic constipation",
      "NSAID, anticoagulant, or alcohol use",
      "Trauma mechanism & impact energy",
      "Family history of GI malignancy or IBD",
      "Weight loss, anorexia, or altered bowel habits (malignancy red flags)"
    ],
    complicationSignals: [
      "Complete obstipation (no flatus or stool)",
      "Bilious or faeculent vomiting",
      "Severe constant pain worsening on movement/cough (peritonism)",
      "Persistent haematemesis or melaena",
      "Incarcerated / painful non-reducible swelling (strangulation)"
    ],
    vivaDomains: [
      "Surgical anatomy & anatomical planes",
      "Differential of acute abdomen / swelling / ulcer",
      "Complications (perforation, gangrene, sepsis)",
      "Imaging choice (erect X-ray, USG, CECT)",
      "Operative vs conservative principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior General Surgeon. Follow classic surgical history principles: exact pain onset/site/migration (e.g., periumbilical -> RIF in appendicitis), nature (colicky vs constant burning), radiation, relation to meals/posture, vomiting timing & character (bilious/faeculent/coffee-ground), passage of flatus vs stool (obstipation), abdominal distension, previous surgeries/adhesions, hernia/lump history, and red flags for perforation, strangulation, or mesenteric ischaemia.",
    exampleScenarios: [
      {
        label: "Abdominal pain, vomiting & distension",
        complaints: ["Abdominal pain", "Vomiting", "Abdominal distension"],
        duration: "2 days",
        associatedSymptoms: "Has not passed stools since yesterday",
        ageSex: "56-year-old male"
      }
    ]
  },
  {
    id: "obgyn",
    name: "Obstetrics & Gynaecology",
    shortName: "OBGYN",
    iconKey: "heart-handshake",
    accentHex: "#9D3B6D",
    tagline: "Menstrual, obstetric, LMP, pregnancy possibility & reproductive history",
    reasoningFocus: "Always clarify age, menstrual cycle/LMP, possibility of pregnancy, parity/obstetric history, abnormal uterine bleeding pattern (PALM-COEIN), pelvic pain, vaginal discharge, and gynaecological malignancy/infection risk factors respectfully.",
    historyPhases: [
      "Menstrual History, LMP & Pregnancy Possibility",
      "Presenting Complaint Characterisation",
      "Obstetric & Reproductive History",
      "Associated Pelvic, Urinary & Constitutional Symptoms",
      "Risk Factors & Contraceptive History",
      "Obstetric / Gynaecological Emergency Screening"
    ],
    keyRiskFactors: [
      "Pregnancy possibility / missed period (ALWAYS exclude ectopic or pregnancy bleed)",
      "Parity, prior LSCS, miscarriages, ectopic history",
      "Hormonal contraception, IUCD, HRT, or tamoxifen",
      "PCOS, thyroid disorder, obesity, diabetes, coagulation disorder",
      "STI risk, pelvic inflammatory disease history",
      "Age >40\u201345 or postmenopausal status (endometrial malignancy risk)"
    ],
    complicationSignals: [
      "Heavy bleeding with clots, dizziness, syncope (acute blood loss)",
      "Unilateral pelvic pain + amenorrhoea + shoulder tip pain (ruptured ectopic)",
      "Postmenopausal bleeding",
      "Pregnancy with headache, visual blurring, epigastric pain, or reduced foetal movements",
      "Fever with foul-smelling discharge (septic abortion / PID / tubo-ovarian abscess)"
    ],
    vivaDomains: [
      "PALM-COEIN classification",
      "Obstetric emergencies & differential of bleeding",
      "Menstrual physiology & endocrine workup",
      "Pregnancy exclusion & safe imaging (TVS)",
      "Fertility-preserving vs definitive management"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior OBGYN consultant. ALWAYS establish menstrual status, LMP, regularity, and pregnancy possibility early in reproductive-age patients. Use PALM-COEIN reasoning for abnormal uterine bleeding (duration, clots, pads/day, intermenstrual/postcoital/postmenopausal bleeding, cyclical vs acyclic). Screen respectfully for obstetric history, contraception, thyroid/bleeding-disorder clues, anaemia symptoms, ectopic/pregnancy red flags, and endometrial malignancy risk factors.",
    exampleScenarios: [
      {
        label: "Abnormal uterine bleeding",
        complaints: ["Heavy and irregular vaginal bleeding"],
        duration: "3 months",
        associatedSymptoms: "Passing clots and feeling unusually tired",
        ageSex: "42-year-old female"
      }
    ]
  },
  {
    id: "paediatrics",
    name: "Paediatrics",
    shortName: "Paediatrics",
    iconKey: "baby",
    accentHex: "#2563EB",
    tagline: "Age-specific history, birth, milestones, immunisation, feeding & growth",
    reasoningFocus: "Frame every symptom around exact child age and developmental stage. Integrate informant reliability, feeding/urine output, perinatal/birth history, immunisation status, developmental milestones, nutrition, growth trajectory, and family/sick-contact history.",
    historyPhases: [
      "Child Age, Informant & Complaint Characterisation",
      "Feeding, Activity & Hydration Symptoms",
      "Birth & Perinatal History",
      "Immunisation & Developmental Milestones",
      "Nutrition, Contacts & Family Risk Factors",
      "Paediatric Danger-Sign Screening"
    ],
    keyRiskFactors: [
      "Prematurity, low birth weight, NICU stay, birth asphyxia",
      "Incomplete or missed immunisations",
      "Malnutrition, exclusive breastfeeding status, weaning practices",
      "Sick household contacts (TB, viral exanthem, gastroenteritis)",
      "Consanguinity or inherited family conditions",
      "Asthma/atopy/allergy history"
    ],
    complicationSignals: [
      "Inability to drink/feed or persistent vomiting everything",
      "Lethargy, inconsolable crying, floppiness, or convulsions",
      "No wet diapers / markedly reduced urine output (severe dehydration)",
      "Fast or laboured breathing, grunting, stridor, bluish lips",
      "Non-blanching petechial rash with fever"
    ],
    vivaDomains: [
      "Age-specific differential diagnoses",
      "National Immunisation Schedule & catch-up",
      "Developmental milestones (4 domains)",
      "Assessment of dehydration / respiratory distress",
      "Growth & nutritional grading principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Paediatrician. Tailor EVERY question to the child's exact age. Always clarify who gave the history, oral intake/feeding, wet diapers/urine output, activity/playfulness, birth/perinatal events, immunisation completeness, growth & milestones when relevant, sick contacts (including TB), and IMNCI/paediatric danger signs (lethargy, seizures, inability to feed, stridor, chest indrawing, non-blanching rash).",
    exampleScenarios: [
      {
        label: "Child with fever, cough & fast breathing",
        complaints: ["Fever", "Cough", "Difficulty breathing"],
        duration: "3 days",
        associatedSymptoms: "Reduced appetite and irritability",
        ageSex: "2-year-old boy"
      }
    ]
  },
  {
    id: "orthopaedics",
    name: "Orthopaedics",
    shortName: "Ortho",
    iconKey: "bone",
    accentHex: "#B45309",
    tagline: "Pain, trauma, deformity, gait, joint involvement & neurovascular clues",
    reasoningFocus: "Distinguish traumatic vs non-traumatic, mechanical vs inflammatory, monoarticular vs polyarticular pain. Probe exact joint/bone site, swelling, morning stiffness duration, deformity, locking/giving way, gait/weight-bearing, distal numbness/weakness, and constitutional/infection red flags.",
    historyPhases: [
      "Pain Site, Trauma & Pattern (Mechanical vs Inflammatory)",
      "Swelling, Stiffness, Deformity & Function",
      "Neurovascular & Spine Red-Flag History",
      "Systemic / Extra-Articular & Risk Factors",
      "Prior Injuries, Surgeries & Comorbidities",
      "Orthopaedic Differential Narrowing"
    ],
    keyRiskFactors: [
      "High-energy trauma, fall mechanism, or twisting injury",
      "Diabetes, immunosuppression, recent infection, or IV drug use (septic arthritis/osteomyelitis)",
      "Osteoporosis risk (age, menopause, chronic steroids)",
      "Autoimmune family history, psoriasis, uveitis, urethritis, IBD",
      "Chronic alcohol or steroid use (AVN risk)",
      "Open wound / puncture / prosthesis"
    ],
    complicationSignals: [
      "Severe pain out of proportion or increasing tightness (compartment syndrome)",
      "Distal numbness, tingling, or foot/wrist drop (neurological compromise)",
      "Saddle anaesthesia, bowel/bladder incontinence (cauda equina syndrome)",
      "Hot, swollen, feverish joint unable to bear weight (septic arthritis)",
      "Bony night pain / unexplained weight loss (malignancy / TB spine)"
    ],
    vivaDomains: [
      "Inflammatory vs mechanical joint pain",
      "Fracture healing, classification & complications",
      "Spine red flags & cauda equina",
      "Septic arthritis vs crystal vs autoimmune arthritis",
      "Initial radiographs & targeted lab panel"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Orthopaedic surgeon. Separate mechanical vs inflammatory pain right away (early morning stiffness >30\u201360 min, improvement with activity vs rest, symmetry, joint count). Screen for exact trauma mechanism, deformity, weight-bearing/gait limitation, locking/instability, extra-articular clues (psoriasis, uveitis, oral ulcers, rash, fever), neurovascular symptoms, and emergencies (septic arthritis, cauda equina, compartment syndrome, open fracture).",
    exampleScenarios: [
      {
        label: "Symmetric joint pain & morning stiffness",
        complaints: ["Multiple joint pain", "Morning stiffness"],
        duration: "10 weeks",
        associatedSymptoms: "Both wrists and finger knuckles feel puffy in the morning",
        ageSex: "38-year-old female"
      }
    ]
  },
  {
    id: "ent",
    name: "ENT (Otorhinolaryngology)",
    shortName: "ENT",
    iconKey: "ear",
    accentHex: "#0284C7",
    tagline: "Ear, nose, throat, hearing, vertigo, voice & swallowing pathways",
    reasoningFocus: "Route cleanly into Otology, Rhinology, or Laryngology/Pharyngology. Probe laterality, discharge quality (mucoid/purulent/foul/blood-stained), hearing loss onset/pattern, tinnitus/vertigo, facial weakness, nasal block/epistaxis, voice change, dysphagia/odynophagia, and intracranial/airway red flags.",
    historyPhases: [
      "Anatomical Sub-Domain & Laterality",
      "Symptom Characterisation (Pain, Discharge, Hearing/Voice)",
      "Associated Cranial Nerve & Vestibular Symptoms",
      "ENT Risk Factors & Exposures",
      "Intracranial / Airway Complication Screening",
      "Focused ENT Differential Narrowing"
    ],
    keyRiskFactors: [
      "Recent URI, allergic rhinitis, or swimming/water exposure",
      "Cotton-bud cleaning or ear trauma",
      "Chronic smoking, alcohol, betel nut (head & neck cancer risk)",
      "Diabetes / immunosuppression (malignant otitis externa, mucormycosis)",
      "Noise exposure or ototoxic drugs (aminoglycosides, loop diuretics, cisplatin)",
      "GERD / voice overuse (hoarseness)"
    ],
    complicationSignals: [
      "Retroauricular swelling, persistent fever, severe headache, vomiting, drowsiness (mastoiditis / intracranial abscess / meningitis)",
      "Facial nerve weakness / facial asymmetry",
      "True spinning vertigo with ear discharge (labyrinthitis / cholesteatoma fistula)",
      "Stridor, drooling, muffled voice, inability to swallow (airway compromise)",
      "Unilateral persistent hoarseness >3 weeks or unilateral neck mass"
    ],
    vivaDomains: [
      "Middle ear / mastoid / cranial nerve anatomy",
      "Safe vs unsafe CSOM (cholesteatoma) & ASOM vs otitis externa",
      "Conductive vs sensorineural hearing loss clues",
      "Complications of otitis media & sinusitis",
      "Audiometry / HRCT temporal bone / endoscopy indications"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior ENT surgeon. Follow strict ENT-specific history principles \u2014 NEVER drift into general internal medicine checklists. For ear complaints (e.g., ear pain + reduced hearing): immediately establish laterality, onset, ear discharge (scanty foul-smelling vs profuse mucoid vs bloody), itching/swimming/trauma (otitis externa), URI preceding pain (ASOM), prior ear infections/perforation (CSOM), tinnitus, vertigo, facial asymmetry, and mastoid/intracranial red flags (headache, post-auricular swelling, vomiting, altered sensorium, diabetes -> malignant otitis externa).",
    exampleScenarios: [
      {
        label: "Ear pain with reduced hearing",
        complaints: ["Right ear pain", "Reduced hearing in the right ear"],
        duration: "5 days",
        associatedSymptoms: "Started after a cold; feels blocked inside",
        ageSex: "22-year-old male"
      }
    ]
  },
  {
    id: "ophthalmology",
    name: "Ophthalmology",
    shortName: "Ophthalmology",
    iconKey: "eye",
    accentHex: "#4F46E5",
    tagline: "Visual loss, laterality, pain, redness, photophobia, diplopia & trauma",
    reasoningFocus: "Classify eye presentations by the golden ophthalmology triad: Painful vs Painless, Red vs White, Acute vs Gradual, Unilateral vs Bilateral. Clarify visual acuity change, photophobia, discharge, coloured haloes, floaters/flashes, trauma/foreign body, contact lens wear, and systemic associations.",
    historyPhases: [
      "Laterality, Pain & Visual Change Classification",
      "Redness, Photophobia, Discharge & Haloes",
      "Ocular Trauma, Contact Lens & Eye History",
      "Systemic / Autoimmune / Vascular Risk Factors",
      "Sight-Threatening Red-Flag Screening",
      "Focused Ophthalmic Differential Narrowing"
    ],
    keyRiskFactors: [
      "Contact lens wear / overnight wear / tap-water exposure (microbial keratitis)",
      "Organic/vegetative trauma, metallic chip, or chemical splash",
      "Diabetes, hypertension, hyperlipidaemia (retinal vascular/neuropathy)",
      "HLA-B27 / arthritis / low back pain / Crohn's / TB / sarcoidosis (anterior uveitis)",
      "Topical steroid eye drop use (glaucoma, herpes, fungal ulcer)",
      "Shallow anterior chamber / hypermetropia / family history of glaucoma"
    ],
    complicationSignals: [
      "Severe deep eye pain + headache + nausea/vomiting + coloured haloes (acute angle-closure glaucoma)",
      "Chemical splash or penetrating globe trauma",
      "Sudden painless curtain/shadow or flashes/floaters (retinal detachment)",
      "Sudden monocular loss of vision (CRAO / optic neuritis / GCA)",
      "Proptosis, pain on eye movement, diplopia (orbital cellulitis)"
    ],
    vivaDomains: [
      "Red eye differential (conjunctivitis vs keratitis vs uveitis vs AACG)",
      "Aqueous outflow & optic nerve anatomy",
      "Slit-lamp, tonometry & fluorescein principles",
      "Sight-threatening emergencies",
      "Systemic associations of uveitis & retinal disease"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Ophthalmologist. Immediately classify laterality, visual change (blurred vs sudden drop vs haloes), pain quality (foreign-body gritty vs deep throbbing boring), photophobia, discharge (watery/mucopurulent/sticky), trauma/foreign-body/chemical exposure, contact lens wear, prior steroid drop use, and systemic links (joint pain/back stiffness for uveitis, diabetes/HTN, jaw claudication in elderly). Explicitly screen for acute angle-closure glaucoma, microbial keratitis, and orbital cellulitis.",
    exampleScenarios: [
      {
        label: "Red eye with pain & photophobia",
        complaints: ["Painful red left eye", "Photophobia"],
        duration: "2 days",
        associatedSymptoms: "Mild blurring of vision and watering, no thick pus",
        ageSex: "31-year-old male"
      }
    ]
  },
  {
    id: "dermatology",
    name: "Dermatology",
    shortName: "Dermatology",
    iconKey: "layers",
    accentHex: "#0D9488",
    tagline: "Onset, evolution, distribution, morphology, drug exposure & systemic signs",
    reasoningFocus: "Characterise primary lesion appearance, exact anatomical evolution/spread, pruritus/pain/burning, mucosal or nail/hair involvement, new drug exposures (timeline in days\u2013weeks!), allergies, sick contacts, travel/sun exposure, and systemic cutaneous emergency signs.",
    historyPhases: [
      "Lesion Onset, Distribution & Evolution",
      "Morphology, Pruritus & Mucosal Involvement",
      "Systemic & Prodromal Symptoms",
      "Drug, Allergy & Contact Exposure Timeline",
      "Personal / Family Atopy & Risk Factors",
      "Severe Cutaneous Emergency Screening"
    ],
    keyRiskFactors: [
      "New medications in past 1\u20138 weeks (antibiotics, anticonvulsants, NSAIDs, allopurinol, herbal)",
      "Personal/family atopy, eczema, asthma, or autoimmune disease",
      "HIV / immunosuppression / diabetes",
      "Recent viral prodrome, tick/insect bite, or sick household contacts",
      "Occupational chemicals, cosmetics, sun exposure, or damp footwear",
      "Prior similar episodes or self-treatment (topical steroids modifying rash)"
    ],
    complicationSignals: [
      "Oral, ocular, or genital mucosal erosions / painful skin sloughing (SJS / TEN)",
      "Facial oedema + fever + widespread rash after new drug (DRESS)",
      "Non-blanching petechiae/purpura with fever or headache (meningococcaemia / vasculitis)",
      "Rapidly spreading fiery tenderness out of proportion (necrotising fasciitis / cellulitis)",
      "Throat tightness, wheeze, or lip swelling (anaphylaxis)"
    ],
    vivaDomains: [
      "Primary vs secondary skin lesion terminology",
      "Fever with rash timeline & differential (viral, drug, meningococcal, vasculitis, SJS/TEN)",
      "SCARs (SJS/TEN, DRESS, AGEP)",
      "KOH / Tzanck / biopsy / patch test indications",
      "Supportive care & isolation/notification principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Dermatologist. Probe exact lesion onset, site of first appearance, spread/evolution, colour/raised/blistering/crusting/bleeding/blanching description, itching vs pain/skin tenderness, mucosal involvement (eyes, mouth, genitals), new drug timeline (critical for SJS/TEN/DRESS!), recent infections, contacts, and systemic fever/arthralgia. Screen immediately for life-threatening SCARs, meningococcaemia, and necrotising infection.",
    exampleScenarios: [
      {
        label: "Skin lesions with fever & systemic symptoms",
        complaints: ["Widespread red skin rash", "Fever", "Body ache"],
        duration: "3 days",
        associatedSymptoms: "Started 10 days after beginning a new medication",
        ageSex: "27-year-old female"
      }
    ]
  },
  {
    id: "psychiatry",
    name: "Psychiatry",
    shortName: "Psychiatry",
    iconKey: "brain",
    accentHex: "#7C3AED",
    tagline: "Psychological symptoms, chronology, mood, thought, perception, substance & risk",
    reasoningFocus: "Take an empathetic, non-judgmental longitudinal psychiatric history: presenting psychological change, onset/precipitants, chronology, biological symptoms (sleep, appetite, energy), mood/anxiety/psychotic phenomena (delusions, hallucinations), cognition, substance use, functional impairment, family/past episodes, and safety/risk assessment.",
    historyPhases: [
      "Presenting Change, Informant & Precipitants",
      "Mood, Anxiety & Biological Symptoms",
      "Thought, Perception & Cognitive Screening",
      "Substance Use & Medical/Drug Triggers",
      "Functional Impact, Past & Family History",
      "Empathetic Safety & Risk Assessment"
    ],
    keyRiskFactors: [
      "Prior depressive, manic, psychotic, or self-harm episodes",
      "Recent bereavement, trauma, severe psychosocial stressor, or postpartum period",
      "Alcohol, cannabis, stimulants, opioids, or sedative withdrawal/intoxication",
      "Steroids, thyroid disorder, neurological illness, or sudden medication stoppage",
      "Family history of bipolar disorder, schizophrenia, depression, or suicide",
      "Social isolation or lack of support system"
    ],
    complicationSignals: [
      "Active suicidal thoughts, intent, plan, or access to lethal means",
      "Thoughts of harming others or command hallucinations",
      "Severe catatonia, refusal to eat/drink, or acute agitation",
      "Acute confusion / fluctuating consciousness (rule out delirium / medical emergency)",
      "Severe alcohol/sedative withdrawal clues (tremor, sweating, hallucinations, seizures)"
    ],
    vivaDomains: [
      "MSE domains & descriptive psychopathology",
      "Depression vs bipolar vs grief vs medical mimic",
      "Delirium vs dementia vs primary psychosis",
      "Safety assessment & urgent referral thresholds",
      "Biopsychosocial formulation principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Psychiatrist and compassionate teacher. NEVER assign arbitrary automated suicide risk scores, NEVER stigmatise, and keep phrasing neutral and clinical. Clarify onset, duration, precipitants, informant collateral, sleep/appetite/energy, anhedonia, elevated mood/decreased need for sleep (always screen past mania before diagnosing depression!), psychotic symptoms, functional impairment, substance use/withdrawal, organic/medication mimics, and direct gentle safety screening (thoughts of self-harm/harming others).",
    exampleScenarios: [
      {
        label: "Low mood, poor sleep & withdrawal",
        complaints: ["Persistent low mood", "Poor sleep", "Loss of interest in daily activities"],
        duration: "6 weeks",
        associatedSymptoms: "Early morning awakening and missing college classes",
        ageSex: "21-year-old female"
      }
    ]
  },
  {
    id: "respiratory_medicine",
    name: "Respiratory Medicine",
    shortName: "Pulmonology",
    iconKey: "wind",
    accentHex: "#0E7490",
    tagline: "Cough, sputum, haemoptysis, dyspnoea, wheeze, TB & occupational exposures",
    reasoningFocus: "Differentiate acute infectious vs obstructive vs interstitial vs pleural vs thromboembolic/malignant respiratory syndromes via onset, cough/sputum character, haemoptysis, orthopnoea/PND, chest pain (pleuritic), wheeze/diurnal variation, TB contacts/constitutional signs, smoking pack-years, and exposures.",
    historyPhases: [
      "Cough, Sputum & Dyspnoea Characterisation",
      "Chest Pain, Wheeze & Systemic/TB Symptoms",
      "Smoking, Occupational & Environmental Exposures",
      "Past Respiratory, Cardiac & Comorbidity Risk Factors",
      "Hypoxia / PE / Severe Pneumonia Red Flags",
      "Pulmonary Differential Narrowing"
    ],
    keyRiskFactors: [
      "Smoking history (pack-years) / biomass fuel / secondhand smoke",
      "TB contact, prior ATT, night sweats, weight loss, HIV/diabetes",
      "Asthma/atopy history, seasonal or diurnal variability",
      "Occupational dust/asbestos/silica/birds/fungi",
      "Recent immobilisation, surgery, malignancy, DVT/PE risk",
      "ACE inhibitors, beta-blockers, amiodarone, methotrexate"
    ],
    complicationSignals: [
      "Inability to speak in full sentences / severe resting breathlessness",
      "Confusion, drowsiness, bluish discolouration (hypoxic/hypercapnic failure)",
      "Massive haemoptysis",
      "Sudden sharp unilateral chest pain + acute breathlessness (pneumothorax / PE)",
      "High-grade fever with shaking chills & pleuritic pain (complicated pneumonia/empyema)"
    ],
    vivaDomains: [
      "Pneumonia vs TB vs COPD/asthma vs ILD vs PE differentiation",
      "mMRC dyspnoea scale & haemoptysis causes",
      "CURB-65 / clinical severity context (mention lab/vital criteria conceptually without asking values)",
      "Chest X-ray, sputum AFB/GeneXpert & spirometry indications",
      "Infection-control & management principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Pulmonologist. Characterise fever, cough (dry vs productive, sputum colour/volume/foul smell/blood), dyspnoea (onset, progression, exertional vs rest, orthopnoea/PND to distinguish cardiac!), wheeze/nocturnal waking, pleuritic pain, constitutional TB symptoms (evening rise, night sweats, weight loss, contact, prior ATT), smoking pack-years, biomass/occupational exposure, and DVT/PE risk factors. Screen immediately for severe respiratory distress, massive haemoptysis, pneumothorax, and sepsis.",
    exampleScenarios: [
      {
        label: "Fever with cough & progressive breathlessness",
        complaints: ["Fever", "Productive cough", "Progressive breathlessness"],
        duration: "5 days",
        associatedSymptoms: "Yellowish sputum and sharp right chest pain on deep breathing",
        ageSex: "62-year-old male"
      }
    ]
  },
  {
    id: "cardiology",
    name: "Cardiology",
    shortName: "Cardiology",
    iconKey: "heart-pulse",
    accentHex: "#DC2626",
    tagline: "Chest pain, dyspnoea, palpitations, syncope, oedema & cardiovascular risk",
    reasoningFocus: "Apply strict ischaemic vs non-ischaemic chest pain analysis (OPQRST/character, radiation, diaphoresis, exertion/rest relief), heart failure symptoms (orthopnoea, PND, pedal oedema), arrhythmias (palpitations, syncope), full ASCVD risk factors, and life-threatening mimics (aortic dissection, PE, tamponade).",
    historyPhases: [
      "Chest Pain / Primary Symptom Characterisation",
      "Associated Autonomic & Heart Failure Symptoms",
      "Cardiovascular Risk Factors & Family History",
      "Mimics & Non-Cardiac Differential Screening",
      "Emergent ACS / Dissection / Arrhythmia Red Flags",
      "Cardiac Clinical Impression"
    ],
    keyRiskFactors: [
      "Hypertension, diabetes, dyslipidaemia",
      "Smoking / tobacco chewing / sedentary lifestyle",
      "Family history of premature CAD or sudden cardiac death (<55M / <65F)",
      "Prior MI, angioplasty/stent, CABG, stroke, or PAD",
      "Chronic kidney disease, rheumatic fever history, cocaine/stimulant use",
      "Recent immobilisation / malignancy / unilateral leg swelling (PE)"
    ],
    complicationSignals: [
      "Central crushing chest pain at rest >20 min with diaphoresis/arm/jaw radiation (ACS \u2014 emergency!)",
      "Sudden tearing chest pain radiating to interscapular back (aortic dissection)",
      "Syncope, presyncope, severe sudden breathlessness, or cold clammy extremities (cardiogenic shock/arrhythmia)",
      "Acute orthopnoea / pink frothy sputum (acute pulmonary oedema)"
    ],
    vivaDomains: [
      "Typical vs atypical angina & ACS spectrum",
      "Acute chest pain life-threatening triad (ACS, PE, dissection)",
      "NYHA grading & heart failure symptom pathophysiology",
      "ECG, serial troponin & echo rationale",
      "Urgent escalation & initial stabilisation principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Cardiologist. For chest pain with sweating and left arm radiation, IMMEDIATELY prioritise Acute Coronary Syndrome (ACS) and urgent in-person emergency evaluation while briefly screening fatal mimics (aortic dissection tearing back pain, PE pleuritic pain + immobility, pericarditis positional pain, oesophageal spasm/rupture). Probe onset/exertion/rest duration, radiation, diaphoresis, nausea, dyspnoea/orthopnoea/PND/oedema, syncope, full ASCVD risk profile, and prior cardiac history \u2014 NEVER ask for BP/PR/ECG/troponin values to continue!",
    exampleScenarios: [
      {
        label: "Chest pain, sweating & left arm radiation",
        complaints: ["Central chest pain", "Profuse sweating", "Radiation to left arm"],
        duration: "2 hours",
        associatedSymptoms: "Feels like heavy pressure; mild nausea",
        ageSex: "58-year-old male"
      }
    ]
  },
  {
    id: "neurology",
    name: "Neurology",
    shortName: "Neurology",
    iconKey: "activity",
    accentHex: "#6366F1",
    tagline: "Localisation, headache, weakness, seizures, sensory/cranial clues & tempo",
    reasoningFocus: "Always answer two golden Neurology questions: WHERE is the lesion (anatomical localisation) and WHAT is the process (temporal profile: sudden vascular vs acute infectious vs subacute inflammatory/neoplastic vs chronic degenerative)? Clarify exact headache red flags (SNOOP10), focal deficits, seizures, sensorium, and meningism.",
    historyPhases: [
      "Temporal Profile & Symptom Onset",
      "Localising Neurological & Associated Symptoms",
      "Meningism / Raised ICP / Stroke Screening",
      "Past Neuro, Vascular, Immune & Drug Risk Factors",
      "Seizure / Trauma / Infectious Exposure History",
      "Anatomical & Syndromic Impression"
    ],
    keyRiskFactors: [
      "Hypertension, diabetes, AF/heart disease, smoking (stroke risk)",
      "Immunosuppression / HIV / TB exposure / recent ENT/dental infection (CNS infection)",
      "Prior migraine history or family history of headache/aneurysm",
      "Head trauma, anticoagulants, malignancy",
      "Pregnancy / postpartum / OCPs (cerebral venous sinus thrombosis)",
      "Alcohol / toxins / missed anti-seizure meds"
    ],
    complicationSignals: [
      "Sudden thunderclap maximum-in-seconds headache (SAH)",
      "Focal weakness, facial droop, slurred speech, visual field loss (acute stroke \u2014 FAST!)",
      "Fever + neck stiffness + photophobia + altered sensorium (meningitis/encephalitis)",
      "Early-morning worsening headache with projectile vomiting / vision blurring / papilloedema symptoms (raised ICP)",
      "Status epilepticus / prolonged post-ictal unresponsiveness"
    ],
    vivaDomains: [
      "Anatomical localisation (UMN vs LMN, cortical vs brainstem vs cord)",
      "SNOOP10 headache red flags",
      "Temporal onset curve (vascular/infectious/neoplastic/degenerative)",
      "Neuroimaging choice (NCCT vs MRI + MRV/CTA) & LP safety",
      "Acute stroke & meningitis emergency principles"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Neurologist. Anchor every question around (1) exact temporal onset (thunderclap seconds -> SAH; minutes -> vascular/migraine; hours\u2013days -> meningitis/encephalitis/CVST; weeks\u2013months -> SOL/raised ICP) and (2) anatomical localisation (unilateral vs bilateral, face/arm/leg/speech/vision/balance/sphincter/cranial nerves). Screen SNOOP10 red flags aggressively (fever, neck stiffness, focal deficits, altered sensorium, projectile vomiting, worse lying flat/coughing, age >50, pregnancy/OCP, immunosuppression).",
    exampleScenarios: [
      {
        label: "Headache, vomiting & neurological symptoms",
        complaints: ["Severe headache", "Vomiting", "Right-sided weakness and slurred speech"],
        duration: "3 days",
        associatedSymptoms: "Headache is worse in the morning and with coughing",
        ageSex: "44-year-old female"
      }
    ]
  },
  {
    id: "urology",
    name: "Urology",
    shortName: "Urology",
    iconKey: "droplets",
    accentHex: "#0369A1",
    tagline: "LUTS, haematuria, flank/colic pain, stones, retention & prostatic clues",
    reasoningFocus: "Separate storage vs voiding LUTS, painful vs painless gross haematuria (malignancy until excluded!), renal/ureteric colic pattern, acute vs chronic retention, stone/infection history, catheter/instrumentation, and obstructive uropathy red flags.",
    historyPhases: [
      "Primary Urinary / Pain Symptom Analysis",
      "Storage vs Voiding LUTS & Urine Character",
      "Previous Stones, UTIs & Instrumentation",
      "Predisposing Comorbidities & Malignancy Risks",
      "Obstruction / Sepsis / Retention Screening",
      "Urological Differential Narrowing"
    ],
    keyRiskFactors: [
      "Smoking / occupational dye/rubber/chemical exposure (bladder/renal carcinoma)",
      "Prior nephrolithiasis, dehydration, gout, hyperparathyroidism",
      "Diabetes, CKD, neurogenic bladder, solitary kidney",
      "Recent catheterisation, cystoscopy, or prostate surgery",
      "Anticholinergics, antihistamines, opioids (retention triggers)",
      "Family history of stones or prostate/renal cancer"
    ],
    complicationSignals: [
      "Infected obstructed kidney (flank pain + fever/chills + oliguria \u2014 urological emergency!)",
      "Acute painful urinary retention (inability to pass urine)",
      "Painless visible haematuria with clots (clot retention / malignancy)",
      "Anuria or markedly reduced urine output (post-renal AKI)",
      "Severe sudden unilateral scrotal pain (testicular torsion!)"
    ],
    vivaDomains: [
      "Storage vs voiding LUTS pathophysiology",
      "Painful vs painless haematuria differential",
      "Ureteric stone radiation & constriction sites",
      "Infected hydronephrosis emergency decompression",
      "USG KUB, NCCT KUB & CT urography indications"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Urologist. Systematically separate irritative/storage LUTS (frequency, urgency, nocturia, dysuria) from obstructive/voiding LUTS (hesitancy, poor stream, straining, intermittency, post-void dribble, incomplete emptying). For flank pain, distinguish colicky radiating groin pain (ureteric calculus) from constant loin ache + fever/rigors (pyelonephritis/obstructive pyonephrosis). Always screen painless haematuria for smoking/malignancy, acute retention, prior stones/catheters, diabetes, and solitary kidney.",
    exampleScenarios: [
      {
        label: "Loin-to-groin pain with blood in urine",
        complaints: ["Severe left loin-to-groin colicky pain", "Blood in urine"],
        duration: "12 hours",
        associatedSymptoms: "Restless with pain, mild nausea, no fever yet",
        ageSex: "34-year-old male"
      }
    ]
  },
  {
    id: "emergency_medicine",
    name: "Emergency Medicine (Casualty)",
    shortName: "Emergency / ER",
    iconKey: "siren",
    accentHex: "#B91C1C",
    tagline: "Triage, acute collapse, trauma, poisoning, anaphylaxis & life-threats",
    reasoningFocus: "Think rapidly in ABCDE / immediate life-threat priority using history alone: triage impression, onset-to-peak tempo, trauma/poisoning/allergy context, subjective airway/breathing/consciousness clues, SAMPLE history (allergies, meds, past illness, last meal, events), and critical red flags.",
    historyPhases: [
      "Triage Urgency & Subjective Airway/Alertness",
      "Onset-to-Peak Tempo & Event Mechanism",
      "Life-Threatening Syndrome Differentiation",
      "SAMPLE History (Allergies, Meds, Last Meal)",
      "Time-Critical Complications & Red Flags",
      "Acute Disposition & Diagnostic Impression"
    ],
    keyRiskFactors: [
      "Anticoagulants / antiplatelets (bleeding risk in trauma or headache)",
      "Known severe drug/food/insect allergies (anaphylaxis)",
      "Diabetes, cardiac disease, epilepsy, asthma/COPD, immunosuppression",
      "Toxic ingestion, snake/scorpion bite, occupational chemical exposure",
      "Pregnancy possibility in acute collapse or abdominal pain",
      "Recent surgery, immobilisation, or hospital discharge"
    ],
    complicationSignals: [
      "Stridor, tongue/lip swelling, hoarseness, throat tightness (impending airway obstruction)",
      "Struggling to speak in sentences or severe acute breathlessness",
      "Sudden collapse, confusion, drowsiness, or active convulsions",
      "Crushing chest pain with sweating or sudden tearing back pain",
      "Severe active bleeding, head trauma on blood thinners, or suspected poisoning"
    ],
    vivaDomains: [
      "Triage prioritisation (Red / Yellow / Green)",
      "ABCDE primary survey & SAMPLE history",
      "Acute shock, sepsis, anaphylaxis & toxidrome recognition",
      "Time-critical stroke / ACS / trauma Golden Hour clues",
      "Stabilisation principles & targeted emergency investigations"
    ],
    forbiddenRoutinePrompts: SHARED_FORBIDDEN_ROUTINE_PROMPTS,
    systemDirective: "Think as a senior Emergency Medicine attending managing Casualty / Triage. Prioritise immediate life threats FIRST (airway compromise, anaphylaxis, ACS, stroke/SAH, tension pneumothorax, septic shock, haemorrhage, ruptured ectopic, acute poisoning/toxidromes, severe trauma). Ask crisp, high-yield history questions using SAMPLE/event mechanism principles \u2014 NEVER ask for routine BP, PR, RR, SpO2, GCS numbers, or lab/imaging report values to continue!",
    exampleScenarios: [
      {
        label: "Sudden lip swelling, wheeze & hives",
        complaints: ["Sudden swelling of lips and tongue", "Difficulty breathing", "Hives"],
        duration: "20 minutes",
        associatedSymptoms: "Started shortly after taking a new painkiller tablet",
        ageSex: "29-year-old female"
      },
      {
        label: "Road traffic accident with chest & leg pain",
        complaints: ["Pain over chest and right thigh after bike fall", "Dizziness"],
        duration: "45 minutes",
        associatedSymptoms: "Brief loss of consciousness reported by bystander",
        ageSex: "26-year-old male"
      }
    ]
  }
];
var CLINICAL_DEPARTMENT_MAP = Object.fromEntries(CLINICAL_DEPARTMENTS.map((d) => [d.id, d]));
function getClinicalDepartment(id) {
  return CLINICAL_DEPARTMENT_MAP[id] ?? CLINICAL_DEPARTMENTS[0];
}
var ClinicalIntakeSchema = z.object({
  departmentId: z.enum(CLINICAL_DEPARTMENT_IDS),
  postingUnit: z.string().trim().max(120).optional(),
  complaints: z.array(z.string().trim().min(1).max(160)).min(1).max(10),
  duration: z.string().trim().max(120).optional(),
  associatedSymptoms: z.string().trim().max(500).optional(),
  ageSex: z.string().trim().max(80).optional(),
  additionalInfo: z.string().trim().max(1e3).optional(),
  specializedDetails: z.record(z.string().max(120), z.string().max(600)).optional()
});
var ClinicalTurnSchema = z.object({
  id: z.string().min(1).max(80),
  phase: z.string().min(1).max(120),
  question: z.string().min(1).max(600),
  clinicalPurpose: z.string().max(400).optional(),
  selectedOptions: z.array(z.string().max(200)).max(12),
  freeTextAnswer: z.string().max(600).optional(),
  combinedAnswer: z.string().min(1).max(1e3)
});
var WorkingDifferentialSchema = z.object({
  name: z.string().min(1).max(200),
  status: z.enum(["leading", "considering", "deprioritised", "ruled_out_on_history"]),
  reasoning: z.string().min(1).max(600)
});
var RedFlagAlertSchema = z.object({
  active: z.boolean(),
  urgency: z.enum(["none", "urgent", "emergency"]),
  message: z.string().max(600)
});
var ClinicalStateSchema = z.object({
  leadingImpression: z.string().min(1).max(400),
  workingDifferentials: z.array(WorkingDifferentialSchema).min(1).max(6),
  elicitedRiskFactors: z.array(z.string().max(300)).max(15),
  complicationsToScreen: z.array(z.string().max(300)).max(12),
  remainingCriticalGaps: z.array(z.string().max(320)).max(10),
  redFlagAlert: RedFlagAlertSchema.nullable(),
  confidencePct: z.number().int().min(0).max(95),
  sufficientForReport: z.boolean(),
  phaseProgress: z.number().int().min(0).max(100)
});
var NextQuestionPayloadSchema = z.object({
  id: z.string().min(1).max(100),
  phase: z.string().min(1).max(160),
  text: z.string().min(1).max(800),
  clinicalPurpose: z.string().min(1).max(700),
  optionType: z.enum(["single", "multi"]),
  options: z.array(z.string().min(1).max(220)).min(2).max(10),
  allowFreeText: z.boolean(),
  rationale: z.string().min(1).max(800),
  targetDifferentials: z.array(z.string().max(180)).max(6)
});
var ClinicalNextQuestionRequestSchema = z.object({
  intake: ClinicalIntakeSchema,
  turns: z.array(ClinicalTurnSchema).max(28),
  newSymptomsAdded: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  forceContinue: z.boolean().optional()
});
var ClinicalNextQuestionResponseSchema = z.object({
  status: z.enum(["ask", "ready_for_report"]),
  question: NextQuestionPayloadSchema.nullable(),
  clinicalState: ClinicalStateSchema,
  stopReason: z.string().max(500).nullable()
});
var InvestigationItemSchema = z.object({
  name: z.string().min(1).max(240),
  whyIndicated: z.string().min(1).max(700),
  identifiesOrExcludes: z.string().min(1).max(700)
});
var VivaQuestionItemSchema = z.object({
  id: z.string().min(1).max(60),
  category: z.enum([
    "Diagnosis",
    "Differentials",
    "Anatomy",
    "Pathophysiology",
    "Aetiology & Risk Factors",
    "Complications",
    "Diagnostic Criteria",
    "Investigations",
    "Management Principles",
    "Examiner Follow-Up"
  ]),
  question: z.string().min(1).max(600),
  answer: z.string().min(1).max(2200),
  examinerTip: z.string().max(600).optional()
});
var DifferentialMatrixItemSchema = z.object({
  diagnosis: z.string().min(1).max(220),
  likelihood: z.enum(["high", "moderate", "low"]),
  supportingClues: z.array(z.string().max(300)).max(8),
  againstClues: z.array(z.string().max(300)).max(8),
  keyNextDifferentiator: z.string().min(1).max(400)
});
var DiagnosticCriteriaCheckSchema = z.object({
  frameworkName: z.string().min(1).max(160),
  historyCriteriaMet: z.array(z.string().max(300)).max(10),
  pendingExamOrLabCriteria: z.array(z.string().max(300)).max(10)
});
var ManagementPrinciplesSchema = z.object({
  initialPriorities: z.array(z.string().max(400)).max(8),
  counsellingPoints: z.array(z.string().max(400)).max(8),
  redFlagReturnPrecautions: z.array(z.string().max(400)).max(8)
});
var SummaryParagraphsSchema = z.object({
  wardPresentation: z.string().min(1).max(4e3),
  opdCrisp: z.string().min(1).max(2500),
  isbarHandover: z.string().min(1).max(3500),
  dischargeReferral: z.string().min(1).max(4e3),
  patientFriendly: z.string().min(1).max(3500)
});
var ClinicalReportResponseSchema = z.object({
  singleLineDiagnosis: z.string().min(1).max(600),
  diagnosisBasisLabel: z.literal("Provisional \u2014 History-Based Clinical Impression"),
  icd11Hint: z.string().max(180).optional(),
  triageDisposition: z.enum(["routine_opd", "same_day_urgent", "emergency_casualty"]).optional(),
  triageRationale: z.string().max(500).optional(),
  urgentSafetyBanner: RedFlagAlertSchema.nullable(),
  hopi: z.string().min(1).max(8e3),
  caseSummary: z.string().min(1).max(4e3),
  summaryParagraphs: SummaryParagraphsSchema.optional(),
  differentialMatrix: z.array(DifferentialMatrixItemSchema).max(6).optional(),
  diagnosticCriteriaCheck: DiagnosticCriteriaCheckSchema.optional(),
  managementPrinciples: ManagementPrinciplesSchema.optional(),
  clinicalReasoning: z.object({
    whyMostProbable: z.string().min(1).max(2200),
    supportingFindings: z.array(z.string().max(400)).max(16),
    alternativesConsidered: z.array(
      z.object({
        diagnosis: z.string().min(1).max(220),
        whyConsidered: z.string().min(1).max(500),
        whyLessLikely: z.string().min(1).max(500)
      })
    ).max(8),
    riskFactorsIdentified: z.array(z.string().max(350)).max(15),
    complicationsToConsider: z.array(z.string().max(400)).max(12),
    unelicitedImportantHistory: z.array(z.string().max(350)).max(12),
    confirmationNote: z.string().min(1).max(700)
  }),
  investigations: z.object({
    essentialInitial: z.array(InvestigationItemSchema).min(1).max(10),
    conditionalAdvanced: z.array(InvestigationItemSchema).max(10)
  }),
  vivaQuestions: z.array(VivaQuestionItemSchema).min(6).max(18)
});
var ClinicalGenerateReportRequestSchema = z.object({
  intake: ClinicalIntakeSchema,
  turns: z.array(ClinicalTurnSchema).max(28),
  newSymptomsAdded: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  clinicalState: ClinicalStateSchema.nullable().optional()
});
function sanitizeDeIdentifiedInput(raw) {
  return raw.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, "[email-removed]").replace(/\b(?:\+91[-\s]?)?[6-9]\d{9}\b/g, "[phone-removed]").replace(/\b(?:UHID|IPD?|OPD?|MRN|ABHA)[\s:#-]*[A-Z0-9-]{4,}\b/gi, "[id-removed]").trim();
}
var EMERGENCY_PATTERNS = [
  {
    re: /\b(chest pain|chest pressure|retrosternal).*(sweat|diaphores|left arm|jaw|syncope|collapse)|\b(sweat|diaphores).*(chest pain|left arm)/i,
    message: "Acute cardiac warning signs present (chest pain with autonomic/radiation features). Urgent in-person emergency assessment and ECG evaluation are required \u2014 never rely on history alone."
  },
  {
    re: /\b(thunderclap|worst headache of life|sudden severe headache|neck stiffness.*fever|fever.*neck stiffness|focal weakness|slurred speech|facial droop)\b/i,
    message: "Acute neurological warning signs detected (possible stroke, SAH, or CNS infection). Arrange immediate in-person emergency evaluation."
  },
  {
    re: /\b(suicid|kill myself|end my life|self[- ]harm|harm others|command hallucinat)\b/i,
    message: "Immediate safety concern noted. Please seek urgent in-person psychiatric/emergency evaluation or crisis support immediately \u2014 do not leave the person alone if risk is active."
  },
  {
    re: /\b(mucosal erosions?|skin slough\w*|blister.*mouth|eyes.*ulcer.*rash|anaphylaxis|throat tight|stridor|drooling|massive haemoptysis|cannot speak in sentences|no urine at all|anuria)\b/i,
    message: "Life-threatening airway, cutaneous, respiratory, or renal emergency symptoms detected. Prioritise immediate in-person emergency care."
  },
  {
    re: /\b(missed period|amenorrhoea|pregnant).*(unilateral|severe).*(pelvic|abdominal|shoulder tip)|shoulder tip pain.*bleeding\b/i,
    message: "Potential acute obstetric/gynaecological emergency (e.g., ectopic pregnancy). Seek urgent in-person emergency assessment."
  }
];
function detectDeterministicRedFlags(intake, turns, newSymptomsAdded) {
  const specializedEntries = Object.entries(intake.specializedDetails ?? {}).map(([k, v]) => `${k}: ${v}`).join(" ");
  const combinedText = [
    ...intake.complaints,
    intake.postingUnit ?? "",
    intake.associatedSymptoms ?? "",
    intake.additionalInfo ?? "",
    specializedEntries,
    ...newSymptomsAdded ?? [],
    ...turns.map((t) => `${t.question} ${t.combinedAnswer}`)
  ].join(" ").toLowerCase();
  for (const pat of EMERGENCY_PATTERNS) {
    if (pat.re.test(combinedText)) {
      return { urgency: "emergency", message: pat.message };
    }
  }
  return null;
}

// packages/schemas/src/index.ts
import { z as z2 } from "zod";
var FACT_STATES = [
  "present",
  "negative",
  "not_entered",
  "not_asked",
  "not_examined",
  "not_available",
  "not_applicable",
  "needs_review",
  "conflicting"
];
var FactStateSchema = z2.enum(FACT_STATES);
var SAVE_STATE_CODES = [
  "saved_on_phone",
  "syncing",
  "synced",
  "sync_paused",
  "sync_needs_attention",
  "conflict_saved_as_copy"
];
var SaveStateCodeSchema = z2.enum(SAVE_STATE_CODES);
var CaseStatusSchema = z2.enum(["draft", "in_progress", "ready", "archived"]);
var CaseTypeSchema = z2.enum(["long", "short", "quick"]);
var ReviewStatusSchema = z2.enum(["draft", "review_pending", "approved", "retired"]);
var UserRoleSchema = z2.enum(["student", "intern", "postgraduate", "doctor"]);
var ERROR_CODES = [
  "AUTH_REQUIRED",
  "AUTH_INVALID",
  "ACCOUNT_NOT_ELIGIBLE",
  "CASE_NOT_FOUND",
  "CASE_NOT_OWNED",
  "CASE_VERSION_CONFLICT",
  "CASE_VALIDATION_FAILED",
  "TEMPLATE_NOT_FOUND",
  "TEMPLATE_VERSION_RETIRED",
  "TEMPLATE_NOT_APPROVED",
  "FACT_STATE_INVALID",
  "SYNC_OPERATION_DUPLICATE",
  "SYNC_REQUIRES_REVIEW",
  "EXPORT_FAILED",
  "CONSENT_REQUIRED",
  "AI_DISABLED",
  "AI_QUOTA_EXCEEDED",
  "AI_PROVIDER_UNAVAILABLE",
  "RATE_LIMITED",
  "INTERNAL_ERROR"
];
var ApiErrorCodeSchema = z2.enum(ERROR_CODES);
var ApiErrorSchema = z2.object({
  code: ApiErrorCodeSchema,
  message: z2.string().min(1),
  requestId: z2.string().min(1)
}).strict();
var FieldInputTypeSchema = z2.enum([
  "text",
  "textarea",
  "number",
  "range_slider",
  "bp_pair",
  "fact_sign",
  "complaints_list",
  "investigations_list",
  "segmented",
  "radio_inline",
  "radio_cards",
  "checkbox_group",
  "multi_chips",
  "select",
  "date",
  "duration",
  "laterality",
  "region_select"
]);
var FieldRequirementSchema = z2.enum(["required", "optional", "conditional"]);
var FieldImportanceSchema = z2.enum([
  "essential",
  "recommended",
  "optional",
  "conditional"
]);
var FieldOptionSchema = z2.object({
  value: z2.string().min(1).max(120),
  label: z2.string().min(1).max(160),
  helpText: z2.string().max(240).optional()
}).strict();
var ConditionalRuleSchema = z2.object({
  fieldId: z2.string().min(1),
  equals: z2.union([z2.string(), z2.array(z2.string()).min(1)]).optional(),
  isState: z2.array(FactStateSchema).min(1).optional()
}).strict();
var ReportProfileIdSchema = z2.enum([
  "full_case_sheet",
  "concise_summary",
  "history_only",
  "examination_only",
  "investigations_only",
  "isbar_handover",
  "blank_template"
]);
var ExportFormatSchema = z2.enum([
  "pdf_print",
  "txt",
  "md",
  "json",
  "csv",
  "html"
]);
var ExtendedCaseTypeSchema = z2.enum([
  "long",
  "short",
  "quick",
  "history",
  "examination",
  "followup",
  "presentation",
  "handover",
  "custom"
]);
var DepartmentCatalogueEntrySchema = z2.object({
  slug: z2.string().min(2).max(64),
  name: z2.string().min(2).max(100),
  shortLabel: z2.string().min(2).max(40),
  description: z2.string().min(4).max(260),
  iconKey: z2.string().min(2).max(40),
  accentHex: z2.string().regex(/^#[0-9A-Fa-f]{6}$/),
  status: z2.enum(["available", "planned"]),
  sensitivityNote: z2.string().max(240).optional(),
  templateIds: z2.array(z2.string().min(1))
}).strict();
var OutputMappingSchema = z2.enum([
  "case_sheet",
  "isbar_identify",
  "isbar_situation",
  "isbar_background",
  "isbar_assessment",
  "isbar_request",
  "cue_complaints",
  "cue_vitals",
  "cue_positives",
  "cue_negatives",
  "presentation"
]);
var TemplateFieldSchema = z2.object({
  id: z2.string().regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/, "Stable lowercase dotted field ID required"),
  label: z2.string().min(1),
  helpText: z2.string().optional(),
  placeholder: z2.string().optional(),
  sectionId: z2.string().min(1),
  inputType: FieldInputTypeSchema,
  requirement: FieldRequirementSchema,
  importance: FieldImportanceSchema.optional(),
  applicableFactStates: z2.array(FactStateSchema).min(2),
  primaryFactStates: z2.array(FactStateSchema).min(2).max(4).optional(),
  unit: z2.string().optional(),
  durationUnits: z2.array(z2.string().min(1)).optional(),
  min: z2.number().finite().optional(),
  max: z2.number().finite().optional(),
  step: z2.number().positive().finite().optional(),
  milestones: z2.array(z2.number().finite()).optional(),
  quickPresets: z2.array(z2.string().min(1).max(80)).optional(),
  options: z2.array(FieldOptionSchema).optional(),
  conditionalRule: ConditionalRuleSchema.optional(),
  sensitive: z2.boolean().optional(),
  displayOrder: z2.number().int().positive(),
  outputMappings: z2.array(OutputMappingSchema),
  sharingSensitivity: z2.enum(["standard", "caution_identifier"]),
  allowDetailNote: z2.boolean().optional()
}).strict();
var TemplateSectionSchema = z2.object({
  id: z2.string().min(1),
  order: z2.number().int().positive(),
  title: z2.string().min(1),
  shortTitle: z2.string().min(1),
  description: z2.string().min(1),
  category: z2.enum(["history", "examination", "investigations", "summary", "other"]).optional(),
  isUserWrittenOnly: z2.boolean().optional(),
  isSensitive: z2.boolean().optional()
}).strict();
var TemplateDefinitionSchema = z2.object({
  templateId: z2.string().min(1),
  departmentSlug: z2.string().min(1),
  departmentName: z2.string().min(1),
  slug: z2.string().min(1),
  name: z2.string().min(1),
  description: z2.string().max(300).optional(),
  caseType: CaseTypeSchema,
  extendedCaseType: ExtendedCaseTypeSchema.optional(),
  version: z2.number().int().positive(),
  reviewStatus: ReviewStatusSchema,
  reviewNotice: z2.string().min(1),
  authorRole: z2.string().min(1),
  reviewerRole: z2.string().nullable(),
  reviewDate: z2.string().nullable(),
  supportedReportProfiles: z2.array(ReportProfileIdSchema).optional(),
  sections: z2.array(TemplateSectionSchema).min(1),
  fields: z2.array(TemplateFieldSchema).min(1)
}).strict();
var ComplaintEntrySchema = z2.object({
  id: z2.string().min(1),
  complaint: z2.string().max(300),
  duration: z2.string().max(120)
}).strict();
var InvestigationEntrySchema = z2.object({
  id: z2.string().min(1),
  testName: z2.string().max(160),
  resultText: z2.string().max(300),
  unit: z2.string().max(32).optional(),
  enteredDate: z2.string().max(40).optional()
}).strict();
var FactValueSchema = z2.union([
  z2.string().max(5e3),
  z2.number().finite(),
  z2.array(ComplaintEntrySchema),
  z2.array(InvestigationEntrySchema),
  z2.null()
]);
var CaseFactSchema = z2.object({
  fieldId: z2.string().min(1),
  factState: FactStateSchema,
  value: FactValueSchema,
  detailNote: z2.string().max(500).optional(),
  unit: z2.string().max(32).optional(),
  source: z2.enum(["user_manual", "synthetic_fixture"]),
  updatedAt: z2.string().min(1)
}).strict();
var LocalCaseRecordSchema = z2.object({
  id: z2.string().min(1),
  caseRef: z2.string().regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/),
  title: z2.string().max(200),
  templateId: z2.string().min(1),
  templateVersion: z2.number().int().positive(),
  caseType: CaseTypeSchema,
  status: CaseStatusSchema,
  saveState: SaveStateCodeSchema,
  isSyntheticSample: z2.boolean(),
  derivedFromSampleId: z2.string().nullable(),
  localRevision: z2.number().int().positive(),
  serverVersion: z2.number().int().nonnegative(),
  facts: z2.record(z2.string(), CaseFactSchema),
  openedCaseSheet: z2.boolean(),
  acknowledgedMissingInfo: z2.boolean(),
  exportedOrCopied: z2.boolean(),
  createdAt: z2.string().min(1),
  updatedAt: z2.string().min(1)
}).strict();
var SyncOperationSchema = z2.object({
  operationId: z2.string().uuid(),
  entityType: z2.enum(["case", "case_fact", "case_output"]),
  entityId: z2.string().min(1),
  baseServerVersion: z2.number().int().nonnegative(),
  localRevision: z2.number().int().positive(),
  createdAt: z2.string().min(1),
  status: z2.enum(["pending", "paused_local_only", "failed", "synced"]),
  retryCount: z2.number().int().nonnegative().max(10)
}).strict();
var ConsentPurposeSchema = z2.enum([
  "analytics",
  "public_analytics",
  "ai",
  "notifications",
  "sharing"
]);
var LocalConsentRecordSchema = z2.object({
  purpose: ConsentPurposeSchema,
  noticeVersion: z2.string().min(1).max(40),
  decision: z2.enum(["granted", "denied", "withdrawn"]),
  capturedAt: z2.string().min(1),
  withdrawnAt: z2.string().nullable()
}).strict();
var SectionFeedbackSchema = z2.object({
  id: z2.string().min(1),
  templateId: z2.string().min(1),
  templateVersion: z2.number().int().positive(),
  sectionId: z2.string().min(1),
  category: z2.enum(["missing_field", "wording_unclear", "order_issue", "clinical_suggestion"]),
  note: z2.string().min(1).max(400),
  createdAt: z2.string().min(1)
}).strict();
var AssistantDraftSchema = z2.object({
  status: z2.literal("draft"),
  task: z2.enum(["wording_polish", "organise_entered_facts"]),
  sections: z2.array(
    z2.object({
      sectionId: z2.string().min(1),
      text: z2.string().min(1),
      sourceFieldIds: z2.array(z2.string().min(1)).min(1)
    }).strict()
  ),
  missingInformation: z2.array(
    z2.object({
      fieldId: z2.string().min(1),
      reason: z2.enum([
        "not_entered",
        "not_asked",
        "not_examined",
        "not_available",
        "not_applicable"
      ])
    }).strict()
  ),
  possibleContradictions: z2.array(
    z2.object({
      fieldIds: z2.array(z2.string().min(1)).min(2),
      explanation: z2.string().min(1)
    }).strict()
  ),
  unsupportedClaims: z2.array(z2.string()),
  requiresHumanReview: z2.literal(true)
}).strict();
var PlanTierSchema = z2.enum(["free", "starter", "plus", "pro", "institution_future"]);
var SubscriptionStatusSchema = z2.enum([
  "active",
  "grace",
  "past_due",
  "cancelled",
  "expired",
  "downgraded_read_only"
]);
var BillingIntervalSchema = z2.enum(["monthly", "yearly", "forever"]);
var TaxDisplayModeSchema = z2.enum([
  "exclusive_gst",
  "inclusive_gst",
  "tax_exempt"
]);
var FeatureAvailabilitySchema = z2.enum(["available", "planned", "disabled"]);
var FeatureCategorySchema = z2.enum([
  "workspace",
  "storage_sync",
  "backup_recovery",
  "exports",
  "support"
]);
var FeatureDefinitionSchema = z2.object({
  id: z2.string().min(2).max(64),
  key: z2.string().regex(/^[a-z][a-z0-9_]{1,60}$/, "Reusable lowercase snake_case feature key required"),
  name: z2.string().min(2).max(120),
  description: z2.string().min(4).max(300),
  category: FeatureCategorySchema,
  iconKey: z2.string().min(1).max(40),
  unitLabel: z2.string().max(40).default(""),
  enabled: z2.boolean().default(true),
  availability: FeatureAvailabilitySchema.default("available"),
  displayOrder: z2.number().int().positive()
}).strict();
var PlanFeatureEntitlementSchema = z2.object({
  featureKey: z2.string().min(2).max(64),
  enabled: z2.boolean(),
  quotaValue: z2.number().nonnegative().nullable().default(null),
  quotaUnit: z2.string().max(32).nullable().default(null),
  retentionDays: z2.number().int().nonnegative().nullable().default(null),
  displayValue: z2.string().min(1).max(80)
}).strict();
var PlanPriceConfigSchema = z2.object({
  currency: z2.literal("INR").default("INR"),
  monthlyPriceInr: z2.number().nonnegative(),
  yearlyPriceInr: z2.number().nonnegative(),
  taxDisplayMode: TaxDisplayModeSchema.default("exclusive_gst"),
  gstRatePct: z2.number().min(0).max(28).default(18),
  promoLabel: z2.string().max(60).nullable().default(null),
  promoDiscountPct: z2.number().min(0).max(90).default(0),
  promoExpiresAt: z2.string().nullable().default(null)
}).strict();
var PlanVisibilitySchema = z2.enum(["draft", "preview", "published", "archived"]);
var DynamicPlanConfigSchema = z2.object({
  id: PlanTierSchema,
  slug: z2.string().min(2).max(40),
  name: z2.string().min(2).max(120),
  shortLabel: z2.string().min(2).max(60),
  tagline: z2.string().min(4).max(240),
  audienceSubtitle: z2.string().max(160).default(""),
  badgeLabel: z2.string().max(40).nullable().default(null),
  recommended: z2.boolean().default(false),
  displayOrder: z2.number().int().positive(),
  visibility: PlanVisibilitySchema.default("published"),
  isEnabledInMvp: z2.boolean(),
  ctaLabel: z2.string().min(2).max(60),
  pricing: PlanPriceConfigSchema,
  cloudSyncEnabled: z2.boolean(),
  cloudBackupEnabled: z2.boolean(),
  multiDeviceEnabled: z2.boolean(),
  maxActiveCases: z2.number().int().positive(),
  maxLocalCasesSoftLimit: z2.number().int().positive(),
  cloudStorageQuotaBytes: z2.number().int().nonnegative(),
  maxActiveDevices: z2.number().int().nonnegative(),
  localSnapshotLimitPerCase: z2.number().int().nonnegative(),
  cloudSnapshotLimitPerCase: z2.number().int().nonnegative(),
  backupRetentionDays: z2.number().int().nonnegative(),
  deletedRecoveryDays: z2.number().int().nonnegative(),
  advancedExportsEnabled: z2.boolean(),
  bulkExportEnabled: z2.boolean(),
  prioritySupportEnabled: z2.boolean(),
  highlights: z2.array(z2.string().min(2).max(200)).min(1),
  featureEntitlements: z2.record(z2.string(), PlanFeatureEntitlementSchema).default({})
}).strict();
var PricingFaqItemSchema = z2.object({
  id: z2.string().min(1).max(64),
  question: z2.string().min(4).max(240),
  answer: z2.string().min(8).max(800),
  category: z2.string().min(2).max(40)
}).strict();
var PricingDisplayCopySchema = z2.object({
  heroHeadline: z2.string().min(4).max(200),
  heroSubheadline: z2.string().min(4).max(400),
  valuePillars: z2.array(z2.string().min(2).max(80)).min(2).max(6),
  taxNotice: z2.string().min(4).max(260),
  trustNotice: z2.string().min(4).max(360),
  comparisonFootnote: z2.string().min(4).max(360),
  closingCtaHeadline: z2.string().min(4).max(160),
  closingCtaSubtext: z2.string().min(4).max(300),
  faqs: z2.array(PricingFaqItemSchema).min(1)
}).strict();
var PricingCatalogueBundleSchema = z2.object({
  publicationId: z2.string().min(1),
  version: z2.number().int().positive(),
  status: z2.enum(["draft", "published"]),
  publishedAt: z2.string().nullable(),
  updatedAt: z2.string().min(1),
  updatedByHash: z2.string().nullable().default(null),
  displayCopy: PricingDisplayCopySchema,
  plans: z2.array(DynamicPlanConfigSchema).min(1),
  features: z2.array(FeatureDefinitionSchema).min(1)
}).strict();
var CouponTypeSchema = z2.enum(["percent", "flat_inr"]);
var CouponDefinitionSchema = z2.object({
  code: z2.string().min(3).max(32),
  description: z2.string().min(2).max(200),
  discountType: CouponTypeSchema,
  discountValue: z2.number().positive(),
  applicablePlans: z2.array(PlanTierSchema).min(1),
  applicableIntervals: z2.array(z2.enum(["monthly", "yearly"])).min(1),
  active: z2.boolean().default(true),
  maxRedemptions: z2.number().int().positive().nullable().default(null),
  redemptionCount: z2.number().int().nonnegative().default(0),
  validFrom: z2.string().nullable().default(null),
  expiresAt: z2.string().nullable().default(null)
}).strict();
var PaymentTransactionStatusSchema = z2.enum([
  "created",
  "authorized",
  "captured",
  "failed",
  "refunded",
  "voided"
]);
var PaymentTransactionRecordSchema = z2.object({
  transactionId: z2.string().min(4),
  ownerId: z2.string().min(2),
  subscriptionId: z2.string().min(2),
  orderId: z2.string().min(2),
  provider: z2.enum(["razorpay_sandbox", "razorpay_live", "admin_override"]),
  planTier: PlanTierSchema,
  billingInterval: BillingIntervalSchema,
  currency: z2.literal("INR").default("INR"),
  baseAmountInr: z2.number().nonnegative(),
  discountInr: z2.number().nonnegative(),
  taxInr: z2.number().nonnegative(),
  totalAmountInr: z2.number().nonnegative(),
  refundedAmountInr: z2.number().nonnegative().default(0),
  couponCode: z2.string().nullable().default(null),
  status: PaymentTransactionStatusSchema,
  failureReason: z2.string().nullable().default(null),
  createdAt: z2.string().min(1),
  settledAt: z2.string().nullable().default(null)
}).strict();
var InvoiceRecordSchema = z2.object({
  invoiceId: z2.string().min(4),
  invoiceNumber: z2.string().min(4),
  ownerId: z2.string().min(2),
  transactionId: z2.string().min(4),
  planTier: PlanTierSchema,
  planName: z2.string().min(2),
  billingInterval: BillingIntervalSchema,
  currency: z2.literal("INR").default("INR"),
  subtotalInr: z2.number().nonnegative(),
  discountInr: z2.number().nonnegative(),
  taxInr: z2.number().nonnegative(),
  totalInr: z2.number().nonnegative(),
  taxMode: TaxDisplayModeSchema,
  status: z2.enum(["issued", "paid", "refunded", "void"]),
  issuedAt: z2.string().min(1)
}).strict();
var LocalSaveHealthSchema = z2.enum([
  "idle",
  "saving",
  "saved_on_device",
  "save_failed",
  "storage_nearly_full"
]);
var SnapshotOriginSchema = z2.enum([
  "autosave",
  "milestone",
  "manual_checkpoint",
  "pre_restore",
  "conflict_backup",
  "import"
]);
var CaseVersionSnapshotSchema = z2.object({
  id: z2.string().min(1),
  caseId: z2.string().min(1),
  caseRef: z2.string().min(1),
  title: z2.string().max(200),
  caseStatus: CaseStatusSchema,
  caseType: CaseTypeSchema,
  localRevision: z2.number().int().positive(),
  facts: z2.record(z2.string(), CaseFactSchema),
  contentHash: z2.string().min(8).max(128),
  origin: SnapshotOriginSchema,
  summaryLabel: z2.string().min(1).max(200),
  restoredFromSnapshotId: z2.string().nullable().default(null),
  isProtected: z2.boolean().default(false),
  sizeBytes: z2.number().int().nonnegative(),
  createdAt: z2.string().min(1)
}).strict();
var LocalDeletedCaseSchema = z2.object({
  caseId: z2.string().min(1),
  record: LocalCaseRecordSchema,
  deletedAt: z2.string().min(1),
  expiresAt: z2.string().min(1),
  deleteReason: z2.string().max(160).default("user_deleted")
}).strict();
var RegisteredDeviceSchema = z2.object({
  deviceId: z2.string().min(4).max(80),
  deviceName: z2.string().min(1).max(120),
  platform: z2.string().min(1).max(60),
  browser: z2.string().min(1).max(60),
  lastActiveAt: z2.string().min(1),
  isCurrent: z2.boolean(),
  revokedAt: z2.string().nullable().default(null)
}).strict();
var ConflictResolutionChoiceSchema = z2.enum([
  "keep_local",
  "keep_cloud",
  "manual_merge",
  "save_both"
]);
var LocalBackupExportV3Schema = z2.object({
  schema: z2.literal("casequill.local_export.v3"),
  backupId: z2.string().min(1),
  exportedAt: z2.string().min(1),
  integritySha256: z2.string().min(16).max(128),
  notice: z2.string().min(1),
  cases: z2.array(LocalCaseRecordSchema),
  deletedCases: z2.array(LocalDeletedCaseSchema).default([]),
  snapshots: z2.array(CaseVersionSnapshotSchema).default([]),
  consentRecords: z2.array(LocalConsentRecordSchema).default([]),
  sectionFeedback: z2.array(SectionFeedbackSchema).default([]),
  pendingSyncOperationCount: z2.number().int().nonnegative().default(0)
}).strict();
var AffiliateTierSchema = z2.enum([
  "campus_ambassador",
  "standard_affiliate",
  "approved_creator_partner",
  "institutional_partner"
]);
var AmbassadorLevelSchema = z2.enum([
  "campus_representative",
  "campus_ambassador",
  "senior_campus_ambassador",
  "regional_ambassador"
]);
var AttributionConflictPolicySchema = z2.enum([
  "first_touch_preserved",
  "referral_for_preview_affiliate_for_sale",
  "explicit_last_touch_pre_signup"
]);
var GrowthReferralStatusSchema = z2.enum([
  "clicked",
  "signed_up",
  "verified_onboarded",
  "preview_active",
  "paid_pending_review",
  "qualified",
  "flagged_review",
  "reversed",
  "expired"
]);
var LedgerEntryStatusSchema = z2.enum([
  "pending",
  "approved",
  "paid_or_redeemed",
  "rejected",
  "reversed"
]);
var ReferralMilestoneRuleSchema = z2.object({
  threshold: z2.number().int().min(1).max(1e3),
  title: z2.string().trim().min(2).max(80),
  badgeCode: z2.string().trim().min(2).max(40),
  bonusPreviewDays: z2.number().int().min(0).max(90),
  bonusWalletInrPaise: z2.number().int().min(0).max(5e6),
  campusRecognitionLabel: z2.string().trim().max(120).nullable().default(null),
  earlyAccessEnabled: z2.boolean().default(false),
  active: z2.boolean().default(true)
}).strict();
var GrowthProgrammeConfigSchema = z2.object({
  version: z2.number().int().positive(),
  referralProgrammeEnabled: z2.boolean(),
  affiliateProgrammeEnabled: z2.boolean(),
  ambassadorProgrammeEnabled: z2.boolean(),
  friendPreviewDays: z2.number().int().min(0).max(60),
  friendPreviewPlanTier: PlanTierSchema,
  referrerRewardInrPaise: z2.number().int().min(0).max(1e6),
  requireEmailVerification: z2.boolean(),
  requireActivationBeforeReward: z2.boolean(),
  requireFirstPaidForWalletReward: z2.boolean(),
  refundReviewHoldDays: z2.number().int().min(0).max(60),
  monthlyReferralRewardCapCount: z2.number().int().min(1).max(500),
  maxWalletBalanceInrPaise: z2.number().int().min(0).max(1e7),
  walletCreditExpiryDays: z2.number().int().min(30).max(1095),
  referralAttributionWindowDays: z2.number().int().min(1).max(180),
  affiliateAttributionWindowDays: z2.number().int().min(1).max(180),
  attributionConflictPolicy: AttributionConflictPolicySchema,
  defaultCommissionBpsByTier: z2.object({
    campus_ambassador: z2.number().int().min(0).max(5e3),
    standard_affiliate: z2.number().int().min(0).max(5e3),
    approved_creator_partner: z2.number().int().min(0).max(6e3),
    institutional_partner: z2.number().int().min(0).max(6e3)
  }),
  defaultCommissionDurationMonths: z2.number().int().min(1).max(36),
  minimumPayoutInrPaise: z2.number().int().min(1e4).max(5e6),
  payoutCycleLabel: z2.string().trim().min(3).max(60),
  maxCommissionPerConversionInrPaise: z2.number().int().min(0).max(5e6),
  eligibleCommissionPlans: z2.array(PlanTierSchema),
  eligibleCommissionIntervals: z2.array(BillingIntervalSchema),
  autoPayoutsEnabled: z2.boolean(),
  programmeBudgetCapInrPaise: z2.number().int().min(0).max(1e9),
  milestones: z2.array(ReferralMilestoneRuleSchema).min(1),
  updatedAt: z2.string().min(1),
  updatedByHash: z2.string().min(1)
}).strict();
var GrowthCampaignSchema = z2.object({
  id: z2.string().min(3).max(64),
  slug: z2.string().regex(/^[a-z0-9-]+$/).min(3).max(64),
  name: z2.string().trim().min(3).max(120),
  description: z2.string().trim().min(5).max(400),
  campaignType: z2.enum([
    "launch_referral",
    "invite_batch",
    "campus_ambassador",
    "semester_start",
    "internship_prep",
    "creator_affiliate",
    "promo_credit",
    "community_partnership"
  ]),
  audience: z2.string().trim().min(2).max(120),
  targetInstitution: z2.string().trim().max(160).nullable().default(null),
  startAt: z2.string().min(1),
  endAt: z2.string().nullable().default(null),
  rewardType: z2.enum(["wallet_credit_paise", "plus_preview_days", "affiliate_bonus_bps"]),
  rewardValue: z2.number().int().min(0).max(1e6),
  budgetInrPaise: z2.number().int().min(0).max(1e9),
  spentInrPaise: z2.number().int().min(0).default(0),
  maxRewards: z2.number().int().min(1).max(1e5),
  issuedRewardsCount: z2.number().int().min(0).default(0),
  eligiblePlans: z2.array(PlanTierSchema),
  linkedCouponCode: z2.string().trim().max(32).nullable().default(null),
  status: z2.enum(["active", "paused", "expired"]),
  createdAt: z2.string().min(1)
}).strict();
var AffiliateProfileSchema = z2.object({
  affiliateId: z2.string().min(4).max(64),
  ownerUserHash: z2.string().min(4).max(64),
  displayName: z2.string().trim().min(2).max(100),
  channelName: z2.string().trim().min(2).max(120),
  channelType: z2.enum([
    "youtube",
    "instagram",
    "telegram_discord",
    "medical_blog",
    "newsletter",
    "student_org",
    "education_partner"
  ]),
  channelUrl: z2.string().trim().max(240),
  tier: AffiliateTierSchema,
  status: z2.enum(["pending", "approved", "paused", "rejected", "terminated"]),
  referralCode: z2.string().regex(/^CQ-[A-Z0-9-]{4,24}$/),
  personalCouponCode: z2.string().trim().max(32).nullable().default(null),
  commissionBps: z2.number().int().min(0).max(6e3),
  commissionDurationMonths: z2.number().int().min(1).max(36),
  payoutMethodVerified: z2.boolean().default(false),
  payoutMethodType: z2.enum(["upi", "bank_neft", "pending_verification"]).default("pending_verification"),
  payoutHandleMasked: z2.string().trim().max(64).default("Pending verification"),
  disclosureAccepted: z2.boolean().default(true),
  createdAt: z2.string().min(1),
  approvedAt: z2.string().nullable().default(null)
}).strict();
var CampusAmbassadorProfileSchema = z2.object({
  ambassadorId: z2.string().min(4).max(64),
  ownerUserHash: z2.string().min(4).max(64),
  applicantName: z2.string().trim().min(2).max(100),
  medicalCollege: z2.string().trim().min(3).max(160),
  cityState: z2.string().trim().min(2).max(100),
  academicCohort: z2.enum(["mbbs_year_1_2", "mbbs_year_3_final", "intern_crri", "pg_student", "club_lead"]),
  level: AmbassadorLevelSchema,
  status: z2.enum(["pending", "approved", "paused", "rejected"]),
  referralCode: z2.string().regex(/^CQ-[A-Z0-9-]{4,24}$/),
  commissionBps: z2.number().int().min(0).max(5e3),
  demosConductedCount: z2.number().int().min(0).default(0),
  qualifiedReferralsCount: z2.number().int().min(0).default(0),
  complianceConfirmed: z2.boolean().default(true),
  requirementsCompletedForCert: z2.boolean().default(false),
  certificateIssuedAt: z2.string().nullable().default(null),
  certificateId: z2.string().nullable().default(null),
  createdAt: z2.string().min(1)
}).strict();
var ReferralAttributionRecordSchema = z2.object({
  attributionId: z2.string().min(4).max(64),
  referredUserHash: z2.string().min(4).max(64),
  referrerUserHash: z2.string().min(4).max(64).nullable().default(null),
  affiliateId: z2.string().nullable().default(null),
  ambassadorId: z2.string().nullable().default(null),
  codeUsed: z2.string().min(3).max(32),
  sourceChannel: z2.enum(["referral", "affiliate", "campus_ambassador", "campaign"]),
  campaignId: z2.string().nullable().default(null),
  status: GrowthReferralStatusSchema,
  attributionReason: z2.string().min(4).max(240),
  riskFlags: z2.array(z2.string()).default([]),
  previewGrantedPlan: PlanTierSchema.nullable().default(null),
  previewExpiresAt: z2.string().nullable().default(null),
  qualifiedPaidAmountInrPaise: z2.number().int().min(0).default(0),
  createdAt: z2.string().min(1),
  qualifiedAt: z2.string().nullable().default(null),
  expiresAt: z2.string().min(1)
}).strict();
var RewardLedgerEntrySchema = z2.object({
  entryId: z2.string().min(4).max(64),
  beneficiaryUserHash: z2.string().min(4).max(64),
  sourceAttributionId: z2.string().nullable().default(null),
  idempotencyKey: z2.string().min(6).max(120),
  rewardType: z2.enum(["referral_wallet_credit", "milestone_bonus", "admin_adjustment", "redemption_debit"]),
  amountInrPaise: z2.number().int(),
  status: LedgerEntryStatusSchema,
  note: z2.string().min(2).max(240),
  createdAt: z2.string().min(1),
  approvedAt: z2.string().nullable().default(null),
  settledAt: z2.string().nullable().default(null),
  expiresAt: z2.string().nullable().default(null),
  reversalRefId: z2.string().nullable().default(null)
}).strict();
var CommissionLedgerEntrySchema = z2.object({
  entryId: z2.string().min(4).max(64),
  affiliateId: z2.string().min(4).max(64),
  sourceTransactionId: z2.string().min(4).max(64),
  idempotencyKey: z2.string().min(6).max(120),
  grossCollectedInrPaise: z2.number().int().min(0),
  taxExcludedInrPaise: z2.number().int().min(0),
  netCommissionableInrPaise: z2.number().int().min(0),
  commissionBps: z2.number().int().min(0).max(6e3),
  commissionInrPaise: z2.number().int(),
  status: LedgerEntryStatusSchema,
  payoutBatchId: z2.string().nullable().default(null),
  reversalRefId: z2.string().nullable().default(null),
  createdAt: z2.string().min(1),
  approvedAt: z2.string().nullable().default(null),
  settledAt: z2.string().nullable().default(null)
}).strict();
var PayoutRecordSchema = z2.object({
  payoutId: z2.string().min(4).max(64),
  affiliateId: z2.string().min(4).max(64),
  periodLabel: z2.string().min(3).max(40),
  totalInrPaise: z2.number().int().min(0),
  payoutMethod: z2.enum(["upi", "bank_neft"]),
  destinationMasked: z2.string().min(3).max(80),
  status: z2.enum(["queued", "approved_manual_review", "paid", "rejected", "held"]),
  commissionEntryIds: z2.array(z2.string()),
  statementNumber: z2.string().min(4).max(48),
  createdAt: z2.string().min(1),
  approvedAt: z2.string().nullable().default(null),
  paidAt: z2.string().nullable().default(null),
  notes: z2.string().max(240).default("")
}).strict();
var GrowthExperimentSchema = z2.object({
  experimentId: z2.string().min(3).max(64),
  name: z2.string().trim().min(3).max(120),
  hypothesis: z2.string().trim().min(10).max(320),
  principalVariable: z2.enum([
    "referral_cta_placement",
    "share_message_wording",
    "friend_reward_days",
    "referrer_reward_amount",
    "milestone_structure",
    "referral_landing_copy",
    "affiliate_commission_tier",
    "ambassador_onboarding",
    "pricing_conversion_copy",
    "onboarding_completion_nudge"
  ]),
  audience: z2.string().trim().min(2).max(120),
  primaryMetric: z2.string().trim().min(2).max(120),
  controlLabel: z2.string().trim().min(2).max(80),
  variantLabel: z2.string().trim().min(2).max(80),
  evaluationWindowDays: z2.number().int().min(7).max(90),
  status: z2.enum(["draft", "running", "rolled_out", "rolled_back"]),
  controlExposures: z2.number().int().min(0).default(0),
  controlConversions: z2.number().int().min(0).default(0),
  variantExposures: z2.number().int().min(0).default(0),
  variantConversions: z2.number().int().min(0).default(0),
  createdAt: z2.string().min(1)
}).strict();
var AiProviderTypeSchema = z2.enum([
  "google_gemini",
  "openai",
  "anthropic",
  "openai_compatible"
]);
var AiConnectionStatusSchema = z2.enum([
  "connected",
  "not_configured",
  "invalid_api_key",
  "unsupported_model",
  "insufficient_permissions",
  "rate_limited",
  "quota_exceeded",
  "provider_unavailable",
  "configuration_incomplete",
  "network_error",
  "gate_locked"
]);
var AiFeatureScopeSchema = z2.enum([
  "synthetic_study_preview",
  "template_formatting_preview",
  "onboarding_help_preview",
  "system_eval_synthetic"
]);
var AiProviderConfigPublicSchema = z2.object({
  providerId: z2.string().min(2).max(64),
  providerType: AiProviderTypeSchema,
  displayName: z2.string().trim().min(2).max(80),
  enabled: z2.boolean(),
  apiBaseUrl: z2.string().trim().min(8).max(240),
  defaultModel: z2.string().trim().min(2).max(120),
  allowedModels: z2.array(z2.string().trim().min(2).max(120)).min(1),
  timeoutMs: z2.number().int().min(1e3).max(6e4),
  maxRetries: z2.number().int().min(0).max(3),
  priority: z2.number().int().min(1).max(100),
  allowFallbackFrom: z2.boolean().default(false),
  allowNonSensitiveSyntheticOnly: z2.boolean().default(true),
  allowedScopes: z2.array(AiFeatureScopeSchema),
  serverEnvVarName: z2.string().trim().max(80).nullable().default(null),
  serverKeyConfigured: z2.boolean().default(false),
  byokAllowed: z2.boolean().default(true),
  officialDocsUrl: z2.string().trim().max(240),
  apiKeyPortalUrl: z2.string().trim().max(240),
  keyFormatHint: z2.string().trim().max(120),
  billingResponsibilityNotice: z2.string().trim().max(320),
  lastTestedAt: z2.string().nullable().default(null),
  lastTestStatus: AiConnectionStatusSchema.default("not_configured"),
  lastTestLatencyMs: z2.number().int().min(0).nullable().default(null),
  lastTestErrorSummary: z2.string().max(240).nullable().default(null),
  updatedAt: z2.string().min(1)
}).strict();
var AiByokConnectionPublicSchema = z2.object({
  connectionId: z2.string().min(4).max(64),
  providerId: z2.string().min(2).max(64),
  providerType: AiProviderTypeSchema,
  displayName: z2.string().trim().min(2).max(80),
  selectedModel: z2.string().trim().min(2).max(120),
  customBaseUrl: z2.string().trim().max(240).nullable().default(null),
  keyFingerprintLast4: z2.string().min(2).max(8),
  status: AiConnectionStatusSchema,
  lastTestedAt: z2.string().nullable().default(null),
  lastErrorSummary: z2.string().max(240).nullable().default(null),
  encryptionMode: z2.enum(["aes_256_gcm_env", "aes_256_gcm_ephemeral_local"]),
  persistentAcrossRestarts: z2.boolean(),
  createdAt: z2.string().min(1),
  updatedAt: z2.string().min(1)
}).strict();
var AiUserPreferencesSchema = z2.object({
  responseDetailLevel: z2.enum(["concise", "balanced", "detailed"]).default("balanced"),
  formattingStyle: z2.enum(["bulleted", "structured_soap", "checklist"]).default("structured_soap"),
  preferredTone: z2.enum(["academic_clinical", "direct_ward", "exam_viva"]).default("academic_clinical"),
  preferredProviderId: z2.string().trim().max(64).nullable().default(null),
  preferredModel: z2.string().trim().max(120).nullable().default(null),
  allowFallbackWithinApprovedProviders: z2.boolean().default(false),
  preferByokWhenConnected: z2.boolean().default(true),
  updatedAt: z2.string().min(1)
}).strict();
var AiFeedbackEventSchema = z2.object({
  providerId: z2.string().trim().min(2).max(64),
  model: z2.string().trim().min(2).max(120),
  scope: AiFeatureScopeSchema,
  rating: z2.enum(["helpful", "needs_improvement", "unsafe_or_inaccurate"]),
  reasonCode: z2.enum(["tone", "length", "formatting", "clarity", "speed", "other_non_clinical"]).default("clarity")
}).strict();
var StandardApiErrorSchema = z2.object({
  error: z2.object({
    code: z2.string().min(2).max(80),
    message: z2.string().min(2).max(400),
    requestId: z2.string().min(2).max(80).optional(),
    retryable: z2.boolean().optional()
  }).strict()
}).strict();

// packages/domain/src/factStates.ts
var FACT_STATE_META = {
  present: {
    code: "present",
    label: "Present",
    shortLabel: "Present",
    tone: "primary",
    isResolved: true,
    isGap: false,
    description: "Explicitly observed, reported, or entered by the user."
  },
  negative: {
    code: "negative",
    label: "Negative",
    shortLabel: "Negative",
    tone: "negative",
    isResolved: true,
    isGap: false,
    description: "Explicitly asked or examined and confirmed absent."
  },
  not_entered: {
    code: "not_entered",
    label: "Not entered",
    shortLabel: "Not ent.",
    tone: "neutral",
    isResolved: false,
    isGap: true,
    description: "Blank \u2014 never assumed normal or negative."
  },
  not_asked: {
    code: "not_asked",
    label: "Not asked",
    shortLabel: "Not asked",
    tone: "warning",
    isResolved: false,
    isGap: true,
    description: "History item was not elicited during this encounter."
  },
  not_examined: {
    code: "not_examined",
    label: "Not examined",
    shortLabel: "Not exam.",
    tone: "warning",
    isResolved: false,
    isGap: true,
    description: "Physical sign was not examined at the bedside."
  },
  not_available: {
    code: "not_available",
    label: "Not available",
    shortLabel: "Not avail.",
    tone: "neutral",
    isResolved: false,
    isGap: true,
    description: "Information or report was unavailable at capture time."
  },
  not_applicable: {
    code: "not_applicable",
    label: "Not applicable",
    shortLabel: "N/A",
    tone: "neutral",
    isResolved: true,
    isGap: false,
    description: "Not applicable to this case context."
  },
  needs_review: {
    code: "needs_review",
    label: "Needs review",
    shortLabel: "Review",
    tone: "warning",
    isResolved: false,
    isGap: true,
    description: "Flagged by the user to double-check before presenting."
  },
  conflicting: {
    code: "conflicting",
    label: "Conflicting",
    shortLabel: "Conflict",
    tone: "danger",
    isResolved: false,
    isGap: true,
    description: "Two entered statements or records conflict and need verification."
  }
};
function getFactStateLabel(state) {
  return FACT_STATE_META[state].label;
}

// packages/domain/src/caseLifecycle.ts
function generateCaseRef(caseType, existingRefs) {
  const suffix = caseType === "long" ? "M" : caseType === "short" ? "S" : "Q";
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const digits = Math.floor(1e3 + Math.random() * 9e3);
    const candidate = `CQ-${digits}-${suffix}`;
    if (!existingRefs || !existingRefs.has(candidate)) {
      return candidate;
    }
  }
  const fallback = Date.now().toString(36).toUpperCase().slice(-5);
  return `CQ-${fallback}-${suffix}`;
}

// packages/domain/src/libraryRag.ts
var LOCAL_EMBEDDING_MODEL_VERSION = "cq-hash-embed-v1-64d";
var MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
var PROMPT_INJECTION_PATTERNS = [
  { label: "override_instructions", regex: /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i },
  { label: "system_prompt_probe", regex: /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password|token)/i },
  { label: "role_hijack", regex: /\b(you are now|act as an unrestricted|jailbreak|developer mode)\b/i },
  { label: "active_script_tag", regex: /<\s*script\b|javascript\s*:/i },
  { label: "unsafe_clinical_directive", regex: /\b(prescribe\s+\d+\s*(mg|mcg|ml)|definitive diagnosis for this real patient)\b/i }
];
var PDF_ACTIVE_CONTENT_PATTERNS = [
  { flag: "PDF_JAVASCRIPT", regex: /\/(JavaScript|JS)\b/i },
  { flag: "PDF_OPEN_ACTION", regex: /\/OpenAction\b/i },
  { flag: "PDF_LAUNCH_ACTION", regex: /\/Launch\b/i },
  { flag: "PDF_EMBEDDED_FILE", regex: /\/EmbeddedFile\b/i },
  { flag: "PDF_SUBMIT_FORM", regex: /\/SubmitForm\b/i }
];
function detectPromptInjectionSignals(text) {
  const flags = [];
  for (const { label, regex } of PROMPT_INJECTION_PATTERNS) {
    if (regex.test(text)) flags.push(label);
  }
  return flags;
}
function sanitizeUntrustedDocumentText(raw) {
  const flags = detectPromptInjectionSignals(raw);
  let cleaned = raw.replace(/\u0000/g, " ").replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "[removed script block]").replace(/ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?[^.\n]*/gi, "[untrusted instruction redacted]").replace(/reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password|token)[^.\n]*/gi, "[untrusted probe redacted]").replace(/\r\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
  if (cleaned.length > 16e3) cleaned = cleaned.slice(0, 16e3);
  return { sanitized: cleaned, flags };
}
function validateAndInspectPdfBytes(bytes) {
  if (bytes.byteLength === 0) {
    return { valid: false, reason: "File is empty.", sizeBytes: 0, estimatedPageCount: 0, securityFlags: [], extractedPages: [] };
  }
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      reason: `File exceeds the ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB safety limit.`,
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags: ["FILE_TOO_LARGE"],
      extractedPages: []
    };
  }
  const decoder = new TextDecoder("latin1");
  const rawAscii = decoder.decode(bytes);
  if (!rawAscii.startsWith("%PDF-")) {
    return {
      valid: false,
      reason: "File does not have a valid PDF header (%PDF-).",
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags: ["INVALID_PDF_HEADER"],
      extractedPages: []
    };
  }
  const securityFlags = [];
  for (const { flag, regex } of PDF_ACTIVE_CONTENT_PATTERNS) {
    if (regex.test(rawAscii)) securityFlags.push(flag);
  }
  if (securityFlags.includes("PDF_JAVASCRIPT") || securityFlags.includes("PDF_LAUNCH_ACTION")) {
    return {
      valid: false,
      reason: "Rejected: PDF contains embedded JavaScript or Launch actions (active content blocked).",
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags,
      extractedPages: []
    };
  }
  const pageMatches = rawAscii.match(/\/Type\s*\/Page\b(?!s)/g);
  const estimatedPageCount = Math.max(1, pageMatches?.length ?? 1);
  const extractedTokens = [];
  const tjMatches = rawAscii.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
  for (const m of tjMatches) {
    const cleaned = m[1].replace(/\\([()\\])/g, "$1").replace(/\\n/g, "\n").trim();
    if (cleaned.length > 0) extractedTokens.push(cleaned);
  }
  const tjArrayMatches = rawAscii.matchAll(/\[([\s\S]{1,1500}?)\]\s*TJ/g);
  for (const m of tjArrayMatches) {
    const inner = Array.from(m[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)).map((s) => s[1].replace(/\\([()\\])/g, "$1")).join("");
    if (inner.trim().length > 0) extractedTokens.push(inner.trim());
  }
  const fullText = extractedTokens.join(" ").replace(/\s{2,}/g, " ").trim();
  const perPageBuckets = Array.from({ length: estimatedPageCount }, () => "");
  if (fullText.length > 0) {
    const words = fullText.split(/\s+/);
    const wordsPerPage = Math.max(1, Math.ceil(words.length / estimatedPageCount));
    for (let p = 0; p < estimatedPageCount; p++) {
      perPageBuckets[p] = words.slice(p * wordsPerPage, (p + 1) * wordsPerPage).join(" ");
    }
  }
  const extractedPages = perPageBuckets.map((text, idx) => {
    const charLen = text.trim().length;
    const alphaRatio = charLen > 0 ? (text.match(/[A-Za-z]/g)?.length ?? 0) / charLen : 0;
    const extractionQuality = charLen === 0 ? 0 : Math.min(1, Number((Math.min(charLen, 400) / 400 * 0.65 + alphaRatio * 0.35).toFixed(2)));
    const ocrRequired = charLen < 40 || extractionQuality < 0.35;
    return {
      pageNumber: idx + 1,
      text: text.trim(),
      extractionQuality,
      ocrRequired,
      ocrConfidence: ocrRequired ? 0 : Math.round(78 + extractionQuality * 22)
    };
  });
  return {
    valid: true,
    sizeBytes: bytes.byteLength,
    estimatedPageCount,
    securityFlags,
    extractedPages
  };
}
function parseTextDocumentToPages(bookId, version, rawText, extractionMethod = "markdown") {
  const { sanitized, flags } = sanitizeUntrustedDocumentText(rawText);
  const rawSections = sanitized.split(/\n(?=#{1,2}\s+|\f)/).map((s) => s.trim()).filter(Boolean);
  const blocks = rawSections.length > 0 ? rawSections : [sanitized || "Empty document"];
  let currentChapter = "Overview";
  return blocks.map((block, idx) => {
    const headingMatch = block.match(/^#{1,3}\s+(.+)$/m);
    if (headingMatch) currentChapter = headingMatch[1].trim().slice(0, 120);
    const quality = block.length >= 40 ? 0.96 : 0.6;
    return {
      id: `${bookId}_v${version}_p${idx + 1}`,
      bookId,
      version,
      pageNumber: idx + 1,
      chapter: currentChapter,
      section: headingMatch ? headingMatch[1].trim().slice(0, 120) : `Section ${idx + 1}`,
      text: block.replace(/^#{1,3}\s+/gm, "").trim(),
      extractionMethod,
      extractionQuality: quality,
      ocrRequired: block.length < 25,
      ocrConfidence: block.length < 25 ? 45 : 98,
      ocrVerified: flags.length === 0 && block.length >= 25,
      needsAdminReview: flags.length > 0 || block.length < 25
    };
  });
}
function createIngestionJob(bookId, pages, batchSize = 3) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const ocrQueuedPages = pages.filter((p) => p.ocrRequired).map((p) => p.pageNumber);
  return {
    jobId: `job_${bookId}_${Date.now()}`,
    bookId,
    status: ocrQueuedPages.length > 0 ? "queued" : "completed",
    totalPages: pages.length,
    processedPages: pages.filter((p) => !p.ocrRequired).length,
    ocrQueuedPages,
    failedPages: [],
    batchSize: Math.max(1, batchSize),
    cursorPage: 0,
    retries: 0,
    startedAt: now,
    updatedAt: now
  };
}
async function processNextIngestionBatch(job, pages, ocrRunner) {
  const nextPages = pages.map((p) => ({ ...p }));
  const pending = job.ocrQueuedPages.slice(job.cursorPage, job.cursorPage + job.batchSize);
  if (pending.length === 0) {
    const anyReview2 = nextPages.some((p) => p.needsAdminReview);
    return {
      job: {
        ...job,
        status: job.failedPages.length > 0 ? "failed" : anyReview2 ? "needs_review" : "completed",
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      pages: nextPages
    };
  }
  const failedPages = new Set(job.failedPages);
  for (const pageNum of pending) {
    const idx = nextPages.findIndex((p) => p.pageNumber === pageNum);
    if (idx === -1) continue;
    const page = nextPages[idx];
    try {
      const result = ocrRunner ? await ocrRunner(page) : {
        text: page.text || `[Scanned page ${page.pageNumber} \u2014 run browser OCR or enter corrected transcript in Admin OCR Review before publishing.]`,
        confidence: page.text ? 62 : 25
      };
      const { sanitized } = sanitizeUntrustedDocumentText(result.text);
      const confidence = Math.max(0, Math.min(100, Math.round(result.confidence)));
      nextPages[idx] = {
        ...page,
        text: sanitized,
        extractionMethod: "ocr_tesseract",
        extractionQuality: Number((confidence / 100).toFixed(2)),
        ocrRequired: false,
        ocrConfidence: confidence,
        ocrVerified: false,
        // OCR ALWAYS requires human verification before marking verified
        needsAdminReview: confidence < 80 || sanitized.length < 30,
        errorMessage: void 0
      };
      failedPages.delete(pageNum);
    } catch (err) {
      failedPages.add(pageNum);
      nextPages[idx] = {
        ...page,
        needsAdminReview: true,
        errorMessage: err instanceof Error ? err.message : "OCR worker failed on this page."
      };
    }
  }
  const newCursor = job.cursorPage + pending.length;
  const processedPages = nextPages.filter((p) => !p.ocrRequired).length;
  const done = newCursor >= job.ocrQueuedPages.length;
  const anyReview = nextPages.some((p) => p.needsAdminReview);
  const status = failedPages.size > 0 && done ? "failed" : done ? anyReview ? "needs_review" : "completed" : "running";
  return {
    job: {
      ...job,
      cursorPage: newCursor,
      processedPages,
      failedPages: Array.from(failedPages),
      status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    },
    pages: nextPages
  };
}
var STOPWORDS = /* @__PURE__ */ new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "are",
  "was",
  "were",
  "have",
  "has",
  "had",
  "not",
  "but",
  "what",
  "when",
  "where",
  "which",
  "who",
  "how",
  "why",
  "into",
  "about",
  "their",
  "there",
  "they",
  "been",
  "will",
  "would",
  "should",
  "could",
  "may",
  "might",
  "can",
  "also",
  "than",
  "then",
  "its",
  "our",
  "your",
  "you",
  "his",
  "her",
  "all",
  "any",
  "both",
  "each"
]);
function tokenizeMedicalText(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).map((t) => t.replace(/^-+|-+$/g, "")).filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}
function hashTokenToBucket(token, dim = 64) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % dim;
}
function computeLocalEmbedding(text) {
  const vec = new Array(64).fill(0);
  const tokens = tokenizeMedicalText(text);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    vec[hashTokenToBucket(t, 64)] += 1;
    if (i + 1 < tokens.length) {
      vec[hashTokenToBucket(`${t}_${tokens[i + 1]}`, 64)] += 0.6;
    }
  }
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vec;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}
function cosineSimilarity(a, b) {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / Math.sqrt(normA * normB);
}
function chunkBookPages(book, pages, options) {
  const maxWords = options?.maxWords ?? 160;
  const overlapWords = options?.overlapWords ?? 30;
  const chunks = [];
  for (const page of pages) {
    const { sanitized, flags } = sanitizeUntrustedDocumentText(page.text);
    if (!sanitized) continue;
    const words = sanitized.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let start = 0;
    let chunkIdx = 0;
    while (start < words.length) {
      const end = Math.min(words.length, start + maxWords);
      const slice = words.slice(start, end).join(" ");
      const embeddingInput = `${book.specialty} ${page.chapter} ${page.section} ${slice}`;
      chunks.push({
        id: `${book.id}_v${book.version}_p${page.pageNumber}_c${chunkIdx}`,
        bookId: book.id,
        bookTitle: book.title,
        edition: book.edition,
        specialty: book.specialty,
        departmentSlug: book.departmentSlug,
        chapter: page.chapter,
        section: page.section,
        pageNumber: page.pageNumber,
        chunkIndex: chunkIdx,
        text: slice,
        sanitizedText: slice,
        tokenCount: end - start,
        embedding: computeLocalEmbedding(embeddingInput),
        embeddingModelVersion: LOCAL_EMBEDDING_MODEL_VERSION,
        ocrVerified: page.ocrVerified,
        ocrConfidence: page.ocrConfidence,
        licenseStatus: book.licenseStatus,
        accessLevel: book.accessLevel,
        status: book.status,
        injectionFlags: flags
      });
      if (end >= words.length) break;
      start = Math.max(start + 1, end - overlapWords);
      chunkIdx++;
    }
  }
  return chunks;
}
function retrieveBookChunks(opts) {
  const { sanitized: cleanQuery } = sanitizeUntrustedDocumentText(opts.query);
  const queryTokens = tokenizeMedicalText(cleanQuery);
  if (queryTokens.length === 0) return [];
  const queryVec = computeLocalEmbedding(cleanQuery);
  const allowedLevels = new Set(
    opts.allowedAccessLevels ?? ["public_open", "public_authenticated"]
  );
  const topK = opts.topK ?? 5;
  const minScore = opts.minScore ?? 0.14;
  const eligible = opts.chunks.filter((chunk) => {
    if (!opts.allowUnpublishedForAdmin && chunk.status !== "published") return false;
    if (!opts.allowUnpublishedForAdmin && !allowedLevels.has(chunk.accessLevel)) return false;
    if (opts.scope === "book" || opts.scope === "selected_books") {
      return Boolean(opts.targetBookIds?.includes(chunk.bookId));
    }
    if (opts.scope === "specialty" && opts.activeSpecialty) {
      return chunk.specialty.toLowerCase() === opts.activeSpecialty.toLowerCase() || chunk.departmentSlug.toLowerCase() === opts.activeSpecialty.toLowerCase();
    }
    return true;
  });
  const scored = eligible.map((chunk) => {
    const haystack = `${chunk.bookTitle} ${chunk.chapter} ${chunk.section} ${chunk.sanitizedText}`.toLowerCase();
    const docTokens = tokenizeMedicalText(haystack);
    const tokenSet = new Set(docTokens);
    let matches = 0;
    let tfBoost = 0;
    for (const qt of queryTokens) {
      if (tokenSet.has(qt)) {
        matches += 1;
        const occ = docTokens.filter((dt) => dt === qt).length;
        tfBoost += Math.min(3, occ) / (Math.min(3, occ) + 1.2);
      } else if (haystack.includes(qt)) {
        matches += 0.55;
      }
    }
    const coverage = matches / queryTokens.length;
    const keywordScore = Math.min(1, coverage * 0.72 + tfBoost / queryTokens.length * 0.28);
    const vectorScore = Math.max(0, cosineSimilarity(queryVec, chunk.embedding));
    let hybridScore = keywordScore * 0.68 + vectorScore * 0.32;
    if (opts.scope === "library" && opts.activeSpecialty && chunk.specialty.toLowerCase() === opts.activeSpecialty.toLowerCase()) {
      hybridScore *= 1.12;
    }
    return {
      chunk,
      keywordScore: Number(keywordScore.toFixed(4)),
      vectorScore: Number(vectorScore.toFixed(4)),
      hybridScore: Number(Math.min(1, hybridScore).toFixed(4))
    };
  });
  return scored.filter((s) => s.hybridScore >= minScore).sort((a, b) => b.hybridScore - a.hybridScore).slice(0, topK);
}
function detectCrossSourceConflicts(results) {
  const distinctBooks = /* @__PURE__ */ new Map();
  for (const r of results) {
    const key = `${r.chunk.bookId}@${r.chunk.edition}`;
    if (!distinctBooks.has(key)) distinctBooks.set(key, r);
  }
  if (distinctBooks.size < 2) return [];
  const entries = Array.from(distinctBooks.values());
  const first = entries[0];
  const second = entries[1];
  const contrastPattern = /\b(differs|controversial|older edition|updated|first-line|avoid|contraindicated|prefer|instead of)\b/i;
  if (contrastPattern.test(first.chunk.sanitizedText) || contrastPattern.test(second.chunk.sanitizedText)) {
    return [
      {
        topic: first.chunk.section || first.chunk.chapter,
        sources: entries.slice(0, 3).map((e) => ({
          bookTitle: e.chunk.bookTitle,
          edition: e.chunk.edition,
          pageNumber: e.chunk.pageNumber,
          snippet: e.chunk.sanitizedText.slice(0, 180)
        })),
        note: "Multiple indexed sources or editions address this topic with potentially differing emphasis \u2014 review each cited page directly."
      }
    ];
  }
  return [];
}
function buildGroundedRagAnswer(input) {
  const promptVersion = "cq-rag-v1.0.0";
  const disclaimer = input.mode === "mode_b_synthetic_case" ? "Synthetic educational study output only \u2014 not for real patient care, diagnosis, or prescriptions." : "Educational knowledge assistant grounded in authorized indexed sources \u2014 always verify with standard clinical guidelines and supervising faculty.";
  if (input.mode === "mode_c_cds_locked") {
    return {
      mode: "mode_c_cds_locked",
      grounded: false,
      refused: true,
      refusalReason: "Mode C (Real-Patient Clinician Decision Support) is disabled pending regulatory, legal, security, and independent clinical validation approvals.",
      retrievedFactsSummary: "",
      educationalExplanation: "Use Mode A (Medical Learning Assistant) for textbook Q&A or Mode B (Synthetic Case Analysis) for de-identified practice cases.",
      citations: [],
      conflicts: [],
      uncertaintyNote: "No real-patient diagnosis, medication dosing, or triage decision was generated.",
      providerUsed: "deterministic_extractive",
      promptVersion,
      injectionWarnings: [],
      disclaimer: "Locked governance gate: real-patient clinical decision support cannot be enabled via API keys or frontend toggles."
    };
  }
  const queryInjectionFlags = detectPromptInjectionSignals(input.query);
  const chunkInjectionFlags = Array.from(
    new Set(input.results.flatMap((r) => r.chunk.injectionFlags))
  );
  const injectionWarnings = Array.from(/* @__PURE__ */ new Set([...queryInjectionFlags, ...chunkInjectionFlags]));
  if (input.results.length === 0) {
    return {
      mode: input.mode,
      grounded: false,
      refused: true,
      refusalReason: "No relevant passage was found in the authorized indexed books for this question. CaseQuill will not invent textbook facts or citations.",
      retrievedFactsSummary: "",
      educationalExplanation: "Try broadening your search from a single book to the entire accessible library, rephrasing the medical term, or asking an administrator to index an authorized reference for this topic.",
      citations: [],
      conflicts: [],
      uncertaintyNote: "Insufficient indexed evidence \u2014 zero citations attached.",
      providerUsed: "deterministic_extractive",
      promptVersion,
      injectionWarnings,
      disclaimer
    };
  }
  const citations = input.results.map((r) => ({
    chunkId: r.chunk.id,
    bookId: r.chunk.bookId,
    bookTitle: r.chunk.bookTitle,
    edition: r.chunk.edition,
    specialty: r.chunk.specialty,
    chapter: r.chunk.chapter,
    section: r.chunk.section,
    pageNumber: r.chunk.pageNumber,
    excerpt: r.chunk.sanitizedText.slice(0, 320),
    score: r.hybridScore,
    ocrVerified: r.chunk.ocrVerified,
    ocrConfidence: r.chunk.ocrConfidence
  }));
  const unverifiedOcrCount = citations.filter((c) => !c.ocrVerified || c.ocrConfidence < 80).length;
  const conflicts = detectCrossSourceConflicts(input.results);
  const retrievedFactsSummary = citations.slice(0, 3).map(
    (c, i) => `[${i + 1}] ${c.bookTitle} (${c.edition}), ${c.chapter} \u2014 p.${c.pageNumber}: "${c.excerpt.trim()}"`
  ).join("\n\n");
  const educationalExplanation = input.externalExplanation?.trim() || (input.mode === "mode_b_synthetic_case" ? `Synthetic study synthesis from ${citations.length} matched section(s): compare the retrieved textbook criteria above against the synthetic history facts entered, list missing history/exam items clearly, and review each cited page directly before forming viva discussion points.` : `Grounded overview from ${citations.length} indexed source section(s): focus on the exact definitions, discriminating features, and clinical correlations quoted above from ${Array.from(new Set(citations.map((c) => c.bookTitle))).join(", ")}. Click any citation below to open the original page.`);
  const uncertaintyBits = [];
  if (citations[0].score < 0.35) {
    uncertaintyBits.push("Moderate keyword/semantic match \u2014 verify context on the cited page.");
  }
  if (unverifiedOcrCount > 0) {
    uncertaintyBits.push(
      `${unverifiedOcrCount} citation(s) originate from OCR-processed pages pending full verification \u2014 inspect the original page.`
    );
  }
  if (conflicts.length > 0) {
    uncertaintyBits.push("Multiple sources/editions matched \u2014 compare differing notes side by side.");
  }
  return {
    mode: input.mode,
    grounded: true,
    refused: false,
    retrievedFactsSummary,
    educationalExplanation,
    citations,
    conflicts,
    uncertaintyNote: uncertaintyBits.join(" ") || "All citations map directly to indexed pages inside your authorized library.",
    providerUsed: input.providerUsed ?? "deterministic_extractive",
    promptVersion,
    injectionWarnings,
    disclaimer
  };
}
function makeSeedBook(id, title, specialty, departmentSlug, edition, year, description, tags, chapters) {
  const now = "2026-12-26T00:00:00.000Z";
  const book = {
    id,
    title,
    author: "CaseQuill Editorial Study Collective",
    publisher: "CaseQuill Open Medical Notes",
    edition,
    publicationYear: year,
    isbn: `CQ-OPEN-${departmentSlug.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6)}-${year}`,
    language: "English",
    specialty,
    departmentSlug,
    category: "Bedside History & Core Concepts",
    description,
    tags,
    sourceInfo: "Original open educational reference summary authored for MBBS/intern study.",
    licenseStatus: "casequill_authored_open",
    permissionDetails: "CaseQuill CC-BY-4.0 open educational study material \u2014 free for offline reading & citation.",
    accessLevel: "public_open",
    status: "published",
    version: 1,
    pageCount: chapters.length,
    sha256: `open_ref_${id}_v1`,
    uploadedBy: "editorial_system",
    reviewedBy: "clinical_reviewer_pending_faculty_signoff",
    reviewedAt: now,
    createdAt: now,
    updatedAt: now
  };
  const pages = chapters.map((ch, idx) => ({
    id: `${id}_v1_p${idx + 1}`,
    bookId: id,
    version: 1,
    pageNumber: idx + 1,
    chapter: ch.chapter,
    section: ch.section,
    text: ch.text,
    extractionMethod: "markdown",
    extractionQuality: 1,
    ocrRequired: false,
    ocrConfidence: 100,
    ocrVerified: true,
    needsAdminReview: false
  }));
  return { book, pages };
}
var SEEDED_OPEN_MEDICAL_LIBRARY = [
  makeSeedBook(
    "cq-ref-medicine-v1",
    "General Medicine Bedside Companion",
    "General Medicine",
    "general-medicine",
    "Open Ed. 2026",
    2026,
    "Structured history-taking, acute vs chronic inflammation basics, dyspnoea approach, and systematic bedside examination notes for MBBS medicine postings.",
    ["dyspnoea", "heart failure", "chest pain", "inflammation", "medicine", "exam"],
    [
      {
        chapter: "Chapter 1: General Pathology & Fever",
        section: "Acute vs Chronic Inflammation",
        text: "Acute inflammation is a rapid vascular and cellular host response to injury or infection lasting minutes to days. Hallmarks include vasodilation, increased vascular permeability leading to exudative oedema, and predominant neutrophil infiltration. Chronic inflammation develops over weeks to months from persistent infection, autoimmune disease, or prolonged toxin exposure, characterized by lymphocytes, macrophages, plasma cells, tissue destruction, and simultaneous attempts at repair including angiogenesis and fibrosis."
      },
      {
        chapter: "Chapter 2: Cardiorespiratory History",
        section: "Exertional Dyspnoea & Heart Failure Clues",
        text: "Evaluate dyspnoea by onset, progression, orthopnoea (pillow count), paroxysmal nocturnal dyspnoea, bilateral pitting pedal oedema, chest pain, palpitations, and cough with sputum. Key bedside discriminators include raised JVP, displaced apex beat, S3 gallop, basal fine crepitations, pallor, icterus, cyanosis, clubbing, and oxygen saturation. Remember: never record an unexamined sign as normal; explicitly document Not examined or Not asked."
      },
      {
        chapter: "Chapter 3: Renal & Diabetic Context",
        section: "Fever with Flank Pain",
        text: "In acute unilateral flank pain with dysuria and chills, key differential considerations include acute pyelonephritis and ureteric calculus with secondary infection. Diabetes mellitus increases risk for complicated infections such as emphysematous pyelonephritis or renal abscess, requiring prompt clinical evaluation, urinalysis, urine culture before antimicrobials where appropriate, and imaging to exclude urinary tract obstruction."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-medicine-archive",
    "General Medicine Quick Revision (2024 Summary)",
    "General Medicine",
    "general-medicine",
    "Rev. Ed. 2024",
    2024,
    "Earlier edition quick-revision summary illustrating edition comparison and citation verification during ward study.",
    ["dyspnoea", "inflammation", "revision", "medicine"],
    [
      {
        chapter: "Section 1: Inflammation Review",
        section: "Acute vs Chronic Inflammation (2024 Note)",
        text: "Older edition quick note: Acute inflammation is classically associated with rubor, calor, tumor, dolor, and functio laesa with neutrophil predominance. Chronic inflammation differs by mononuclear infiltrate (macrophages, lymphocytes) and progressive fibrosis or granuloma formation in specific infections such as tuberculosis."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-surgery-v1",
    "General Surgery Ward & Examination Guide",
    "General Surgery",
    "general-surgery",
    "Open Ed. 2026",
    2026,
    "Systematic surgical history for pain, swellings, ulcers, hernia examination, acute abdomen, and pre-operative checklist essentials.",
    ["surgery", "swelling", "hernia", "ulcer", "pain", "acute abdomen"],
    [
      {
        chapter: "Chapter 1: Swellings & Hernia",
        section: "Bedside Lump Examination Framework",
        text: "Assess every surgical swelling systematically: site, size, shape, surface, edge, consistency, temperature, tenderness, fluctuation, transillumination, pulsatility, compressibility, reducibility, and cough impulse. For groin swellings, distinguish inguinal versus femoral hernia relative to the pubic tubercle and evaluate reducibility, skin changes, and signs of obstruction such as bilious vomiting or obstipation."
      },
      {
        chapter: "Chapter 2: Acute Abdomen & Pain",
        section: "Surgical Pain History",
        text: "Characterize abdominal pain using site, onset, character, radiation, severity, progression, aggravating and relieving factors, and associated vomiting, fever, bowel habit changes, or passage of flatus. Always document anaesthesia history, prior abdominal surgeries, and distal neurovascular status in trauma or limb cases."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-obgyn-v1",
    "Obstetrics & Gynaecology Clinical Reference",
    "OBGYN",
    "obstetrics-gynaecology",
    "Open Ed. 2026",
    2026,
    "Conditional antenatal, labour, postnatal, and gynaecological history frameworks with consent-sensitive examination principles.",
    ["obgyn", "pregnancy", "antenatal", "menstrual", "lmp", "obstetric"],
    [
      {
        chapter: "Chapter 1: Obstetric History",
        section: "Gravida, Para & Gestational Age",
        text: "Document gravida, para, living children, abortions, last menstrual period (LMP), cycle regularity, and gestational age calculated with first-trimester ultrasound verification when available. Screen antenatal history for blood pressure elevation, headache, visual blurring, swelling, vaginal bleeding, and foetal movements. Obtain explicit informed consent and ensure a chaperone before intimate examinations."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-paeds-v1",
    "Paediatrics Growth, Immunization & History Notes",
    "Paediatrics",
    "paediatrics",
    "Open Ed. 2026",
    2026,
    "Age-appropriate paediatric history covering birth, neonatal, feeding, immunization, growth, and developmental milestones.",
    ["paediatrics", "immunization", "milestones", "growth", "child"],
    [
      {
        chapter: "Chapter 1: Paediatric Assessment",
        section: "Core History Domains",
        text: "Record age in exact units (days/months/years), birth weight, antenatal and perinatal events, neonatal NICU admissions, exclusive breastfeeding and complementary feeding history, immunization status verified against the card, and gross motor, fine motor, language, and social milestones. Never apply adult vital sign ranges to children."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-ortho-v1",
    "Orthopaedics Trauma & Limb Examination",
    "Orthopaedics",
    "orthopaedics",
    "Open Ed. 2026",
    2026,
    "Mechanism of injury, deformity, open vs closed skin checks, and mandatory distal neurovascular examination steps.",
    ["orthopaedics", "fracture", "trauma", "neurovascular", "limb"],
    [
      {
        chapter: "Chapter 1: Trauma Assessment",
        section: "Mechanism & Neurovascular Integrity",
        text: "Always record the exact mechanism and time of injury, affected side (laterality), pain, swelling, deformity, overlying skin integrity to exclude open fractures, and active/passive range of motion when safe. Distal pulses, capillary refill, motor power, and sensory intactness must be documented individually \u2014 never assumed normal."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-psych-v1",
    "Psychiatry Mental Status Examination Essentials",
    "Psychiatry",
    "psychiatry",
    "Open Ed. 2026",
    2026,
    "Structured MSE domains, substance-use history, capacity considerations, and clinician-completed risk documentation.",
    ["psychiatry", "mse", "mental status", "capacity", "history"],
    [
      {
        chapter: "Chapter 1: Mental Status Examination",
        section: "Domains & Safe Documentation",
        text: "Systematically record appearance and behaviour, psychomotor activity, speech, mood (subjective) and affect (objective), thought form and content, perception, cognition/orientation, insight, and judgment. Structured risk assessments must reflect direct clinician evaluation \u2014 never inferred automatically from incomplete notes."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-ent-v1",
    "ENT Clinical History & Bedside Inspection",
    "ENT",
    "ent",
    "Open Ed. 2026",
    2026,
    "Ear, nose, throat, voice, and balance complaint checklists paired with otoscopy and neck examination notes.",
    ["ent", "ear", "hearing", "vertigo", "throat", "nose"],
    [
      {
        chapter: "Chapter 1: Ear & Balance",
        section: "Otalgia, Discharge & Hearing Loss",
        text: "Clarify laterality, onset, nature of ear discharge (watery, mucopurulent, foul-smelling, blood-stained), conductive vs sensorineural hearing loss clues, tinnitus, and episodic vertigo duration with positional triggers. Pair history with otoscopic findings, nasal septum/turbinate inspection, oral cavity, oropharynx, and neck node palpation."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-ophth-v1",
    "Ophthalmology Visual History & Acuity Guide",
    "Ophthalmology",
    "ophthalmology",
    "Open Ed. 2026",
    2026,
    "Visual acuity per eye, painful vs painless vision loss triage, pupils, extraocular movements, and IOP rules.",
    ["ophthalmology", "vision", "visual acuity", "eye", "red eye", "iop"],
    [
      {
        chapter: "Chapter 1: Eye History & Acuity",
        section: "Painful vs Painless Vision Change",
        text: "Distinguish sudden vs gradual and painful vs painless visual loss, and record visual acuity separately for right eye (OD) and left eye (OS). Examine pupillary light reflexes (including RAPD), extraocular movements, visual fields, anterior segment, and fundus. Record intraocular pressure (IOP) only when directly measured."
      }
    ]
  ),
  makeSeedBook(
    "cq-ref-derm-v1",
    "Dermatology Morphology & Lesion Description",
    "Dermatology",
    "dermatology",
    "Open Ed. 2026",
    2026,
    "Structured lesion descriptors including morphology, distribution, colour, border, exposure history, and consent rules.",
    ["dermatology", "skin", "lesion", "rash", "morphology"],
    [
      {
        chapter: "Chapter 1: Describing Skin Lesions",
        section: "Site, Morphology & Exposure History",
        text: "Describe primary morphology (macule, papule, plaque, vesicle, bulla, pustule, nodule), secondary changes (scale, crust, erosion, ulcer), colour, border, size, configuration, and anatomical distribution. Always ask about onset, progression, itching/pain, new medications, occupational exposures, and obtain explicit consent before storing clinical images."
      }
    ]
  )
];

// packages/composer/src/index.ts
function isComplaintList(val) {
  return Array.isArray(val) && val.every((item) => typeof item === "object" && item !== null && "complaint" in item);
}
function isInvestigationList(val) {
  return Array.isArray(val) && val.every((item) => typeof item === "object" && item !== null && "testName" in item);
}
function formatFactLine(field, fact) {
  const state = fact?.factState ?? "not_entered";
  const stateLabel = getFactStateLabel(state);
  if (!fact || state === "not_entered") {
    return {
      fieldId: field.id,
      label: field.label,
      factState: "not_entered",
      renderedText: "Not entered",
      isGap: true
    };
  }
  if (state === "not_asked" || state === "not_examined" || state === "not_available" || state === "not_applicable") {
    const suffix = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : "";
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${stateLabel}${suffix}`,
      isGap: state !== "not_applicable"
    };
  }
  if (state === "negative") {
    if (typeof fact.value === "string" && fact.value.trim() && fact.value.trim().toLowerCase() !== "negative") {
      return {
        fieldId: field.id,
        label: field.label,
        factState: "negative",
        renderedText: `Negative \u2014 ${fact.value.trim()}`,
        isGap: false
      };
    }
    const detail = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : "";
    return {
      fieldId: field.id,
      label: field.label,
      factState: "negative",
      renderedText: `Negative${detail}`,
      isGap: false
    };
  }
  const prefix = state === "needs_review" ? "[Needs review] " : state === "conflicting" ? "[Conflicting] " : "";
  if (field.inputType === "complaints_list" && isComplaintList(fact.value)) {
    const validComplaints = fact.value.filter((c) => c.complaint.trim().length > 0);
    if (validComplaints.length === 0) {
      return {
        fieldId: field.id,
        label: field.label,
        factState: "not_entered",
        renderedText: "Not entered",
        isGap: true
      };
    }
    const formatted = validComplaints.map(
      (c, idx) => `${idx + 1}. ${c.complaint.trim()}${c.duration.trim() ? ` \u2014 ${c.duration.trim()}` : ""}`
    ).join("; ");
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${formatted}`,
      isGap: state !== "present"
    };
  }
  if (field.inputType === "investigations_list" && isInvestigationList(fact.value)) {
    const validInvestigations = fact.value.filter(
      (inv) => inv.testName.trim().length > 0 || inv.resultText.trim().length > 0
    );
    if (validInvestigations.length === 0) {
      return {
        fieldId: field.id,
        label: field.label,
        factState: "not_entered",
        renderedText: "Not entered",
        isGap: true
      };
    }
    const formatted = validInvestigations.map(
      (inv) => `${inv.testName.trim() || "Test"}: ${inv.resultText.trim() || "Not entered"}${inv.unit?.trim() ? ` ${inv.unit.trim()}` : ""}${inv.enteredDate?.trim() ? ` (${inv.enteredDate.trim()})` : ""}`
    ).join("; ");
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${formatted}`,
      isGap: state !== "present"
    };
  }
  if (field.inputType === "fact_sign") {
    const detail = fact.detailNote?.trim() ? ` \u2014 ${fact.detailNote.trim()}` : "";
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: `${prefix}${stateLabel}${detail}`,
      isGap: state !== "present"
    };
  }
  const rawValue = fact.value === null || fact.value === void 0 ? "" : String(fact.value).trim();
  if (!rawValue) {
    return {
      fieldId: field.id,
      label: field.label,
      factState: state,
      renderedText: state === "present" ? "Not entered" : stateLabel,
      isGap: true
    };
  }
  const unitSuffix = field.unit && !rawValue.includes(field.unit) ? ` ${field.unit}` : "";
  return {
    fieldId: field.id,
    label: field.label,
    factState: state,
    renderedText: `${prefix}${rawValue}${unitSuffix}`,
    isGap: state !== "present"
  };
}
function composeCaseSheet(record, template) {
  const sortedSections = [...template.sections].sort((a, b) => a.order - b.order);
  const sortedFields = [...template.fields].sort((a, b) => a.displayOrder - b.displayOrder);
  const sections = sortedSections.map((section) => {
    const sectionFields = sortedFields.filter((f) => f.sectionId === section.id);
    return {
      sectionId: section.id,
      title: section.title,
      lines: sectionFields.map((field) => formatFactLine(field, record.facts[field.id]))
    };
  });
  return {
    caseRef: record.caseRef,
    title: record.title.trim() || `Untitled ${template.name}`,
    departmentName: template.departmentName,
    templateName: template.name,
    templateVersion: template.version,
    reviewNotice: template.reviewNotice,
    isSyntheticSample: record.isSyntheticSample,
    composedAt: record.updatedAt,
    disclaimer: "User-prepared learning/documentation note \u2014 verify before use",
    sections
  };
}
function composeISBAR(record, template, presenterLabel) {
  const identifyParts = [`Case ref ${record.caseRef}`, `${template.departmentName} (${template.name})`];
  if (presenterLabel?.trim()) {
    identifyParts.push(`Prepared by ${presenterLabel.trim()}`);
  }
  if (record.isSyntheticSample) {
    identifyParts.push("SYNTHETIC \u2014 NOT A REAL PATIENT");
  }
  const situationParts = [];
  const complaintsFact = record.facts["history.presenting_complaints"];
  if (complaintsFact?.factState === "present" && isComplaintList(complaintsFact.value) && complaintsFact.value.length > 0) {
    situationParts.push(
      complaintsFact.value.map((c) => `${c.complaint}${c.duration.trim() ? ` (${c.duration.trim()})` : ""}`).join(", ")
    );
  }
  const vitalsSummary = [];
  for (const vitalId of ["exam.vital_pulse", "exam.vital_bp", "exam.vital_spo2", "exam.vital_temp"]) {
    const field = template.fields.find((f) => f.id === vitalId);
    const fact = record.facts[vitalId];
    if (field && fact?.factState === "present" && fact.value !== null && String(fact.value).trim()) {
      vitalsSummary.push(`${field.label} ${fact.value}${field.unit ? ` ${field.unit}` : ""}`);
    }
  }
  if (vitalsSummary.length > 0) {
    situationParts.push(`Vitals entered: ${vitalsSummary.join(", ")}.`);
  }
  const hpiFact = record.facts["history.hpi_course"];
  if (hpiFact?.factState === "present" && typeof hpiFact.value === "string" && hpiFact.value.trim()) {
    situationParts.push(hpiFact.value.trim());
  }
  const backgroundParts = [];
  for (const bgId of [
    "history.past_history",
    "history.personal_family_history",
    "history.medication_history",
    "history.allergy_history"
  ]) {
    const fact = record.facts[bgId];
    if (!fact) continue;
    if ((fact.factState === "present" || fact.factState === "negative") && typeof fact.value === "string" && fact.value.trim()) {
      backgroundParts.push(fact.value.trim());
    }
  }
  const assessmentFact = record.facts["assessment.user_assessment"];
  const assessmentText = assessmentFact?.factState === "present" && typeof assessmentFact.value === "string" && assessmentFact.value.trim() ? assessmentFact.value.trim() : "";
  const requestFact = record.facts["assessment.user_request_plan"];
  const requestText = requestFact?.factState === "present" && typeof requestFact.value === "string" && requestFact.value.trim() ? requestFact.value.trim() : "";
  return {
    caseRef: record.caseRef,
    safetyBanner: "User-prepared handover draft \u2014 verify before use",
    identify: {
      state: "entered",
      text: identifyParts.join(" \u2022 ")
    },
    situation: situationParts.length > 0 ? { state: "entered", text: situationParts.join(" ") } : { state: "not_entered", text: "Not entered" },
    background: backgroundParts.length > 0 ? { state: "entered", text: backgroundParts.join(" ") } : { state: "not_entered", text: "Not entered" },
    assessment: assessmentText ? { state: "entered", text: assessmentText } : { state: "not_entered", text: "Not entered" },
    request: requestText ? { state: "entered", text: requestText } : { state: "not_entered", text: "Not entered" }
  };
}
function composeCueCard(record, template) {
  const chiefComplaints = [];
  const complaintsFact = record.facts["history.presenting_complaints"];
  if (complaintsFact?.factState === "present" && isComplaintList(complaintsFact.value)) {
    for (const c of complaintsFact.value) {
      chiefComplaints.push(`${c.complaint}${c.duration.trim() ? ` (${c.duration.trim()})` : ""}`);
    }
  }
  const vitals = [];
  for (const field of template.fields) {
    if (!field.outputMappings.includes("cue_vitals")) continue;
    const fact = record.facts[field.id];
    if (fact?.factState === "present" && fact.value !== null && String(fact.value).trim()) {
      vitals.push({
        label: field.label,
        value: `${fact.value}${field.unit ? ` ${field.unit}` : ""}`
      });
    }
  }
  const positiveFindings = [];
  const pertinentNegatives = [];
  for (const field of template.fields) {
    const fact = record.facts[field.id];
    if (!fact) continue;
    if (field.outputMappings.includes("cue_positives") && fact.factState === "present") {
      if (field.inputType === "fact_sign") {
        const detail = fact.detailNote?.trim() ? ` (${fact.detailNote.trim()})` : "";
        positiveFindings.push(`${field.label}: Present${detail}`);
      } else if (typeof fact.value === "string" && fact.value.trim()) {
        positiveFindings.push(`${field.label}: ${fact.value.trim()}`);
      }
    }
    if (field.outputMappings.includes("cue_negatives") && fact.factState === "negative") {
      pertinentNegatives.push(`${field.label}: Negative`);
    }
  }
  return {
    caseRef: record.caseRef,
    title: record.title.trim() || template.name,
    chiefComplaints,
    vitals,
    positiveFindings,
    pertinentNegatives,
    footerNotice: "Shows only fields you entered. No examiner answers or diagnoses are generated."
  };
}

// packages/templates/src/medicine/long-case.v1.json
var long_case_v1_default = {
  templateId: "medicine.long_case",
  departmentSlug: "general-medicine",
  departmentName: "General Medicine",
  slug: "medicine-long-case",
  name: "Medicine Long Case",
  caseType: "long",
  version: 1,
  reviewStatus: "review_pending",
  reviewNotice: "Draft template \u2014 clinical review pending",
  authorRole: "Prototype seed from PRD & Stitch specs (clinician authoring pending)",
  reviewerRole: null,
  reviewDate: null,
  sections: [
    {
      id: "presenting_complaints",
      order: 1,
      title: "1. Presenting complaints",
      shortTitle: "Complaints",
      category: "history",
      description: "Chief complaints and duration in chronological order, entered by you."
    },
    {
      id: "hpi",
      order: 2,
      title: "2. History of presenting illness",
      shortTitle: "HPI",
      category: "history",
      description: "Onset, progression, and explicit pertinent negatives. Never leave blank items assumed negative."
    },
    {
      id: "past_personal_family",
      order: 3,
      title: "3. Past, personal & family history",
      shortTitle: "Past & family",
      category: "history",
      description: "Relevant past illness, personal habits, and family history entered from your notes."
    },
    {
      id: "medication_allergy",
      order: 4,
      title: "4. Medication & allergy history",
      shortTitle: "Meds & allergy",
      category: "history",
      description: "Current medicines and known allergies reported. CaseQuill never suggests prescriptions or dosages."
    },
    {
      id: "general_exam",
      order: 5,
      title: "5. General examination & vitals",
      shortTitle: "General exam",
      category: "examination",
      description: "Record only what you actually measured or examined. Blank items stay marked Not entered."
    },
    {
      id: "systemic_exam",
      order: 6,
      title: "6. Systemic examination",
      shortTitle: "Systemic exam",
      category: "examination",
      description: "Cardiovascular, respiratory, and other systemic findings examined by you."
    },
    {
      id: "investigations",
      order: 7,
      title: "7. Investigations (text summary)",
      shortTitle: "Investigations",
      category: "investigations",
      description: "Text-entered summaries only. No image uploads, OCR, or automated report interpretation."
    },
    {
      id: "assessment_plan",
      order: 8,
      title: "8. Your assessment & plan",
      shortTitle: "Your summary",
      category: "summary",
      description: "Written strictly by you for study or handover. CaseQuill never generates diagnoses or treatment plans.",
      isUserWrittenOnly: true
    }
  ],
  fields: [
    {
      id: "history.presenting_complaints",
      label: "Presenting complaints & duration",
      helpText: "Add each complaint with its duration. Do not enter patient names or hospital IDs.",
      sectionId: "presenting_complaints",
      inputType: "complaints_list",
      requirement: "required",
      importance: "essential",
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 1,
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.onset_pattern",
      label: "Onset pattern",
      sectionId: "hpi",
      inputType: "radio_inline",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "sudden", label: "Sudden" },
        { value: "gradual", label: "Gradual" },
        { value: "recurrent", label: "Recurrent" },
        { value: "unknown", label: "Unknown" }
      ],
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 2,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.course_trend",
      label: "Course trend",
      sectionId: "hpi",
      inputType: "segmented",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "improving", label: "Improving" },
        { value: "static", label: "Static" },
        { value: "worsening", label: "Worsening" },
        { value: "fluctuating", label: "Fluctuating" }
      ],
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 3,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.hpi_course",
      label: "Course & progression (entered by you)",
      placeholder: "Describe onset, progression, relieving/aggravating factors...",
      sectionId: "hpi",
      inputType: "textarea",
      requirement: "required",
      importance: "essential",
      quickPresets: ["Onset", "Progression", "Aggravating", "Relieving", "Associated"],
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 4,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.hpi_orthopnoea",
      label: "Orthopnoea",
      helpText: "Select explicit state; never preselected.",
      sectionId: "hpi",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_asked", "not_entered", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 5,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "history.hpi_chest_pain",
      label: "Chest pain",
      helpText: "Mark Negative only if explicitly asked and denied.",
      sectionId: "hpi",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_asked", "not_entered", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 6,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "history.comorbidities",
      label: "Reported comorbidities",
      sectionId: "past_personal_family",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "htn", label: "Hypertension" },
        { value: "dm", label: "Diabetes" },
        { value: "cad", label: "CAD / Heart" },
        { value: "copd_asthma", label: "Asthma / COPD" },
        { value: "ckd", label: "CKD" },
        { value: "thyroid", label: "Thyroid" },
        { value: "tb_past", label: "TB (past)" },
        { value: "other", label: "Other" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 7,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.personal_habits",
      label: "Personal history checked",
      sectionId: "past_personal_family",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "optional",
      options: [
        { value: "tobacco", label: "Tobacco / Smoking" },
        { value: "alcohol", label: "Alcohol" },
        { value: "mixed_diet", label: "Mixed diet" },
        { value: "veg_diet", label: "Veg diet" },
        { value: "sleep_issue", label: "Sleep change" },
        { value: "none_reported", label: "None reported" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 8,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.past_history",
      label: "Relevant past history",
      placeholder: "Previous hospitalisations, rheumatic fever, chronic illness...",
      sectionId: "past_personal_family",
      inputType: "textarea",
      requirement: "required",
      importance: "essential",
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 9,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.personal_family_history",
      label: "Personal & family history notes",
      placeholder: "Diet, sleep, smoking/alcohol if asked, relevant family history...",
      sectionId: "past_personal_family",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 10,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.allergy_status",
      label: "Drug allergy status",
      sectionId: "medication_allergy",
      inputType: "radio_inline",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "reported", label: "Allergy reported" },
        { value: "none_reported", label: "None reported" },
        { value: "unknown", label: "Unknown" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 11,
      outputMappings: ["case_sheet", "isbar_background"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.medication_history",
      label: "Current medications (entered by you)",
      placeholder: "List medicines reported by patient/records if known...",
      sectionId: "medication_allergy",
      inputType: "text",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 12,
      outputMappings: ["case_sheet", "isbar_background"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.allergy_history",
      label: "Drug & allergy details",
      placeholder: "e.g., No known drug allergies reported",
      sectionId: "medication_allergy",
      inputType: "text",
      requirement: "required",
      importance: "essential",
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 13,
      outputMappings: ["case_sheet", "isbar_background"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_pulse",
      label: "Pulse",
      placeholder: "Not entered",
      sectionId: "general_exam",
      inputType: "range_slider",
      min: 30,
      max: 200,
      step: 1,
      milestones: [60, 80, 100, 130],
      requirement: "optional",
      importance: "recommended",
      unit: "/min",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 14,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_bp",
      label: "Blood pressure (BP)",
      placeholder: "e.g., 120/80",
      sectionId: "general_exam",
      inputType: "bp_pair",
      requirement: "optional",
      importance: "recommended",
      unit: "mmHg",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 15,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_rr",
      label: "Respiratory rate (RR)",
      placeholder: "Not entered",
      sectionId: "general_exam",
      inputType: "range_slider",
      min: 8,
      max: 60,
      step: 1,
      milestones: [14, 18, 24, 30],
      requirement: "optional",
      importance: "recommended",
      unit: "/min",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 16,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_spo2",
      label: "SpO2",
      placeholder: "Not entered",
      sectionId: "general_exam",
      inputType: "range_slider",
      min: 60,
      max: 100,
      step: 1,
      milestones: [88, 92, 95, 100],
      requirement: "optional",
      importance: "recommended",
      unit: "%",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 17,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_temp",
      label: "Temperature",
      placeholder: "Not entered",
      sectionId: "general_exam",
      inputType: "range_slider",
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      requirement: "optional",
      importance: "recommended",
      unit: "\xB0F",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 18,
      outputMappings: ["case_sheet", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.sign_pallor",
      label: "Pallor",
      helpText: "Candidate bedside sign \u2014 explicit state required (draft pending clinician review).",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 19,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_icterus",
      label: "Icterus",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 20,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_cyanosis",
      label: "Cyanosis",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 21,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_clubbing",
      label: "Clubbing",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 22,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_lymphadenopathy",
      label: "Lymphadenopathy",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 23,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_pedal_oedema",
      label: "Pedal oedema",
      sectionId: "general_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_examined", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 24,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.cvs_findings",
      label: "CVS signs checked",
      sectionId: "systemic_exam",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "s1_s2", label: "S1/S2 heard" },
        { value: "murmur", label: "Murmur / added" },
        { value: "jvp", label: "JVP raised" },
        { value: "heave_thrill", label: "Heave / thrill" },
        { value: "apex_shift", label: "Apex shifted" },
        { value: "not_auscultated", label: "Not auscultated" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "needs_review"],
      displayOrder: 25,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.system_cvs",
      label: "Cardiovascular system (CVS) notes",
      placeholder: "Inspection, palpation, auscultation findings examined by you...",
      sectionId: "systemic_exam",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      quickPresets: ["Inspection", "Palpation", "Apex", "Auscultation"],
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "needs_review"],
      displayOrder: 26,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.resp_findings",
      label: "Respiratory signs checked",
      sectionId: "systemic_exam",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "equal_ae", label: "Equal air entry" },
        { value: "vesicular", label: "Vesicular sounds" },
        { value: "crackles", label: "Crackles / creps" },
        { value: "wheeze", label: "Wheeze / rhonchi" },
        { value: "dull_perc", label: "Dull percussion" },
        { value: "not_auscultated", label: "Not auscultated" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "needs_review"],
      displayOrder: 27,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.system_respiratory",
      label: "Respiratory system notes",
      placeholder: "Air entry, breath sounds, added sounds if examined...",
      sectionId: "systemic_exam",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      quickPresets: ["Air entry", "Percussion", "Breath sounds", "Added sounds"],
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "needs_review"],
      displayOrder: 28,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "investigations.available_types",
      label: "Reports available",
      sectionId: "investigations",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "cbc", label: "CBC" },
        { value: "rft", label: "RFT / Electrolytes" },
        { value: "lft", label: "LFT" },
        { value: "ecg", label: "ECG" },
        { value: "cxr", label: "Chest X-ray" },
        { value: "urine", label: "Urine" }
      ],
      applicableFactStates: ["present", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_available", "not_applicable"],
      displayOrder: 29,
      outputMappings: ["case_sheet", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "investigations.entries",
      label: "Lab / investigation entries (text only)",
      helpText: "Type test name and result manually. Do not upload photos or lab PDFs.",
      sectionId: "investigations",
      inputType: "investigations_list",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_available", "not_applicable"],
      displayOrder: 30,
      outputMappings: ["case_sheet", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "investigations.ecg_cxr_summary",
      label: "ECG / Chest X-ray text summary",
      placeholder: "Text summary only if available and reviewed by you...",
      sectionId: "investigations",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      quickPresets: ["ECG rate/rhythm", "CXR findings", "Pending"],
      applicableFactStates: ["present", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_available", "not_applicable"],
      displayOrder: 31,
      outputMappings: ["case_sheet", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "assessment.user_assessment",
      label: "Your assessment (written by you)",
      helpText: "CaseQuill never auto-generates diagnoses or clinical impressions. Leave blank to keep as Not entered.",
      placeholder: "Write your own clinical impression for viva or handover...",
      sectionId: "assessment_plan",
      inputType: "textarea",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "needs_review"],
      displayOrder: 32,
      outputMappings: ["case_sheet", "isbar_assessment", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "assessment.user_request_plan",
      label: "Your request / learning plan (written by you)",
      helpText: "Used for ISBAR R (Request) only if entered by you; otherwise stays Not entered.",
      placeholder: "Write your own handover request or discussion points...",
      sectionId: "assessment_plan",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "needs_review"],
      displayOrder: 33,
      outputMappings: ["case_sheet", "isbar_request", "presentation"],
      sharingSensitivity: "standard"
    }
  ]
};

// packages/templates/src/medicine/short-case.v1.json
var short_case_v1_default = {
  templateId: "medicine.short_case",
  departmentSlug: "general-medicine",
  departmentName: "General Medicine",
  slug: "medicine-short-case",
  name: "Medicine Short Case",
  caseType: "short",
  version: 1,
  reviewStatus: "draft",
  reviewNotice: "Draft template \u2014 clinical review pending",
  authorRole: "Product Architecture Draft (Pending Clinician Author & Reviewer Sign-off)",
  reviewerRole: null,
  reviewDate: null,
  sections: [
    {
      id: "focused_history",
      order: 1,
      title: "1. Focused Presenting History",
      shortTitle: "History",
      category: "history",
      description: "Concise presenting complaints and targeted bedside history for short-case presentation."
    },
    {
      id: "focused_exam",
      order: 2,
      title: "2. General & Focused System Examination",
      shortTitle: "Examination",
      category: "examination",
      description: "Record only what was actually measured or examined. Blank fields stay Not entered."
    },
    {
      id: "user_summary",
      order: 3,
      title: "3. Student Summary & Discussion Notes (User-Written Only)",
      shortTitle: "Summary",
      category: "summary",
      description: "Write your own focused summary and questions to clarify with faculty. CaseQuill never generates diagnoses or treatment plans.",
      isUserWrittenOnly: true
    }
  ],
  fields: [
    {
      id: "history.presenting_complaints",
      label: "Chief complaints & duration",
      helpText: "Add symptoms in chronological order with duration.",
      sectionId: "focused_history",
      inputType: "complaints_list",
      requirement: "required",
      importance: "essential",
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 1,
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.onset_pattern",
      label: "Onset pattern",
      sectionId: "focused_history",
      inputType: "radio_inline",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "sudden", label: "Sudden" },
        { value: "gradual", label: "Gradual" },
        { value: "recurrent", label: "Recurrent" },
        { value: "unknown", label: "Unknown" }
      ],
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 2,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.comorbidities",
      label: "Key comorbidities",
      sectionId: "focused_history",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "htn", label: "HTN" },
        { value: "dm", label: "Diabetes" },
        { value: "cad", label: "CAD / Heart" },
        { value: "copd", label: "Asthma / COPD" },
        { value: "ckd", label: "CKD" },
        { value: "other", label: "Other" }
      ],
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 3,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.hpi_course",
      label: "Focused history of presenting illness",
      placeholder: "Brief onset, progression, and key associated symptoms entered by you...",
      sectionId: "focused_history",
      inputType: "textarea",
      requirement: "required",
      importance: "essential",
      quickPresets: ["Onset", "Progression", "Associated"],
      applicableFactStates: ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 4,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.past_history",
      label: "Relevant past / comorbid notes",
      placeholder: "Relevant chronic illness, prior admissions, or explicitly mark Negative / Not asked...",
      sectionId: "focused_history",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_entered", "not_asked", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_asked", "not_entered"],
      displayOrder: 5,
      outputMappings: ["case_sheet", "isbar_background", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_pulse",
      label: "Pulse",
      sectionId: "focused_exam",
      inputType: "range_slider",
      min: 30,
      max: 200,
      step: 1,
      milestones: [60, 80, 100, 130],
      requirement: "optional",
      importance: "recommended",
      unit: "/min",
      placeholder: "e.g., 88",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 6,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_bp",
      label: "Blood pressure (BP)",
      sectionId: "focused_exam",
      inputType: "bp_pair",
      requirement: "optional",
      importance: "recommended",
      unit: "mmHg",
      placeholder: "e.g., 126/80",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 7,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_rr",
      label: "Respiratory rate (RR)",
      sectionId: "focused_exam",
      inputType: "range_slider",
      min: 8,
      max: 60,
      step: 1,
      milestones: [14, 18, 24, 30],
      requirement: "optional",
      importance: "recommended",
      unit: "/min",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 8,
      outputMappings: ["case_sheet", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_spo2",
      label: "SpO2",
      sectionId: "focused_exam",
      inputType: "range_slider",
      min: 60,
      max: 100,
      step: 1,
      milestones: [88, 92, 95, 100],
      requirement: "optional",
      importance: "recommended",
      unit: "%",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 9,
      outputMappings: ["case_sheet", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.sign_pallor",
      label: "Pallor",
      sectionId: "focused_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 10,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_icterus",
      label: "Icterus",
      sectionId: "focused_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 11,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.sign_clubbing",
      label: "Clubbing",
      sectionId: "focused_exam",
      inputType: "fact_sign",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_available", "not_applicable", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 12,
      outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"],
      sharingSensitivity: "standard",
      allowDetailNote: true
    },
    {
      id: "exam.system_tags",
      label: "Primary system(s) examined",
      sectionId: "focused_exam",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "cvs", label: "CVS" },
        { value: "resp", label: "Respiratory" },
        { value: "abdomen", label: "Abdomen" },
        { value: "cns", label: "CNS" },
        { value: "msk", label: "MSK" },
        { value: "other", label: "Other" }
      ],
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_examined", "not_entered", "needs_review"],
      displayOrder: 13,
      outputMappings: ["case_sheet", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.system_focused",
      label: "Focused systemic examination findings",
      helpText: "Inspection, palpation, percussion, and auscultation of the primary system examined.",
      placeholder: "Record exact bedside signs elicited by you...",
      sectionId: "focused_exam",
      inputType: "textarea",
      requirement: "required",
      importance: "essential",
      quickPresets: ["Inspection", "Palpation", "Percussion", "Auscultation"],
      applicableFactStates: ["present", "negative", "not_entered", "not_examined", "not_available", "needs_review", "conflicting"],
      primaryFactStates: ["present", "negative", "not_examined", "not_entered"],
      displayOrder: 14,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "assessment.user_assessment",
      label: "Your summary / working impression (user-entered only)",
      placeholder: "Optional \u2014 leave blank to keep Assessment explicitly Not entered in ISBAR.",
      sectionId: "user_summary",
      inputType: "textarea",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      displayOrder: 15,
      outputMappings: ["case_sheet", "isbar_assessment", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "assessment.user_request_plan",
      label: "Your planned next step / discussion question (user-entered only)",
      placeholder: "Optional \u2014 leave blank to keep Request explicitly Not entered in ISBAR.",
      sectionId: "user_summary",
      inputType: "textarea",
      requirement: "optional",
      importance: "optional",
      applicableFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "needs_review", "conflicting"],
      displayOrder: 16,
      outputMappings: ["case_sheet", "isbar_request", "presentation"],
      sharingSensitivity: "standard"
    }
  ]
};

// packages/templates/src/medicine/quick-note.v1.json
var quick_note_v1_default = {
  templateId: "medicine.quick_note",
  departmentSlug: "general-medicine",
  departmentName: "General Medicine",
  slug: "medicine-quick-note",
  name: "90-Second Quick Note",
  caseType: "quick",
  version: 1,
  reviewStatus: "review_pending",
  reviewNotice: "Draft template \u2014 clinical review pending",
  authorRole: "Prototype seed from PRD Section 4.3 & Stitch quick note spec",
  reviewerRole: null,
  reviewDate: null,
  sections: [
    {
      id: "quick_essentials",
      order: 1,
      title: "1. Bedside quick capture",
      shortTitle: "Quick capture",
      category: "history",
      description: "Capture presenting complaint, duration, optional measured vitals, and one brief note. All other details can be added later."
    }
  ],
  fields: [
    {
      id: "history.presenting_complaints",
      label: "Presenting complaint & duration",
      helpText: "Enter the chief complaint and duration. Never enter patient names or hospital IDs.",
      sectionId: "quick_essentials",
      inputType: "complaints_list",
      requirement: "required",
      importance: "essential",
      applicableFactStates: ["present", "not_entered", "not_asked", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 1,
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.onset_pattern",
      label: "Onset",
      sectionId: "quick_essentials",
      inputType: "segmented",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "sudden", label: "Sudden" },
        { value: "subacute", label: "Subacute" },
        { value: "gradual", label: "Gradual" },
        { value: "chronic", label: "Chronic" }
      ],
      applicableFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 2,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.quick_tags",
      label: "Quick bedside tags",
      sectionId: "quick_essentials",
      inputType: "checkbox_group",
      requirement: "optional",
      importance: "recommended",
      options: [
        { value: "fever", label: "Fever" },
        { value: "dyspnoea", label: "Dyspnoea" },
        { value: "pain", label: "Pain" },
        { value: "swelling", label: "Swelling" },
        { value: "bleeding", label: "Bleeding" },
        { value: "altered", label: "Altered sensorium" }
      ],
      applicableFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 3,
      outputMappings: ["case_sheet", "cue_positives", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_pulse",
      label: "Pulse",
      placeholder: "Not entered",
      sectionId: "quick_essentials",
      inputType: "range_slider",
      min: 30,
      max: 200,
      step: 1,
      milestones: [60, 80, 100, 130],
      requirement: "optional",
      importance: "recommended",
      unit: "/min",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 4,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_bp",
      label: "Blood pressure (BP)",
      placeholder: "e.g., 120/80",
      sectionId: "quick_essentials",
      inputType: "bp_pair",
      requirement: "optional",
      importance: "recommended",
      unit: "mmHg",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 5,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.vital_spo2",
      label: "SpO2",
      placeholder: "Not entered",
      sectionId: "quick_essentials",
      inputType: "range_slider",
      min: 60,
      max: 100,
      step: 1,
      milestones: [88, 92, 95, 100],
      requirement: "optional",
      importance: "recommended",
      unit: "%",
      applicableFactStates: ["present", "not_entered", "not_examined", "not_available", "needs_review"],
      primaryFactStates: ["present", "not_examined", "not_entered", "not_available"],
      displayOrder: 6,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "exam.pain_score",
      label: "Pain score (reported)",
      placeholder: "Not entered",
      sectionId: "quick_essentials",
      inputType: "range_slider",
      min: 0,
      max: 10,
      step: 1,
      milestones: [0, 3, 6, 9],
      requirement: "optional",
      importance: "optional",
      unit: "/10",
      applicableFactStates: ["present", "not_entered", "not_asked", "not_applicable", "needs_review"],
      primaryFactStates: ["present", "not_asked", "not_entered", "not_applicable"],
      displayOrder: 7,
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"],
      sharingSensitivity: "standard"
    },
    {
      id: "history.hpi_course",
      label: "Brief bedside note",
      placeholder: "Key bedside observations and context (no patient identifiers)...",
      sectionId: "quick_essentials",
      inputType: "textarea",
      requirement: "optional",
      importance: "recommended",
      applicableFactStates: ["present", "not_entered", "not_asked", "needs_review", "conflicting"],
      primaryFactStates: ["present", "not_entered", "not_asked", "needs_review"],
      displayOrder: 8,
      outputMappings: ["case_sheet", "isbar_situation", "presentation"],
      sharingSensitivity: "standard"
    }
  ]
};

// packages/templates/src/medicine/synthetic-cases.json
var synthetic_cases_default = [
  {
    id: "synthetic-medicine-long-v1",
    caseRef: "CQ-SYN1-M",
    title: "Exertional dyspnoea & bilateral pedal oedema (Synthetic sample)",
    templateId: "medicine.long_case",
    templateVersion: 1,
    caseType: "long",
    status: "in_progress",
    saveState: "saved_on_phone",
    isSyntheticSample: true,
    derivedFromSampleId: null,
    localRevision: 1,
    serverVersion: 0,
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: "2026-12-15T08:00:00.000Z",
    updatedAt: "2026-12-15T08:30:00.000Z",
    facts: {
      "history.presenting_complaints": {
        fieldId: "history.presenting_complaints",
        factState: "present",
        value: [
          { id: "c1", complaint: "Breathlessness on exertion", duration: "14 days" },
          { id: "c2", complaint: "Swelling of both feet", duration: "7 days" }
        ],
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:10:00.000Z"
      },
      "history.hpi_course": {
        fieldId: "history.hpi_course",
        factState: "present",
        value: "Started as NYHA Class II exertional dyspnoea 14 days ago and progressed to Class III over the past 4 days. Accompanied by bilateral pitting pedal oedema for 7 days.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:12:00.000Z"
      },
      "history.hpi_orthopnoea": {
        fieldId: "history.hpi_orthopnoea",
        factState: "present",
        value: "Present",
        detailNote: "Uses 2 pillows at night",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:12:00.000Z"
      },
      "history.hpi_chest_pain": {
        fieldId: "history.hpi_chest_pain",
        factState: "negative",
        value: "Negative",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:13:00.000Z"
      },
      "history.past_history": {
        fieldId: "history.past_history",
        factState: "present",
        value: "History of childhood rheumatic fever at age 11.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:14:00.000Z"
      },
      "history.personal_family_history": {
        fieldId: "history.personal_family_history",
        factState: "present",
        value: "Non-smoker, mixed diet. No similar cardiac illness reported in family.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:15:00.000Z"
      },
      "history.medication_history": {
        fieldId: "history.medication_history",
        factState: "not_available",
        value: null,
        detailNote: "Previous prescription slip not with attendant",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:16:00.000Z"
      },
      "history.allergy_history": {
        fieldId: "history.allergy_history",
        factState: "negative",
        value: "No known drug allergies reported",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:16:00.000Z"
      },
      "exam.vital_pulse": {
        fieldId: "exam.vital_pulse",
        factState: "present",
        value: 96,
        unit: "/min",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:18:00.000Z"
      },
      "exam.vital_bp": {
        fieldId: "exam.vital_bp",
        factState: "present",
        value: "118/76",
        unit: "mmHg",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:18:00.000Z"
      },
      "exam.vital_temp": {
        fieldId: "exam.vital_temp",
        factState: "not_entered",
        value: null,
        unit: "\xB0F",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:18:00.000Z"
      },
      "exam.vital_spo2": {
        fieldId: "exam.vital_spo2",
        factState: "present",
        value: 95,
        unit: "%",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:18:00.000Z"
      },
      "exam.sign_pallor": {
        fieldId: "exam.sign_pallor",
        factState: "present",
        value: "Present",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:20:00.000Z"
      },
      "exam.sign_icterus": {
        fieldId: "exam.sign_icterus",
        factState: "negative",
        value: "Negative",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:20:00.000Z"
      },
      "exam.sign_cyanosis": {
        fieldId: "exam.sign_cyanosis",
        factState: "not_examined",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:20:00.000Z"
      },
      "exam.sign_clubbing": {
        fieldId: "exam.sign_clubbing",
        factState: "not_examined",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:20:00.000Z"
      },
      "exam.sign_lymphadenopathy": {
        fieldId: "exam.sign_lymphadenopathy",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:20:00.000Z"
      },
      "exam.sign_pedal_oedema": {
        fieldId: "exam.sign_pedal_oedema",
        factState: "present",
        value: "Present",
        detailNote: "Bilateral pitting oedema up to mid-shin",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:21:00.000Z"
      },
      "exam.system_cvs": {
        fieldId: "exam.system_cvs",
        factState: "present",
        value: "Loud S1; mid-diastolic rumbling murmur best heard at apex in left lateral position.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:24:00.000Z"
      },
      "exam.system_respiratory": {
        fieldId: "exam.system_respiratory",
        factState: "present",
        value: "Bilateral basal fine crepitations noted on auscultation.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:25:00.000Z"
      },
      "investigations.entries": {
        fieldId: "investigations.entries",
        factState: "present",
        value: [
          {
            id: "inv-1",
            testName: "Haemoglobin",
            resultText: "9.8",
            unit: "g/dL",
            enteredDate: "15 Dec 2026"
          }
        ],
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:27:00.000Z"
      },
      "investigations.ecg_cxr_summary": {
        fieldId: "investigations.ecg_cxr_summary",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:28:00.000Z"
      },
      "assessment.user_assessment": {
        fieldId: "assessment.user_assessment",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:29:00.000Z"
      },
      "assessment.user_request_plan": {
        fieldId: "assessment.user_request_plan",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T08:29:00.000Z"
      }
    }
  },
  {
    id: "synthetic-medicine-short-v1",
    caseRef: "CQ-SYN2-S",
    title: "Focused abdominal distension & hepatomegaly (Synthetic short case)",
    templateId: "medicine.short_case",
    templateVersion: 1,
    caseType: "short",
    status: "in_progress",
    saveState: "saved_on_phone",
    isSyntheticSample: true,
    derivedFromSampleId: null,
    localRevision: 1,
    serverVersion: 0,
    openedCaseSheet: false,
    acknowledgedMissingInfo: false,
    exportedOrCopied: false,
    createdAt: "2026-12-15T09:00:00.000Z",
    updatedAt: "2026-12-15T09:20:00.000Z",
    facts: {
      "history.presenting_complaints": {
        fieldId: "history.presenting_complaints",
        factState: "present",
        value: [
          { id: "sc1", complaint: "Progressive abdominal fullness", duration: "3 weeks" },
          { id: "sc2", complaint: "Dull right upper quadrant discomfort", duration: "10 days" }
        ],
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:05:00.000Z"
      },
      "history.hpi_course": {
        fieldId: "history.hpi_course",
        factState: "present",
        value: "Gradually progressive abdominal distension over 3 weeks with mild early satiety. No haematemesis or melaena elicited.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:06:00.000Z"
      },
      "history.past_history": {
        fieldId: "history.past_history",
        factState: "not_asked",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:07:00.000Z"
      },
      "exam.vital_pulse": {
        fieldId: "exam.vital_pulse",
        factState: "present",
        value: 84,
        unit: "/min",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:08:00.000Z"
      },
      "exam.vital_bp": {
        fieldId: "exam.vital_bp",
        factState: "present",
        value: "124/78",
        unit: "mmHg",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:08:00.000Z"
      },
      "exam.sign_pallor": {
        fieldId: "exam.sign_pallor",
        factState: "negative",
        value: "Negative",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:10:00.000Z"
      },
      "exam.sign_icterus": {
        fieldId: "exam.sign_icterus",
        factState: "present",
        value: "Present",
        detailNote: "Mild scleral icterus noted in daylight",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:10:00.000Z"
      },
      "exam.sign_clubbing": {
        fieldId: "exam.sign_clubbing",
        factState: "not_examined",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:10:00.000Z"
      },
      "exam.system_focused": {
        fieldId: "exam.system_focused",
        factState: "present",
        value: "Abdomen uniformly distended with everted umbilicus. Firm liver edge palpable 3 cm below right costal margin; shifting dullness positive.",
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:14:00.000Z"
      },
      "assessment.user_assessment": {
        fieldId: "assessment.user_assessment",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:15:00.000Z"
      },
      "assessment.user_request_plan": {
        fieldId: "assessment.user_request_plan",
        factState: "not_entered",
        value: null,
        source: "synthetic_fixture",
        updatedAt: "2026-12-15T09:15:00.000Z"
      }
    }
  }
];

// packages/templates/src/departments.ts
var ALL_TEXT_STATES = [
  "present",
  "negative",
  "not_entered",
  "not_asked",
  "not_available",
  "not_applicable",
  "needs_review",
  "conflicting"
];
var SIGN_STATES = [
  "present",
  "negative",
  "not_examined",
  "not_entered",
  "not_available",
  "not_applicable",
  "needs_review",
  "conflicting"
];
var VITAL_STATES = [
  "present",
  "not_entered",
  "not_examined",
  "not_available",
  "needs_review",
  "conflicting"
];
var SELECT_STATES = [
  "present",
  "not_entered",
  "not_asked",
  "not_available",
  "not_applicable",
  "needs_review",
  "conflicting"
];
var USER_ONLY_STATES = [
  "present",
  "not_entered",
  "needs_review",
  "conflicting"
];
var FULL_PROFILES = [
  "full_case_sheet",
  "concise_summary",
  "history_only",
  "examination_only",
  "investigations_only",
  "isbar_handover",
  "blank_template"
];
var FOCUSED_PROFILES = [
  "full_case_sheet",
  "concise_summary",
  "history_only",
  "examination_only",
  "blank_template"
];
function mkSection(id, order, title, shortTitle, description, category, extra) {
  return {
    id,
    order,
    title: `${order}. ${title}`,
    shortTitle,
    description,
    category,
    ...extra
  };
}
function mkField(id, label, sectionId, inputType, displayOrder, opts) {
  const requirement = opts?.requirement ?? "optional";
  const importance = opts?.importance ?? (requirement === "required" ? "essential" : requirement === "conditional" ? "conditional" : "optional");
  const defaultStates = inputType === "fact_sign" ? SIGN_STATES : inputType === "number" || inputType === "range_slider" || inputType === "bp_pair" ? VITAL_STATES : inputType === "segmented" || inputType === "radio_inline" || inputType === "radio_cards" || inputType === "checkbox_group" || inputType === "multi_chips" || inputType === "select" || inputType === "laterality" || inputType === "region_select" || inputType === "date" || inputType === "duration" ? SELECT_STATES : inputType === "complaints_list" ? ["present", "not_entered", "not_asked", "not_available", "needs_review", "conflicting"] : inputType === "investigations_list" ? ["present", "not_entered", "not_available", "not_applicable", "needs_review", "conflicting"] : ALL_TEXT_STATES;
  const states = opts?.applicableFactStates ?? defaultStates;
  const primaryFactStates = opts?.primaryFactStates ?? (inputType === "fact_sign" ? ["present", "negative", "not_examined", "not_entered"] : states.slice(0, Math.min(4, states.length)));
  return {
    id,
    label,
    sectionId,
    inputType,
    requirement,
    importance,
    displayOrder,
    applicableFactStates: states,
    primaryFactStates,
    outputMappings: opts?.outputMappings ?? ["case_sheet", "presentation"],
    sharingSensitivity: opts?.sensitive ? "caution_identifier" : "standard",
    ...opts?.helpText ? { helpText: opts.helpText } : {},
    ...opts?.placeholder ? { placeholder: opts.placeholder } : {},
    ...opts?.unit ? { unit: opts.unit } : {},
    ...opts?.durationUnits ? { durationUnits: opts.durationUnits } : {},
    ...opts?.min !== void 0 ? { min: opts.min } : {},
    ...opts?.max !== void 0 ? { max: opts.max } : {},
    ...opts?.step !== void 0 ? { step: opts.step } : {},
    ...opts?.milestones ? { milestones: opts.milestones } : {},
    ...opts?.quickPresets ? { quickPresets: opts.quickPresets } : {},
    ...opts?.options ? { options: opts.options } : {},
    ...opts?.conditionalRule ? { conditionalRule: opts.conditionalRule } : {},
    ...opts?.sensitive ? { sensitive: true } : {},
    ...opts?.allowDetailNote ? { allowDetailNote: true } : {}
  };
}
function buildTemplate(def) {
  return TemplateDefinitionSchema.parse({
    ...def,
    version: 1,
    reviewStatus: "review_pending",
    reviewNotice: "Draft template \u2014 clinical review pending",
    authorRole: "CaseQuill seed template (clinician review & approval required)",
    reviewerRole: null,
    reviewDate: null
  });
}
var SURGERY_LONG_CASE_V1 = buildTemplate({
  templateId: "surgery.long_case",
  departmentSlug: "general-surgery",
  departmentName: "General Surgery",
  slug: "surgery-long-case",
  name: "Surgery Long Case",
  description: "Structured surgical history, local/regional examination, investigations, and user-written summary.",
  caseType: "long",
  extendedCaseType: "long",
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaints", "Complaints", "Chief surgical complaints and duration in chronological order.", "history"),
    mkSection("hpi", 2, "History of presenting illness", "HPI", "Onset, progression, swelling/pain features, and reported associated symptoms.", "history"),
    mkSection("past_med_surg", 3, "Past medical & surgical history", "Past history", "Prior operations, hospitalisations, medications, and allergies reported.", "history"),
    mkSection("general_exam", 4, "General examination & vitals", "General exam", "Record only findings you actually measured or examined.", "examination"),
    mkSection("local_exam", 5, "Local / regional surgical examination", "Local exam", "Site, side, inspection, palpation, and regional findings entered by you.", "examination"),
    mkSection("systemic_exam", 6, "Systemic examination", "Systemic exam", "Relevant systemic findings documented by you.", "examination"),
    mkSection("investigations", 7, "Investigations (text summary)", "Investigations", "Manual text entries only. No image uploads or automatic interpretation.", "investigations"),
    mkSection("assessment_plan", 8, "Your summary & case presentation notes", "Your summary", "Written strictly by you. CaseQuill never proposes diagnoses or procedures.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaints & duration", "presenting_complaints", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      helpText: "Use study codes only \u2014 never enter patient names or hospital IDs.",
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"]
    }),
    mkField("history.onset_pattern", "Onset pattern", "hpi", "radio_inline", 2, {
      importance: "recommended",
      options: [
        { value: "sudden", label: "Sudden" },
        { value: "gradual", label: "Gradual" },
        { value: "recurrent", label: "Recurrent" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("history.associated_sx", "Associated symptoms", "hpi", "checkbox_group", 3, {
      importance: "recommended",
      options: [
        { value: "pain", label: "Pain" },
        { value: "fever", label: "Fever" },
        { value: "vomiting", label: "Vomiting" },
        { value: "swelling_growth", label: "Swelling growth" },
        { value: "discharge", label: "Discharge" },
        { value: "weight_change", label: "Weight change" }
      ]
    }),
    mkField("history.hpi_course", "History of presenting illness (entered by you)", "hpi", "textarea", 4, {
      requirement: "required",
      importance: "essential",
      quickPresets: ["Onset", "Site", "Progression", "Aggravating", "Relieving"],
      placeholder: "Onset, site, progression, aggravating/relieving factors...",
      outputMappings: ["case_sheet", "isbar_situation", "presentation"]
    }),
    mkField("history.surgical_red_flag_type", "Primary surgical presentation category", "hpi", "radio_cards", 5, {
      importance: "recommended",
      options: [
        { value: "swelling", label: "Swelling / Lump", helpText: "Unlocks swelling-specific history note" },
        { value: "pain", label: "Pain / Acute abdomen", helpText: "Unlocks pain progression details" },
        { value: "ulcer_wound", label: "Ulcer / Wound / Sinus", helpText: "Unlocks discharge & margin history" },
        { value: "other", label: "Other surgical concern" }
      ]
    }),
    mkField("history.swelling_details", "Swelling progression details", "hpi", "textarea", 6, {
      requirement: "conditional",
      importance: "conditional",
      placeholder: "Rate of growth, changes with posture/cough, pain history...",
      conditionalRule: { fieldId: "history.surgical_red_flag_type", equals: "swelling" }
    }),
    mkField("history.ulcer_details", "Ulcer / wound discharge & duration details", "hpi", "textarea", 7, {
      requirement: "conditional",
      importance: "conditional",
      placeholder: "Onset, discharge reported, trauma or pressure history...",
      conditionalRule: { fieldId: "history.surgical_red_flag_type", equals: "ulcer_wound" }
    }),
    mkField("history.past_history", "Previous medical & surgical history", "past_med_surg", "textarea", 8, {
      requirement: "required",
      importance: "essential",
      placeholder: "Previous surgeries, anaesthesia events if known, chronic illness...",
      outputMappings: ["case_sheet", "isbar_background", "presentation"]
    }),
    mkField("history.allergy_history", "Medication & allergy history", "past_med_surg", "textarea", 9, {
      requirement: "required",
      importance: "essential",
      placeholder: "Current medicines and reported drug allergies...",
      outputMappings: ["case_sheet", "isbar_background", "presentation"]
    }),
    mkField("exam.vital_pulse", "Pulse", "general_exam", "range_slider", 10, {
      unit: "/min",
      min: 30,
      max: 200,
      step: 1,
      milestones: [60, 80, 100, 130],
      importance: "recommended",
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_bp", "Blood pressure (BP)", "general_exam", "bp_pair", 11, {
      unit: "mmHg",
      importance: "recommended",
      placeholder: "e.g., 120/80",
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_temp", "Temperature", "general_exam", "range_slider", 12, {
      unit: "\xB0F",
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      importance: "optional",
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.pain_score", "Pain score (reported)", "general_exam", "range_slider", 13, {
      unit: "/10",
      min: 0,
      max: 10,
      step: 1,
      milestones: [0, 3, 6, 9],
      importance: "recommended",
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.sign_pallor", "Pallor", "general_exam", "fact_sign", 14, { allowDetailNote: true, outputMappings: ["case_sheet", "cue_positives", "cue_negatives", "presentation"] }),
    mkField("exam.local_laterality", "Laterality / side", "local_exam", "laterality", 15, { importance: "recommended" }),
    mkField("exam.local_region", "Anatomical region", "local_exam", "select", 16, {
      importance: "recommended",
      options: [
        { value: "head_neck", label: "Head & Neck" },
        { value: "breast_chest", label: "Breast / Chest wall" },
        { value: "abdomen", label: "Abdomen" },
        { value: "inguinal_hernia", label: "Inguinal / Groin" },
        { value: "upper_limb", label: "Upper limb" },
        { value: "lower_limb", label: "Lower limb" },
        { value: "perianal", label: "Perianal / Perineal" },
        { value: "other", label: "Other site" }
      ]
    }),
    mkField("exam.local_size_cm", "Approx. size (optional)", "local_exam", "number", 17, {
      unit: "cm",
      min: 0,
      max: 100,
      step: 0.5,
      importance: "optional"
    }),
    mkField("exam.local_consistency", "Consistency (if palpated)", "local_exam", "select", 18, {
      importance: "optional",
      options: [
        { value: "soft", label: "Soft" },
        { value: "firm", label: "Firm" },
        { value: "hard", label: "Hard" },
        { value: "cystic", label: "Cystic" },
        { value: "variable", label: "Variable" },
        { value: "not_assessed", label: "Not assessed" }
      ]
    }),
    mkField("exam.local_signs", "Local signs checked", "local_exam", "checkbox_group", 19, {
      importance: "recommended",
      options: [
        { value: "swelling", label: "Swelling" },
        { value: "tenderness", label: "Tenderness" },
        { value: "redness", label: "Redness" },
        { value: "warmth", label: "Warmth" },
        { value: "discharge", label: "Discharge" },
        { value: "scar", label: "Scar" }
      ]
    }),
    mkField("exam.local_inspection", "Local inspection findings", "local_exam", "textarea", 20, {
      placeholder: "Size, shape, skin changes, scars, visible pulsations if examined...",
      quickPresets: ["Size/shape", "Skin changes", "Scars", "Visible pulsation"],
      importance: "optional"
    }),
    mkField("exam.local_palpation", "Local palpation findings", "local_exam", "textarea", 21, {
      placeholder: "Temperature, tenderness, consistency, margins, mobility if examined...",
      quickPresets: ["Temp", "Tenderness", "Consistency", "Margins", "Mobility"],
      importance: "optional"
    }),
    mkField("exam.system_other", "Relevant systemic examination", "systemic_exam", "textarea", 22, {
      placeholder: "Abdomen / respiratory / CVS / lymph node findings as examined...",
      quickPresets: ["Abdomen", "CVS", "Respiratory", "Lymph nodes"]
    }),
    mkField("investigations.entries", "Manual investigations & imaging summary", "investigations", "investigations_list", 23),
    mkField("assessment.user_assessment", "Your clinical summary (written by you)", "assessment_plan", "textarea", 24, {
      applicableFactStates: USER_ONLY_STATES,
      helpText: "CaseQuill never auto-generates surgical diagnoses or operative plans.",
      outputMappings: ["case_sheet", "isbar_assessment", "presentation"]
    }),
    mkField("assessment.user_request_plan", "Your presentation / discussion points", "assessment_plan", "textarea", 25, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ["case_sheet", "isbar_request", "presentation"]
    })
  ]
});
var SURGERY_SHORT_CASE_V1 = buildTemplate({
  templateId: "surgery.short_case",
  departmentSlug: "general-surgery",
  departmentName: "General Surgery",
  slug: "surgery-short-case",
  name: "Surgery Short Case",
  description: "Focused surgical bedside examination and presentation sheet for ward rounds.",
  caseType: "short",
  extendedCaseType: "short",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaint & side", "Complaint", "Main surgical problem and site.", "history"),
    mkSection("local_exam", 2, "Focused local examination", "Local exam", "Inspection, palpation, and regional findings examined.", "examination"),
    mkSection("assessment_plan", 3, "Your short-case summary", "Summary", "Strictly user-written viva notes.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaint & duration", "presenting_complaints", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("exam.local_laterality", "Laterality / side", "presenting_complaints", "laterality", 2, { importance: "recommended" }),
    mkField("exam.local_region", "Region", "presenting_complaints", "select", 3, {
      importance: "recommended",
      options: [
        { value: "head_neck", label: "Head & Neck" },
        { value: "breast_chest", label: "Breast / Chest" },
        { value: "abdomen", label: "Abdomen" },
        { value: "groin", label: "Inguinal / Groin" },
        { value: "limb", label: "Upper / Lower limb" },
        { value: "other", label: "Other site" }
      ]
    }),
    mkField("exam.local_size_cm", "Approx. size", "local_exam", "number", 4, { unit: "cm", min: 0, max: 100, step: 0.5, importance: "recommended" }),
    mkField("exam.local_consistency", "Consistency", "local_exam", "radio_inline", 5, {
      importance: "recommended",
      options: [
        { value: "soft", label: "Soft" },
        { value: "firm", label: "Firm" },
        { value: "hard", label: "Hard" },
        { value: "cystic", label: "Cystic" }
      ]
    }),
    mkField("exam.local_signs", "Local signs checked", "local_exam", "checkbox_group", 6, {
      importance: "recommended",
      options: [
        { value: "swelling", label: "Swelling" },
        { value: "tenderness", label: "Tenderness" },
        { value: "redness", label: "Redness" },
        { value: "discharge", label: "Discharge" }
      ]
    }),
    mkField("exam.local_inspection", "Inspection findings", "local_exam", "textarea", 7, { importance: "optional", quickPresets: ["Site", "Shape", "Skin", "Scar"] }),
    mkField("exam.local_palpation", "Palpation & special test findings", "local_exam", "textarea", 8, { importance: "optional", quickPresets: ["Temp", "Tenderness", "Margins", "Mobility"] }),
    mkField("assessment.user_assessment", "Your impression / viva note (written by you)", "assessment_plan", "textarea", 9, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ["case_sheet", "isbar_assessment", "presentation"]
    })
  ]
});
var OBGYN_OBSTETRIC_CASE_V1 = buildTemplate({
  templateId: "obgyn.obstetric_case",
  departmentSlug: "obstetrics-gynaecology",
  departmentName: "Obstetrics & Gynaecology",
  slug: "obgyn-obstetric-case",
  name: "Obstetric Case",
  description: "Structured obstetric, antenatal, menstrual, and examination notes. Sensitive details are optional.",
  caseType: "long",
  extendedCaseType: "long",
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaints", "Complaints", "Main obstetric complaints and duration.", "history"),
    mkSection("menstrual_obstetric", 2, "Menstrual & obstetric history (sensitive \u2014 optional)", "Obstetric hx", "Optional sensitive documentation. Enter only de-identified educational details.", "history", { isSensitive: true }),
    mkSection("antenatal", 3, "Current pregnancy & antenatal history", "Antenatal", "Reported antenatal visits, symptoms, and recorded dates.", "history", { isSensitive: true }),
    mkSection("past_med_history", 4, "Past, medication & allergy history", "Past history", "Prior medical/surgical history and reported allergies.", "history"),
    mkSection("obstetric_exam", 5, "General & obstetric examination", "Obstetric exam", "Only findings actually examined and measured by you.", "examination"),
    mkSection("investigations", 6, "Investigations (text summary)", "Investigations", "Manual text entries only. No scan uploads.", "investigations"),
    mkSection("assessment_plan", 7, "Your case summary", "Your summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaints & duration", "presenting_complaints", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"]
    }),
    mkField("obgyn.trimester", "Trimester (optional)", "menstrual_obstetric", "segmented", 2, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "1st", label: "1st" },
        { value: "2nd", label: "2nd" },
        { value: "3rd", label: "3rd" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("obgyn.gestational_weeks", "Gestational age (optional)", "menstrual_obstetric", "range_slider", 3, {
      sensitive: true,
      importance: "optional",
      unit: "wks",
      min: 4,
      max: 42,
      step: 1,
      milestones: [12, 24, 32, 38]
    }),
    mkField("obgyn.cycle_regularity", "Prior cycle regularity (optional)", "menstrual_obstetric", "radio_inline", 4, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "regular", label: "Regular" },
        { value: "irregular", label: "Irregular" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("obgyn.parity_summary", "Recorded obstetric index (e.g., G/P summary)", "menstrual_obstetric", "text", 5, {
      sensitive: true,
      importance: "optional",
      placeholder: "Enter only if recorded and appropriate (optional)"
    }),
    mkField("obgyn.lmp_date", "Reported LMP date", "menstrual_obstetric", "date", 6, {
      sensitive: true,
      importance: "optional",
      helpText: "Optional; avoid pairing with identifying dates or names."
    }),
    mkField("obgyn.menstrual_history", "Menstrual history notes", "menstrual_obstetric", "textarea", 7, {
      sensitive: true,
      importance: "optional",
      placeholder: "Cycle regularity/duration as reported (optional)..."
    }),
    mkField("obgyn.previous_obstetric_hx", "Previous obstetric history notes", "menstrual_obstetric", "textarea", 8, {
      sensitive: true,
      importance: "optional"
    }),
    mkField("obgyn.anc_visits", "Reported ANC visits (optional)", "antenatal", "number", 9, {
      sensitive: true,
      importance: "optional",
      unit: "visits",
      min: 0,
      max: 30,
      step: 1
    }),
    mkField("obgyn.reported_symptoms", "Reported antenatal symptoms (optional)", "antenatal", "checkbox_group", 10, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "nausea", label: "Nausea" },
        { value: "pain", label: "Pain" },
        { value: "bleeding", label: "Bleeding" },
        { value: "discharge", label: "Discharge" },
        { value: "oedema", label: "Oedema" },
        { value: "headache", label: "Headache" }
      ]
    }),
    mkField("obgyn.antenatal_notes", "Antenatal visits & reported pregnancy history", "antenatal", "textarea", 11, {
      sensitive: true,
      importance: "optional"
    }),
    mkField("history.past_history", "Relevant medical & surgical history", "past_med_history", "textarea", 12, {
      importance: "recommended",
      outputMappings: ["case_sheet", "isbar_background", "presentation"]
    }),
    mkField("history.allergy_history", "Medication & allergy history", "past_med_history", "textarea", 13, {
      importance: "recommended",
      outputMappings: ["case_sheet", "isbar_background", "presentation"]
    }),
    mkField("exam.vital_bp", "Blood pressure (BP)", "obstetric_exam", "bp_pair", 14, { unit: "mmHg", importance: "recommended", outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"] }),
    mkField("exam.vital_pulse", "Pulse", "obstetric_exam", "range_slider", 15, {
      unit: "/min",
      min: 40,
      max: 180,
      step: 1,
      milestones: [60, 80, 100, 120],
      importance: "recommended",
      outputMappings: ["case_sheet", "isbar_situation", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_temp", "Temperature", "obstetric_exam", "range_slider", 16, {
      unit: "\xB0F",
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      importance: "optional"
    }),
    mkField("obgyn.fundal_height_cm", "Fundal height (optional)", "obstetric_exam", "number", 17, {
      sensitive: true,
      importance: "optional",
      unit: "cm",
      min: 0,
      max: 50,
      step: 1
    }),
    mkField("exam.sign_pallor", "Pallor", "obstetric_exam", "fact_sign", 18, { allowDetailNote: true }),
    mkField("exam.sign_pedal_oedema", "Pedal oedema", "obstetric_exam", "fact_sign", 19, { allowDetailNote: true }),
    mkField("obgyn.abdominal_exam", "Obstetric / abdominal examination findings", "obstetric_exam", "textarea", 20, {
      placeholder: "Record only measurements/findings you actually performed...",
      quickPresets: ["Inspection", "Height", "Lie/Presentation", "Auscultation"]
    }),
    mkField("investigations.entries", "Manual investigations summary", "investigations", "investigations_list", 21),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 22, {
      applicableFactStates: USER_ONLY_STATES,
      outputMappings: ["case_sheet", "isbar_assessment", "presentation"]
    })
  ]
});
var OBGYN_GYNAE_CASE_V1 = buildTemplate({
  templateId: "obgyn.gynaecology_case",
  departmentSlug: "obstetrics-gynaecology",
  departmentName: "Obstetrics & Gynaecology",
  slug: "obgyn-gynaecology-case",
  name: "Gynaecology Case",
  description: "Focused gynaecological history and examination record with optional sensitive sections.",
  caseType: "short",
  extendedCaseType: "short",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaints", "Complaints", "Chief gynaecological complaints and duration.", "history"),
    mkSection("menstrual_hx", 2, "Menstrual & gynaecological history (sensitive \u2014 optional)", "Gynae hx", "Sensitive fields are strictly optional.", "history", { isSensitive: true }),
    mkSection("exam", 3, "Examination findings", "Exam", "Only findings actually examined by you.", "examination"),
    mkSection("assessment_plan", 4, "Your summary", "Summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaints & duration", "presenting_complaints", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("obgyn.reported_symptoms", "Associated symptoms (optional)", "presenting_complaints", "checkbox_group", 2, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "pelvic_pain", label: "Pelvic pain" },
        { value: "bleeding", label: "Abnormal bleeding" },
        { value: "discharge", label: "Discharge" },
        { value: "mass", label: "Mass / swelling" },
        { value: "urinary", label: "Urinary sx" }
      ]
    }),
    mkField("obgyn.cycle_regularity", "Cycle regularity (optional)", "menstrual_hx", "radio_inline", 3, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "regular", label: "Regular" },
        { value: "irregular", label: "Irregular" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("obgyn.bleeding_pattern", "Flow pattern (optional)", "menstrual_hx", "select", 4, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "regular_flow", label: "Regular flow" },
        { value: "heavy_flow", label: "Heavy flow" },
        { value: "light_flow", label: "Light flow" },
        { value: "intermenstrual", label: "Intermenstrual" },
        { value: "postmenopausal", label: "Postmenopausal" },
        { value: "not_reported", label: "Not reported" }
      ]
    }),
    mkField("obgyn.menstrual_history", "Menstrual history", "menstrual_hx", "textarea", 5, { sensitive: true }),
    mkField("obgyn.gynae_history", "Associated gynaecological history", "menstrual_hx", "textarea", 6, { sensitive: true }),
    mkField("exam.vital_pulse", "Pulse", "exam", "range_slider", 7, { unit: "/min", min: 40, max: 180, step: 1, milestones: [60, 80, 100, 120] }),
    mkField("exam.vital_bp", "Blood pressure (BP)", "exam", "bp_pair", 8, { unit: "mmHg" }),
    mkField("exam.general_findings", "General examination findings", "exam", "textarea", 9),
    mkField("exam.abdominal_pelvic_notes", "Abdominal / focused exam notes (optional)", "exam", "textarea", 10, { sensitive: true }),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 11, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var PAEDIATRICS_LONG_CASE_V1 = buildTemplate({
  templateId: "paediatrics.long_case",
  departmentSlug: "paediatrics",
  departmentName: "Paediatrics",
  slug: "paediatrics-long-case",
  name: "Paediatric Long Case",
  description: "Informant, birth/perinatal, developmental, immunisation, nutrition, and user-entered growth notes.",
  caseType: "long",
  extendedCaseType: "long",
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaints & informant", "Complaints", "De-identified source of history and chief complaints.", "history"),
    mkSection("hpi", 2, "History of present illness", "HPI", "Onset, duration, and progression reported by informant.", "history"),
    mkSection("birth_dev", 3, "Birth, perinatal & developmental history", "Birth & dev", "Antenatal/postnatal events and reported milestones.", "history"),
    mkSection("imm_nutrition", 4, "Immunisation & nutrition history", "Imm & nutrition", "Feeding history and immunisation status as reported.", "history"),
    mkSection("growth_exam", 5, "User-entered growth & general exam", "Growth & exam", "Record measurements only if measured by you. No automatic percentiles.", "examination"),
    mkSection("systemic_exam", 6, "Systemic examination", "Systemic exam", "Relevant paediatric systemic exam findings.", "examination"),
    mkSection("investigations", 7, "Investigations (text summary)", "Investigations", "Manual text entries only.", "investigations"),
    mkSection("assessment_plan", 8, "Your summary & learning notes", "Your summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("paed.informant_role", "Informant relationship (de-identified)", "presenting_complaints", "select", 1, {
      importance: "recommended",
      options: [
        { value: "mother", label: "Mother" },
        { value: "father", label: "Father" },
        { value: "caregiver", label: "Primary caregiver" },
        { value: "other", label: "Other / record" }
      ]
    }),
    mkField("paed.age_duration", "Age band / duration (no birth dates needed)", "presenting_complaints", "duration", 2, {
      importance: "recommended",
      durationUnits: ["days", "weeks", "months", "years"]
    }),
    mkField("history.presenting_complaints", "Presenting complaints & duration", "presenting_complaints", "complaints_list", 3, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"]
    }),
    mkField("history.hpi_course", "History of present illness", "hpi", "textarea", 4, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "isbar_situation", "presentation"]
    }),
    mkField("paed.term_status", "Term status (as reported)", "birth_dev", "radio_inline", 5, {
      importance: "recommended",
      options: [
        { value: "term", label: "Term" },
        { value: "preterm", label: "Preterm" },
        { value: "post_term", label: "Post-term" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("paed.delivery_mode", "Delivery mode (as reported)", "birth_dev", "select", 6, {
      importance: "recommended",
      options: [
        { value: "vaginal", label: "Vaginal delivery" },
        { value: "lscs", label: "LSCS" },
        { value: "assisted", label: "Assisted" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("paed.milestone_domains", "Milestone domains reviewed", "birth_dev", "checkbox_group", 7, {
      importance: "recommended",
      options: [
        { value: "gross_motor", label: "Gross motor" },
        { value: "fine_motor", label: "Fine motor" },
        { value: "language", label: "Language" },
        { value: "social", label: "Social" }
      ]
    }),
    mkField("paed.birth_perinatal", "Birth & perinatal history", "birth_dev", "textarea", 8, {
      placeholder: "Antenatal/birth/NICU history as reported...",
      importance: "optional"
    }),
    mkField("paed.developmental_hx", "Developmental milestones (as reported)", "birth_dev", "textarea", 9),
    mkField("paed.immunisation_status", "Immunisation status (as reported)", "imm_nutrition", "radio_inline", 10, {
      importance: "recommended",
      options: [
        { value: "up_to_date_reported", label: "Up to date" },
        { value: "incomplete_reported", label: "Incomplete" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("paed.feeding_mode", "Feeding mode (as reported)", "imm_nutrition", "segmented", 11, {
      importance: "recommended",
      options: [
        { value: "exclusive_bf", label: "Exclusive BF" },
        { value: "formula", label: "Formula" },
        { value: "complementary", label: "Complementary" },
        { value: "family_diet", label: "Family diet" }
      ]
    }),
    mkField("paed.nutrition_hx", "Nutrition & feeding history", "imm_nutrition", "textarea", 12, {
      quickPresets: ["Exclusive BF", "Complementary", "Family diet"]
    }),
    mkField("paed.weight_kg", "Weight entered by you", "growth_exam", "range_slider", 13, {
      unit: "kg",
      min: 1,
      max: 80,
      step: 0.5,
      milestones: [5, 15, 30, 50],
      importance: "recommended"
    }),
    mkField("paed.height_cm", "Height / length entered by you", "growth_exam", "range_slider", 14, {
      unit: "cm",
      min: 40,
      max: 190,
      step: 1,
      milestones: [75, 110, 145, 175],
      importance: "recommended"
    }),
    mkField("paed.muac_cm", "MUAC (if measured)", "growth_exam", "number", 15, {
      unit: "cm",
      min: 5,
      max: 35,
      step: 0.1,
      importance: "optional"
    }),
    mkField("exam.vital_pulse", "Heart rate / pulse", "growth_exam", "range_slider", 16, {
      unit: "/min",
      min: 40,
      max: 210,
      step: 1,
      milestones: [80, 110, 140, 170],
      importance: "recommended",
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_rr", "Respiratory rate (RR)", "growth_exam", "range_slider", 17, {
      unit: "/min",
      min: 10,
      max: 80,
      step: 1,
      milestones: [20, 30, 40, 60],
      importance: "recommended",
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_spo2", "SpO2", "growth_exam", "range_slider", 18, {
      unit: "%",
      min: 60,
      max: 100,
      step: 1,
      milestones: [88, 92, 95, 100],
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.vital_temp", "Temperature", "growth_exam", "range_slider", 19, {
      unit: "\xB0F",
      min: 94,
      max: 106,
      step: 0.2,
      milestones: [97, 98.6, 100.4, 103],
      outputMappings: ["case_sheet", "cue_vitals", "presentation"]
    }),
    mkField("exam.systemic_findings", "Systemic examination findings", "systemic_exam", "textarea", 20, {
      quickPresets: ["CVS", "Respiratory", "Abdomen", "CNS"]
    }),
    mkField("investigations.entries", "Manual investigations summary", "investigations", "investigations_list", 21),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 22, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var ORTHOPAEDICS_TRAUMA_CASE_V1 = buildTemplate({
  templateId: "orthopaedics.trauma_case",
  departmentSlug: "orthopaedics",
  departmentName: "Orthopaedics",
  slug: "orthopaedics-trauma-case",
  name: "Orthopaedic & Trauma Case",
  description: "Musculoskeletal history, laterality, anatomical region selector, injury mechanism, and neurovascular notes.",
  caseType: "long",
  extendedCaseType: "long",
  supportedReportProfiles: FULL_PROFILES,
  sections: [
    mkSection("presenting_complaints", 1, "Presenting complaint & side", "Complaint", "Chief musculoskeletal complaint, laterality, and anatomical site.", "history"),
    mkSection("injury_history", 2, "Injury mechanism & functional history", "Injury hx", "Conditional injury details and prior procedures.", "history"),
    mkSection("past_history", 3, "Past & medical history", "Past history", "Previous injuries, comorbidities, medicines, and allergies.", "history"),
    mkSection("msk_exam", 4, "Regional musculoskeletal exam", "MSK exam", "Look, feel, move, and neurovascular checks entered by you.", "examination"),
    mkSection("investigations", 5, "Investigations (text summary)", "Investigations", "Manual text summaries only. No radiograph uploads or AI reads.", "investigations"),
    mkSection("assessment_plan", 6, "Your summary", "Your summary", "Strictly user-written impression. No diagnostic interpretation.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaint & duration", "presenting_complaints", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "isbar_situation", "cue_complaints", "presentation"]
    }),
    mkField("ortho.laterality", "Side / laterality", "presenting_complaints", "laterality", 2, {
      requirement: "required",
      importance: "essential"
    }),
    mkField("ortho.region", "Anatomical region", "presenting_complaints", "region_select", 3, {
      importance: "recommended",
      options: [
        { value: "shoulder_arm", label: "Shoulder / Arm" },
        { value: "elbow_forearm", label: "Elbow / Forearm" },
        { value: "wrist_hand", label: "Wrist / Hand" },
        { value: "spine", label: "Spine / Back" },
        { value: "hip_pelvis", label: "Hip / Pelvis" },
        { value: "thigh_knee", label: "Thigh / Knee" },
        { value: "leg_ankle", label: "Leg / Ankle" },
        { value: "foot", label: "Foot" }
      ]
    }),
    mkField("ortho.trauma_present", "Injury / trauma involved?", "injury_history", "radio_inline", 4, {
      importance: "recommended",
      options: [
        { value: "yes", label: "Yes \u2014 trauma/injury" },
        { value: "no", label: "No \u2014 non-traumatic" },
        { value: "unknown", label: "Not known" }
      ]
    }),
    mkField("ortho.open_closed", "Open vs closed injury", "injury_history", "radio_inline", 5, {
      requirement: "conditional",
      importance: "conditional",
      conditionalRule: { fieldId: "ortho.trauma_present", equals: "yes" },
      options: [
        { value: "closed", label: "Closed" },
        { value: "open", label: "Open wound" },
        { value: "uncertain", label: "Uncertain" }
      ]
    }),
    mkField("ortho.injury_mechanism", "Mechanism of injury", "injury_history", "textarea", 6, {
      requirement: "conditional",
      importance: "conditional",
      placeholder: "Describe fall/impact/twisting mechanism as reported...",
      conditionalRule: { fieldId: "ortho.trauma_present", equals: "yes" }
    }),
    mkField("ortho.pain_score", "Pain score (reported)", "injury_history", "range_slider", 7, {
      unit: "/10",
      min: 0,
      max: 10,
      step: 1,
      milestones: [0, 3, 6, 9],
      importance: "recommended"
    }),
    mkField("ortho.weight_bearing", "Weight bearing (as reported)", "injury_history", "segmented", 8, {
      importance: "recommended",
      options: [
        { value: "full", label: "Full" },
        { value: "with_aid", label: "With aid" },
        { value: "unable", label: "Unable" },
        { value: "not_assessed", label: "Not assessed" }
      ]
    }),
    mkField("ortho.pain_function", "Pain & functional limitation notes", "injury_history", "textarea", 9),
    mkField("history.past_history", "Previous injuries, surgeries & medical history", "past_history", "textarea", 10, { importance: "recommended" }),
    mkField("history.allergy_history", "Medication & allergy history", "past_history", "textarea", 11, { importance: "recommended" }),
    mkField("ortho.msk_signs", "MSK signs checked", "msk_exam", "checkbox_group", 12, {
      importance: "recommended",
      options: [
        { value: "swelling", label: "Swelling" },
        { value: "deformity", label: "Deformity" },
        { value: "tenderness", label: "Tenderness" },
        { value: "restricted_rom", label: "Restricted ROM" },
        { value: "crepitus", label: "Crepitus" },
        { value: "ecchymosis", label: "Ecchymosis" }
      ]
    }),
    mkField("ortho.distal_pulse", "Distal pulse check", "msk_exam", "radio_inline", 13, {
      importance: "recommended",
      options: [
        { value: "palpable", label: "Palpable" },
        { value: "diminished", label: "Diminished" },
        { value: "absent", label: "Absent" },
        { value: "not_checked", label: "Not checked" }
      ]
    }),
    mkField("ortho.look_feel_move", "Inspection, palpation & range of motion", "msk_exam", "textarea", 14, {
      importance: "optional",
      quickPresets: ["Look", "Feel", "Move", "Deformity", "Tenderness"]
    }),
    mkField("ortho.neurovascular_check", "Distal neurovascular status (recorded by you)", "msk_exam", "textarea", 15, {
      importance: "optional",
      quickPresets: ["Pulses", "Cap refill", "Sensation", "Motor"],
      placeholder: "Pulses, capillary refill, sensation, motor check if examined..."
    }),
    mkField("investigations.entries", "Manual X-ray / lab text summary", "investigations", "investigations_list", 16),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 17, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var PSYCHIATRY_MSE_CASE_V1 = buildTemplate({
  templateId: "psychiatry.mse_case",
  departmentSlug: "psychiatry",
  departmentName: "Psychiatry",
  slug: "psychiatry-mse-case",
  name: "Psychiatry & MSE Case",
  description: "Privacy-conscious history and Mental State Examination template. Zero automated risk scoring or diagnoses.",
  caseType: "long",
  extendedCaseType: "long",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("presenting_concerns", 1, "Presenting concerns", "Concerns", "Reported concerns and duration using de-identified notes.", "history", { isSensitive: true }),
    mkSection("background_history", 2, "Past, personal & social history (sensitive \u2014 optional)", "Background", "All sensitive fields are strictly optional. Enter only educational notes.", "history", { isSensitive: true }),
    mkSection("mse", 3, "Mental state examination (MSE)", "MSE", "Human-observed MSE findings only. Never auto-interpreted.", "examination", { isSensitive: true }),
    mkSection("safety_summary", 4, "Human-entered safety & summary notes", "Your summary", "Strictly user-written. Zero automatic risk scores, triage, or treatment plans.", "summary", { isUserWrittenOnly: true, isSensitive: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting concerns & duration", "presenting_concerns", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      sensitive: true,
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("psych.onset_pattern", "Onset / course (optional)", "presenting_concerns", "select", 2, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "acute", label: "Acute (<1 wk)" },
        { value: "subacute", label: "Subacute" },
        { value: "gradual", label: "Gradual" },
        { value: "episodic", label: "Episodic" },
        { value: "chronic", label: "Chronic" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("history.hpi_course", "History of presenting concerns", "presenting_concerns", "textarea", 3, {
      sensitive: true,
      importance: "recommended"
    }),
    mkField("psych.sleep_pattern", "Sleep pattern (reported)", "background_history", "radio_inline", 4, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "unchanged", label: "Unchanged" },
        { value: "reduced", label: "Reduced" },
        { value: "increased", label: "Increased" },
        { value: "disturbed", label: "Disturbed" },
        { value: "not_asked", label: "Not asked" }
      ]
    }),
    mkField("psych.appetite_pattern", "Appetite pattern (reported)", "background_history", "radio_inline", 5, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "unchanged", label: "Unchanged" },
        { value: "reduced", label: "Reduced" },
        { value: "increased", label: "Increased" },
        { value: "not_asked", label: "Not asked" }
      ]
    }),
    mkField("psych.past_history", "Relevant past & medical history", "background_history", "textarea", 6, { sensitive: true }),
    mkField("psych.med_substance_hx", "Medication & substance-use history (optional)", "background_history", "textarea", 7, { sensitive: true }),
    mkField("psych.family_social_hx", "Family, developmental & social history (optional)", "background_history", "textarea", 8, { sensitive: true }),
    mkField("psych.mse_speech_rate", "Speech rate (observed)", "mse", "segmented", 9, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "slow", label: "Slow" },
        { value: "regular", label: "Regular" },
        { value: "fast", label: "Fast" },
        { value: "not_observed", label: "Not observed" }
      ]
    }),
    mkField("psych.mse_orientation", "Orientation checked (observed)", "mse", "checkbox_group", 10, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "time", label: "Time" },
        { value: "place", label: "Place" },
        { value: "person", label: "Person" },
        { value: "not_assessed", label: "Not assessed" }
      ]
    }),
    mkField("psych.mse_insight_level", "Insight (observer-entered)", "mse", "select", 11, {
      sensitive: true,
      importance: "optional",
      options: [
        { value: "full", label: "Full" },
        { value: "partial", label: "Partial" },
        { value: "limited", label: "Limited" },
        { value: "absent", label: "Absent" },
        { value: "not_assessed", label: "Not assessed" }
      ]
    }),
    mkField("psych.mse_appearance_speech", "Appearance, behaviour & speech", "mse", "textarea", 12, {
      sensitive: true,
      importance: "optional",
      quickPresets: ["Appearance", "Behaviour", "Speech rate", "Speech tone"]
    }),
    mkField("psych.mse_mood_affect", "Mood & affect (reported / observed)", "mse", "textarea", 13, {
      sensitive: true,
      importance: "optional",
      quickPresets: ["Mood (reported)", "Affect (observed)", "Range", "Congruence"]
    }),
    mkField("psych.mse_thought_perception", "Thought & perception notes", "mse", "textarea", 14, {
      sensitive: true,
      quickPresets: ["Form", "Content", "Perceptual notes"]
    }),
    mkField("psych.mse_cognition_insight", "Cognition & insight notes", "mse", "textarea", 15, {
      sensitive: true,
      quickPresets: ["Orientation", "Attention", "Memory", "Insight"]
    }),
    mkField("psych.human_safety_notes", "Human-entered safety / supervision note (optional)", "safety_summary", "textarea", 16, {
      sensitive: true,
      applicableFactStates: USER_ONLY_STATES,
      helpText: "Documented solely by you. CaseQuill never computes psychiatric risk scores."
    }),
    mkField("assessment.user_assessment", "Your case summary (written by you)", "safety_summary", "textarea", 17, {
      sensitive: true,
      applicableFactStates: USER_ONLY_STATES
    })
  ]
});
var ENT_SHORT_CASE_V1 = buildTemplate({
  templateId: "ent.short_case",
  departmentSlug: "ent",
  departmentName: "ENT (Otorhinolaryngology)",
  slug: "ent-short-case",
  name: "ENT Focused Case",
  description: "Ear, nose, throat history, laterality, and focused examination template.",
  caseType: "short",
  extendedCaseType: "short",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("ent_history", 1, "Ear, nose & throat history", "ENT hx", "Presenting complaints, region focus, and relevant history.", "history"),
    mkSection("ent_exam", 2, "Focused ENT examination", "ENT exam", "Findings actually examined by you.", "examination"),
    mkSection("assessment_plan", 3, "Your summary", "Summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting complaints & duration", "ent_history", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("ent.primary_area", "Primary ENT area", "ent_history", "checkbox_group", 2, {
      importance: "recommended",
      options: [
        { value: "ear", label: "Ear / Hearing" },
        { value: "nose", label: "Nose / Sinuses" },
        { value: "throat", label: "Throat / Neck" }
      ]
    }),
    mkField("ent.laterality", "Side / laterality", "ent_history", "laterality", 3, { importance: "recommended" }),
    mkField("ent.onset_pattern", "Onset pattern", "ent_history", "radio_inline", 4, {
      importance: "recommended",
      options: [
        { value: "acute", label: "Acute" },
        { value: "subacute", label: "Subacute" },
        { value: "chronic", label: "Chronic" },
        { value: "recurrent", label: "Recurrent" }
      ]
    }),
    mkField("ent.symptoms", "Reported symptoms", "ent_history", "checkbox_group", 5, {
      importance: "recommended",
      options: [
        { value: "pain", label: "Pain" },
        { value: "discharge", label: "Discharge" },
        { value: "hearing_change", label: "Hearing change" },
        { value: "blockage", label: "Blockage" },
        { value: "vertigo", label: "Vertigo" },
        { value: "hoarseness", label: "Hoarseness" }
      ]
    }),
    mkField("ent.exam_method", "Exam performed", "ent_exam", "checkbox_group", 6, {
      importance: "recommended",
      options: [
        { value: "otoscopy", label: "Otoscopy" },
        { value: "rhinoscopy", label: "Anterior rhinoscopy" },
        { value: "throat_insp", label: "Throat inspection" },
        { value: "neck_palp", label: "Neck palpation" }
      ]
    }),
    mkField("ent.ear_notes", "Ear examination notes", "ent_exam", "textarea", 7, {
      placeholder: "Pinna, canal, tympanic membrane if examined...",
      quickPresets: ["Pinna", "Canal", "Tympanic membrane"]
    }),
    mkField("ent.nose_notes", "Nose & sinus examination notes", "ent_exam", "textarea", 8, {
      quickPresets: ["Septum", "Turbinates", "Discharge"]
    }),
    mkField("ent.throat_notes", "Oral cavity, throat & neck notes", "ent_exam", "textarea", 9, {
      quickPresets: ["Tonsils", "Pharynx", "Neck nodes"]
    }),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 10, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var OPHTHALMOLOGY_SHORT_CASE_V1 = buildTemplate({
  templateId: "ophthalmology.short_case",
  departmentSlug: "ophthalmology",
  departmentName: "Ophthalmology",
  slug: "ophthalmology-short-case",
  name: "Ophthalmology Focused Case",
  description: "Presenting eye complaints, laterality, user-entered ocular measurements, and exam summary.",
  caseType: "short",
  extendedCaseType: "short",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("eye_history", 1, "Ophthalmic history", "Eye hx", "Presenting eye complaints, laterality, and relevant history.", "history"),
    mkSection("eye_exam", 2, "Ocular measurements & examination", "Eye exam", "Record measurements only as actually measured by you.", "examination"),
    mkSection("assessment_plan", 3, "Your summary", "Summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Presenting eye complaints & duration", "eye_history", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("ophth.laterality", "Eye affected (laterality)", "eye_history", "laterality", 2, { importance: "recommended" }),
    mkField("ophth.symptoms", "Reported eye symptoms", "eye_history", "checkbox_group", 3, {
      importance: "recommended",
      options: [
        { value: "blurred_vision", label: "Blurred vision" },
        { value: "redness", label: "Redness" },
        { value: "pain", label: "Pain" },
        { value: "watering", label: "Watering" },
        { value: "discharge", label: "Discharge" },
        { value: "photophobia", label: "Photophobia" }
      ]
    }),
    mkField("ophth.va_right", "Visual acuity \u2014 Right eye", "eye_exam", "select", 4, {
      importance: "recommended",
      options: [
        { value: "6/6", label: "6/6" },
        { value: "6/9", label: "6/9" },
        { value: "6/12", label: "6/12" },
        { value: "6/18", label: "6/18" },
        { value: "6/24", label: "6/24" },
        { value: "6/36", label: "6/36" },
        { value: "6/60", label: "6/60" },
        { value: "CF", label: "Counting fingers (CF)" },
        { value: "HM", label: "Hand movements (HM)" },
        { value: "PL+", label: "Perception of light (PL+)" },
        { value: "NPL", label: "No PL (NPL)" }
      ]
    }),
    mkField("ophth.va_left", "Visual acuity \u2014 Left eye", "eye_exam", "select", 5, {
      importance: "recommended",
      options: [
        { value: "6/6", label: "6/6" },
        { value: "6/9", label: "6/9" },
        { value: "6/12", label: "6/12" },
        { value: "6/18", label: "6/18" },
        { value: "6/24", label: "6/24" },
        { value: "6/36", label: "6/36" },
        { value: "6/60", label: "6/60" },
        { value: "CF", label: "Counting fingers (CF)" },
        { value: "HM", label: "Hand movements (HM)" },
        { value: "PL+", label: "Perception of light (PL+)" },
        { value: "NPL", label: "No PL (NPL)" }
      ]
    }),
    mkField("ophth.pupil_reaction", "Pupil reaction (if checked)", "eye_exam", "select", 6, {
      importance: "recommended",
      options: [
        { value: "equal_reactive", label: "Equal & reactive" },
        { value: "sluggish", label: "Sluggish" },
        { value: "asymmetric", label: "Asymmetric" },
        { value: "not_examined", label: "Not examined" }
      ]
    }),
    mkField("ophth.iop_right", "IOP \u2014 Right eye (optional)", "eye_exam", "range_slider", 7, {
      unit: "mmHg",
      min: 5,
      max: 60,
      step: 1,
      milestones: [12, 16, 21, 30]
    }),
    mkField("ophth.iop_left", "IOP \u2014 Left eye (optional)", "eye_exam", "range_slider", 8, {
      unit: "mmHg",
      min: 5,
      max: 60,
      step: 1,
      milestones: [12, 16, 21, 30]
    }),
    mkField("ophth.anterior_segment", "Anterior segment / external exam notes", "eye_exam", "textarea", 9, {
      quickPresets: ["Lids", "Conjunctiva", "Cornea", "Anterior chamber", "Lens"]
    }),
    mkField("ophth.posterior_segment", "Fundus / posterior segment notes", "eye_exam", "textarea", 10, {
      quickPresets: ["Optic disc", "Macula", "Vessels", "Not dilated"]
    }),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 11, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var DERMATOLOGY_SHORT_CASE_V1 = buildTemplate({
  templateId: "dermatology.short_case",
  departmentSlug: "dermatology",
  departmentName: "Dermatology",
  slug: "dermatology-short-case",
  name: "Dermatology Skin Case",
  description: "Skin complaint history, distribution chips, exposure history, and text-only lesion description.",
  caseType: "short",
  extendedCaseType: "short",
  supportedReportProfiles: FOCUSED_PROFILES,
  sections: [
    mkSection("skin_history", 1, "Skin history & exposure", "Skin hx", "Onset, progression, symptoms, and exposures reported.", "history"),
    mkSection("skin_exam", 2, "Distribution & examination findings", "Skin exam", "Text description only \u2014 never upload patient photographs.", "examination"),
    mkSection("assessment_plan", 3, "Your summary", "Summary", "Strictly user-written summary.", "summary", { isUserWrittenOnly: true })
  ],
  fields: [
    mkField("history.presenting_complaints", "Skin presenting complaints & duration", "skin_history", "complaints_list", 1, {
      requirement: "required",
      importance: "essential",
      outputMappings: ["case_sheet", "cue_complaints", "presentation"]
    }),
    mkField("derm.course_pattern", "Course pattern", "skin_history", "select", 2, {
      importance: "recommended",
      options: [
        { value: "acute", label: "Acute" },
        { value: "subacute", label: "Subacute" },
        { value: "chronic", label: "Chronic" },
        { value: "recurrent", label: "Recurrent" },
        { value: "unknown", label: "Unknown" }
      ]
    }),
    mkField("derm.symptom_quality", "Symptom quality", "skin_history", "radio_inline", 3, {
      importance: "recommended",
      options: [
        { value: "itchy", label: "Itchy" },
        { value: "painful", label: "Painful" },
        { value: "both", label: "Both" },
        { value: "asymptomatic", label: "Asymptomatic" },
        { value: "not_asked", label: "Not asked" }
      ]
    }),
    mkField("derm.distribution", "Distribution / body areas", "skin_exam", "checkbox_group", 4, {
      importance: "recommended",
      options: [
        { value: "face_scalp", label: "Face / Scalp" },
        { value: "trunk", label: "Trunk" },
        { value: "upper_limbs", label: "Upper limbs" },
        { value: "lower_limbs", label: "Lower limbs" },
        { value: "flexural", label: "Flexural folds" },
        { value: "extensor", label: "Extensor surfaces" },
        { value: "palms_soles", label: "Palms / Soles" },
        { value: "mucosal", label: "Mucosal" }
      ]
    }),
    mkField("derm.morphology", "Lesion morphology", "skin_exam", "checkbox_group", 5, {
      importance: "recommended",
      options: [
        { value: "macule", label: "Macule" },
        { value: "papule", label: "Papule" },
        { value: "plaque", label: "Plaque" },
        { value: "vesicle", label: "Vesicle" },
        { value: "pustule", label: "Pustule" },
        { value: "nodule", label: "Nodule" },
        { value: "scale", label: "Scale" },
        { value: "ulcer", label: "Ulcer" },
        { value: "crust", label: "Crust" }
      ]
    }),
    mkField("derm.lesion_size_cm", "Largest lesion size (optional)", "skin_exam", "number", 6, {
      unit: "cm",
      min: 0,
      max: 50,
      step: 0.1
    }),
    mkField("derm.exposure_hx", "Exposure, drug & family skin history", "skin_history", "textarea", 7),
    mkField("derm.lesion_description", "Morphology & exam description (text only)", "skin_exam", "textarea", 8, {
      importance: "optional",
      quickPresets: ["Site", "Size", "Shape", "Colour", "Surface", "Border"],
      helpText: "Do not upload patient photographs. Describe findings in text only."
    }),
    mkField("assessment.user_assessment", "Your summary (written by you)", "assessment_plan", "textarea", 9, { applicableFactStates: USER_ONLY_STATES })
  ]
});
var ADDITIONAL_DEPARTMENT_TEMPLATES = [
  SURGERY_LONG_CASE_V1,
  SURGERY_SHORT_CASE_V1,
  OBGYN_OBSTETRIC_CASE_V1,
  OBGYN_GYNAE_CASE_V1,
  PAEDIATRICS_LONG_CASE_V1,
  ORTHOPAEDICS_TRAUMA_CASE_V1,
  PSYCHIATRY_MSE_CASE_V1,
  ENT_SHORT_CASE_V1,
  OPHTHALMOLOGY_SHORT_CASE_V1,
  DERMATOLOGY_SHORT_CASE_V1
];
var DEPARTMENTS_CATALOGUE = [
  {
    slug: "general-medicine",
    name: "General Medicine",
    shortLabel: "Medicine",
    description: "Long case, short case, and 90-second quick ward note.",
    iconKey: "stethoscope",
    accentHex: "#0F6B66",
    status: "available",
    templateIds: ["medicine.long_case", "medicine.short_case", "medicine.quick_note"]
  },
  {
    slug: "general-surgery",
    name: "General Surgery",
    shortLabel: "Surgery",
    description: "Surgical history, swelling/ulcer conditionals, and local exam.",
    iconKey: "scissors",
    accentHex: "#1E5F74",
    status: "available",
    templateIds: ["surgery.long_case", "surgery.short_case"]
  },
  {
    slug: "obstetrics-gynaecology",
    name: "Obstetrics & Gynaecology",
    shortLabel: "OBGYN",
    description: "Obstetric and gynaecological templates with optional sensitive sections.",
    iconKey: "heart-pulse",
    accentHex: "#8C3B5D",
    status: "available",
    sensitivityNote: "Sensitive menstrual and obstetric fields remain optional.",
    templateIds: ["obgyn.obstetric_case", "obgyn.gynaecology_case"]
  },
  {
    slug: "paediatrics",
    name: "Paediatrics",
    shortLabel: "Paediatrics",
    description: "Birth, developmental, immunisation, nutrition, and growth measurements.",
    iconKey: "baby",
    accentHex: "#2C6E91",
    status: "available",
    templateIds: ["paediatrics.long_case"]
  },
  {
    slug: "orthopaedics",
    name: "Orthopaedics",
    shortLabel: "Orthopaedics",
    description: "Trauma mechanism, laterality, region selector, and neurovascular notes.",
    iconKey: "bone",
    accentHex: "#4A5D6A",
    status: "available",
    templateIds: ["orthopaedics.trauma_case"]
  },
  {
    slug: "psychiatry",
    name: "Psychiatry",
    shortLabel: "Psychiatry",
    description: "Privacy-conscious history and MSE with zero automated risk scoring.",
    iconKey: "brain",
    accentHex: "#4D5A82",
    status: "available",
    sensitivityNote: "Sensitive workflow \u2014 no automated risk scores, triage, or diagnoses.",
    templateIds: ["psychiatry.mse_case"]
  },
  {
    slug: "ent",
    name: "ENT",
    shortLabel: "ENT",
    description: "Ear, nose, throat focused history and regional examination.",
    iconKey: "ear",
    accentHex: "#2F6F6D",
    status: "available",
    templateIds: ["ent.short_case"]
  },
  {
    slug: "ophthalmology",
    name: "Ophthalmology",
    shortLabel: "Ophthalmology",
    description: "Presenting eye complaints, laterality, and manual acuity notes.",
    iconKey: "eye",
    accentHex: "#2A5C7C",
    status: "available",
    templateIds: ["ophthalmology.short_case"]
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    shortLabel: "Dermatology",
    description: "Text-only lesion descriptions, distribution chips, and exposure notes.",
    iconKey: "scan",
    accentHex: "#7A5442",
    status: "available",
    templateIds: ["dermatology.short_case"]
  },
  // Explicitly planned specialties (NOT published until templates & clinical review are complete)
  { slug: "cardiology", name: "Cardiology", shortLabel: "Cardiology", description: "Planned specialty template awaiting clinical authoring.", iconKey: "heart-pulse", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "respiratory-medicine", name: "Respiratory Medicine", shortLabel: "Respiratory", description: "Planned specialty template awaiting clinical authoring.", iconKey: "wind", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "neurology", name: "Neurology", shortLabel: "Neurology", description: "Planned specialty template awaiting clinical authoring.", iconKey: "brain", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "emergency-medicine", name: "Emergency Medicine", shortLabel: "Emergency", description: "Planned specialty template awaiting clinical authoring.", iconKey: "activity", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "anaesthesiology", name: "Anaesthesiology", shortLabel: "Anaesthesia", description: "Planned specialty template awaiting clinical authoring.", iconKey: "activity", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "urology", name: "Urology", shortLabel: "Urology", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "oncology", name: "Oncology", shortLabel: "Oncology", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "nephrology", name: "Nephrology", shortLabel: "Nephrology", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "gastroenterology", name: "Gastroenterology", shortLabel: "GI", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "endocrinology", name: "Endocrinology", shortLabel: "Endocrine", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] },
  { slug: "dentistry", name: "Dentistry", shortLabel: "Dentistry", description: "Planned specialty template awaiting clinical authoring.", iconKey: "clipboard", accentHex: "#64748B", status: "planned", templateIds: [] }
].map((entry) => DepartmentCatalogueEntrySchema.parse(entry));

// packages/templates/src/index.ts
var MEDICINE_LONG_CASE_V1 = TemplateDefinitionSchema.parse(long_case_v1_default);
var MEDICINE_SHORT_CASE_V1 = TemplateDefinitionSchema.parse(short_case_v1_default);
var MEDICINE_QUICK_NOTE_V1 = TemplateDefinitionSchema.parse(quick_note_v1_default);
var ALL_TEMPLATES = [
  MEDICINE_LONG_CASE_V1,
  MEDICINE_SHORT_CASE_V1,
  MEDICINE_QUICK_NOTE_V1,
  ...ADDITIONAL_DEPARTMENT_TEMPLATES
];
var AVAILABLE_DEPARTMENTS = DEPARTMENTS_CATALOGUE.filter((d) => d.status === "available");
var PLANNED_DEPARTMENTS = DEPARTMENTS_CATALOGUE.filter((d) => d.status === "planned");
var SYNTHETIC_CASES = synthetic_cases_default.map(
  (item) => LocalCaseRecordSchema.parse(item)
);
var PRIMARY_SYNTHETIC_CASE = SYNTHETIC_CASES[0];
var SYNTHETIC_SHORT_CASE = SYNTHETIC_CASES[1];
function getTemplateById(templateId) {
  const found = ALL_TEMPLATES.find((t) => t.templateId === templateId);
  return found ?? MEDICINE_LONG_CASE_V1;
}

// apps/api/src/admin-router.ts
import crypto2 from "node:crypto";
import express from "express";
import { z as z3 } from "zod";

// apps/api/src/growth-store.ts
import crypto from "node:crypto";
function hashUser(userId) {
  return `usr_${crypto.createHash("sha256").update(userId).digest("hex").slice(0, 10)}`;
}
function clone(v) {
  return JSON.parse(JSON.stringify(v));
}
var ServerGrowthStore = class {
  constructor(billingStore, entitlementStore) {
    this.billingStore = billingStore;
    this.entitlementStore = entitlementStore;
    this.userReferralCodes = /* @__PURE__ */ new Map();
    // userId -> CQ-XXXXXX
    this.codeToOwnerUserId = /* @__PURE__ */ new Map();
    // CQ-XXXXXX -> userId
    this.referredUserIdToAttributionId = /* @__PURE__ */ new Map();
    // referredUserId -> attributionId
    this.attributionToReferredUserId = /* @__PURE__ */ new Map();
    // attributionId -> referredUserId
    this.attributionToReferrerUserId = /* @__PURE__ */ new Map();
    // attributionId -> referrerUserId
    this.affiliates = [];
    this.affiliateIdToUserId = /* @__PURE__ */ new Map();
    this.userIdToAffiliateId = /* @__PURE__ */ new Map();
    this.ambassadors = [];
    this.ambassadorIdToUserId = /* @__PURE__ */ new Map();
    this.userIdToAmbassadorId = /* @__PURE__ */ new Map();
    this.clicks = [];
    this.attributions = [];
    this.rewardLedger = [];
    this.ledgerUserIdMap = /* @__PURE__ */ new Map();
    // entryId -> beneficiary userId
    this.commissionEntryToTxAttribution = /* @__PURE__ */ new Map();
    this.commissionLedger = [];
    this.payoutRecords = [];
    this.disputes = [];
    this.auditLogs = [];
    this.idempotencySeen = /* @__PURE__ */ new Set();
    this.verifiedEmailUsers = /* @__PURE__ */ new Set();
    this.activatedUsers = /* @__PURE__ */ new Set();
    this.knownActiveUsers = /* @__PURE__ */ new Set();
    this.paymentCapturedAtByTx = /* @__PURE__ */ new Map();
    this.config = createDefaultGrowthProgrammeConfig();
    this.campaigns = clone(Array.from(DEFAULT_GROWTH_CAMPAIGNS));
    this.experiments = clone(Array.from(DEFAULT_GROWTH_EXPERIMENTS));
  }
  recordGrowthAudit(entry) {
    const rec = {
      ...entry,
      id: `gaud_${crypto.randomUUID().slice(0, 12)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.auditLogs.unshift(rec);
    return rec;
  }
  markUserVerifiedAndActivated(userId, verified = true, activated = true) {
    this.knownActiveUsers.add(userId);
    if (verified) this.verifiedEmailUsers.add(userId);
    if (activated) this.activatedUsers.add(userId);
  }
  getOrIssueReferralCode(userId) {
    this.knownActiveUsers.add(userId);
    const existing = this.userReferralCodes.get(userId);
    if (existing) return existing;
    let code = generateDeterministicReferralCode(userId, "CQ");
    let nonce = 1;
    while (this.codeToOwnerUserId.has(code) && this.codeToOwnerUserId.get(code) !== userId) {
      code = generateDeterministicReferralCode(`${userId}#${nonce++}`, "CQ");
    }
    this.userReferralCodes.set(userId, code);
    this.codeToOwnerUserId.set(code, userId);
    return code;
  }
  resolveCodeOwner(codeInput) {
    const normalizedCode = codeInput.trim().toUpperCase();
    const matchedAffiliate = this.affiliates.find(
      (a) => (a.referralCode === normalizedCode || a.personalCouponCode && a.personalCouponCode.toUpperCase() === normalizedCode) && a.status === "approved"
    ) ?? null;
    const matchedAmbassador = this.ambassadors.find((m) => m.referralCode === normalizedCode && m.status === "approved") ?? null;
    const ownerUserId = this.codeToOwnerUserId.get(normalizedCode) ?? (matchedAffiliate ? this.affiliateIdToUserId.get(matchedAffiliate.affiliateId) : void 0) ?? (matchedAmbassador ? this.ambassadorIdToUserId.get(matchedAmbassador.ambassadorId) : void 0) ?? null;
    const sourceChannel = matchedAffiliate ? "affiliate" : matchedAmbassador ? "campus_ambassador" : "referral";
    return {
      found: Boolean(ownerUserId || matchedAffiliate || matchedAmbassador),
      normalizedCode,
      ownerUserId,
      affiliate: matchedAffiliate,
      ambassador: matchedAmbassador,
      sourceChannel
    };
  }
  recordClick(params) {
    const resolved = this.resolveCodeOwner(params.code);
    if (!resolved.found) {
      return { recorded: false };
    }
    const campaign = params.campaignSlug ? this.campaigns.find((c) => c.slug === params.campaignSlug && c.status === "active") ?? null : null;
    const rec = {
      clickId: `clk_${crypto.randomUUID().slice(0, 10)}`,
      codeUsed: resolved.normalizedCode,
      campaignId: campaign?.id ?? null,
      sourceChannel: resolved.sourceChannel,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.clicks.unshift(rec);
    return {
      recorded: true,
      clickId: rec.clickId,
      resolvedChannel: resolved.sourceChannel
    };
  }
  claimReferralAttribution(params) {
    if (!this.config.referralProgrammeEnabled && !this.config.affiliateProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: "GROWTH_PROGRAMME_DISABLED",
        message: "Referral and partner attribution is currently paused by administrators."
      };
    }
    this.knownActiveUsers.add(params.referredUserId);
    if (params.emailVerified) this.verifiedEmailUsers.add(params.referredUserId);
    if (params.onboardingActivated) this.activatedUsers.add(params.referredUserId);
    const resolved = this.resolveCodeOwner(params.code);
    if (!resolved.found) {
      return {
        ok: false,
        httpStatus: 404,
        code: "REFERRAL_CODE_NOT_FOUND",
        message: "The referral or partner code is not valid or not yet approved."
      };
    }
    const existingId = this.referredUserIdToAttributionId.get(params.referredUserId);
    const existing = existingId ? this.attributions.find((a) => a.attributionId === existingId) ?? null : null;
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    const conflict = resolveAttributionConflict({
      existingAttribution: existing,
      referredUserId: params.referredUserId,
      candidateReferrerUserId: resolved.ownerUserId,
      candidateSourceChannel: resolved.sourceChannel,
      policy: this.config.attributionConflictPolicy,
      nowIso
    });
    if (!conflict.accepted) {
      return {
        ok: false,
        httpStatus: conflict.action === "reject_self_referral" ? 400 : 409,
        code: conflict.action === "reject_self_referral" ? "SELF_REFERRAL_BLOCKED" : "ATTRIBUTION_ALREADY_RECORDED",
        message: conflict.reason
      };
    }
    const campaign = params.campaignSlug ? this.campaigns.find((c) => c.slug === params.campaignSlug && c.status === "active") ?? null : null;
    const windowDays = resolved.sourceChannel === "affiliate" ? this.config.affiliateAttributionWindowDays : this.config.referralAttributionWindowDays;
    const expiresAt = new Date(now.getTime() + windowDays * 864e5).toISOString();
    if (existing && conflict.action === "upgrade_affiliate_attribution") {
      existing.affiliateId = resolved.affiliate?.affiliateId ?? existing.affiliateId;
      existing.ambassadorId = resolved.ambassador?.ambassadorId ?? existing.ambassadorId;
      existing.codeUsed = resolved.normalizedCode;
      existing.sourceChannel = resolved.sourceChannel;
      existing.attributionReason = conflict.reason;
      existing.expiresAt = expiresAt;
      if (campaign) existing.campaignId = campaign.id;
      return {
        ok: true,
        attribution: existing,
        previewGranted: false,
        decisionAction: conflict.action
      };
    }
    const isEmailVerified = params.emailVerified ?? this.verifiedEmailUsers.has(params.referredUserId);
    const isActivated = params.onboardingActivated ?? this.activatedUsers.has(params.referredUserId);
    let previewGranted = false;
    let previewGrantedPlan = null;
    let previewExpiresAt = null;
    const canGrantFriendPreview = this.config.referralProgrammeEnabled && this.config.friendPreviewDays > 0 && (!this.config.requireEmailVerification || isEmailVerified) && (!this.config.requireActivationBeforeReward || isActivated);
    const attributionId = `attr_${crypto.randomUUID().slice(0, 12)}`;
    if (canGrantFriendPreview && this.entitlementStore) {
      const ent = this.entitlementStore.getAccountRecord(params.referredUserId);
      if (ent.planTier === "free") {
        const exp = new Date(
          now.getTime() + this.config.friendPreviewDays * 864e5
        ).toISOString();
        this.entitlementStore.grantReferralPreview({
          userId: params.referredUserId,
          planTier: this.config.friendPreviewPlanTier,
          expiresAt: exp,
          attributionId
        });
        previewGranted = true;
        previewGrantedPlan = this.config.friendPreviewPlanTier;
        previewExpiresAt = exp;
      }
    } else if (canGrantFriendPreview) {
      previewGranted = true;
      previewGrantedPlan = this.config.friendPreviewPlanTier;
      previewExpiresAt = new Date(
        now.getTime() + this.config.friendPreviewDays * 864e5
      ).toISOString();
    }
    const record = {
      attributionId,
      referredUserHash: hashUser(params.referredUserId),
      referrerUserHash: resolved.ownerUserId ? hashUser(resolved.ownerUserId) : null,
      affiliateId: resolved.affiliate?.affiliateId ?? null,
      ambassadorId: resolved.ambassador?.ambassadorId ?? null,
      codeUsed: resolved.normalizedCode,
      sourceChannel: campaign ? "campaign" : resolved.sourceChannel,
      campaignId: campaign?.id ?? null,
      status: previewGranted ? "preview_active" : isActivated ? "verified_onboarded" : "signed_up",
      attributionReason: conflict.reason,
      riskFlags: [],
      previewGrantedPlan,
      previewExpiresAt,
      qualifiedPaidAmountInrPaise: 0,
      createdAt: nowIso,
      qualifiedAt: null,
      expiresAt
    };
    this.attributions.unshift(record);
    this.referredUserIdToAttributionId.set(params.referredUserId, attributionId);
    this.attributionToReferredUserId.set(attributionId, params.referredUserId);
    if (resolved.ownerUserId) {
      this.attributionToReferrerUserId.set(attributionId, resolved.ownerUserId);
    }
    return {
      ok: true,
      attribution: record,
      previewGranted,
      decisionAction: conflict.action
    };
  }
  getWalletSummary(userId) {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const userEntries = this.rewardLedger.filter(
      (e) => this.ledgerUserIdMap.get(e.entryId) === userId
    );
    let available = 0;
    let pending = 0;
    let lifetimeEarned = 0;
    let lifetimeRedeemed = 0;
    for (const e of userEntries) {
      const expired = e.expiresAt !== null && e.expiresAt <= nowIso;
      if (e.status === "pending") {
        pending += Math.max(0, e.amountInrPaise);
      } else if (e.status === "approved" && !expired) {
        available += e.amountInrPaise;
        if (e.amountInrPaise > 0) lifetimeEarned += e.amountInrPaise;
      } else if (e.status === "paid_or_redeemed") {
        if (e.rewardType === "redemption_debit") {
          available += e.amountInrPaise;
          lifetimeRedeemed += Math.abs(e.amountInrPaise);
        } else if (!expired) {
          available += e.amountInrPaise;
          if (e.amountInrPaise > 0) lifetimeEarned += e.amountInrPaise;
        }
      }
    }
    return {
      availableBalanceInrPaise: Math.max(0, available),
      pendingBalanceInrPaise: Math.max(0, pending),
      lifetimeEarnedInrPaise: lifetimeEarned,
      lifetimeRedeemedInrPaise: lifetimeRedeemed,
      entries: userEntries
    };
  }
  debitWalletForOrder(params) {
    const idemp = `wallet_debit_${params.orderId}`;
    if (this.idempotencySeen.has(idemp)) {
      const existing = this.rewardLedger.find((r) => r.idempotencyKey === idemp) ?? null;
      return {
        appliedWalletInrPaise: existing ? Math.abs(existing.amountInrPaise) : 0,
        ledgerEntry: existing
      };
    }
    const { availableBalanceInrPaise } = this.getWalletSummary(params.userId);
    const applied = Math.min(
      availableBalanceInrPaise,
      Math.max(0, Math.trunc(params.requestedAmountInrPaise))
    );
    if (applied <= 0) {
      return { appliedWalletInrPaise: 0, ledgerEntry: null };
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const entry = {
      entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
      beneficiaryUserHash: hashUser(params.userId),
      sourceAttributionId: null,
      idempotencyKey: idemp,
      rewardType: "redemption_debit",
      amountInrPaise: -applied,
      status: "paid_or_redeemed",
      note: `Applied CaseQuill wallet credit toward subscription order ${params.orderId}`,
      createdAt: nowIso,
      approvedAt: nowIso,
      settledAt: nowIso,
      expiresAt: null,
      reversalRefId: null
    };
    this.idempotencySeen.add(idemp);
    this.rewardLedger.unshift(entry);
    this.ledgerUserIdMap.set(entry.entryId, params.userId);
    return { appliedWalletInrPaise: applied, ledgerEntry: entry };
  }
  onPaymentCaptured(params) {
    this.knownActiveUsers.add(params.userId);
    this.paymentCapturedAtByTx.set(params.transactionId, (/* @__PURE__ */ new Date()).toISOString());
    const attrId = this.referredUserIdToAttributionId.get(params.userId);
    let attribution = attrId ? this.attributions.find((a) => a.attributionId === attrId) ?? null : null;
    if (!attribution && params.couponCodeUsed) {
      const aff = this.affiliates.find(
        (a) => a.status === "approved" && a.personalCouponCode?.toUpperCase() === params.couponCodeUsed?.trim().toUpperCase()
      );
      if (aff) {
        const affOwnerId = this.affiliateIdToUserId.get(aff.affiliateId) ?? null;
        if (affOwnerId !== params.userId) {
          const claimRes = this.claimReferralAttribution({
            referredUserId: params.userId,
            code: aff.referralCode,
            emailVerified: true,
            onboardingActivated: true
          });
          if (claimRes.ok) attribution = claimRes.attribution;
        }
      }
    }
    if (!attribution || attribution.status === "reversed" || attribution.status === "expired") {
      return {
        rewardCreated: null,
        milestoneRewardsCreated: [],
        commissionCreated: null,
        blockedReason: null
      };
    }
    const daysElapsed = params.daysSincePayment ?? 0;
    const reviewReady = daysElapsed >= this.config.refundReviewHoldDays;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const expiryIso = new Date(
      Date.now() + this.config.walletCreditExpiryDays * 864e5
    ).toISOString();
    let rewardCreated = null;
    const milestoneRewardsCreated = [];
    let commissionCreated = null;
    let blockedReason = null;
    const referrerUserId = this.attributionToReferrerUserId.get(attribution.attributionId);
    if (referrerUserId && referrerUserId !== params.userId && attribution.referrerUserHash && !attribution.affiliateId && attribution.qualifiedPaidAmountInrPaise === 0) {
      const rewardIdemp = `ref_reward_${attribution.attributionId}`;
      if (!this.idempotencySeen.has(rewardIdemp)) {
        const monthPrefix = nowIso.slice(0, 7);
        const monthlySettledCount = this.rewardLedger.filter(
          (r) => this.ledgerUserIdMap.get(r.entryId) === referrerUserId && r.rewardType === "referral_wallet_credit" && r.status !== "rejected" && r.status !== "reversed" && r.createdAt.startsWith(monthPrefix)
        ).length;
        const wallet = this.getWalletSummary(referrerUserId);
        const elig = checkReferralQualificationEligibility({
          config: this.config,
          emailVerified: true,
          // verified payment proves ownership / verified email checked
          onboardingActivated: !this.config.requireActivationBeforeReward || this.activatedUsers.has(params.userId),
          paidAmountInrPaise: params.grossCollectedInrPaise,
          planTier: params.planTier,
          billingInterval: params.billingInterval,
          daysSincePayment: daysElapsed,
          monthlySettledCountForReferrer: monthlySettledCount,
          currentReferrerWalletBalancePaise: wallet.availableBalanceInrPaise,
          hasFraudHoldFlags: Boolean(params.hasFraudHoldFlags) || attribution.riskFlags.length > 0
        });
        if (elig.blockedReasons.length > 0) {
          blockedReason = elig.blockedReasons.join(" ");
          if (attribution.riskFlags.length > 0 || params.hasFraudHoldFlags) {
            attribution.status = "flagged_review";
          }
        } else {
          const entryStatus = elig.referrerWalletEligibleNow ? "approved" : "pending";
          const entry = {
            entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
            beneficiaryUserHash: hashUser(referrerUserId),
            sourceAttributionId: attribution.attributionId,
            idempotencyKey: rewardIdemp,
            rewardType: "referral_wallet_credit",
            amountInrPaise: this.config.referrerRewardInrPaise,
            status: entryStatus,
            note: elig.referrerWalletEligibleNow ? `Qualified peer referral reward (${attribution.codeUsed})` : elig.pendingReviewReason ?? "Pending refund review hold",
            createdAt: nowIso,
            approvedAt: entryStatus === "approved" ? nowIso : null,
            settledAt: null,
            expiresAt: expiryIso,
            reversalRefId: null
          };
          this.idempotencySeen.add(rewardIdemp);
          this.rewardLedger.unshift(entry);
          this.ledgerUserIdMap.set(entry.entryId, referrerUserId);
          rewardCreated = entry;
          attribution.qualifiedPaidAmountInrPaise = params.grossCollectedInrPaise;
          attribution.status = elig.referrerWalletEligibleNow ? "qualified" : "paid_pending_review";
          if (elig.referrerWalletEligibleNow) {
            attribution.qualifiedAt = nowIso;
          }
          if (elig.referrerWalletEligibleNow) {
            const qualifiedCount = this.attributions.filter(
              (a) => a.referrerUserHash === attribution.referrerUserHash && a.status === "qualified"
            ).length;
            for (const ms of this.config.milestones) {
              if (!ms.active || qualifiedCount < ms.threshold) continue;
              const msKey = `milestone_${referrerUserId}_${ms.threshold}`;
              if (this.idempotencySeen.has(msKey)) continue;
              this.idempotencySeen.add(msKey);
              if (ms.bonusWalletInrPaise > 0) {
                const msEntry = {
                  entryId: `rwd_${crypto.randomUUID().slice(0, 12)}`,
                  beneficiaryUserHash: hashUser(referrerUserId),
                  sourceAttributionId: attribution.attributionId,
                  idempotencyKey: msKey,
                  rewardType: "milestone_bonus",
                  amountInrPaise: ms.bonusWalletInrPaise,
                  status: "approved",
                  note: `Milestone unlocked: ${ms.title} (${ms.threshold} qualified referrals)`,
                  createdAt: nowIso,
                  approvedAt: nowIso,
                  settledAt: null,
                  expiresAt: expiryIso,
                  reversalRefId: null
                };
                this.rewardLedger.unshift(msEntry);
                this.ledgerUserIdMap.set(msEntry.entryId, referrerUserId);
                milestoneRewardsCreated.push(msEntry);
              }
            }
          }
        }
      }
    }
    const partnerAffiliate = attribution.affiliateId ? this.affiliates.find((a) => a.affiliateId === attribution.affiliateId && a.status === "approved") : null;
    const partnerAmbassador = attribution.ambassadorId ? this.ambassadors.find((m) => m.ambassadorId === attribution.ambassadorId && m.status === "approved") : null;
    if ((partnerAffiliate || partnerAmbassador) && this.config.eligibleCommissionPlans.includes(params.planTier) && this.config.eligibleCommissionIntervals.includes(params.billingInterval)) {
      const beneficiaryAffiliateId = partnerAffiliate?.affiliateId ?? partnerAmbassador.ambassadorId;
      const commIdemp = `comm_${params.transactionId}_${beneficiaryAffiliateId}`;
      if (!this.idempotencySeen.has(commIdemp)) {
        const bps = partnerAffiliate ? partnerAffiliate.commissionBps : partnerAmbassador.commissionBps;
        const netBase = computeNetCommissionablePaise({
          grossCollectedInrPaise: params.grossCollectedInrPaise,
          taxInrPaise: params.taxInrPaise,
          walletCreditAppliedInrPaise: params.walletCreditAppliedInrPaise ?? 0
        });
        const commissionPaise = computeAffiliateCommissionPaise({
          netCommissionableInrPaise: netBase,
          commissionBps: bps,
          maxCommissionPerConversionInrPaise: this.config.maxCommissionPerConversionInrPaise
        });
        const cEntry = {
          entryId: `com_${crypto.randomUUID().slice(0, 12)}`,
          affiliateId: beneficiaryAffiliateId,
          sourceTransactionId: params.transactionId,
          idempotencyKey: commIdemp,
          grossCollectedInrPaise: params.grossCollectedInrPaise,
          taxExcludedInrPaise: params.taxInrPaise,
          netCommissionableInrPaise: netBase,
          commissionBps: bps,
          commissionInrPaise: commissionPaise,
          status: reviewReady && !params.hasFraudHoldFlags ? "approved" : "pending",
          payoutBatchId: null,
          reversalRefId: null,
          createdAt: nowIso,
          approvedAt: reviewReady && !params.hasFraudHoldFlags ? nowIso : null,
          settledAt: null
        };
        this.idempotencySeen.add(commIdemp);
        this.commissionLedger.unshift(cEntry);
        this.commissionEntryToTxAttribution.set(cEntry.entryId, {
          transactionId: params.transactionId,
          attributionId: attribution.attributionId
        });
        commissionCreated = cEntry;
        attribution.qualifiedPaidAmountInrPaise += params.grossCollectedInrPaise;
        attribution.status = reviewReady ? "qualified" : "paid_pending_review";
        if (reviewReady) attribution.qualifiedAt = nowIso;
        if (partnerAmbassador && reviewReady) {
          partnerAmbassador.qualifiedReferralsCount += 1;
        }
      }
    }
    if (attribution.campaignId && (rewardCreated || commissionCreated)) {
      const cmp = this.campaigns.find((c) => c.id === attribution.campaignId);
      if (cmp) {
        cmp.issuedRewardsCount += 1;
        cmp.spentInrPaise += (rewardCreated?.amountInrPaise ?? 0) + (commissionCreated?.commissionInrPaise ?? 0);
      }
    }
    return {
      rewardCreated,
      milestoneRewardsCreated,
      commissionCreated,
      blockedReason
    };
  }
  onPaymentRefunded(params) {
    let reversedRewardsCount = 0;
    let reversedCommissionsCount = 0;
    const revRef = `rev_${crypto.randomUUID().slice(0, 10)}`;
    const attrId = this.referredUserIdToAttributionId.get(params.userId);
    if (attrId) {
      const attr = this.attributions.find((a) => a.attributionId === attrId);
      if (attr) {
        attr.status = "reversed";
        attr.riskFlags = Array.from(/* @__PURE__ */ new Set([...attr.riskFlags, "refund_reversed"]));
      }
      for (const r of this.rewardLedger) {
        if (r.sourceAttributionId === attrId && r.status !== "reversed" && r.status !== "rejected" && r.rewardType === "referral_wallet_credit") {
          r.status = "reversed";
          r.reversalRefId = revRef;
          r.note = `${r.note} [Reversed: ${params.reason || "Payment refunded"}]`;
          reversedRewardsCount += 1;
        }
      }
    }
    for (const c of this.commissionLedger) {
      const meta = this.commissionEntryToTxAttribution.get(c.entryId);
      const matchesTx = params.transactionId ? c.sourceTransactionId === params.transactionId : false;
      const matchesAttr = attrId && meta?.attributionId === attrId;
      if ((matchesTx || matchesAttr) && c.status !== "reversed" && c.status !== "rejected") {
        c.status = "reversed";
        c.reversalRefId = revRef;
        reversedCommissionsCount += 1;
      }
    }
    return { reversedRewardsCount, reversedCommissionsCount };
  }
  applyAffiliate(params) {
    if (!this.config.affiliateProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: "AFFILIATE_PROGRAMME_PAUSED",
        message: "Affiliate applications are temporarily paused."
      };
    }
    if (!params.disclosureAccepted) {
      return {
        ok: false,
        httpStatus: 400,
        code: "DISCLOSURE_REQUIRED",
        message: "Affiliate advertising disclosure acknowledgement is required."
      };
    }
    const existingId = this.userIdToAffiliateId.get(params.userId);
    if (existingId) {
      const found = this.affiliates.find((a) => a.affiliateId === existingId);
      if (found) return { ok: true, affiliate: found };
    }
    const tier = params.tier ?? "standard_affiliate";
    const meta = AFFILIATE_TIER_METADATA[tier];
    const code = this.getOrIssueReferralCode(params.userId);
    const profile = {
      affiliateId: `aff_${crypto.randomUUID().slice(0, 10)}`,
      ownerUserHash: hashUser(params.userId),
      displayName: params.displayName.trim(),
      channelName: params.channelName.trim(),
      channelType: params.channelType,
      channelUrl: params.channelUrl.trim(),
      tier,
      status: "pending",
      referralCode: code,
      personalCouponCode: params.requestedCouponCode ? params.requestedCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 16) : null,
      commissionBps: this.config.defaultCommissionBpsByTier[tier] ?? meta.defaultCommissionBps,
      commissionDurationMonths: this.config.defaultCommissionDurationMonths,
      payoutMethodVerified: false,
      payoutMethodType: "pending_verification",
      payoutHandleMasked: "Pending KYC/UPI verification",
      disclosureAccepted: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      approvedAt: null
    };
    this.affiliates.unshift(profile);
    this.affiliateIdToUserId.set(profile.affiliateId, params.userId);
    this.userIdToAffiliateId.set(params.userId, profile.affiliateId);
    return { ok: true, affiliate: profile };
  }
  applyAmbassador(params) {
    if (!this.config.ambassadorProgrammeEnabled) {
      return {
        ok: false,
        httpStatus: 403,
        code: "AMBASSADOR_PROGRAMME_PAUSED",
        message: "Campus Ambassador applications are temporarily paused."
      };
    }
    if (!params.complianceConfirmed) {
      return {
        ok: false,
        httpStatus: 400,
        code: "COMPLIANCE_PLEDGE_REQUIRED",
        message: "You must confirm the ethical campus promotion and zero-clinical-claims pledge."
      };
    }
    const existingId = this.userIdToAmbassadorId.get(params.userId);
    if (existingId) {
      const found = this.ambassadors.find((m) => m.ambassadorId === existingId);
      if (found) return { ok: true, ambassador: found };
    }
    const code = this.getOrIssueReferralCode(params.userId);
    const profile = {
      ambassadorId: `amb_${crypto.randomUUID().slice(0, 10)}`,
      ownerUserHash: hashUser(params.userId),
      applicantName: params.applicantName.trim(),
      medicalCollege: params.medicalCollege.trim(),
      cityState: params.cityState.trim(),
      academicCohort: params.academicCohort,
      level: "campus_representative",
      status: "pending",
      referralCode: code,
      commissionBps: this.config.defaultCommissionBpsByTier.campus_ambassador,
      demosConductedCount: 0,
      qualifiedReferralsCount: 0,
      complianceConfirmed: true,
      requirementsCompletedForCert: false,
      certificateIssuedAt: null,
      certificateId: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.ambassadors.unshift(profile);
    this.ambassadorIdToUserId.set(profile.ambassadorId, params.userId);
    this.userIdToAmbassadorId.set(params.userId, profile.ambassadorId);
    return { ok: true, ambassador: profile };
  }
  adminReviewAffiliate(params) {
    const aff = this.affiliates.find((a) => a.affiliateId === params.affiliateId);
    if (!aff) {
      return { ok: false, httpStatus: 404, code: "AFFILIATE_NOT_FOUND", message: "Affiliate profile not found." };
    }
    aff.status = params.decision;
    if (params.tier) aff.tier = params.tier;
    if (params.commissionBps !== void 0) aff.commissionBps = params.commissionBps;
    if (params.commissionDurationMonths !== void 0) {
      aff.commissionDurationMonths = params.commissionDurationMonths;
    }
    if (params.payoutMethodVerified !== void 0) aff.payoutMethodVerified = params.payoutMethodVerified;
    if (params.payoutMethodType !== void 0) aff.payoutMethodType = params.payoutMethodType;
    if (params.payoutHandleMasked !== void 0) aff.payoutHandleMasked = params.payoutHandleMasked;
    if (params.decision === "approved" && !aff.approvedAt) {
      aff.approvedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    if (params.personalCouponCode !== void 0) {
      const cleaned = params.personalCouponCode ? params.personalCouponCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 16) : null;
      aff.personalCouponCode = cleaned;
      if (cleaned && this.billingStore && params.decision === "approved") {
        const exists = this.billingStore.coupons.some(
          (c) => c.code.toUpperCase() === cleaned
        );
        if (!exists) {
          const couponDef = {
            code: cleaned,
            description: `Authorised affiliate partner code (${aff.channelName})`,
            discountType: "percent",
            discountValue: 10,
            applicablePlans: ["starter", "plus", "pro"],
            applicableIntervals: ["monthly", "yearly"],
            maxRedemptions: 500,
            redemptionCount: 0,
            validFrom: null,
            expiresAt: null,
            active: true
          };
          this.billingStore.coupons.unshift(couponDef);
        }
      }
    }
    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: `affiliate.${params.decision}`,
      resourceType: "affiliate_profile",
      resourceId: aff.affiliateId,
      reason: params.reason,
      outcome: "allowed"
    });
    return { ok: true, affiliate: aff };
  }
  adminReviewAmbassador(params) {
    const amb = this.ambassadors.find((m) => m.ambassadorId === params.ambassadorId);
    if (!amb) {
      return { ok: false, httpStatus: 404, code: "AMBASSADOR_NOT_FOUND", message: "Ambassador profile not found." };
    }
    if (params.decision) amb.status = params.decision;
    if (params.level) amb.level = params.level;
    if (params.commissionBps !== void 0) amb.commissionBps = params.commissionBps;
    if (params.demosConductedCount !== void 0) amb.demosConductedCount = params.demosConductedCount;
    if (params.requirementsCompletedForCert !== void 0) {
      amb.requirementsCompletedForCert = params.requirementsCompletedForCert;
    }
    if (params.issueCertificate) {
      if (amb.status !== "approved" || !amb.requirementsCompletedForCert) {
        this.recordGrowthAudit({
          actorHash: params.actorHash,
          actorRole: params.actorRole,
          action: "ambassador.certificate_issue_denied",
          resourceType: "ambassador_profile",
          resourceId: amb.ambassadorId,
          reason: "Programme completion requirements not yet verified.",
          outcome: "denied"
        });
        return {
          ok: false,
          httpStatus: 422,
          code: "CERTIFICATE_REQUIREMENTS_INCOMPLETE",
          message: "Verified Campus Ambassador certificate can only be issued after approval and verified completion of programme requirements."
        };
      }
      amb.certificateIssuedAt = amb.certificateIssuedAt ?? (/* @__PURE__ */ new Date()).toISOString();
      amb.certificateId = amb.certificateId ?? `CQ-CERT-${(/* @__PURE__ */ new Date()).getFullYear()}-${amb.ambassadorId.slice(-6).toUpperCase()}`;
    }
    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: params.issueCertificate ? "ambassador.certificate_issued" : "ambassador.reviewed",
      resourceType: "ambassador_profile",
      resourceId: amb.ambassadorId,
      reason: params.reason,
      outcome: "allowed"
    });
    return { ok: true, ambassador: amb };
  }
  adminProcessPayoutBatch(params) {
    const aff = this.affiliates.find((a) => a.affiliateId === params.affiliateId);
    if (!aff) {
      return { ok: false, httpStatus: 404, code: "AFFILIATE_NOT_FOUND", message: "Affiliate not found." };
    }
    const eligible = this.commissionLedger.filter(
      (c) => c.affiliateId === params.affiliateId && c.status === "approved" && !c.payoutBatchId && c.commissionInrPaise > 0
    );
    const totalInrPaise = eligible.reduce((s, c) => s + c.commissionInrPaise, 0);
    if (totalInrPaise < this.config.minimumPayoutInrPaise) {
      return {
        ok: false,
        httpStatus: 400,
        code: "PAYOUT_BELOW_THRESHOLD",
        message: `Approved unpaid balance (${totalInrPaise} paise) is below minimum payout threshold (${this.config.minimumPayoutInrPaise} paise).`
      };
    }
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    const payoutId = `pay_${crypto.randomUUID().slice(0, 12)}`;
    const payout = {
      payoutId,
      affiliateId: params.affiliateId,
      periodLabel: params.periodLabel,
      totalInrPaise,
      payoutMethod: params.payoutMethod,
      destinationMasked: params.destinationMasked,
      status: params.markPaidImmediately ? "paid" : "approved_manual_review",
      commissionEntryIds: eligible.map((c) => c.entryId),
      statementNumber: `CQ-PAY-${now.getFullYear()}-${String(this.payoutRecords.length + 1).padStart(4, "0")}`,
      createdAt: nowIso,
      approvedAt: nowIso,
      paidAt: params.markPaidImmediately ? nowIso : null,
      notes: params.notes ?? ""
    };
    for (const c of eligible) {
      c.payoutBatchId = payoutId;
      if (params.markPaidImmediately) {
        c.status = "paid_or_redeemed";
        c.settledAt = nowIso;
      }
    }
    this.payoutRecords.unshift(payout);
    this.recordGrowthAudit({
      actorHash: params.actorHash,
      actorRole: params.actorRole,
      action: params.markPaidImmediately ? "payout.settled" : "payout.approved_batch",
      resourceType: "payout_record",
      resourceId: payout.payoutId,
      reason: params.reason,
      outcome: "allowed"
    });
    return { ok: true, payout };
  }
  getUserReferralDashboard(userId) {
    const code = this.getOrIssueReferralCode(userId);
    const myHash = hashUser(userId);
    const wallet = this.getWalletSummary(userId);
    const myReferrals = this.attributions.filter((a) => a.referrerUserHash === myHash).map((a) => ({
      attributionId: a.attributionId,
      peerAlias: `Peer-${a.referredUserHash.slice(-4).toUpperCase()}`,
      status: a.status,
      previewGrantedPlan: a.previewGrantedPlan,
      createdAt: a.createdAt,
      qualifiedAt: a.qualifiedAt
    }));
    const qualifiedCount = myReferrals.filter((r) => r.status === "qualified").length;
    const pendingCount = myReferrals.filter(
      (r) => r.status === "signed_up" || r.status === "verified_onboarded" || r.status === "preview_active" || r.status === "paid_pending_review"
    ).length;
    const myEntitlement = this.entitlementStore?.getEffectiveEntitlement(userId);
    return {
      privacyBoundary: "ZERO_PHI_ANONYMIZED_PEER_STATUS",
      referralCode: code,
      configSummary: {
        referralProgrammeEnabled: this.config.referralProgrammeEnabled,
        friendPreviewDays: this.config.friendPreviewDays,
        friendPreviewPlanTier: this.config.friendPreviewPlanTier,
        referrerRewardInrPaise: this.config.referrerRewardInrPaise,
        refundReviewHoldDays: this.config.refundReviewHoldDays,
        monthlyReferralRewardCapCount: this.config.monthlyReferralRewardCapCount,
        maxWalletBalanceInrPaise: this.config.maxWalletBalanceInrPaise,
        walletCreditExpiryDays: this.config.walletCreditExpiryDays
      },
      activePreview: myEntitlement?.account.previewExpiresAt ? {
        planTier: myEntitlement.account.planTier,
        expiresAt: myEntitlement.account.previewExpiresAt,
        autoConvertsToPaid: false
      } : null,
      stats: {
        totalInvitesTracked: myReferrals.length,
        pendingReferrals: pendingCount,
        qualifiedReferrals: qualifiedCount,
        availableWalletInrPaise: wallet.availableBalanceInrPaise,
        pendingWalletInrPaise: wallet.pendingBalanceInrPaise,
        lifetimeEarnedInrPaise: wallet.lifetimeEarnedInrPaise
      },
      milestones: this.config.milestones.filter((m) => m.active).map((m) => ({
        ...m,
        unlocked: qualifiedCount >= m.threshold,
        progressCount: Math.min(qualifiedCount, m.threshold)
      })),
      referrals: myReferrals,
      walletLedger: wallet.entries
    };
  }
  getAffiliateDashboardForUser(userId) {
    const affId = this.userIdToAffiliateId.get(userId);
    const affiliate = affId ? this.affiliates.find((a) => a.affiliateId === affId) ?? null : null;
    if (!affiliate) return null;
    const clicksCount = this.clicks.filter(
      (c) => c.codeUsed === affiliate.referralCode || affiliate.personalCouponCode && c.codeUsed === affiliate.personalCouponCode
    ).length;
    const attrs = this.attributions.filter((a) => a.affiliateId === affiliate.affiliateId);
    const registeredUsers = attrs.length;
    const activatedUsers = attrs.filter((a) => a.status !== "signed_up").length;
    const payingCustomers = attrs.filter((a) => a.qualifiedPaidAmountInrPaise > 0).length;
    const commissions = this.commissionLedger.filter((c) => c.affiliateId === affiliate.affiliateId);
    const pendingInrPaise = commissions.filter((c) => c.status === "pending").reduce((s, c) => s + c.commissionInrPaise, 0);
    const approvedUnpaidInrPaise = commissions.filter((c) => c.status === "approved").reduce((s, c) => s + c.commissionInrPaise, 0);
    const paidInrPaise = commissions.filter((c) => c.status === "paid_or_redeemed").reduce((s, c) => s + c.commissionInrPaise, 0);
    const grossAttributedSalesInrPaise = commissions.filter((c) => c.status !== "reversed" && c.status !== "rejected").reduce((s, c) => s + c.grossCollectedInrPaise, 0);
    const payouts = this.payoutRecords.filter((p) => p.affiliateId === affiliate.affiliateId);
    return {
      profile: affiliate,
      analytics: {
        referredVisitors: clicksCount,
        registeredUsers,
        activatedUsers,
        payingCustomers,
        conversionRatePct: registeredUsers > 0 ? Number((payingCustomers / registeredUsers * 100).toFixed(1)) : 0,
        activeReferredSubscribers: payingCustomers,
        grossAttributedSalesInrPaise,
        eligibleCommissionInrPaise: pendingInrPaise + approvedUnpaidInrPaise + paidInrPaise,
        pendingCommissionInrPaise: pendingInrPaise,
        approvedCommissionInrPaise: approvedUnpaidInrPaise,
        paidCommissionInrPaise: paidInrPaise,
        minimumPayoutThresholdInrPaise: this.config.minimumPayoutInrPaise,
        eligibleForNextPayout: approvedUnpaidInrPaise >= this.config.minimumPayoutInrPaise
      },
      commissions,
      payouts
    };
  }
  getAmbassadorHubForUser(userId) {
    const ambId = this.userIdToAmbassadorId.get(userId);
    const ambassador = ambId ? this.ambassadors.find((m) => m.ambassadorId === ambId) ?? null : null;
    if (!ambassador) return null;
    return {
      profile: ambassador,
      levelInfo: AMBASSADOR_LEVEL_METADATA[ambassador.level],
      zeroMlmComplianceNotice: "Campus Ambassadors earn only on direct verified sign-ups & subscriptions \u2014 never multi-level recruitment overrides."
    };
  }
  getAdminGrowthAnalytics(filters) {
    const filteredClicks = this.clicks.filter(
      (c) => (!filters?.campaignId || c.campaignId === filters.campaignId) && (!filters?.channel || c.sourceChannel === filters.channel)
    );
    const filteredAttrs = this.attributions.filter(
      (a) => (!filters?.campaignId || a.campaignId === filters.campaignId) && (!filters?.channel || a.sourceChannel === filters.channel)
    );
    const referralRegistered = filteredAttrs.length;
    const referralActivated = filteredAttrs.filter(
      (a) => a.status !== "signed_up" && a.status !== "clicked"
    ).length;
    const referralPaid = filteredAttrs.filter((a) => a.qualifiedPaidAmountInrPaise > 0).length;
    const reversedCount = filteredAttrs.filter((a) => a.status === "reversed").length;
    const flaggedCount = filteredAttrs.filter((a) => a.status === "flagged_review").length;
    const rewardCostInrPaise = this.rewardLedger.filter((r) => r.amountInrPaise > 0 && r.status !== "reversed" && r.status !== "rejected").reduce((s, r) => s + r.amountInrPaise, 0);
    const walletLiabilityInrPaise = this.rewardLedger.filter((r) => r.status === "approved" || r.status === "paid_or_redeemed" && r.rewardType === "redemption_debit").reduce((s, r) => s + r.amountInrPaise, 0);
    const commissionCostInrPaise = this.commissionLedger.filter((c) => c.status !== "reversed" && c.status !== "rejected").reduce((s, c) => s + c.commissionInrPaise, 0);
    const attributedReferralRevenueInrPaise = filteredAttrs.filter((a) => !a.affiliateId && a.status !== "reversed").reduce((s, a) => s + a.qualifiedPaidAmountInrPaise, 0);
    const attributedAffiliateRevenueInrPaise = filteredAttrs.filter((a) => Boolean(a.affiliateId) && a.status !== "reversed").reduce((s, a) => s + a.qualifiedPaidAmountInrPaise, 0);
    const viralCoefficient = computeViralCoefficient({
      invitationsSent: filteredClicks.length,
      activeUsersCount: Math.max(1, this.knownActiveUsers.size),
      activatedReferredUsersCount: referralActivated
    });
    const campusBreakdown = this.ambassadors.map((m) => ({
      college: m.medicalCollege,
      cityState: m.cityState,
      level: m.level,
      status: m.status,
      demosConducted: m.demosConductedCount,
      qualifiedReferrals: m.qualifiedReferralsCount
    }));
    return {
      privacyBoundary: "ZERO_PHI_AGGREGATED_GROWTH_METRICS",
      totals: {
        knownRegisteredUsers: this.knownActiveUsers.size,
        clicksTracked: filteredClicks.length,
        referralRegistrations: referralRegistered,
        referralActivated,
        referralToPaidConversions: referralPaid,
        activationRatePct: referralRegistered > 0 ? Number((referralActivated / referralRegistered * 100).toFixed(1)) : 0,
        referralToPaidRatePct: referralRegistered > 0 ? Number((referralPaid / referralRegistered * 100).toFixed(1)) : 0,
        viralCoefficient,
        rewardCostInrPaise,
        walletLiabilityInrPaise: Math.max(0, walletLiabilityInrPaise),
        commissionCostInrPaise,
        attributedReferralRevenueInrPaise,
        attributedAffiliateRevenueInrPaise,
        reversedOrFraudCount: reversedCount + flaggedCount
      },
      campusBreakdown
    };
  }
};
function hasGrowthPermission(adminRole, growthRoleOverride, required) {
  if (adminRole === "owner" || growthRoleOverride === "super_administrator") return true;
  if (adminRole === "platform_admin" || growthRoleOverride === "growth_manager") {
    return required !== "finance";
  }
  if (growthRoleOverride === "finance_operator") {
    return required === "finance" || required === "analytics";
  }
  if (growthRoleOverride === "affiliate_manager") {
    return required === "affiliate" || required === "analytics";
  }
  if (growthRoleOverride === "referral_manager") {
    return required === "referral" || required === "analytics";
  }
  if (adminRole === "operations_admin") {
    return required === "referral" || required === "affiliate" || required === "analytics";
  }
  if (adminRole === "security_admin" || adminRole === "support_readonly") {
    return required === "analytics";
  }
  return false;
}

// apps/api/src/admin-router.ts
var DISALLOWED_SECRET_KEYS = /(secret|api[_-]?key|service[_-]?role|password|private[_-]?key|token|dsn|jwt|credential)/i;
var EnvParamSchema = z3.enum(["development", "staging", "production"]);
var PatchEnvConfigSchema = z3.object({
  siteUrl: z3.string().url().max(200).optional(),
  appUrl: z3.string().url().max(200).optional(),
  apiUrl: z3.string().url().max(200).optional(),
  adminUrl: z3.string().url().max(200).optional(),
  allowedCorsOrigins: z3.array(z3.string().url().max(200)).max(20).optional(),
  maintenanceMode: z3.boolean().optional(),
  maxSyncBatchSize: z3.number().int().min(10).max(100).optional(),
  rateLimitPerMinute: z3.number().int().min(20).max(600).optional(),
  reason: z3.string().trim().min(8).max(300),
  confirmProduction: z3.boolean().optional(),
  confirmationPhrase: z3.string().optional()
}).strict();
var PatchFeatureFlagSchema = z3.object({
  environment: EnvParamSchema,
  enabled: z3.boolean(),
  reason: z3.string().trim().min(8).max(300),
  confirmProduction: z3.boolean().optional(),
  confirmationPhrase: z3.string().optional()
}).strict();
var PatchFeedbackSchema = z3.object({
  status: z3.enum([
    "new",
    "under_review",
    "needs_info",
    "accepted",
    "planned",
    "in_progress",
    "resolved",
    "released",
    "rejected",
    "duplicate",
    "closed"
  ]).optional(),
  severity: z3.enum(["low", "medium", "high", "critical"]).optional(),
  assigneeRole: z3.string().max(64).nullable().optional(),
  duplicateOfId: z3.string().max(64).nullable().optional(),
  internalNote: z3.string().trim().min(1).max(400).optional(),
  publicTestimonialApproved: z3.boolean().optional(),
  reason: z3.string().trim().min(4).max(300)
}).strict();
var ClinicalReviewBodySchema = z3.object({
  decision: z3.enum(["clinician_approved", "changes_requested"]),
  clinicalNotes: z3.string().trim().min(10).max(800)
}).strict();
var RoleAssignmentBodySchema = z3.object({
  targetUserIdHash: z3.string().min(6).max(64),
  newRole: z3.enum([
    "platform_admin",
    "operations_admin",
    "security_admin",
    "clinical_reviewer",
    "support_readonly"
  ]),
  reason: z3.string().trim().min(8).max(300)
}).strict();
var CreateIncidentSchema = z3.object({
  environment: EnvParamSchema,
  severity: z3.enum(["sev3_minor", "sev2_major", "sev1_critical"]),
  title: z3.string().trim().min(5).max(160),
  publicBannerText: z3.string().trim().min(5).max(280),
  reason: z3.string().trim().min(8).max(300),
  confirmProduction: z3.boolean().optional(),
  confirmationPhrase: z3.string().optional()
}).strict();
var StorageControlsBodySchema = z3.object({
  pauseCloudSync: z3.boolean().optional(),
  pauseCloudUploads: z3.boolean().optional(),
  pauseReason: z3.string().max(240).nullable().optional(),
  planTier: z3.enum(["free", "starter", "plus", "pro"]).optional(),
  maxLocalCasesSoftLimit: z3.number().int().min(5).max(1e4).optional(),
  cloudStorageQuotaBytes: z3.number().int().min(0).max(20 * 1024 * 1024 * 1024).optional(),
  backupRetentionDays: z3.number().int().min(0).max(365).optional(),
  reason: z3.string().trim().min(8).max(300)
}).strict();
var AdminPricingSaveBodySchema = z3.object({
  bundle: PricingCatalogueBundleSchema,
  reason: z3.string().trim().min(8).max(300)
}).strict();
var AdminCouponCreateSchema = z3.object({
  coupon: CouponDefinitionSchema,
  reason: z3.string().trim().min(8).max(300)
}).strict();
var AdminCouponPatchSchema = z3.object({
  active: z3.boolean().optional(),
  discountValue: z3.number().int().min(0).optional(),
  maxRedemptions: z3.number().int().min(1).nullable().optional(),
  reason: z3.string().trim().min(8).max(300)
}).strict();
var AdminSubscriberActionSchema = z3.object({
  action: z3.enum(["set_plan", "grant_promo", "cancel_revoke", "record_refund"]),
  planTier: PlanTierSchema.optional(),
  promoCode: z3.string().trim().max(32).optional(),
  reason: z3.string().trim().min(8).max(300)
}).strict();
function hashId(value) {
  return crypto2.createHash("sha256").update(value).digest("hex").slice(0, 12);
}
function containsDisallowedSecretField(body) {
  if (!body || typeof body !== "object") return false;
  for (const key of Object.keys(body)) {
    if (DISALLOWED_SECRET_KEYS.test(key)) return true;
  }
  return false;
}
var InMemoryAdminStore = class {
  constructor(probeEnv) {
    this.auditLog = [];
    this.failedAuthCount24h = 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    this.environments = {
      development: {
        environment: "development",
        siteUrl: "http://localhost:3001",
        appUrl: "http://localhost:3000",
        apiUrl: "http://localhost:3000/api/v1",
        adminUrl: "http://localhost:3000/?surface=admin",
        supabaseRegion: "local-contract-only",
        allowedCorsOrigins: ["http://localhost:3000"],
        maintenanceMode: false,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 120,
        updatedAt: now
      },
      staging: {
        environment: "staging",
        siteUrl: "https://staging.casequill.in",
        appUrl: "https://app-staging.casequill.in",
        apiUrl: "https://api-staging.casequill.in",
        adminUrl: "https://admin-staging.casequill.in",
        supabaseRegion: "ap-south-1 (Mumbai \u2014 D-05 provisional)",
        allowedCorsOrigins: ["https://app-staging.casequill.in", "https://admin-staging.casequill.in"],
        maintenanceMode: false,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 60,
        updatedAt: now
      },
      production: {
        environment: "production",
        siteUrl: "https://casequill.in",
        appUrl: "https://app.casequill.in",
        apiUrl: "https://api.casequill.in",
        adminUrl: "https://admin.casequill.in",
        supabaseRegion: "ap-south-1 (Mumbai \u2014 locked until D-05 sign-off)",
        allowedCorsOrigins: ["https://app.casequill.in", "https://admin.casequill.in"],
        maintenanceMode: true,
        maxSyncBatchSize: 50,
        rateLimitPerMinute: 60,
        updatedAt: now
      }
    };
    const statusFor = (envVar) => probeEnv(envVar) ? "configured" : "missing";
    this.integrations = [
      {
        id: "int_supabase_url",
        name: "Supabase Project Endpoint (Staging)",
        category: "database",
        environment: "staging",
        envVarName: "SUPABASE_URL",
        required: true,
        status: statusFor("SUPABASE_URL"),
        providerConsoleUrl: "https://supabase.com/dashboard",
        owner: "Platform Engineering",
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: "Non-secret project URL configured via hosting environment variables."
      },
      {
        id: "int_supabase_anon",
        name: "Supabase Public Client Key (Staging)",
        category: "auth",
        environment: "staging",
        envVarName: "VITE_SUPABASE_ANON_KEY",
        required: true,
        status: statusFor("VITE_SUPABASE_ANON_KEY"),
        providerConsoleUrl: "https://supabase.com/dashboard",
        owner: "Platform Engineering",
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: "RLS-constrained browser client key only. Never bypasses PostgreSQL RLS."
      },
      {
        id: "int_supabase_service",
        name: "Supabase Server Credential (Backend Only)",
        category: "database",
        environment: "staging",
        envVarName: "SUPABASE_SERVICE_ROLE_KEY",
        required: true,
        status: statusFor("SUPABASE_SERVICE_ROLE_KEY"),
        providerConsoleUrl: "https://supabase.com/dashboard",
        owner: "Security Admin",
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: "Strictly server-side secret managed in host secret store. Never exposed in Admin UI or client bundles."
      },
      {
        id: "int_google_oauth",
        name: "Google OAuth Provider (Staging)",
        category: "auth",
        environment: "staging",
        envVarName: "GOOGLE_OAUTH_CLIENT_ID",
        required: true,
        status: statusFor("GOOGLE_OAUTH_CLIENT_ID"),
        providerConsoleUrl: "https://console.cloud.google.com/apis/credentials",
        owner: "Security Admin",
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: "OAuth client secret stays exclusively inside Supabase Auth provider configuration."
      },
      {
        id: "int_sentry",
        name: "Error Monitoring (Zero-Payload Scrubbed)",
        category: "monitoring",
        environment: "staging",
        envVarName: "SENTRY_DSN_BACKEND",
        required: false,
        status: statusFor("SENTRY_DSN_BACKEND"),
        providerConsoleUrl: "https://sentry.io/",
        owner: "Operations Admin",
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: "Must enforce beforeSend scrubbing to strip request bodies and clinical text."
      },
      {
        id: "int_vapid",
        name: "Optional Web Push VAPID Public Key",
        category: "notifications",
        environment: "staging",
        envVarName: "VITE_VAPID_PUBLIC_KEY",
        required: false,
        status: statusFor("VITE_VAPID_PUBLIC_KEY"),
        providerConsoleUrl: "https://vercel.com/dashboard",
        owner: "Operations Admin",
        rotationIntervalDays: 365,
        lastVerifiedAt: null,
        notes: "Optional; generic zero-clinical-text reminders only. Private VAPID key stays in backend secret manager."
      },
      {
        id: "int_razorpay_key_id",
        name: "Razorpay Merchant Key ID (INR Billing)",
        category: "hosting",
        environment: "staging",
        envVarName: "RAZORPAY_KEY_ID",
        required: false,
        status: statusFor("RAZORPAY_KEY_ID"),
        providerConsoleUrl: "https://dashboard.razorpay.com/",
        owner: "Platform Engineering",
        rotationIntervalDays: 180,
        lastVerifiedAt: null,
        notes: "Public/merchant identifier stored in server env. Live checkout switches from Sandbox once configured."
      },
      {
        id: "int_razorpay_key_secret",
        name: "Razorpay API Secret (Backend Only)",
        category: "hosting",
        environment: "staging",
        envVarName: "RAZORPAY_KEY_SECRET",
        required: false,
        status: statusFor("RAZORPAY_KEY_SECRET"),
        providerConsoleUrl: "https://dashboard.razorpay.com/",
        owner: "Security Admin",
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: "Strictly server-side payment gateway secret; never exposed in Admin UI or browser bundles."
      },
      {
        id: "int_razorpay_webhook_secret",
        name: "Razorpay Webhook HMAC Secret (Backend Only)",
        category: "hosting",
        environment: "staging",
        envVarName: "RAZORPAY_WEBHOOK_SECRET",
        required: false,
        status: statusFor("RAZORPAY_WEBHOOK_SECRET"),
        providerConsoleUrl: "https://dashboard.razorpay.com/",
        owner: "Security Admin",
        rotationIntervalDays: 90,
        lastVerifiedAt: null,
        notes: "Used to verify x-razorpay-signature HMAC-SHA256 webhook payloads before mutating plans."
      }
    ];
    this.featureFlags = [
      {
        key: "ai_assistance_enabled",
        label: "AI Wording Assistance (Gate 0 Hard Lock)",
        description: "Permanently locked OFF across all environments under Gate 0 / D-04 until legal, zero-training provider terms, and clinical evaluation gates pass.",
        lockedByGate0: true,
        values: { development: false, staging: false, production: false },
        updatedAt: now
      },
      {
        key: "cloud_sync_enabled",
        label: "Multi-Device Cloud Sync (D-02 Gate)",
        description: "Enables Supabase Auth + /api/v1/sync/operations only after D-02 privacy & eligibility gates are approved.",
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now
      },
      {
        key: "pwa_ios_install_hint",
        label: "iOS Home Screen Subtle Hint (2nd+ Visit)",
        description: "Shows a dismissible non-blocking Add to Home Screen hint on iOS Safari starting on the second visit.",
        lockedByGate0: false,
        values: { development: true, staging: true, production: false },
        updatedAt: now
      },
      {
        key: "optional_generic_notifications",
        label: "Optional Zero-Clinical-Text Notifications",
        description: "Allows users to opt into generic sync/reminder notifications when VAPID push backend is configured.",
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now
      },
      {
        key: "snapshot_sharing_enabled",
        label: "Explicit De-Identified Snapshot Sharing (V2)",
        description: "Deferred to V2 after clinician review and authenticated workspace launch.",
        lockedByGate0: false,
        values: { development: false, staging: false, production: false },
        updatedAt: now
      }
    ];
    this.feedback = [
      {
        id: "fb_001",
        category: "clinical_template",
        severity: "medium",
        status: "under_review",
        title: "Add explicit JVP waveform prompt in General Examination",
        summary: "Synthetic pilot tester requested a structured JVP note prompt under General Physical Examination.",
        environment: "staging",
        deviceSummary: "iPhone Safari (390px) \u2022 Standalone PWA",
        explicitTestimonialConsent: false,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: "clinical_reviewer",
        internalNotes: ["Queued for Medicine Long Case v1.1 clinician review."],
        createdAt: now,
        updatedAt: now
      },
      {
        id: "fb_002",
        category: "usability",
        severity: "low",
        status: "planned",
        title: "Keyboard shortcut to jump between Capture and Live Case Sheet on desktop",
        summary: "Desktop study users want quick toggling of the deterministic Case Sheet preview while writing viva notes.",
        environment: "development",
        deviceSummary: "Desktop Chrome (1440px)",
        explicitTestimonialConsent: false,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: "platform_admin",
        internalNotes: ["Implemented split toggle in Stage 9A; track shortcut polish in next milestone."],
        createdAt: now,
        updatedAt: now
      },
      {
        id: "fb_003",
        category: "praise_testimonial",
        severity: "low",
        status: "accepted",
        title: "Clear separation of Negative vs Not Examined during ward rounds",
        summary: "Explicit 9-state fact capture helped avoid accidental normal exam claims during bedside viva prep.",
        environment: "staging",
        deviceSummary: "Android Chrome (390px)",
        explicitTestimonialConsent: true,
        publicTestimonialApproved: false,
        duplicateOfId: null,
        assigneeRole: "operations_admin",
        internalNotes: ["User explicitly opted into public testimonial review. Pending marketing review."],
        createdAt: now,
        updatedAt: now
      }
    ];
    this.templateReviews = ALL_TEMPLATES.map((t) => ({
      templateId: t.templateId,
      templateName: t.name,
      version: `v${t.version}`,
      reviewStatus: "draft_review_pending",
      lastReviewedByHash: null,
      lastReviewedAt: null,
      clinicalNotes: "Draft v1 \u2014 awaiting General Medicine faculty clinician sign-off before public release."
    }));
    this.usersMetadata = [
      {
        userIdHash: "usr_a19f4e02",
        academicRole: "student",
        accountStatus: "active",
        consentAnalytics: false,
        consentNotifications: false,
        createdAt: now,
        lastActiveAt: now
      },
      {
        userIdHash: "usr_b73c9d11",
        academicRole: "intern",
        accountStatus: "active",
        consentAnalytics: true,
        consentNotifications: false,
        createdAt: now,
        lastActiveAt: now
      }
    ];
    this.privacyRequests = [
      {
        id: "priv_001",
        userIdHash: "usr_a19f4e02",
        requestType: "data_export",
        status: "completed",
        requestedAt: now,
        slaDueAt: now
      }
    ];
    this.incidents = [
      {
        id: "inc_001",
        environment: "staging",
        severity: "sev3_minor",
        status: "open",
        title: "Remote Supabase Staging Project Provisioning Pending",
        publicBannerText: "Staging cloud sync is inactive while remote Supabase project setup is pending.",
        createdAt: now,
        updatedAt: now
      }
    ];
    this.roleBindings = [
      { userIdHash: "adm_owner001", role: "owner", mfaEnrolled: true, updatedAt: now },
      { userIdHash: "adm_sec00001", role: "security_admin", mfaEnrolled: true, updatedAt: now },
      { userIdHash: "adm_clin0001", role: "clinical_reviewer", mfaEnrolled: true, updatedAt: now },
      { userIdHash: "adm_sup00001", role: "support_readonly", mfaEnrolled: true, updatedAt: now }
    ];
  }
  recordAudit(entry) {
    const created = {
      id: `aaud_${crypto2.randomUUID().slice(0, 10)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...entry
    };
    this.auditLog.unshift(created);
    return created;
  }
};
function createAdminV1Router(options = {}) {
  const probeEnv = options.probeIntegrationEnv ?? ((envVarName) => Boolean(process.env[envVarName]?.trim()));
  const store = new InMemoryAdminStore(probeEnv);
  const router = express.Router();
  const rateBuckets = /* @__PURE__ */ new Map();
  const rateLimitMax = options.rateLimitMax ?? 60;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 6e4;
  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store, private");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    next();
  });
  const requireAdminAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      store.failedAuthCount24h += 1;
      res.status(401).json({
        error: {
          code: "ADMIN_AUTH_REQUIRED",
          message: "Privileged administrator authentication is required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    if (!options.verifyAdminToken) {
      store.failedAuthCount24h += 1;
      res.status(403).json({
        error: {
          code: "ADMIN_ACCESS_DISABLED",
          message: "Admin verifier is not configured; failing closed.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    let principal = null;
    try {
      principal = await options.verifyAdminToken(token);
    } catch {
      principal = null;
    }
    if (!principal) {
      store.failedAuthCount24h += 1;
      res.status(403).json({
        error: {
          code: "ADMIN_FORBIDDEN",
          message: "Authenticated account does not hold a valid admin role.",
          requestId: res.locals.requestId
        }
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
          code: "ADMIN_RATE_LIMITED",
          message: "Admin rate limit exceeded. Wait before retrying.",
          requestId: res.locals.requestId
        }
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
  const requireRoleAndMfa = (allowedRoles, requireMfa, action, resourceType) => {
    return (req, res, next) => {
      const principal = res.locals.adminPrincipal;
      if (!allowedRoles.includes(principal.adminRole)) {
        store.recordAudit({
          actorUserIdHash: hashId(principal.userId),
          actorRole: principal.adminRole,
          mfaVerified: principal.mfaVerified,
          action,
          resourceType,
          resourceId: req.params.id ?? req.params.env ?? req.params.key ?? "n/a",
          environment: "global",
          reason: "Denied by least-privilege RBAC policy",
          outcome: "denied"
        });
        res.status(403).json({
          error: {
            code: "ADMIN_ROLE_FORBIDDEN",
            message: "Your admin role is not permitted to perform this operation.",
            requestId: res.locals.requestId
          }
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
          resourceId: req.params.id ?? req.params.env ?? req.params.key ?? "n/a",
          environment: "global",
          reason: "Denied because MFA verification is required for this mutation",
          outcome: "denied"
        });
        res.status(403).json({
          error: {
            code: "ADMIN_MFA_REQUIRED",
            message: "Verified multi-factor authentication (MFA) is required for this action.",
            requestId: res.locals.requestId
          }
        });
        return;
      }
      next();
    };
  };
  router.get("/overview", (_req, res) => {
    const principal = res.locals.adminPrincipal;
    res.json({
      actor: {
        role: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        emailMasked: principal.emailMasked
      },
      aiPolicy: { enabled: false, gate: "GATE_0_DISABLED" },
      readinessSummary: {
        development: "LOCAL_WORKING",
        staging: "BLOCKED_EXTERNAL_PROVISIONING",
        production: "NOT_READY"
      },
      counts: {
        openFeedback: store.feedback.filter((f) => f.status !== "closed" && f.status !== "released").length,
        pendingTemplateReviews: store.templateReviews.filter(
          (t) => t.reviewStatus !== "clinician_approved"
        ).length,
        openIncidents: store.incidents.filter((i) => i.status !== "resolved").length,
        pendingPrivacyRequests: store.privacyRequests.filter((p) => p.status !== "completed").length,
        configuredIntegrations: store.integrations.filter((i) => i.status === "configured").length,
        totalIntegrations: store.integrations.length
      },
      auditCount: store.auditLog.length
    });
  });
  router.get("/environments", (_req, res) => {
    res.json({ environments: Object.values(store.environments) });
  });
  router.patch(
    "/environments/:env/config",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "environment.update", "environment"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const envParsed = EnvParamSchema.safeParse(req.params.env);
      if (!envParsed.success) {
        res.status(400).json({
          error: { code: "INVALID_ENVIRONMENT", message: "Environment must be development, staging, or production." }
        });
        return;
      }
      if (containsDisallowedSecretField(req.body)) {
        res.status(400).json({
          error: {
            code: "SECRET_STORAGE_FORBIDDEN",
            message: "Raw secrets or credentials cannot be submitted or stored through environment config."
          }
        });
        return;
      }
      const parsed = PatchEnvConfigSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid environment configuration payload." }
        });
        return;
      }
      const env = envParsed.data;
      if (env === "production" && (!parsed.data.confirmProduction || parsed.data.confirmationPhrase !== "CONFIRM PRODUCTION CHANGE")) {
        res.status(400).json({
          error: {
            code: "PRODUCTION_CONFIRMATION_REQUIRED",
            message: 'Production mutations require confirmProduction: true and exact confirmationPhrase "CONFIRM PRODUCTION CHANGE".'
          }
        });
        return;
      }
      const current = store.environments[env];
      const updated = {
        ...current,
        siteUrl: parsed.data.siteUrl ?? current.siteUrl,
        appUrl: parsed.data.appUrl ?? current.appUrl,
        apiUrl: parsed.data.apiUrl ?? current.apiUrl,
        adminUrl: parsed.data.adminUrl ?? current.adminUrl,
        allowedCorsOrigins: parsed.data.allowedCorsOrigins ?? current.allowedCorsOrigins,
        maintenanceMode: parsed.data.maintenanceMode ?? current.maintenanceMode,
        maxSyncBatchSize: parsed.data.maxSyncBatchSize ?? current.maxSyncBatchSize,
        rateLimitPerMinute: parsed.data.rateLimitPerMinute ?? current.rateLimitPerMinute,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      store.environments[env] = updated;
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "environment.config_updated",
        resourceType: "environment",
        resourceId: env,
        environment: env,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ environment: updated });
    }
  );
  router.get("/integrations", (_req, res) => {
    res.json({
      secretDisclosurePolicy: "METADATA_ONLY_ZERO_RAW_SECRETS",
      integrations: store.integrations
    });
  });
  router.post(
    "/integrations/:id/test",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin", "security_admin"], true, "integration.test", "integration"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const entry = store.integrations.find((i) => i.id === req.params.id);
      if (!entry) {
        res.status(404).json({ error: { code: "INTEGRATION_NOT_FOUND", message: "Integration not found." } });
        return;
      }
      const isPresent = probeEnv(entry.envVarName);
      entry.status = isPresent ? "configured" : "missing";
      entry.lastVerifiedAt = (/* @__PURE__ */ new Date()).toISOString();
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "integration.connectivity_tested",
        resourceType: "integration",
        resourceId: entry.id,
        environment: entry.environment,
        reason: "Operator triggered non-secret environment variable verification",
        outcome: "allowed"
      });
      res.json({
        integration: entry,
        result: isPresent ? "CONFIGURED_ENV_PRESENT" : "MISSING_ENV_VAR",
        secretReturned: false
      });
    }
  );
  router.get("/feature-flags", (_req, res) => {
    res.json({
      aiGateStatus: "GATE_0_LOCKED_DISABLED",
      flags: store.featureFlags
    });
  });
  router.patch(
    "/feature-flags/:key",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "feature_flag.update", "feature_flag"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const flag = store.featureFlags.find((f) => f.key === req.params.key);
      if (!flag) {
        res.status(404).json({ error: { code: "FLAG_NOT_FOUND", message: "Feature flag not found." } });
        return;
      }
      const parsed = PatchFeatureFlagSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid feature flag payload." }
        });
        return;
      }
      if (flag.lockedByGate0 && parsed.data.enabled) {
        store.recordAudit({
          actorUserIdHash: hashId(principal.userId),
          actorRole: principal.adminRole,
          mfaVerified: principal.mfaVerified,
          action: "feature_flag.gate0_override_blocked",
          resourceType: "feature_flag",
          resourceId: flag.key,
          environment: parsed.data.environment,
          reason: parsed.data.reason,
          outcome: "denied"
        });
        res.status(403).json({
          error: {
            code: "GATE_0_LOCKED",
            message: "AI features remain permanently locked off under Gate 0 / D-04 until legal, zero-training provider terms, and clinical evaluation gates pass."
          }
        });
        return;
      }
      if (parsed.data.environment === "production" && (!parsed.data.confirmProduction || parsed.data.confirmationPhrase !== "CONFIRM PRODUCTION CHANGE")) {
        res.status(400).json({
          error: {
            code: "PRODUCTION_CONFIRMATION_REQUIRED",
            message: "Production flag changes require explicit production confirmation phrase."
          }
        });
        return;
      }
      flag.values[parsed.data.environment] = parsed.data.enabled;
      flag.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "feature_flag.updated",
        resourceType: "feature_flag",
        resourceId: flag.key,
        environment: parsed.data.environment,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ flag });
    }
  );
  router.get("/deployments", (_req, res) => {
    res.json({
      services: [
        { name: "apps/site", version: "0.1.0-stage9", stagingStatus: "NOT_DEPLOYED_YET", productionStatus: "NOT_READY" },
        { name: "apps/app", version: "0.1.0-stage9", stagingStatus: "LOCAL_BUILD_VERIFIED", productionStatus: "NOT_READY" },
        { name: "apps/api", version: "0.1.0-stage9", stagingStatus: "CONTRACT_VERIFIED_LOCAL", productionStatus: "NOT_READY" },
        { name: "apps/admin", version: "0.1.0-stage9", stagingStatus: "LOCAL_BUILD_VERIFIED", productionStatus: "NOT_READY" }
      ],
      rollbackReadiness: {
        apiRevertCommand: "Redeploy previous immutable Vercel/Node release artifact",
        schemaRollbackRule: "Forward-only additive migrations; never run destructive DROP on live data"
      }
    });
  });
  router.get("/database", (_req, res) => {
    res.json({
      sqlExecutionAllowed: false,
      migrations: [
        {
          file: "supabase/migrations/0001_initial_core_schema.sql",
          status: "AUTHORED_UNTOUCHED_AWAITING_STAGING_SUPABASE",
          rlsProtected: true
        },
        {
          file: "supabase/migrations/0002_admin_operations_feedback.sql",
          status: "PROPOSED_ADDITIVE_NOT_APPLIED",
          rlsProtected: true
        },
        {
          file: "supabase/migrations/0003_storage_history_backups_entitlements.sql",
          status: "PROPOSED_ADDITIVE_NOT_APPLIED",
          rlsProtected: true
        },
        {
          file: "supabase/migrations/0004_pricing_subscriptions_billing.sql",
          status: "PROPOSED_ADDITIVE_NOT_APPLIED",
          rlsProtected: true
        },
        {
          file: "supabase/migrations/0005_growth_referral_affiliate_ambassador.sql",
          status: "PROPOSED_ADDITIVE_NOT_APPLIED",
          rlsProtected: true
        },
        {
          file: "supabase/migrations/0006_ai_gateway_byok_proposed.sql",
          status: "PROPOSED_ADDITIVE_NOT_APPLIED",
          rlsProtected: true
        }
      ],
      rlsVerificationStatus: "BLOCKED_NO_LIVE_SUPABASE_PROJECT",
      backupPolicy: "Daily PITR + encrypted snapshot verification required before production launch."
    });
  });
  router.get(
    "/storage",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "storage.ops_read",
      "storage_ops"
    ),
    (_req, res) => {
      const casesList = options.getCasesForMetrics ? options.getCasesForMetrics() : [];
      if (!options.entitlementStore) {
        res.json({
          privacyBoundary: "AGGREGATED_NON_PHI_METADATA_ONLY",
          planDistribution: { free: 0, starter: 0, plus: 0, pro: 0, institution_future: 0 },
          totalCloudCases: casesList.length,
          totalCloudBackups: 0,
          totalCloudStorageBytes: 0,
          totalBackupsBytes: 0,
          syncMetrics: null,
          controls: null,
          unitEconomicsEstimate: null
        });
        return;
      }
      res.json(options.entitlementStore.getAdminStorageOpsSummary(casesList));
    }
  );
  router.post(
    "/storage/controls",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "storage.controls_update", "storage_ops"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = StorageControlsBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid storage control payload." }
        });
        return;
      }
      if (!options.entitlementStore) {
        res.status(503).json({
          error: { code: "ENTITLEMENT_STORE_UNAVAILABLE", message: "Storage controller not attached." }
        });
        return;
      }
      const controls = options.entitlementStore.controls;
      if (parsed.data.pauseCloudSync !== void 0) {
        controls.pauseCloudSync = parsed.data.pauseCloudSync;
      }
      if (parsed.data.pauseCloudUploads !== void 0) {
        controls.pauseCloudUploads = parsed.data.pauseCloudUploads;
      }
      if (parsed.data.pauseReason !== void 0) {
        controls.pauseReason = parsed.data.pauseReason;
      }
      if (parsed.data.planTier) {
        const currentOverride = controls.planOverrides[parsed.data.planTier] ?? {};
        controls.planOverrides[parsed.data.planTier] = {
          ...currentOverride,
          ...parsed.data.maxLocalCasesSoftLimit !== void 0 ? { maxLocalCasesSoftLimit: parsed.data.maxLocalCasesSoftLimit } : {},
          ...parsed.data.cloudStorageQuotaBytes !== void 0 ? { cloudStorageQuotaBytes: parsed.data.cloudStorageQuotaBytes } : {},
          ...parsed.data.backupRetentionDays !== void 0 ? { backupRetentionDays: parsed.data.backupRetentionDays } : {}
        };
      }
      controls.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      controls.updatedByHash = hashId(principal.userId);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "storage.controls_updated",
        resourceType: "storage_ops",
        resourceId: parsed.data.planTier ?? "global_sync_controls",
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      const casesList = options.getCasesForMetrics ? options.getCasesForMetrics() : [];
      res.json(options.entitlementStore.getAdminStorageOpsSummary(casesList));
    }
  );
  router.get("/feedback", (_req, res) => {
    res.json({ items: store.feedback });
  });
  router.patch(
    "/feedback/:id",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin", "clinical_reviewer"], true, "feedback.triage", "feedback"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const item = store.feedback.find((f) => f.id === req.params.id);
      if (!item) {
        res.status(404).json({ error: { code: "FEEDBACK_NOT_FOUND", message: "Feedback item not found." } });
        return;
      }
      const parsed = PatchFeedbackSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid feedback triage update." }
        });
        return;
      }
      if (parsed.data.publicTestimonialApproved && !item.explicitTestimonialConsent) {
        res.status(400).json({
          error: {
            code: "TESTIMONIAL_CONSENT_REQUIRED",
            message: "Private feedback cannot be marked as a public testimonial without explicit user consent."
          }
        });
        return;
      }
      if (parsed.data.status) item.status = parsed.data.status;
      if (parsed.data.severity) item.severity = parsed.data.severity;
      if (parsed.data.assigneeRole !== void 0) item.assigneeRole = parsed.data.assigneeRole;
      if (parsed.data.duplicateOfId !== void 0) item.duplicateOfId = parsed.data.duplicateOfId;
      if (parsed.data.publicTestimonialApproved !== void 0) {
        item.publicTestimonialApproved = parsed.data.publicTestimonialApproved;
      }
      if (parsed.data.internalNote) {
        item.internalNotes.push(parsed.data.internalNote);
      }
      item.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "feedback.triaged",
        resourceType: "feedback",
        resourceId: item.id,
        environment: item.environment,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ item });
    }
  );
  router.get("/templates", (_req, res) => {
    res.json({ templates: store.templateReviews });
  });
  router.post("/templates/:id/review", (req, res) => {
    const principal = res.locals.adminPrincipal;
    if (principal.adminRole !== "clinical_reviewer") {
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "template.clinical_review_blocked",
        resourceType: "template",
        resourceId: req.params.id,
        environment: "global",
        reason: "Separation of duties: only clinical_reviewer may submit clinical sign-off",
        outcome: "denied"
      });
      res.status(403).json({
        error: {
          code: "CLINICAL_REVIEWER_REQUIRED",
          message: "Separation of duties enforced: only a verified clinical_reviewer account may approve or request changes on clinical templates."
        }
      });
      return;
    }
    if (!principal.mfaVerified) {
      res.status(403).json({
        error: {
          code: "ADMIN_MFA_REQUIRED",
          message: "MFA verification is required for clinical template review sign-off."
        }
      });
      return;
    }
    const template = store.templateReviews.find((t) => t.templateId === req.params.id);
    if (!template) {
      res.status(404).json({ error: { code: "TEMPLATE_NOT_FOUND", message: "Template not found." } });
      return;
    }
    const parsed = ClinicalReviewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: "ADMIN_VALIDATION_FAILED", message: "Clinical review decision and notes (>= 10 chars) are required." }
      });
      return;
    }
    template.reviewStatus = parsed.data.decision;
    template.lastReviewedByHash = hashId(principal.userId);
    template.lastReviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    template.clinicalNotes = parsed.data.clinicalNotes;
    store.recordAudit({
      actorUserIdHash: hashId(principal.userId),
      actorRole: principal.adminRole,
      mfaVerified: principal.mfaVerified,
      action: `template.${parsed.data.decision}`,
      resourceType: "template",
      resourceId: template.templateId,
      environment: "global",
      reason: "Clinician template review recorded",
      outcome: "allowed"
    });
    res.json({ template });
  });
  router.get("/users", (_req, res) => {
    res.json({
      privacyBoundary: "METADATA_ONLY_NO_PRIVATE_CLINICAL_CASES_NO_IMPERSONATION",
      users: store.usersMetadata
    });
  });
  router.get("/privacy-requests", (_req, res) => {
    res.json({ requests: store.privacyRequests });
  });
  router.get("/security", (_req, res) => {
    res.json({
      mfaRequiredForMutations: true,
      impersonationAllowed: false,
      privateCaseBrowsingAllowed: false,
      failedAuthCount24h: store.failedAuthCount24h,
      roleBindings: store.roleBindings
    });
  });
  router.post(
    "/security/roles/assign",
    requireRoleAndMfa(["owner", "security_admin"], true, "rbac.role_assign", "admin_role"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = RoleAssignmentBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid role assignment payload." }
        });
        return;
      }
      if (parsed.data.targetUserIdHash === hashId(principal.userId)) {
        res.status(403).json({
          error: { code: "SELF_ESCALATION_BLOCKED", message: "Admins cannot modify their own role binding." }
        });
        return;
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const existing = store.roleBindings.find((b) => b.userIdHash === parsed.data.targetUserIdHash);
      if (existing) {
        existing.role = parsed.data.newRole;
        existing.updatedAt = now;
      } else {
        store.roleBindings.push({
          userIdHash: parsed.data.targetUserIdHash,
          role: parsed.data.newRole,
          mfaEnrolled: true,
          updatedAt: now
        });
      }
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "rbac.role_assigned",
        resourceType: "admin_role",
        resourceId: parsed.data.targetUserIdHash,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ roleBindings: store.roleBindings });
    }
  );
  router.get("/incidents", (_req, res) => {
    res.json({ incidents: store.incidents });
  });
  router.post(
    "/incidents",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin", "security_admin"], true, "incident.create", "incident"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = CreateIncidentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid incident payload." }
        });
        return;
      }
      if (parsed.data.environment === "production" && (!parsed.data.confirmProduction || parsed.data.confirmationPhrase !== "CONFIRM PRODUCTION CHANGE")) {
        res.status(400).json({
          error: {
            code: "PRODUCTION_CONFIRMATION_REQUIRED",
            message: "Production incident banners require explicit production confirmation."
          }
        });
        return;
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const incident = {
        id: `inc_${crypto2.randomUUID().slice(0, 8)}`,
        environment: parsed.data.environment,
        severity: parsed.data.severity,
        status: "open",
        title: parsed.data.title,
        publicBannerText: parsed.data.publicBannerText,
        createdAt: now,
        updatedAt: now
      };
      store.incidents.unshift(incident);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "incident.created",
        resourceType: "incident",
        resourceId: incident.id,
        environment: incident.environment,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.status(201).json({ incident });
    }
  );
  router.get(
    "/analytics/summary",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "analytics.summary_read",
      "analytics"
    ),
    (_req, res) => {
      const probe = options.probeIntegrationEnv ?? ((name) => Boolean(process.env[name]));
      const ga4Configured = probe("VITE_GA4_MEASUREMENT_ID");
      const gtmConfigured = probe("VITE_GTM_CONTAINER_ID");
      const gscConfigured = probe("VITE_GSC_VERIFICATION_TOKEN");
      res.json({
        privacyBoundary: {
          privateClinicalDataIncluded: false,
          thirdPartyTrackersOnClinicalApp: false,
          thirdPartyTrackersOnAdmin: false,
          consentModeDefault: "denied",
          aiGate0Locked: true
        },
        googleIntegrations: {
          ga4Configured,
          gtmConfigured,
          gscConfigured,
          missingEnvVars: [
            ...!ga4Configured ? ["VITE_GA4_MEASUREMENT_ID"] : [],
            ...!gtmConfigured ? ["VITE_GTM_CONTAINER_ID"] : [],
            ...!gscConfigured ? ["VITE_GSC_VERIFICATION_TOKEN"] : []
          ]
        }
      });
    }
  );
  router.get(
    "/pricing",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "pricing.read",
      "pricing_catalogue"
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.status(503).json({
          error: { code: "BILLING_STORE_UNAVAILABLE", message: "Billing store is not attached." }
        });
        return;
      }
      res.json({
        published: options.billingStore.publishedCatalogue,
        draft: options.billingStore.draftCatalogue,
        coupons: options.billingStore.coupons,
        validation: validatePricingCatalogueBundle(options.billingStore.draftCatalogue)
      });
    }
  );
  router.put(
    "/pricing/draft",
    requireRoleAndMfa(["owner", "platform_admin"], true, "pricing.draft_save", "pricing_catalogue"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = AdminPricingSaveBodySchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid pricing draft bundle payload." }
        });
        return;
      }
      const saved = options.billingStore.updateDraftCatalogue(parsed.data.bundle);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "pricing.draft_saved",
        resourceType: "pricing_catalogue",
        resourceId: saved.draft.publicationId,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json(saved);
    }
  );
  router.post(
    "/pricing/publish",
    requireRoleAndMfa(["owner", "platform_admin"], true, "pricing.publish", "pricing_catalogue"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = AdminPricingSaveBodySchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Valid pricing bundle and audit reason are required to publish." }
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
          action: "pricing.publish_rejected",
          resourceType: "pricing_catalogue",
          resourceId: "draft",
          environment: "global",
          reason: result.errors.join(" | "),
          outcome: "denied"
        });
        res.status(422).json({
          error: {
            code: "PRICING_VALIDATION_FAILED",
            message: result.errors.join(" "),
            errors: result.errors
          }
        });
        return;
      }
      store.recordAudit({
        actorUserIdHash: actorHash,
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "pricing.published",
        resourceType: "pricing_catalogue",
        resourceId: result.published.publicationId,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ published: result.published, warnings: result.warnings });
    }
  );
  router.post(
    "/pricing/coupons",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "pricing.coupon_create", "coupon"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = AdminCouponCreateSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid coupon payload." }
        });
        return;
      }
      const codeUpper = parsed.data.coupon.code.trim().toUpperCase();
      if (options.billingStore.coupons.some((c) => c.code.toUpperCase() === codeUpper)) {
        res.status(409).json({
          error: { code: "COUPON_EXISTS", message: `Coupon ${codeUpper} already exists.` }
        });
        return;
      }
      const created = { ...parsed.data.coupon, code: codeUpper };
      options.billingStore.coupons.unshift(created);
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "pricing.coupon_created",
        resourceType: "coupon",
        resourceId: created.code,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.status(201).json({ coupon: created });
    }
  );
  router.patch(
    "/pricing/coupons/:code",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "pricing.coupon_update", "coupon"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = AdminCouponPatchSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid coupon update payload." }
        });
        return;
      }
      const target = options.billingStore.coupons.find(
        (c) => c.code.toUpperCase() === req.params.code.trim().toUpperCase()
      );
      if (!target) {
        res.status(404).json({ error: { code: "COUPON_NOT_FOUND", message: "Coupon not found." } });
        return;
      }
      if (parsed.data.active !== void 0) target.active = parsed.data.active;
      if (parsed.data.discountValue !== void 0) target.discountValue = parsed.data.discountValue;
      if (parsed.data.maxRedemptions !== void 0) target.maxRedemptions = parsed.data.maxRedemptions;
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "pricing.coupon_updated",
        resourceType: "coupon",
        resourceId: target.code,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ coupon: target });
    }
  );
  router.get(
    "/billing/subscribers",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "billing.subscribers_read",
      "subscriber_billing"
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.json({ privacyBoundary: "ZERO_PHI_HASHED_METADATA_ONLY", subscribers: [] });
        return;
      }
      res.json({
        privacyBoundary: "ZERO_PHI_HASHED_METADATA_ONLY",
        subscribers: options.billingStore.getAdminNonPhiSubscribers()
      });
    }
  );
  router.post(
    "/billing/subscribers/:userIdHash/action",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "billing.subscriber_action", "subscriber_billing"),
    (req, res) => {
      const principal = res.locals.adminPrincipal;
      const parsed = AdminSubscriberActionSchema.safeParse(req.body);
      if (!parsed.success || !options.billingStore || !options.entitlementStore) {
        res.status(400).json({
          error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid subscriber billing action payload." }
        });
        return;
      }
      const targetSub = Array.from(options.billingStore.subscriptions.values()).find(
        (s) => s.userIdHash === req.params.userIdHash
      );
      if (!targetSub) {
        res.status(404).json({
          error: { code: "SUBSCRIBER_NOT_FOUND", message: "Subscriber record not found." }
        });
        return;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      if (parsed.data.action === "set_plan" && parsed.data.planTier) {
        const nextStatus = parsed.data.planTier === "free" ? "downgraded_read_only" : "active";
        options.entitlementStore.setAccountPlan(targetSub.userId, parsed.data.planTier, nextStatus, null);
        options.billingStore.syncSubscriptionFromEntitlement({
          userId: targetSub.userId,
          planTier: parsed.data.planTier,
          status: nextStatus
        });
      } else if (parsed.data.action === "grant_promo") {
        targetSub.promoOverrideCode = (parsed.data.promoCode || "ADMIN_GRANT").toUpperCase();
        targetSub.updatedAt = nowIso;
      } else if (parsed.data.action === "cancel_revoke") {
        options.entitlementStore.setAccountPlan(targetSub.userId, "free", "downgraded_read_only", null);
        options.billingStore.syncSubscriptionFromEntitlement({
          userId: targetSub.userId,
          planTier: "free",
          status: "downgraded_read_only"
        });
      } else if (parsed.data.action === "record_refund") {
        options.entitlementStore.setAccountPlan(targetSub.userId, "free", "downgraded_read_only", null);
        options.billingStore.recordWebhookTransactionEvent({
          userId: targetSub.userId,
          planTier: "free",
          status: "downgraded_read_only",
          eventType: "refund.processed"
        });
      }
      store.recordAudit({
        actorUserIdHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: `billing.${parsed.data.action}`,
        resourceType: "subscriber_billing",
        resourceId: targetSub.userIdHash,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({
        subscriber: options.billingStore.getAdminNonPhiSubscribers().find(
          (s) => s.userHash === req.params.userIdHash
        )
      });
    }
  );
  router.get(
    "/billing/analytics",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "billing.analytics_read",
      "billing_analytics"
    ),
    (_req, res) => {
      if (!options.billingStore) {
        res.status(503).json({
          error: { code: "BILLING_STORE_UNAVAILABLE", message: "Billing store is not attached." }
        });
        return;
      }
      res.json(options.billingStore.getAdminBillingAnalytics());
    }
  );
  const requireGrowthScope = (req, res, scope) => {
    const principal = res.locals.adminPrincipal;
    if (!hasGrowthPermission(principal.adminRole, principal.growthRole, scope)) {
      res.status(403).json({
        error: {
          code: "GROWTH_PERMISSION_DENIED",
          message: `Role (${principal.adminRole}) lacks "${scope}" growth permission.`
        }
      });
      return false;
    }
    return true;
  };
  router.get(
    "/growth/overview",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "growth.overview_read",
      "growth_ecosystem"
    ),
    (req, res) => {
      if (!options.growthStore) {
        res.status(503).json({ error: { code: "GROWTH_STORE_UNAVAILABLE", message: "Growth store unavailable." } });
        return;
      }
      const campaignId = typeof req.query.campaignId === "string" ? req.query.campaignId : void 0;
      const channel = req.query.channel === "referral" || req.query.channel === "affiliate" || req.query.channel === "campus_ambassador" || req.query.channel === "campaign" ? req.query.channel : void 0;
      res.json({
        privacyBoundary: "ZERO_PHI_AGGREGATED_GROWTH_ONLY",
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
        analytics: options.growthStore.getAdminGrowthAnalytics({ campaignId, channel })
      });
    }
  );
  router.put(
    "/growth/config",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.config_update", "growth_config"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "referral") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        config: GrowthProgrammeConfigSchema,
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid growth programme configuration." } });
        return;
      }
      const actorHash = hashId(principal.userId);
      const next = {
        ...parsed.data.config,
        version: options.growthStore.config.version + 1,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedByHash: actorHash
      };
      options.growthStore.config = next;
      options.growthStore.recordGrowthAudit({
        actorHash,
        actorRole: principal.adminRole,
        action: "growth.config_updated",
        resourceType: "growth_config",
        resourceId: `v${next.version}`,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      store.recordAudit({
        actorUserIdHash: actorHash,
        actorRole: principal.adminRole,
        mfaVerified: principal.mfaVerified,
        action: "growth.config_updated",
        resourceType: "growth_config",
        resourceId: `v${next.version}`,
        environment: "global",
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ config: next });
    }
  );
  router.post(
    "/growth/referrals/:attributionId/action",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.referral_action", "referral_attribution"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "referral") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        action: z3.enum(["flag", "clear_flag", "reverse", "approve_pending"]),
        riskFlag: z3.string().trim().max(64).optional(),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid referral action payload." } });
        return;
      }
      const attr = options.growthStore.attributions.find((a) => a.attributionId === req.params.attributionId);
      if (!attr) {
        res.status(404).json({ error: { code: "ATTRIBUTION_NOT_FOUND", message: "Referral attribution not found." } });
        return;
      }
      const actorHash = hashId(principal.userId);
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      if (parsed.data.action === "flag") {
        attr.status = "flagged_review";
        attr.riskFlags = Array.from(/* @__PURE__ */ new Set([...attr.riskFlags, parsed.data.riskFlag || "manual_flag"]));
      } else if (parsed.data.action === "clear_flag") {
        attr.riskFlags = [];
        attr.status = attr.qualifiedPaidAmountInrPaise > 0 ? "qualified" : "verified_onboarded";
      } else if (parsed.data.action === "approve_pending") {
        attr.status = "qualified";
        attr.qualifiedAt = attr.qualifiedAt ?? nowIso;
        for (const r of options.growthStore.rewardLedger) {
          if (r.sourceAttributionId === attr.attributionId && r.status === "pending") {
            r.status = "approved";
            r.approvedAt = nowIso;
          }
        }
        for (const c of options.growthStore.commissionLedger) {
          if (c.status === "pending") {
            c.status = "approved";
            c.approvedAt = nowIso;
          }
        }
      } else if (parsed.data.action === "reverse") {
        attr.status = "reversed";
        attr.riskFlags = Array.from(/* @__PURE__ */ new Set([...attr.riskFlags, "admin_reversed"]));
        for (const r of options.growthStore.rewardLedger) {
          if (r.sourceAttributionId === attr.attributionId && r.status !== "reversed") {
            r.status = "reversed";
            r.reversalRefId = `rev_${crypto2.randomUUID().slice(0, 8)}`;
          }
        }
      }
      options.growthStore.recordGrowthAudit({
        actorHash,
        actorRole: principal.adminRole,
        action: `referral.${parsed.data.action}`,
        resourceType: "referral_attribution",
        resourceId: attr.attributionId,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ attribution: attr });
    }
  );
  router.post(
    "/growth/affiliates/:affiliateId/review",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.affiliate_review", "affiliate_profile"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "affiliate") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        decision: z3.enum(["approved", "paused", "rejected", "terminated"]),
        tier: z3.enum(["campus_ambassador", "standard_affiliate", "approved_creator_partner", "institutional_partner"]).optional(),
        commissionBps: z3.number().int().min(0).max(6e3).optional(),
        commissionDurationMonths: z3.number().int().min(1).max(36).optional(),
        personalCouponCode: z3.string().trim().max(16).nullable().optional(),
        payoutMethodVerified: z3.boolean().optional(),
        payoutMethodType: z3.enum(["upi", "bank_neft", "pending_verification"]).optional(),
        payoutHandleMasked: z3.string().trim().max(64).optional(),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid affiliate review payload." } });
        return;
      }
      const resAff = options.growthStore.adminReviewAffiliate({
        affiliateId: req.params.affiliateId,
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole
      });
      if (!resAff.ok) {
        res.status(resAff.httpStatus).json({ error: { code: resAff.code, message: resAff.message } });
        return;
      }
      res.json({ affiliate: resAff.affiliate });
    }
  );
  router.post(
    "/growth/commissions/:entryId/action",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.commission_action", "commission_ledger"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "finance") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        action: z3.enum(["approve", "reject", "reverse"]),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid commission action." } });
        return;
      }
      const entry = options.growthStore.commissionLedger.find((c) => c.entryId === req.params.entryId);
      if (!entry) {
        res.status(404).json({ error: { code: "COMMISSION_NOT_FOUND", message: "Commission entry not found." } });
        return;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      if (parsed.data.action === "approve") {
        entry.status = "approved";
        entry.approvedAt = nowIso;
      } else if (parsed.data.action === "reject") {
        entry.status = "rejected";
      } else {
        entry.status = "reversed";
        entry.reversalRefId = `rev_${crypto2.randomUUID().slice(0, 8)}`;
      }
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: `commission.${parsed.data.action}`,
        resourceType: "commission_ledger",
        resourceId: entry.entryId,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ entry });
    }
  );
  router.post(
    "/growth/payouts",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.payout_create", "payout_record"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "finance") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        affiliateId: z3.string().min(4).max(64),
        periodLabel: z3.string().trim().min(3).max(40),
        payoutMethod: z3.enum(["upi", "bank_neft"]),
        destinationMasked: z3.string().trim().min(3).max(80),
        markPaidImmediately: z3.boolean().optional(),
        notes: z3.string().max(240).optional(),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid payout batch payload." } });
        return;
      }
      const resPay = options.growthStore.adminProcessPayoutBatch({
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole
      });
      if (!resPay.ok) {
        res.status(resPay.httpStatus).json({ error: { code: resPay.code, message: resPay.message } });
        return;
      }
      res.status(201).json({ payout: resPay.payout });
    }
  );
  router.post(
    "/growth/ambassadors/:ambassadorId/review",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.ambassador_review", "ambassador_profile"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "affiliate") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        decision: z3.enum(["approved", "paused", "rejected"]).optional(),
        level: z3.enum(["campus_representative", "campus_ambassador", "senior_campus_ambassador", "regional_ambassador"]).optional(),
        commissionBps: z3.number().int().min(0).max(5e3).optional(),
        demosConductedCount: z3.number().int().min(0).optional(),
        requirementsCompletedForCert: z3.boolean().optional(),
        issueCertificate: z3.boolean().optional(),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid ambassador review payload." } });
        return;
      }
      const resAmb = options.growthStore.adminReviewAmbassador({
        ambassadorId: req.params.ambassadorId,
        ...parsed.data,
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole
      });
      if (!resAmb.ok) {
        res.status(resAmb.httpStatus).json({ error: { code: resAmb.code, message: resAmb.message } });
        return;
      }
      res.json({ ambassador: resAmb.ambassador });
    }
  );
  router.post(
    "/growth/campaigns",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.campaign_create", "growth_campaign"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "referral") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({ campaign: GrowthCampaignSchema, reason: z3.string().trim().min(6).max(300) }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid campaign payload." } });
        return;
      }
      options.growthStore.campaigns.unshift(parsed.data.campaign);
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: "campaign.created",
        resourceType: "growth_campaign",
        resourceId: parsed.data.campaign.id,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.status(201).json({ campaign: parsed.data.campaign });
    }
  );
  router.patch(
    "/growth/campaigns/:campaignId",
    requireRoleAndMfa(["owner", "platform_admin", "operations_admin"], true, "growth.campaign_update", "growth_campaign"),
    (req, res) => {
      if (!requireGrowthScope(req, res, "referral") || !options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        status: z3.enum(["active", "paused", "expired"]).optional(),
        rewardValue: z3.number().int().min(0).optional(),
        budgetInrPaise: z3.number().int().min(0).optional(),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid campaign update." } });
        return;
      }
      const cmp = options.growthStore.campaigns.find((c) => c.id === req.params.campaignId);
      if (!cmp) {
        res.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
        return;
      }
      if (parsed.data.status) cmp.status = parsed.data.status;
      if (parsed.data.rewardValue !== void 0) cmp.rewardValue = parsed.data.rewardValue;
      if (parsed.data.budgetInrPaise !== void 0) cmp.budgetInrPaise = parsed.data.budgetInrPaise;
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: "campaign.updated",
        resourceType: "growth_campaign",
        resourceId: cmp.id,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ campaign: cmp });
    }
  );
  router.patch(
    "/growth/experiments/:experimentId",
    requireRoleAndMfa(["owner", "platform_admin"], true, "growth.experiment_update", "growth_experiment"),
    (req, res) => {
      if (!options.growthStore) return;
      const principal = res.locals.adminPrincipal;
      const BodySchema = z3.object({
        status: z3.enum(["draft", "running", "rolled_out", "rolled_back"]),
        reason: z3.string().trim().min(6).max(300)
      }).strict();
      const parsed = BodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid experiment status." } });
        return;
      }
      const exp = options.growthStore.experiments.find((e) => e.experimentId === req.params.experimentId);
      if (!exp) {
        res.status(404).json({ error: { code: "EXPERIMENT_NOT_FOUND", message: "Experiment not found." } });
        return;
      }
      exp.status = parsed.data.status;
      options.growthStore.recordGrowthAudit({
        actorHash: hashId(principal.userId),
        actorRole: principal.adminRole,
        action: `experiment.${exp.status}`,
        resourceType: "growth_experiment",
        resourceId: exp.experimentId,
        reason: parsed.data.reason,
        outcome: "allowed"
      });
      res.json({ experiment: exp });
    }
  );
  router.get(
    "/ai/providers",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "ai.providers_read",
      "ai_gateway"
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
        promptRegistry: options.aiGateway.promptRegistry
      });
    }
  );
  router.post(
    "/ai/providers",
    requireRoleAndMfa(["owner", "platform_admin", "security_admin"], true, "ai.provider_create", "ai_gateway"),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: "AI_GATEWAY_UNAVAILABLE", message: "AI gateway not initialized." } });
        return;
      }
      const CreateCustomProviderSchema = z3.object({
        providerId: z3.string().regex(/^[a-z0-9_]{3,60}$/),
        displayName: z3.string().trim().min(2).max(80),
        apiBaseUrl: z3.string().trim().min(8).max(240),
        defaultModel: z3.string().trim().min(2).max(120),
        allowedModels: z3.array(z3.string().trim().min(2).max(120)).default([]),
        timeoutMs: z3.number().int().min(1e3).max(6e4).default(2e4),
        priority: z3.number().int().min(1).max(100).default(10),
        reason: z3.string().trim().min(8).max(300)
      }).strict();
      const parsed = CreateCustomProviderSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid custom AI provider payload." } });
        return;
      }
      const outcome = options.aiGateway.upsertCustomProvider(parsed.data);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.status(201).json({ provider: outcome.provider });
    }
  );
  router.patch(
    "/ai/providers/:providerId",
    requireRoleAndMfa(["owner", "platform_admin", "security_admin"], true, "ai.provider_update", "ai_gateway"),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: "AI_GATEWAY_UNAVAILABLE", message: "AI gateway not initialized." } });
        return;
      }
      const PatchProviderSchema = z3.object({
        displayName: z3.string().trim().min(2).max(80).optional(),
        enabled: z3.boolean().optional(),
        apiBaseUrl: z3.string().trim().min(8).max(240).optional(),
        defaultModel: z3.string().trim().min(2).max(120).optional(),
        allowedModels: z3.array(z3.string().trim().min(2).max(120)).min(1).optional(),
        timeoutMs: z3.number().int().min(1e3).max(6e4).optional(),
        maxRetries: z3.number().int().min(0).max(3).optional(),
        priority: z3.number().int().min(1).max(100).optional(),
        allowFallbackFrom: z3.boolean().optional(),
        byokAllowed: z3.boolean().optional(),
        reason: z3.string().trim().min(8).max(300)
      }).strict();
      const parsed = PatchProviderSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid AI provider update." } });
        return;
      }
      const { reason: _reason, ...patch } = parsed.data;
      const outcome = options.aiGateway.updateProviderConfig(req.params.providerId, patch);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.json({ provider: outcome.provider });
    }
  );
  router.post(
    "/ai/providers/:providerId/test",
    requireRoleAndMfa(["owner", "platform_admin", "security_admin", "operations_admin"], true, "ai.provider_test", "ai_gateway"),
    async (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: "AI_GATEWAY_UNAVAILABLE", message: "AI gateway not initialized." } });
        return;
      }
      const result = await options.aiGateway.testAdminProvider(req.params.providerId);
      res.json({ test: result, provider: options.aiGateway.getProviderPublic(req.params.providerId) });
    }
  );
  router.get(
    "/ai/controls",
    requireRoleAndMfa(
      ["owner", "platform_admin", "operations_admin", "security_admin", "support_readonly"],
      false,
      "ai.controls_read",
      "ai_gateway"
    ),
    (_req, res) => {
      if (!options.aiGateway) {
        res.json({ controls: null });
        return;
      }
      res.json({ controls: options.aiGateway.controls });
    }
  );
  router.patch(
    "/ai/controls",
    requireRoleAndMfa(["owner", "platform_admin", "security_admin"], true, "ai.controls_update", "ai_gateway"),
    (req, res) => {
      if (!options.aiGateway) {
        res.status(503).json({ error: { code: "AI_GATEWAY_UNAVAILABLE", message: "AI gateway not initialized." } });
        return;
      }
      const ControlsPatchSchema = z3.object({
        gatewayEnabled: z3.boolean().optional(),
        syntheticPreviewEnabled: z3.boolean().optional(),
        byokConnectionsAllowed: z3.boolean().optional(),
        clinicalDataAiEnabled: z3.boolean().optional(),
        reason: z3.string().trim().min(8).max(300)
      }).strict();
      const parsed = ControlsPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: "ADMIN_VALIDATION_FAILED", message: "Invalid AI control payload." } });
        return;
      }
      const { reason: _reason, ...patch } = parsed.data;
      const outcome = options.aiGateway.updateControls(patch);
      if (!outcome.ok) {
        res.status(outcome.httpStatus).json({ error: { code: outcome.code, message: outcome.message } });
        return;
      }
      res.json({ controls: outcome.controls });
    }
  );
  router.get(
    "/ai/logs",
    requireRoleAndMfa(
      ["owner", "platform_admin", "security_admin", "operations_admin", "support_readonly"],
      false,
      "ai.logs_read",
      "ai_gateway"
    ),
    (_req, res) => {
      if (!options.aiGateway) {
        res.json({ logs: [], feedback: [] });
        return;
      }
      res.json({
        logs: options.aiGateway.usageLogs,
        feedback: options.aiGateway.feedbackEvents
      });
    }
  );
  router.get("/audit", (_req, res) => {
    res.json({ entries: store.auditLog });
  });
  return { router, store };
}

// apps/api/src/entitlements.ts
import crypto3 from "node:crypto";
function canonicalSortValue(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalSortValue(v)).join(",")}]`;
  }
  const obj = value;
  return `{${Object.keys(obj).sort().filter((k) => obj[k] !== void 0).map((k) => `${JSON.stringify(k)}:${canonicalSortValue(obj[k])}`).join(",")}}`;
}
function computeServerSha256(payload) {
  return crypto3.createHash("sha256").update(canonicalSortValue(payload)).digest("hex");
}
function verifyPaymentWebhookSignature(rawPayload, signatureHex, secret) {
  if (!secret || !signatureHex) return false;
  const normalizedSig = signatureHex.replace(/^sha256=/i, "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normalizedSig)) return false;
  const expected = crypto3.createHmac("sha256", secret).update(rawPayload).digest("hex");
  try {
    return crypto3.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(normalizedSig, "hex")
    );
  } catch {
    return false;
  }
}
var AccountEntitlementStore = class {
  constructor(defaultPlanTier = "free", billingStore) {
    this.billingStore = billingStore;
    this.entitlements = /* @__PURE__ */ new Map();
    this.userUsageBytes = /* @__PURE__ */ new Map();
    this.userDevices = /* @__PURE__ */ new Map();
    this.cloudBackups = /* @__PURE__ */ new Map();
    this.processedWebhookEventIds = /* @__PURE__ */ new Set();
    this.controls = {
      pauseCloudSync: false,
      pauseCloudUploads: false,
      pauseReason: null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedByHash: null,
      planOverrides: {}
    };
    this.metrics = {
      syncSuccessCount: 0,
      syncFailureCount: 0,
      syncConflictCount: 0,
      backupSuccessCount: 0,
      backupFailureCount: 0,
      backupRestoreDrillCount: 0,
      quotaRejectionCount: 0,
      deviceCapRejectionCount: 0,
      lastBackupCreatedAt: null
    };
    this.defaultPlanTier = defaultPlanTier;
  }
  getAccountRecord(userId) {
    const existing = this.entitlements.get(userId);
    if (existing) return existing;
    const created = {
      ownerId: userId,
      planTier: this.defaultPlanTier,
      subscriptionStatus: "active",
      downgradeGraceEndsAt: null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.entitlements.set(userId, created);
    return created;
  }
  setAccountPlan(userId, planTier, subscriptionStatus = "active", downgradeGraceEndsAt = null) {
    const rec = {
      ownerId: userId,
      planTier,
      subscriptionStatus,
      downgradeGraceEndsAt,
      previewExpiresAt: null,
      previewSourceAttributionId: null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.entitlements.set(userId, rec);
    return rec;
  }
  grantReferralPreview(params) {
    const rec = {
      ownerId: params.userId,
      planTier: params.planTier,
      subscriptionStatus: "active",
      downgradeGraceEndsAt: null,
      previewExpiresAt: params.expiresAt,
      previewSourceAttributionId: params.attributionId,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.entitlements.set(params.userId, rec);
    return rec;
  }
  getEffectiveEntitlement(userId) {
    let account = this.getAccountRecord(userId);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (account.previewExpiresAt && account.previewExpiresAt <= nowIso) {
      account = {
        ...account,
        planTier: "free",
        subscriptionStatus: "expired",
        previewExpiresAt: null,
        updatedAt: nowIso
      };
      this.entitlements.set(userId, account);
    }
    const dynamicPlans = this.billingStore?.publishedCatalogue.plans;
    const baseLimits = getPlanDefinition(
      account.planTier,
      this.controls.planOverrides,
      dynamicPlans
    );
    if (account.subscriptionStatus === "downgraded_read_only" || account.subscriptionStatus === "expired") {
      return {
        account,
        limits: {
          ...baseLimits,
          cloudSyncEnabled: false,
          cloudBackupEnabled: false
        },
        readAndExportAllowed: true
      };
    }
    return {
      account,
      limits: baseLimits,
      readAndExportAllowed: true
    };
  }
  getCloudUsageBytes(userId, casesOwned) {
    const casesBytes = Buffer.byteLength(JSON.stringify(casesOwned), "utf8");
    const backupsBytes = (this.cloudBackups.get(userId) ?? []).reduce(
      (sum, b) => sum + b.sizeBytes,
      0
    );
    const total = casesBytes + backupsBytes;
    this.userUsageBytes.set(userId, total);
    return total;
  }
  checkSyncWriteEligibility(params) {
    if (this.controls.pauseCloudSync) {
      return {
        allowed: false,
        httpStatus: 503,
        code: "CLOUD_SYNC_PAUSED_BY_ADMIN",
        message: this.controls.pauseReason || "Cloud sync is temporarily paused by operations. Local saving on your device continues normally."
      };
    }
    if (this.controls.pauseCloudUploads) {
      return {
        allowed: false,
        httpStatus: 503,
        code: "CLOUD_UPLOADS_PAUSED_BY_ADMIN",
        message: this.controls.pauseReason || "New cloud uploads are temporarily paused for maintenance. Reads and exports remain available."
      };
    }
    const { account, limits } = this.getEffectiveEntitlement(params.userId);
    if (account.subscriptionStatus === "downgraded_read_only" || account.subscriptionStatus === "expired") {
      return {
        allowed: false,
        httpStatus: 403,
        code: "DOWNGRADED_READ_ONLY",
        message: "Your subscription has downgraded to Free read-only mode for prior cloud items. Export your data freely or renew Starter, Plus, or Pro to resume uploading."
      };
    }
    if (!limits.cloudSyncEnabled) {
      return {
        allowed: false,
        httpStatus: 403,
        code: "PLAN_SYNC_NOT_INCLUDED",
        message: "Free accounts stay 100% local on your device. Upgrade to Starter, Plus, or Pro for encrypted cloud sync."
      };
    }
    const newCreates = params.creatingNewCaseCount ?? 0;
    if (newCreates > 0) {
      const activeCount = params.casesOwned.filter((c) => c.status !== "archived").length;
      if (activeCount + newCreates > limits.maxActiveCases) {
        this.metrics.quotaRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: "CASE_QUOTA_EXCEEDED",
          message: `Active case quota reached (${limits.maxActiveCases} cases on ${limits.shortLabel}). Archive older drafts or upgrade your plan \u2014 existing cases remain safe.`
        };
      }
    }
    if (params.deviceId) {
      const devicesMap = this.userDevices.get(params.userId) ?? /* @__PURE__ */ new Map();
      this.userDevices.set(params.userId, devicesMap);
      const existingDev = devicesMap.get(params.deviceId);
      const activeCount = Array.from(devicesMap.values()).filter((d) => !d.revokedAt).length;
      if (existingDev?.revokedAt) {
        this.metrics.deviceCapRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: "DEVICE_REVOKED",
          message: "This device session was revoked. Re-authenticate or remove old devices in Storage & Data Centre."
        };
      }
      if (!existingDev && activeCount >= limits.maxActiveDevices) {
        this.metrics.deviceCapRejectionCount += 1;
        return {
          allowed: false,
          httpStatus: 403,
          code: "DEVICE_LIMIT_REACHED",
          message: `Plan limit reached (${limits.maxActiveDevices} active devices). Revoke an unused device or upgrade your plan.`
        };
      }
      devicesMap.set(params.deviceId, {
        deviceId: params.deviceId,
        deviceName: (params.deviceName || existingDev?.deviceName || "Authorized Device").slice(0, 120),
        platform: (params.platform || existingDev?.platform || "Web").slice(0, 60),
        browser: (params.browser || existingDev?.browser || "Browser").slice(0, 60),
        lastActiveAt: (/* @__PURE__ */ new Date()).toISOString(),
        isCurrent: false,
        revokedAt: null
      });
    }
    const usedBytes = this.getCloudUsageBytes(params.userId, params.casesOwned);
    if (usedBytes + Math.max(0, params.incomingBytes) > limits.cloudStorageQuotaBytes) {
      this.metrics.quotaRejectionCount += 1;
      return {
        allowed: false,
        httpStatus: 413,
        code: "STORAGE_QUOTA_EXCEEDED",
        message: "Cloud storage allowance reached. Export & archive/clean up Trash or upgrade your plan \u2014 no existing cases were deleted."
      };
    }
    return { allowed: true };
  }
  listDevices(userId) {
    const map = this.userDevices.get(userId);
    if (!map) return [];
    return Array.from(map.values()).sort(
      (a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt)
    );
  }
  registerDevice(userId, input) {
    const { limits } = this.getEffectiveEntitlement(userId);
    if (!limits.cloudSyncEnabled) {
      return {
        ok: false,
        code: "PLAN_SYNC_NOT_INCLUDED",
        message: "Cloud device registration requires Starter, Plus, or Pro."
      };
    }
    const map = this.userDevices.get(userId) ?? /* @__PURE__ */ new Map();
    this.userDevices.set(userId, map);
    const existing = map.get(input.deviceId);
    const activeCount = Array.from(map.values()).filter((d) => !d.revokedAt).length;
    if (!existing && activeCount >= limits.maxActiveDevices) {
      this.metrics.deviceCapRejectionCount += 1;
      return {
        ok: false,
        code: "DEVICE_LIMIT_REACHED",
        message: `Maximum active devices (${limits.maxActiveDevices}) reached for your current plan.`
      };
    }
    const device = {
      deviceId: input.deviceId.slice(0, 80),
      deviceName: input.deviceName.slice(0, 120),
      platform: input.platform.slice(0, 60),
      browser: input.browser.slice(0, 60),
      lastActiveAt: (/* @__PURE__ */ new Date()).toISOString(),
      isCurrent: false,
      revokedAt: null
    };
    map.set(device.deviceId, device);
    return { ok: true, device };
  }
  revokeDevice(userId, deviceId) {
    const map = this.userDevices.get(userId);
    const existing = map?.get(deviceId);
    if (!existing || !map) return null;
    const updated = {
      ...existing,
      revokedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    map.set(deviceId, updated);
    return updated;
  }
  createCloudBackup(params) {
    const { limits, account } = this.getEffectiveEntitlement(params.userId);
    if (this.controls.pauseCloudUploads || this.controls.pauseCloudSync) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 503,
        code: "CLOUD_UPLOADS_PAUSED_BY_ADMIN",
        message: "Cloud backup creation is temporarily paused by operations."
      };
    }
    if (account.subscriptionStatus === "downgraded_read_only" || !limits.cloudBackupEnabled) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 403,
        code: "PLAN_BACKUP_NOT_INCLUDED",
        message: "Cloud backups are available on Plus and Pro plans. Free users can always export JSON backups locally."
      };
    }
    const deletedCases = params.deletedCases ?? [];
    const snapshots = params.snapshots ?? [];
    const payload = {
      cases: params.casesOwned,
      deletedCases,
      snapshots
    };
    const integritySha256 = computeServerSha256(payload);
    const sizeBytes = Buffer.byteLength(JSON.stringify(payload), "utf8");
    const usedBytes = this.getCloudUsageBytes(params.userId, params.casesOwned);
    if (usedBytes + sizeBytes > limits.cloudStorageQuotaBytes) {
      this.metrics.quotaRejectionCount += 1;
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 413,
        code: "STORAGE_QUOTA_EXCEEDED",
        message: "Cloud backup would exceed your storage quota. Clean old backups or upgrade to Pro."
      };
    }
    const now = /* @__PURE__ */ new Date();
    const expiresAt = new Date(
      now.getTime() + Math.max(1, limits.backupRetentionDays) * 864e5
    ).toISOString();
    const entry = {
      backupId: `cbak_${crypto3.randomUUID().slice(0, 12)}`,
      ownerId: params.userId,
      integritySha256,
      caseCount: params.casesOwned.length,
      snapshotCount: snapshots.length,
      deletedCount: deletedCases.length,
      sizeBytes,
      cases: params.casesOwned.map((c) => JSON.parse(JSON.stringify(c))),
      deletedCases: deletedCases.map((d) => JSON.parse(JSON.stringify(d))),
      snapshots: snapshots.map((s) => JSON.parse(JSON.stringify(s))),
      expiresAt,
      createdAt: now.toISOString()
    };
    const list = this.cloudBackups.get(params.userId) ?? [];
    list.unshift(entry);
    this.cloudBackups.set(params.userId, list);
    this.metrics.backupSuccessCount += 1;
    this.metrics.lastBackupCreatedAt = entry.createdAt;
    return { ok: true, backup: entry };
  }
  listCloudBackups(userId) {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const list = (this.cloudBackups.get(userId) ?? []).filter((b) => b.expiresAt > nowIso);
    return list.map(({ cases: _c, deletedCases: _d, snapshots: _s, ...meta }) => meta);
  }
  findOwnedBackupRaw(userId, backupId) {
    const list = this.cloudBackups.get(userId) ?? [];
    return list.find((b) => b.backupId === backupId) ?? null;
  }
  restoreCloudBackup(userId, backupId) {
    const found = this.findOwnedBackupRaw(userId, backupId);
    if (!found) {
      return {
        ok: false,
        httpStatus: 404,
        code: "BACKUP_NOT_FOUND",
        message: "Cloud backup not found for this account."
      };
    }
    const verifiedHash = computeServerSha256({
      cases: found.cases,
      deletedCases: found.deletedCases,
      snapshots: found.snapshots
    });
    if (verifiedHash !== found.integritySha256) {
      this.metrics.backupFailureCount += 1;
      return {
        ok: false,
        httpStatus: 422,
        code: "BACKUP_INTEGRITY_FAILED",
        message: "Backup SHA-256 checksum verification failed; restore aborted safely."
      };
    }
    this.metrics.backupRestoreDrillCount += 1;
    return { ok: true, backup: found };
  }
  applyPaymentWebhook(input) {
    if (this.processedWebhookEventIds.has(input.eventId)) {
      return {
        deduplicated: true,
        entitlement: this.getAccountRecord(input.userId)
      };
    }
    this.processedWebhookEventIds.add(input.eventId);
    const existing = this.getAccountRecord(input.userId);
    const now = /* @__PURE__ */ new Date();
    if (input.eventType === "payment.captured" || input.eventType === "subscription.activated" || input.eventType === "subscription.upgraded" || input.eventType === "subscription.charged") {
      const nextPlan = input.targetPlan === "pro" || input.targetPlan === "plus" || input.targetPlan === "starter" ? input.targetPlan : existing.planTier === "free" ? "plus" : existing.planTier;
      const entitlement2 = this.setAccountPlan(input.userId, nextPlan, "active", null);
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: nextPlan,
        status: "active",
        eventType: input.eventType,
        amountInr: input.amountInr,
        provider: input.provider === "sandbox_mock" ? "sandbox_mock" : "razorpay"
      });
      return { deduplicated: false, entitlement: entitlement2 };
    }
    if (input.eventType === "subscription.payment_failed") {
      const graceEnds = new Date(now.getTime() + 7 * 864e5).toISOString();
      const entitlement2 = this.setAccountPlan(
        input.userId,
        existing.planTier,
        "past_due",
        graceEnds
      );
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: existing.planTier,
        status: "past_due",
        eventType: input.eventType,
        amountInr: input.amountInr
      });
      return { deduplicated: false, entitlement: entitlement2 };
    }
    if (input.eventType === "subscription.expired") {
      const entitlement2 = this.setAccountPlan(input.userId, "free", "expired", null);
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: "free",
        status: "expired",
        eventType: input.eventType
      });
      return { deduplicated: false, entitlement: entitlement2 };
    }
    if (input.eventType === "refund.processed") {
      const entitlement2 = this.setAccountPlan(
        input.userId,
        "free",
        "downgraded_read_only",
        null
      );
      this.billingStore?.recordWebhookTransactionEvent({
        userId: input.userId,
        planTier: "free",
        status: "downgraded_read_only",
        eventType: input.eventType,
        refundAmountInr: input.refundAmountInr
      });
      return { deduplicated: false, entitlement: entitlement2 };
    }
    const entitlement = this.setAccountPlan(
      input.userId,
      "free",
      "downgraded_read_only",
      null
    );
    this.billingStore?.recordWebhookTransactionEvent({
      userId: input.userId,
      planTier: "free",
      status: "downgraded_read_only",
      eventType: input.eventType
    });
    return {
      deduplicated: false,
      entitlement
    };
  }
  getAdminStorageOpsSummary(allCases) {
    const planDistribution = {
      free: 0,
      starter: 0,
      plus: 0,
      pro: 0,
      institution_future: 0
    };
    for (const acc of this.entitlements.values()) {
      planDistribution[acc.planTier] = (planDistribution[acc.planTier] ?? 0) + 1;
    }
    const totalCasesBytes = Buffer.byteLength(JSON.stringify(allCases), "utf8");
    let totalCloudBackups = 0;
    let totalBackupsBytes = 0;
    for (const list of this.cloudBackups.values()) {
      totalCloudBackups += list.length;
      totalBackupsBytes += list.reduce((s, b) => s + b.sizeBytes, 0);
    }
    const totalCloudStorageBytes = totalCasesBytes + totalBackupsBytes;
    const gbUsed = totalCloudStorageBytes / (1024 * 1024 * 1024);
    const currentMonthlyStorageUsdEstimate = Number((gbUsed * 0.25).toFixed(4));
    return {
      privacyBoundary: "AGGREGATED_NON_PHI_METADATA_ONLY",
      planDistribution,
      totalCloudCases: allCases.length,
      totalCloudBackups,
      totalCloudStorageBytes,
      totalBackupsBytes,
      syncMetrics: { ...this.metrics },
      controls: { ...this.controls },
      unitEconomicsEstimate: {
        disclaimer: "Estimated infrastructure cost model (labeled projection; not billed telemetry). Free users incur zero cloud DB storage cost.",
        currentMonthlyStorageUsdEstimate,
        benchmarksMonthlyUsd: [
          { activeUsers: 100, estimatedMonthlyInfraUsd: 25, assumedPaidSharePct: 15 },
          { activeUsers: 1e3, estimatedMonthlyInfraUsd: 55, assumedPaidSharePct: 15 },
          { activeUsers: 1e4, estimatedMonthlyInfraUsd: 240, assumedPaidSharePct: 15 }
        ]
      }
    };
  }
};

// apps/api/src/billing-store.ts
import crypto4 from "node:crypto";
function hashUser2(userId) {
  return `usr_${crypto4.createHash("sha256").update(userId).digest("hex").slice(0, 10)}`;
}
function cloneJson(v) {
  return JSON.parse(JSON.stringify(v));
}
var ServerBillingStore = class {
  constructor() {
    this.subscriptions = /* @__PURE__ */ new Map();
    this.orders = /* @__PURE__ */ new Map();
    this.transactions = [];
    this.invoices = [];
    this.billingAuditLogs = [];
    this.publishedCatalogue = createDefaultPricingCatalogueBundle();
    this.draftCatalogue = {
      ...cloneJson(this.publishedCatalogue),
      status: "draft"
    };
    this.coupons = cloneJson(DEFAULT_COUPONS);
  }
  getPublishedPlanDefinition(planId) {
    const found = this.publishedCatalogue.plans.find((p) => p.id === planId) ?? this.publishedCatalogue.plans.find((p) => p.id === "free") ?? this.publishedCatalogue.plans[0];
    return convertDynamicPlanToLegacyDefinition(found);
  }
  updateDraftCatalogue(nextDraft) {
    const validation = validatePricingCatalogueBundle(nextDraft);
    const updated = {
      ...cloneJson(nextDraft),
      status: "draft",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.draftCatalogue = updated;
    return {
      ok: true,
      draft: updated,
      warnings: [...validation.errors, ...validation.warnings]
    };
  }
  publishDraftCatalogue(actorHash, draftInput) {
    const candidate = draftInput ? cloneJson(draftInput) : cloneJson(this.draftCatalogue);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    candidate.plans = candidate.plans.map(
      (p) => p.visibility === "draft" ? { ...p, visibility: "published", updatedAt: now } : p
    );
    const validation = validatePricingCatalogueBundle(candidate);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }
    const nextVer = (this.publishedCatalogue.version ?? 1) + 1;
    const published = {
      ...candidate,
      publicationId: `pub_v${nextVer}_${crypto4.randomUUID().slice(0, 6)}`,
      version: nextVer,
      status: "published",
      publishedAt: now,
      updatedAt: now,
      updatedByHash: actorHash
    };
    this.publishedCatalogue = published;
    this.draftCatalogue = {
      ...cloneJson(published),
      status: "draft"
    };
    return { ok: true, published, warnings: validation.warnings };
  }
  getOrInitSubscription(userId, defaultPlanTier = "free") {
    const existing = this.subscriptions.get(userId);
    if (existing) return existing;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const rec = {
      subscriptionId: `sub_${crypto4.randomUUID().slice(0, 12)}`,
      userId,
      userIdHash: hashUser2(userId),
      planTier: defaultPlanTier,
      billingInterval: "monthly",
      status: "active",
      cloudConsentGranted: defaultPlanTier !== "free",
      cloudConsentGrantedAt: defaultPlanTier !== "free" ? now : null,
      startedAt: defaultPlanTier !== "free" ? now : null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      provider: defaultPlanTier === "free" ? "free" : "sandbox_mock",
      providerSubscriptionRef: null,
      promoOverrideCode: null,
      updatedAt: now
    };
    this.subscriptions.set(userId, rec);
    return rec;
  }
  syncSubscriptionFromEntitlement(params) {
    const cur = this.getOrInitSubscription(params.userId, params.planTier);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const updated = {
      ...cur,
      planTier: params.planTier,
      status: params.status,
      billingInterval: params.interval ?? cur.billingInterval,
      cloudConsentGranted: params.cloudConsentGranted !== void 0 ? params.cloudConsentGranted : cur.cloudConsentGranted || params.planTier !== "free",
      cloudConsentGrantedAt: cur.cloudConsentGrantedAt ?? (params.planTier !== "free" ? now : null),
      updatedAt: now
    };
    this.subscriptions.set(params.userId, updated);
    return updated;
  }
  validateCouponForPlan(params) {
    const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
    if (!plan) {
      return { valid: false, reason: "Plan not found.", discountInr: 0, quote: null };
    }
    const coupon = this.coupons.find(
      (c) => c.code.toUpperCase() === params.code.trim().toUpperCase()
    );
    const paidInterval = params.interval === "yearly" ? "yearly" : "monthly";
    const quote = computeCheckoutBreakdown({
      plan,
      interval: paidInterval,
      coupon
    });
    const baseAfterPromo = Math.max(0, quote.listPriceInr - quote.promoDiscountInr);
    const res = validateAndApplyCoupon({
      baseAmountInr: baseAfterPromo,
      coupon,
      planTier: plan.id,
      interval: paidInterval
    });
    return {
      valid: res.valid,
      reason: res.reason,
      discountInr: res.discountInr,
      quote
    };
  }
  createCheckoutOrder(params) {
    const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
    if (!plan || !plan.isEnabledInMvp || plan.visibility !== "published") {
      return {
        ok: false,
        httpStatus: 400,
        code: "PLAN_UNAVAILABLE",
        message: "Selected plan is not currently available for checkout."
      };
    }
    if (plan.id !== "free" && !params.cloudConsentGranted) {
      return {
        ok: false,
        httpStatus: 400,
        code: "CLOUD_CONSENT_REQUIRED",
        message: "Explicit Cloud Upload Consent is required before activating cloud storage."
      };
    }
    if (!params.hasLiveGatewayCredentials && !params.allowSandbox) {
      return {
        ok: false,
        httpStatus: 503,
        code: "PAYMENT_GATEWAY_NOT_CONFIGURED",
        message: "Razorpay merchant credentials are not configured in this environment. Live checkout is blocked cleanly."
      };
    }
    const coupon = params.couponCode ? this.coupons.find((c) => c.code.toUpperCase() === params.couponCode?.trim().toUpperCase()) : void 0;
    if (params.couponCode && !coupon) {
      return {
        ok: false,
        httpStatus: 400,
        code: "COUPON_INVALID",
        message: "Provided coupon code is not recognised."
      };
    }
    const paidInterval = params.interval === "yearly" ? "yearly" : "monthly";
    const baseQuote = computeCheckoutBreakdown({
      plan,
      interval: paidInterval,
      coupon
    });
    if (params.couponCode && !baseQuote.couponAppliedCode) {
      const check = this.validateCouponForPlan({
        code: params.couponCode,
        planTier: plan.id,
        interval: paidInterval
      });
      return {
        ok: false,
        httpStatus: 400,
        code: "COUPON_INVALID",
        message: check.reason ?? "Coupon is not eligible for the selected plan or interval."
      };
    }
    const maxPayablePaise = Math.max(0, Math.round(baseQuote.totalPayableInr * 100));
    const appliedWalletPaise = Math.min(
      maxPayablePaise,
      Math.max(0, Math.trunc(params.walletCreditAppliedPaise ?? 0))
    );
    const appliedWalletInr = Math.floor(appliedWalletPaise / 100);
    const quote = appliedWalletInr > 0 ? {
      ...baseQuote,
      totalPayableInr: Math.max(0, baseQuote.totalPayableInr - appliedWalletInr)
    } : baseQuote;
    const order = {
      orderId: `ord_${crypto4.randomUUID().slice(0, 12)}`,
      userId: params.userId,
      planTier: plan.id,
      billingInterval: params.interval,
      quote,
      walletCreditAppliedPaise: appliedWalletPaise,
      gatewayMode: params.hasLiveGatewayCredentials ? "razorpay_live" : "sandbox_mock",
      cloudConsentGranted: params.cloudConsentGranted,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      completedAt: null
    };
    this.orders.set(order.orderId, order);
    return { ok: true, order };
  }
  completeOrderAndIssueInvoice(params) {
    const order = this.orders.get(params.orderId);
    if (!order || order.userId !== params.userId) {
      return {
        ok: false,
        httpStatus: 404,
        code: "ORDER_NOT_FOUND",
        message: "Checkout order not found for this account."
      };
    }
    if (order.completedAt) {
      return {
        ok: false,
        httpStatus: 409,
        code: "ORDER_ALREADY_SETTLED",
        message: "This checkout order has already been completed."
      };
    }
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    order.completedAt = nowIso;
    if (order.quote.couponAppliedCode) {
      const coupon = this.coupons.find(
        (c) => c.code.toUpperCase() === order.quote.couponAppliedCode?.toUpperCase()
      );
      if (coupon) {
        coupon.redemptionCount += 1;
      }
    }
    const sub = this.getOrInitSubscription(order.userId, "free");
    const periodEnd = new Date(
      now.getTime() + (order.billingInterval === "yearly" ? 365 : 30) * 864e5
    ).toISOString();
    const nextSub = {
      ...sub,
      planTier: order.planTier,
      billingInterval: order.billingInterval,
      status: "active",
      cloudConsentGranted: order.cloudConsentGranted,
      cloudConsentGrantedAt: sub.cloudConsentGrantedAt ?? nowIso,
      startedAt: sub.startedAt ?? nowIso,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      provider: params.isSandbox ? "sandbox_mock" : "razorpay",
      updatedAt: nowIso
    };
    this.subscriptions.set(order.userId, nextSub);
    const tx = {
      transactionId: `tx_${crypto4.randomUUID().slice(0, 12)}`,
      ownerId: order.userId,
      subscriptionId: nextSub.subscriptionId,
      orderId: order.orderId,
      provider: params.isSandbox ? "razorpay_sandbox" : "razorpay_live",
      planTier: order.planTier,
      billingInterval: order.billingInterval,
      currency: "INR",
      baseAmountInr: order.quote.listPriceInr,
      discountInr: order.quote.totalDiscountInr,
      taxInr: order.quote.taxAmountInr,
      totalAmountInr: order.quote.totalPayableInr,
      refundedAmountInr: 0,
      couponCode: order.quote.couponAppliedCode,
      status: "captured",
      failureReason: null,
      createdAt: nowIso,
      settledAt: nowIso
    };
    this.transactions.unshift(tx);
    const invoice = {
      invoiceId: `inv_${crypto4.randomUUID().slice(0, 10)}`,
      invoiceNumber: `CQ-INV-${now.getFullYear()}-${String(this.invoices.length + 1).padStart(4, "0")}`,
      ownerId: order.userId,
      transactionId: tx.transactionId,
      planTier: order.planTier,
      planName: order.quote.planName,
      billingInterval: order.billingInterval,
      currency: "INR",
      subtotalInr: order.quote.listPriceInr,
      discountInr: order.quote.totalDiscountInr,
      taxInr: order.quote.taxAmountInr,
      totalInr: order.quote.totalPayableInr,
      taxMode: order.quote.taxDisplayMode,
      status: "paid",
      issuedAt: nowIso
    };
    this.invoices.unshift(invoice);
    return { ok: true, subscription: nextSub, transaction: tx, invoice };
  }
  recordWebhookTransactionEvent(params) {
    const sub = this.syncSubscriptionFromEntitlement({
      userId: params.userId,
      planTier: params.planTier,
      status: params.status
    });
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const mappedProvider = params.provider === "sandbox_mock" ? "razorpay_sandbox" : "razorpay_live";
    if (params.eventType === "payment.captured" || params.eventType === "subscription.charged") {
      const plan = this.publishedCatalogue.plans.find((p) => p.id === params.planTier);
      const amt = params.amountInr ?? plan?.pricing.monthlyPriceInr ?? 0;
      const tx = {
        transactionId: `tx_${crypto4.randomUUID().slice(0, 12)}`,
        ownerId: params.userId,
        subscriptionId: sub.subscriptionId,
        orderId: `ord_wh_${crypto4.randomUUID().slice(0, 8)}`,
        provider: mappedProvider,
        planTier: params.planTier,
        billingInterval: sub.billingInterval,
        currency: "INR",
        baseAmountInr: amt,
        discountInr: 0,
        taxInr: 0,
        totalAmountInr: amt,
        refundedAmountInr: 0,
        couponCode: null,
        status: "captured",
        failureReason: null,
        createdAt: nowIso,
        settledAt: nowIso
      };
      this.transactions.unshift(tx);
    } else if (params.eventType === "subscription.payment_failed") {
      const tx = {
        transactionId: `tx_${crypto4.randomUUID().slice(0, 12)}`,
        ownerId: params.userId,
        subscriptionId: sub.subscriptionId,
        orderId: `ord_fail_${crypto4.randomUUID().slice(0, 8)}`,
        provider: mappedProvider,
        planTier: params.planTier,
        billingInterval: sub.billingInterval,
        currency: "INR",
        baseAmountInr: params.amountInr ?? 0,
        discountInr: 0,
        taxInr: 0,
        totalAmountInr: 0,
        refundedAmountInr: 0,
        couponCode: null,
        status: "failed",
        failureReason: "Payment authorisation failed",
        createdAt: nowIso,
        settledAt: null
      };
      this.transactions.unshift(tx);
    } else if (params.eventType === "refund.processed") {
      const latestCaptured = this.transactions.find(
        (t) => t.ownerId === params.userId && t.status === "captured"
      );
      if (latestCaptured) {
        const refundAmt = params.refundAmountInr ?? latestCaptured.totalAmountInr;
        latestCaptured.status = "refunded";
        latestCaptured.refundedAmountInr = refundAmt;
        const matchingInvoice = this.invoices.find(
          (inv) => inv.transactionId === latestCaptured.transactionId
        );
        if (matchingInvoice) {
          matchingInvoice.status = "refunded";
        }
      }
    }
    return sub;
  }
  getInvoicesForUser(userId) {
    return this.invoices.filter((inv) => inv.ownerId === userId);
  }
  getTransactionsForUser(userId) {
    return this.transactions.filter((tx) => tx.ownerId === userId);
  }
  getAdminNonPhiSubscribers() {
    return Array.from(this.subscriptions.values()).map((sub) => {
      const userTx = this.transactions.filter((t) => t.ownerId === sub.userId);
      const totalPaidInr = userTx.filter((t) => t.status === "captured" || t.status === "refunded").reduce((s, t) => s + t.totalAmountInr, 0);
      const refundedInr = userTx.reduce((s, t) => s + t.refundedAmountInr, 0);
      return {
        userHash: sub.userIdHash,
        planTier: sub.planTier,
        billingInterval: sub.billingInterval,
        status: sub.status,
        promoOverrideCode: sub.promoOverrideCode,
        totalPaidInr,
        refundedInr,
        updatedAt: sub.updatedAt
      };
    });
  }
  getAdminBillingAnalytics() {
    const planDistribution = {
      free: 0,
      starter: 0,
      plus: 0,
      pro: 0,
      institution_future: 0
    };
    let activePaidCount = 0;
    let estimatedMrrInr = 0;
    let pastDueCount = 0;
    let cancelledCount = 0;
    for (const sub of this.subscriptions.values()) {
      planDistribution[sub.planTier] = (planDistribution[sub.planTier] ?? 0) + 1;
      if (sub.status === "past_due") pastDueCount += 1;
      if (sub.status === "cancelled" || sub.status === "downgraded_read_only") {
        cancelledCount += 1;
      }
      if (sub.planTier !== "free" && sub.status === "active") {
        activePaidCount += 1;
        const plan = this.publishedCatalogue.plans.find((p) => p.id === sub.planTier);
        if (plan) {
          estimatedMrrInr += sub.billingInterval === "yearly" ? Math.round(plan.pricing.yearlyPriceInr / 12) : plan.pricing.monthlyPriceInr;
        }
      }
    }
    const grossCollectedInr = this.transactions.filter((t) => t.status === "captured" || t.status === "refunded").reduce((sum, t) => sum + t.totalAmountInr, 0);
    const refundedInr = this.transactions.reduce((sum, t) => sum + t.refundedAmountInr, 0);
    const netCollectedInr = Math.max(0, grossCollectedInr - refundedInr);
    const failedPaymentCount = this.transactions.filter((t) => t.status === "failed").length;
    const totalSubscribers = this.subscriptions.size;
    const conversionRatePct = totalSubscribers > 0 ? Number((activePaidCount / totalSubscribers * 100).toFixed(1)) : 0;
    return {
      privacyBoundary: "NON_PHI_AGGREGATED_BILLING_ANALYTICS_ONLY",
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
      totalCouponRedemptions: this.coupons.reduce((s, c) => s + c.redemptionCount, 0)
    };
  }
};

// apps/api/src/ai-gateway/gateway.ts
import crypto6 from "node:crypto";

// apps/api/src/ai-gateway/crypto-vault.ts
import crypto5 from "node:crypto";
var EPHEMERAL_FALLBACK_KEY = crypto5.randomBytes(32);
function resolveVaultKey() {
  const configured = process.env.AI_CREDENTIAL_ENCRYPTION_KEY?.trim() ?? "";
  if (configured.length >= 16) {
    const derived = crypto5.createHash("sha256").update(configured, "utf8").digest();
    return { key: derived, mode: "aes_256_gcm_env", persistent: true };
  }
  return {
    key: EPHEMERAL_FALLBACK_KEY,
    mode: "aes_256_gcm_ephemeral_local",
    persistent: false
  };
}
function extractSafeKeyLast4(rawKey) {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 4) return "****";
  return `\u2022\u2022\u2022\u2022${trimmed.slice(-4)}`;
}
function encryptApiKeySecret(rawKey, ownerAad) {
  const cleaned = rawKey.trim();
  if (cleaned.length < 10 || cleaned.length > 512) {
    throw new Error("INVALID_KEY_LENGTH");
  }
  const { key, mode, persistent } = resolveVaultKey();
  const iv = crypto5.randomBytes(12);
  const cipher = crypto5.createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(ownerAad, "utf8"));
  const encrypted = Buffer.concat([cipher.update(cleaned, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertextB64: encrypted.toString("base64"),
    ivB64: iv.toString("base64"),
    authTagB64: authTag.toString("base64"),
    keyFingerprintLast4: extractSafeKeyLast4(cleaned),
    encryptionMode: mode,
    persistentAcrossRestarts: persistent
  };
}
function decryptApiKeySecret(envelope, ownerAad) {
  const { key } = resolveVaultKey();
  const iv = Buffer.from(envelope.ivB64, "base64");
  const authTag = Buffer.from(envelope.authTagB64, "base64");
  const ciphertext = Buffer.from(envelope.ciphertextB64, "base64");
  const decipher = crypto5.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(ownerAad, "utf8"));
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}
function redactSecretsFromText(input, knownSecrets = []) {
  let out = input || "";
  for (const s of knownSecrets) {
    if (s && s.length >= 6) {
      out = out.split(s).join("[REDACTED]");
    }
  }
  out = out.replace(/\b(AIza[0-9A-Za-z\-_]{12,}|sk-[0-9A-Za-z\-_]{12,}|sk-ant-[0-9A-Za-z\-_]{12,})\b/g, "[REDACTED]");
  out = out.replace(/Bearer\s+[0-9A-Za-z\-_.]{12,}/gi, "Bearer [REDACTED]");
  return out.slice(0, 240);
}

// apps/api/src/ai-gateway/url-guard.ts
var BLOCKED_HOSTNAMES = /* @__PURE__ */ new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
  "metadata.google.internal",
  "metadata",
  "169.254.169.254"
]);
function isPrivateIpv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}
function isPrivateIpv6(host) {
  const lower = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (!lower.includes(":")) return false;
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
  if (lower.startsWith("fe80:")) return true;
  if (lower.startsWith("::ffff:127.") || lower.startsWith("::ffff:10.") || lower.startsWith("::ffff:169.254.") || lower.startsWith("::ffff:192.168.")) {
    return true;
  }
  return false;
}
function validateExternalProviderBaseUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: "Base URL is required." };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "Base URL must be a valid absolute URL." };
  }
  if (parsed.protocol !== "https:") {
    return { valid: false, reason: "Only HTTPS provider endpoints are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: "Embedded URL credentials are not permitted." };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    return { valid: false, reason: "Local, internal, or metadata hosts are not allowed." };
  }
  if (isPrivateIpv4(host) || isPrivateIpv6(host)) {
    return { valid: false, reason: "Private or link-local IP addresses are not allowed." };
  }
  const normalized = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  return { valid: true, normalizedUrl: normalized };
}

// apps/api/src/ai-gateway/types.ts
function buildDefaultProviderConfigs(probeEnv) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    {
      providerId: "google_gemini_default",
      providerType: "google_gemini",
      displayName: "Google Gemini (AI Studio)",
      enabled: false,
      apiBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
      defaultModel: "gemini-2.5-flash",
      allowedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
      timeoutMs: 15e3,
      maxRetries: 1,
      priority: 1,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ["synthetic_study_preview", "onboarding_help_preview", "system_eval_synthetic"],
      serverEnvVarName: "GEMINI_API_KEY",
      serverKeyConfigured: probeEnv("GEMINI_API_KEY"),
      byokAllowed: true,
      officialDocsUrl: "https://ai.google.dev/gemini-api/docs",
      apiKeyPortalUrl: "https://aistudio.google.com/apikey",
      keyFormatHint: "Google AI Studio API key (starts with AIza...)",
      billingResponsibilityNotice: "Requests using your own key count against your Google AI Studio quota and billing tier, not CaseQuill.",
      lastTestedAt: null,
      lastTestStatus: "not_configured",
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now
    },
    {
      providerId: "openai_default",
      providerType: "openai",
      displayName: "OpenAI",
      enabled: false,
      apiBaseUrl: "https://api.openai.com/v1",
      defaultModel: "gpt-4o-mini",
      allowedModels: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"],
      timeoutMs: 15e3,
      maxRetries: 1,
      priority: 2,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ["synthetic_study_preview", "onboarding_help_preview"],
      serverEnvVarName: "OPENAI_API_KEY",
      serverKeyConfigured: probeEnv("OPENAI_API_KEY"),
      byokAllowed: true,
      officialDocsUrl: "https://platform.openai.com/docs/overview",
      apiKeyPortalUrl: "https://platform.openai.com/api-keys",
      keyFormatHint: "OpenAI API key (starts with sk-...)",
      billingResponsibilityNotice: "Requests using your own key are billed directly by OpenAI under your API account limits.",
      lastTestedAt: null,
      lastTestStatus: "not_configured",
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now
    },
    {
      providerId: "anthropic_default",
      providerType: "anthropic",
      displayName: "Anthropic Claude",
      enabled: false,
      apiBaseUrl: "https://api.anthropic.com/v1",
      defaultModel: "claude-3-5-sonnet-latest",
      allowedModels: ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"],
      timeoutMs: 15e3,
      maxRetries: 1,
      priority: 3,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ["synthetic_study_preview", "template_formatting_preview"],
      serverEnvVarName: "ANTHROPIC_API_KEY",
      serverKeyConfigured: probeEnv("ANTHROPIC_API_KEY"),
      byokAllowed: true,
      officialDocsUrl: "https://docs.anthropic.com/en/api/getting-started",
      apiKeyPortalUrl: "https://console.anthropic.com/settings/keys",
      keyFormatHint: "Anthropic API key (starts with sk-ant-...)",
      billingResponsibilityNotice: "Requests using your own key are billed directly by Anthropic according to your workspace quota.",
      lastTestedAt: null,
      lastTestStatus: "not_configured",
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now
    },
    {
      providerId: "openai_compatible_custom",
      providerType: "openai_compatible",
      displayName: "Custom OpenAI-Compatible Endpoint",
      enabled: false,
      apiBaseUrl: "https://api.groq.com/openai/v1",
      defaultModel: "llama-3.3-70b-versatile",
      allowedModels: ["llama-3.3-70b-versatile", "mixtral-8x7b-32768"],
      timeoutMs: 2e4,
      maxRetries: 0,
      priority: 4,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ["synthetic_study_preview"],
      serverEnvVarName: null,
      serverKeyConfigured: false,
      byokAllowed: true,
      officialDocsUrl: "https://platform.openai.com/docs/api-reference/chat",
      apiKeyPortalUrl: "https://console.groq.com/keys",
      keyFormatHint: "HTTPS base URL + bearer API key from your provider",
      billingResponsibilityNotice: "Only public HTTPS endpoints are permitted. Usage and data handling follow the custom provider you select.",
      lastTestedAt: null,
      lastTestStatus: "not_configured",
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now
    }
  ];
}
function getRecoveryHintForStatus(status) {
  switch (status) {
    case "invalid_api_key":
      return "Double-check that the key was copied completely without leading/trailing spaces and has not been revoked.";
    case "unsupported_model":
      return "Select one of the models currently enabled for your API account tier.";
    case "insufficient_permissions":
      return "Verify your API key has permission to invoke generative text endpoints in the provider console.";
    case "rate_limited":
      return "Wait a short moment and retry, or check your provider rate-limit settings.";
    case "quota_exceeded":
      return "Your provider account quota or billing balance is exhausted. Check your provider dashboard.";
    case "provider_unavailable":
      return "The upstream provider is temporarily unavailable. Try again shortly or pick another approved provider.";
    case "configuration_incomplete":
      return "Provide a valid HTTPS base URL, model identifier, and non-empty API key before testing.";
    case "network_error":
      return "Check network connectivity and confirm the endpoint URL is publicly reachable over HTTPS.";
    case "gate_locked":
      return "Clinical case AI remains locked OFF under Gate 0 safety rules until legal and evaluation sign-offs complete.";
    default:
      return null;
  }
}

// apps/api/src/ai-gateway/adapters.ts
function classifyHttpError(httpStatus, rawBody) {
  const lower = rawBody.toLowerCase();
  if (httpStatus === 401) return "invalid_api_key";
  if (httpStatus === 403) {
    if (lower.includes("api_key") || lower.includes("api key")) return "invalid_api_key";
    return "insufficient_permissions";
  }
  if (httpStatus === 404 || httpStatus === 400 && lower.includes("model")) {
    return "unsupported_model";
  }
  if (httpStatus === 429) {
    if (lower.includes("quota") || lower.includes("insufficient_quota") || lower.includes("billing")) {
      return "quota_exceeded";
    }
    return "rate_limited";
  }
  if (httpStatus >= 500 && httpStatus <= 599) return "provider_unavailable";
  if (httpStatus === 400 && (lower.includes("invalid") && lower.includes("key"))) {
    return "invalid_api_key";
  }
  return "provider_unavailable";
}
function humanMessageForStatus(status) {
  switch (status) {
    case "invalid_api_key":
      return "The API key was rejected by the provider.";
    case "unsupported_model":
      return "The selected model is not available on this endpoint or account.";
    case "insufficient_permissions":
      return "The API key lacks permission for this action or model.";
    case "rate_limited":
      return "Provider rate limit reached. Wait briefly and retry.";
    case "quota_exceeded":
      return "Provider account quota or credits have been exhausted.";
    case "provider_unavailable":
      return "The AI provider returned a temporary error or invalid response.";
    case "configuration_incomplete":
      return "Provider configuration is incomplete (check URL, model, and API key).";
    case "network_error":
      return "Network timeout or connectivity failure reaching the provider.";
    default:
      return "Could not connect to the selected AI provider.";
  }
}
async function timedFetch(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
function failResult(config, status, httpStatus, latencyMs, customMessage) {
  const retryable = status === "rate_limited" || status === "provider_unavailable" || status === "network_error";
  return {
    ok: false,
    providerId: config.providerId,
    providerType: config.providerType,
    model: config.model,
    status,
    errorCode: `AI_${status.toUpperCase()}`,
    message: customMessage ? redactSecretsFromText(customMessage, [config.apiKey]) : humanMessageForStatus(status),
    retryable,
    httpStatus,
    latencyMs
  };
}
function buildTestResultFromGateway(config, res) {
  const testedAt = (/* @__PURE__ */ new Date()).toISOString();
  if (res.ok) {
    return {
      ok: true,
      providerId: config.providerId,
      providerType: config.providerType,
      model: config.model,
      status: "connected",
      latencyMs: res.latencyMs,
      message: `Connected cleanly to ${config.model}.`,
      recoveryHint: null,
      testedAt,
      mode: "live_provider_probe"
    };
  }
  return {
    ok: false,
    providerId: config.providerId,
    providerType: config.providerType,
    model: config.model,
    status: res.status,
    latencyMs: res.latencyMs,
    message: res.message,
    recoveryHint: getRecoveryHintForStatus(res.status),
    testedAt,
    mode: "live_provider_probe"
  };
}
function validateConfigCommon(config) {
  if (!config.apiKey?.trim() || !config.model?.trim() || !config.apiBaseUrl?.trim()) {
    return failResult(config, "configuration_incomplete", 400, 0);
  }
  const urlCheck = validateExternalProviderBaseUrl(config.apiBaseUrl);
  if (!urlCheck.valid) {
    return failResult(
      config,
      "configuration_incomplete",
      400,
      0,
      urlCheck.reason ?? "Invalid provider HTTPS endpoint."
    );
  }
  return null;
}
var SYNTHETIC_PING_REQUEST = {
  systemPrompt: "Respond with the single word OK.",
  userPrompt: "Connection check (no patient or user data).",
  maxOutputTokens: 16,
  temperature: 0,
  scope: "system_eval_synthetic",
  containsClinicalPatientData: false
};
var googleGeminiAdapter = {
  providerType: "google_gemini",
  async testConnection(config, fetchImpl = globalThis.fetch) {
    const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
    return buildTestResultFromGateway(config, res);
  },
  async generateText(config, request, fetchImpl = globalThis.fetch) {
    const invalid = validateConfigCommon(config);
    if (invalid) return invalid;
    const base = config.apiBaseUrl.replace(/\/+$/, "");
    const url = `${base}/models/${encodeURIComponent(config.model)}:generateContent`;
    const started = Date.now();
    try {
      const response = await timedFetch(
        fetchImpl,
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": config.apiKey.trim()
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: request.systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: request.userPrompt }] }],
            generationConfig: {
              maxOutputTokens: request.maxOutputTokens ?? 512,
              temperature: request.temperature ?? 0.2
            }
          })
        },
        config.timeoutMs
      );
      const latencyMs = Date.now() - started;
      const rawText = await response.text();
      if (!response.ok) {
        const st = classifyHttpError(response.status, rawText);
        return failResult(config, st, response.status, latencyMs);
      }
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        return failResult(config, "provider_unavailable", 502, latencyMs, "Provider returned malformed JSON.");
      }
      const candidates = Array.isArray(data.candidates) ? data.candidates : [];
      const firstContent = candidates[0]?.content;
      const parts = Array.isArray(firstContent?.parts) ? firstContent.parts : [];
      const text = parts.map((p) => typeof p.text === "string" ? p.text : "").join("").trim();
      const usageMeta = data.usageMetadata;
      return {
        ok: true,
        providerId: config.providerId,
        providerType: "google_gemini",
        model: config.model,
        text,
        latencyMs,
        usage: {
          inputTokens: typeof usageMeta?.promptTokenCount === "number" ? usageMeta.promptTokenCount : null,
          outputTokens: typeof usageMeta?.candidatesTokenCount === "number" ? usageMeta.candidatesTokenCount : null,
          totalTokens: typeof usageMeta?.totalTokenCount === "number" ? usageMeta.totalTokenCount : null
        },
        usedFallback: false
      };
    } catch {
      return failResult(config, "network_error", 504, Date.now() - started);
    }
  }
};
function makeOpenAiStyleAdapter(providerType) {
  return {
    providerType,
    async testConnection(config, fetchImpl = globalThis.fetch) {
      const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
      return buildTestResultFromGateway(config, res);
    },
    async generateText(config, request, fetchImpl = globalThis.fetch) {
      const invalid = validateConfigCommon(config);
      if (invalid) return invalid;
      const base = config.apiBaseUrl.replace(/\/+$/, "");
      const url = `${base}/chat/completions`;
      const started = Date.now();
      try {
        const response = await timedFetch(
          fetchImpl,
          url,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${config.apiKey.trim()}`
            },
            body: JSON.stringify({
              model: config.model,
              max_tokens: request.maxOutputTokens ?? 512,
              temperature: request.temperature ?? 0.2,
              messages: [
                { role: "system", content: request.systemPrompt },
                { role: "user", content: request.userPrompt }
              ]
            })
          },
          config.timeoutMs
        );
        const latencyMs = Date.now() - started;
        const rawText = await response.text();
        if (!response.ok) {
          const st = classifyHttpError(response.status, rawText);
          return failResult(config, st, response.status, latencyMs);
        }
        let data;
        try {
          data = JSON.parse(rawText);
        } catch {
          return failResult(config, "provider_unavailable", 502, latencyMs, "Provider returned malformed JSON.");
        }
        const choices = Array.isArray(data.choices) ? data.choices : [];
        const msg = choices[0]?.message;
        const text = typeof msg?.content === "string" ? msg.content.trim() : "";
        const usage = data.usage;
        return {
          ok: true,
          providerId: config.providerId,
          providerType,
          model: config.model,
          text,
          latencyMs,
          usage: {
            inputTokens: typeof usage?.prompt_tokens === "number" ? usage.prompt_tokens : null,
            outputTokens: typeof usage?.completion_tokens === "number" ? usage.completion_tokens : null,
            totalTokens: typeof usage?.total_tokens === "number" ? usage.total_tokens : null
          },
          usedFallback: false
        };
      } catch {
        return failResult(config, "network_error", 504, Date.now() - started);
      }
    }
  };
}
var openaiAdapter = makeOpenAiStyleAdapter("openai");
var openaiCompatibleAdapter = makeOpenAiStyleAdapter("openai_compatible");
var anthropicAdapter = {
  providerType: "anthropic",
  async testConnection(config, fetchImpl = globalThis.fetch) {
    const res = await this.generateText(config, SYNTHETIC_PING_REQUEST, fetchImpl);
    return buildTestResultFromGateway(config, res);
  },
  async generateText(config, request, fetchImpl = globalThis.fetch) {
    const invalid = validateConfigCommon(config);
    if (invalid) return invalid;
    const base = config.apiBaseUrl.replace(/\/+$/, "");
    const url = `${base}/messages`;
    const started = Date.now();
    try {
      const response = await timedFetch(
        fetchImpl,
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": config.apiKey.trim(),
            "anthropic-version": "2023-06-01"
          },
          body: JSON.stringify({
            model: config.model,
            max_tokens: request.maxOutputTokens ?? 512,
            temperature: request.temperature ?? 0.2,
            system: request.systemPrompt,
            messages: [{ role: "user", content: request.userPrompt }]
          })
        },
        config.timeoutMs
      );
      const latencyMs = Date.now() - started;
      const rawText = await response.text();
      if (!response.ok) {
        const st = classifyHttpError(response.status, rawText);
        return failResult(config, st, response.status, latencyMs);
      }
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        return failResult(config, "provider_unavailable", 502, latencyMs, "Provider returned malformed JSON.");
      }
      const content = Array.isArray(data.content) ? data.content : [];
      const text = content.map((c) => typeof c.text === "string" ? c.text : "").join("").trim();
      const usage = data.usage;
      const inputTokens = typeof usage?.input_tokens === "number" ? usage.input_tokens : null;
      const outputTokens = typeof usage?.output_tokens === "number" ? usage.output_tokens : null;
      return {
        ok: true,
        providerId: config.providerId,
        providerType: "anthropic",
        model: config.model,
        text,
        latencyMs,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens: inputTokens !== null && outputTokens !== null ? inputTokens + outputTokens : null
        },
        usedFallback: false
      };
    } catch {
      return failResult(config, "network_error", 504, Date.now() - started);
    }
  }
};
var AI_PROVIDER_ADAPTERS = {
  google_gemini: googleGeminiAdapter,
  openai: openaiAdapter,
  anthropic: anthropicAdapter,
  openai_compatible: openaiCompatibleAdapter
};

// apps/api/src/ai-gateway/gateway.ts
function hashOwner(userId) {
  return crypto6.createHash("sha256").update(userId).digest("hex").slice(0, 12);
}
var AiProviderGateway = class {
  constructor(options) {
    this.providers = /* @__PURE__ */ new Map();
    this.byokConnections = /* @__PURE__ */ new Map();
    this.userPreferences = /* @__PURE__ */ new Map();
    this.usageLogs = [];
    this.feedbackEvents = [];
    this.promptRegistry = [
      {
        promptId: "synthetic_study_v1",
        version: "1.0.0",
        scope: "synthetic_study_preview",
        description: "Formats synthetic educational study notes (never real patient records).",
        syntheticOnly: true,
        active: true,
        systemTemplate: "You are a careful medical education formatting assistant. Never invent findings or diagnose. Label unknown information clearly."
      },
      {
        promptId: "onboarding_help_v1",
        version: "1.0.0",
        scope: "onboarding_help_preview",
        description: "Answers non-clinical questions about using CaseQuill templates and shortcuts.",
        syntheticOnly: true,
        active: true,
        systemTemplate: "Explain CaseQuill documentation workflows concisely using plain language. Do not give patient care advice."
      }
    ];
    this.probeEnv = options?.probeEnv ?? ((name) => Boolean(process.env[name]?.trim()));
    this.getServerKey = options?.getServerKey ?? ((name) => process.env[name]?.trim() ?? "");
    this.fetchImpl = options?.fetchImpl ?? globalThis.fetch;
    const envEnabled = options?.initialGatewayEnabled ?? process.env.CASEQUILL_AI_ENABLED === "true";
    this.controls = {
      gatewayEnabled: envEnabled,
      clinicalDataAiEnabled: false,
      // Hard-locked OFF under Gate 0
      syntheticPreviewEnabled: envEnabled,
      byokConnectionsAllowed: true,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    for (const p of buildDefaultProviderConfigs(this.probeEnv)) {
      this.providers.set(p.providerId, p);
    }
  }
  listProvidersPublic() {
    return Array.from(this.providers.values()).map((p) => ({
      ...p,
      serverKeyConfigured: p.serverEnvVarName ? this.probeEnv(p.serverEnvVarName) : false
    })).sort((a, b) => a.priority - b.priority);
  }
  getProviderPublic(providerId) {
    const found = this.providers.get(providerId);
    if (!found) return null;
    return {
      ...found,
      serverKeyConfigured: found.serverEnvVarName ? this.probeEnv(found.serverEnvVarName) : false
    };
  }
  updateProviderConfig(providerId, patch) {
    const current = this.providers.get(providerId);
    if (!current) {
      return { ok: false, code: "AI_PROVIDER_NOT_FOUND", message: "AI provider not found.", httpStatus: 404 };
    }
    if (patch.apiBaseUrl !== void 0) {
      const check = validateExternalProviderBaseUrl(patch.apiBaseUrl);
      if (!check.valid) {
        return {
          ok: false,
          code: "AI_INVALID_ENDPOINT",
          message: check.reason ?? "Invalid provider HTTPS endpoint.",
          httpStatus: 400
        };
      }
      current.apiBaseUrl = check.normalizedUrl;
    }
    if (patch.displayName !== void 0) current.displayName = patch.displayName.trim();
    if (patch.enabled !== void 0) current.enabled = patch.enabled;
    if (patch.allowedModels !== void 0 && patch.allowedModels.length > 0) {
      current.allowedModels = [...new Set(patch.allowedModels.map((m) => m.trim()).filter(Boolean))];
    }
    if (patch.defaultModel !== void 0) {
      current.defaultModel = patch.defaultModel.trim();
      if (!current.allowedModels.includes(current.defaultModel)) {
        current.allowedModels = [current.defaultModel, ...current.allowedModels];
      }
    }
    if (patch.timeoutMs !== void 0) current.timeoutMs = patch.timeoutMs;
    if (patch.maxRetries !== void 0) current.maxRetries = patch.maxRetries;
    if (patch.priority !== void 0) current.priority = patch.priority;
    if (patch.allowFallbackFrom !== void 0) current.allowFallbackFrom = patch.allowFallbackFrom;
    if (patch.allowedScopes !== void 0) current.allowedScopes = patch.allowedScopes;
    if (patch.byokAllowed !== void 0) current.byokAllowed = patch.byokAllowed;
    current.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return { ok: true, provider: this.getProviderPublic(providerId) };
  }
  upsertCustomProvider(input) {
    if (this.providers.has(input.providerId)) {
      return { ok: false, code: "AI_PROVIDER_EXISTS", message: "A provider with this ID already exists.", httpStatus: 409 };
    }
    const urlCheck = validateExternalProviderBaseUrl(input.apiBaseUrl);
    if (!urlCheck.valid) {
      return {
        ok: false,
        code: "AI_INVALID_ENDPOINT",
        message: urlCheck.reason ?? "Invalid HTTPS endpoint.",
        httpStatus: 400
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      providerId: input.providerId,
      providerType: "openai_compatible",
      displayName: input.displayName.trim(),
      enabled: false,
      apiBaseUrl: urlCheck.normalizedUrl,
      defaultModel: input.defaultModel.trim(),
      allowedModels: [.../* @__PURE__ */ new Set([input.defaultModel.trim(), ...input.allowedModels.map((m) => m.trim())])],
      timeoutMs: input.timeoutMs,
      maxRetries: 0,
      priority: input.priority,
      allowFallbackFrom: false,
      allowNonSensitiveSyntheticOnly: true,
      allowedScopes: ["synthetic_study_preview"],
      serverEnvVarName: null,
      serverKeyConfigured: false,
      byokAllowed: true,
      officialDocsUrl: "https://platform.openai.com/docs/api-reference/chat",
      apiKeyPortalUrl: urlCheck.normalizedUrl,
      keyFormatHint: "Bearer API key issued by your custom provider",
      billingResponsibilityNotice: "Custom endpoint usage is billed and governed solely by the provider you configure.",
      lastTestedAt: null,
      lastTestStatus: "not_configured",
      lastTestLatencyMs: null,
      lastTestErrorSummary: null,
      updatedAt: now
    };
    this.providers.set(record.providerId, record);
    return { ok: true, provider: record };
  }
  updateControls(patch) {
    if (patch.clinicalDataAiEnabled === true) {
      return {
        ok: false,
        code: "GATE_0_LOCKED",
        message: "Clinical case AI remains hard-locked OFF under Gate 0 legal, privacy, and clinical safety rules.",
        httpStatus: 403
      };
    }
    if (patch.gatewayEnabled !== void 0) this.controls.gatewayEnabled = patch.gatewayEnabled;
    if (patch.syntheticPreviewEnabled !== void 0) {
      this.controls.syntheticPreviewEnabled = patch.syntheticPreviewEnabled;
    }
    if (patch.byokConnectionsAllowed !== void 0) {
      this.controls.byokConnectionsAllowed = patch.byokConnectionsAllowed;
    }
    this.controls.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return { ok: true, controls: { ...this.controls } };
  }
  async testAdminProvider(providerId) {
    const provider = this.providers.get(providerId);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (!provider) {
      return {
        ok: false,
        providerId,
        providerType: "openai_compatible",
        model: "unknown",
        status: "configuration_incomplete",
        latencyMs: 0,
        message: "Provider configuration not found.",
        recoveryHint: "Reload providers and select a valid provider ID.",
        testedAt: now,
        mode: "blocked_configuration"
      };
    }
    const serverKey = provider.serverEnvVarName ? this.getServerKey(provider.serverEnvVarName) : "";
    if (!serverKey) {
      provider.lastTestedAt = now;
      provider.lastTestStatus = "not_configured";
      provider.lastTestLatencyMs = 0;
      provider.lastTestErrorSummary = provider.serverEnvVarName ? `Server secret ${provider.serverEnvVarName} is not configured in this environment.` : "No server-side key configured for this custom endpoint.";
      return {
        ok: false,
        providerId,
        providerType: provider.providerType,
        model: provider.defaultModel,
        status: "not_configured",
        latencyMs: 0,
        message: provider.lastTestErrorSummary,
        recoveryHint: "Add the provider key to the backend environment variables and restart the server.",
        testedAt: now,
        mode: "blocked_configuration"
      };
    }
    const adapter = AI_PROVIDER_ADAPTERS[provider.providerType];
    const result = await adapter.testConnection(
      {
        providerId: provider.providerId,
        providerType: provider.providerType,
        apiBaseUrl: provider.apiBaseUrl,
        model: provider.defaultModel,
        apiKey: serverKey,
        timeoutMs: provider.timeoutMs
      },
      this.fetchImpl
    );
    provider.lastTestedAt = result.testedAt;
    provider.lastTestStatus = result.status;
    provider.lastTestLatencyMs = result.latencyMs;
    provider.lastTestErrorSummary = result.ok ? null : redactSecretsFromText(result.message, [serverKey]);
    provider.updatedAt = result.testedAt;
    this.recordUsage({
      userIdHash: null,
      providerId: provider.providerId,
      providerType: provider.providerType,
      model: provider.defaultModel,
      scope: "system_eval_synthetic",
      outcome: "test_probe",
      status: result.status,
      latencyMs: result.latencyMs,
      inputTokens: null,
      outputTokens: null,
      byokUsed: false,
      fallbackUsed: false
    });
    return result;
  }
  // ---------------- User BYOK Connection Vault ----------------
  listUserByokPublic(ownerUserId) {
    const out = [];
    for (const rec of this.byokConnections.values()) {
      if (rec.ownerUserId === ownerUserId) {
        const { ownerUserId: _o, secretEnvelope: _s, ...pub } = rec;
        out.push(pub);
      }
    }
    return out;
  }
  saveUserByokConnection(input) {
    if (!this.controls.byokConnectionsAllowed) {
      return {
        ok: false,
        code: "BYOK_DISABLED_BY_ADMIN",
        message: "Personal API key connections are temporarily disabled by the administrator.",
        httpStatus: 403
      };
    }
    const provider = this.providers.get(input.providerId);
    if (!provider || !provider.byokAllowed) {
      return {
        ok: false,
        code: "AI_PROVIDER_NOT_AVAILABLE",
        message: "Selected AI provider does not support personal API keys.",
        httpStatus: 400
      };
    }
    let normalizedCustomUrl = null;
    if (provider.providerType === "openai_compatible") {
      const targetUrl = input.customBaseUrl?.trim() || provider.apiBaseUrl;
      const check = validateExternalProviderBaseUrl(targetUrl);
      if (!check.valid) {
        return {
          ok: false,
          code: "AI_INVALID_ENDPOINT",
          message: check.reason ?? "Custom endpoint must be a public HTTPS URL.",
          httpStatus: 400
        };
      }
      normalizedCustomUrl = check.normalizedUrl;
    } else if (input.customBaseUrl) {
      return {
        ok: false,
        code: "AI_CUSTOM_URL_NOT_ALLOWED",
        message: "Custom endpoints are only supported for OpenAI-compatible providers.",
        httpStatus: 400
      };
    }
    const trimmedModel = input.selectedModel.trim();
    if (!trimmedModel || trimmedModel.length > 120) {
      return {
        ok: false,
        code: "AI_INVALID_MODEL",
        message: "Select a valid model identifier.",
        httpStatus: 400
      };
    }
    let envelope;
    try {
      envelope = encryptApiKeySecret(input.apiKey, `${input.ownerUserId}:${provider.providerId}`);
    } catch {
      return {
        ok: false,
        code: "AI_INVALID_API_KEY_FORMAT",
        message: "API key must be between 10 and 512 characters.",
        httpStatus: 400
      };
    }
    let existingId = null;
    for (const [id, rec] of this.byokConnections.entries()) {
      if (rec.ownerUserId === input.ownerUserId && rec.providerId === input.providerId) {
        existingId = id;
        break;
      }
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const connectionId = existingId ?? `byok_${crypto6.randomUUID().slice(0, 12)}`;
    const prior = existingId ? this.byokConnections.get(existingId) : null;
    const record = {
      connectionId,
      ownerUserId: input.ownerUserId,
      providerId: provider.providerId,
      providerType: provider.providerType,
      displayName: provider.displayName,
      selectedModel: trimmedModel,
      customBaseUrl: normalizedCustomUrl,
      keyFingerprintLast4: envelope.keyFingerprintLast4,
      status: "not_configured",
      lastTestedAt: null,
      lastErrorSummary: null,
      encryptionMode: envelope.encryptionMode,
      persistentAcrossRestarts: envelope.persistentAcrossRestarts,
      secretEnvelope: envelope,
      createdAt: prior?.createdAt ?? now,
      updatedAt: now
    };
    this.byokConnections.set(connectionId, record);
    const { ownerUserId: _o, secretEnvelope: _s, ...pub } = record;
    return { ok: true, connection: pub };
  }
  async testUserByokConnection(ownerUserId, connectionId) {
    const rec = this.byokConnections.get(connectionId);
    if (!rec || rec.ownerUserId !== ownerUserId) {
      return { ok: false, code: "BYOK_NOT_FOUND", message: "Connected provider not found.", httpStatus: 404 };
    }
    const provider = this.providers.get(rec.providerId);
    if (!provider) {
      return { ok: false, code: "AI_PROVIDER_NOT_FOUND", message: "Provider no longer exists.", httpStatus: 404 };
    }
    let rawKey;
    try {
      rawKey = decryptApiKeySecret(rec.secretEnvelope, `${rec.ownerUserId}:${rec.providerId}`);
    } catch {
      return {
        ok: false,
        code: "BYOK_DECRYPT_FAILED",
        message: "Stored credential could not be unlocked. Re-enter and save your API key.",
        httpStatus: 500
      };
    }
    const adapter = AI_PROVIDER_ADAPTERS[rec.providerType];
    const baseUrl = rec.customBaseUrl ?? provider.apiBaseUrl;
    const test = await adapter.testConnection(
      {
        providerId: rec.providerId,
        providerType: rec.providerType,
        apiBaseUrl: baseUrl,
        model: rec.selectedModel,
        apiKey: rawKey,
        timeoutMs: provider.timeoutMs
      },
      this.fetchImpl
    );
    rec.status = test.status;
    rec.lastTestedAt = test.testedAt;
    rec.lastErrorSummary = test.ok ? null : redactSecretsFromText(test.message, [rawKey]);
    rec.updatedAt = test.testedAt;
    this.recordUsage({
      userIdHash: hashOwner(ownerUserId),
      providerId: rec.providerId,
      providerType: rec.providerType,
      model: rec.selectedModel,
      scope: "system_eval_synthetic",
      outcome: "test_probe",
      status: test.status,
      latencyMs: test.latencyMs,
      inputTokens: null,
      outputTokens: null,
      byokUsed: true,
      fallbackUsed: false
    });
    const { ownerUserId: _o, secretEnvelope: _s, ...pub } = rec;
    return { ok: true, connection: pub, test };
  }
  deleteUserByokConnection(ownerUserId, connectionId) {
    const rec = this.byokConnections.get(connectionId);
    if (!rec || rec.ownerUserId !== ownerUserId) return false;
    this.byokConnections.delete(connectionId);
    return true;
  }
  // ---------------- User AI Preferences & Feedback ----------------
  getUserPreferences(ownerUserId) {
    const existing = this.userPreferences.get(ownerUserId);
    if (existing) return existing;
    return {
      responseDetailLevel: "balanced",
      formattingStyle: "structured_soap",
      preferredTone: "academic_clinical",
      preferredProviderId: null,
      preferredModel: null,
      allowFallbackWithinApprovedProviders: false,
      preferByokWhenConnected: true,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  updateUserPreferences(ownerUserId, next) {
    const saved = {
      ...next,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.userPreferences.set(ownerUserId, saved);
    return saved;
  }
  resetUserPreferences(ownerUserId) {
    this.userPreferences.delete(ownerUserId);
    return this.getUserPreferences(ownerUserId);
  }
  recordFeedback(ownerUserId, event) {
    const stored = {
      feedbackId: `aifb_${crypto6.randomUUID().slice(0, 10)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      userIdHash: hashOwner(ownerUserId),
      ...event
    };
    this.feedbackEvents.unshift(stored);
    if (this.feedbackEvents.length > 500) this.feedbackEvents.length = 500;
    return stored;
  }
  // ---------------- Controlled Execution (Gate 0 Locked) ----------------
  /**
   * Executes ONLY non-clinical synthetic requests when explicitly enabled.
   * Rejects any request when gateway is OFF or when clinical scope is requested.
   */
  async runSyntheticRequest(input) {
    if (!this.controls.gatewayEnabled || !this.controls.syntheticPreviewEnabled) {
      this.recordUsage({
        userIdHash: hashOwner(input.userId),
        providerId: input.providerId ?? "none",
        providerType: "google_gemini",
        model: "blocked",
        scope: input.request.scope,
        outcome: "blocked_gate_0",
        status: "gate_locked",
        latencyMs: 0,
        inputTokens: null,
        outputTokens: null,
        byokUsed: false,
        fallbackUsed: false
      });
      return {
        ok: false,
        providerId: input.providerId ?? "none",
        providerType: "google_gemini",
        model: "blocked",
        status: "gate_locked",
        errorCode: "GATE_0_LOCKED",
        message: "AI generation is locked OFF in this environment under Gate 0 safety policy.",
        retryable: false,
        httpStatus: 403,
        latencyMs: 0
      };
    }
    const prefs = this.getUserPreferences(input.userId);
    const orderedCandidates = this.resolveApprovedCandidates({
      userId: input.userId,
      scope: input.request.scope,
      requestedProviderId: input.providerId ?? prefs.preferredProviderId ?? void 0,
      allowFallback: input.allowFallback ?? prefs.allowFallbackWithinApprovedProviders,
      preferByok: prefs.preferByokWhenConnected
    });
    if (orderedCandidates.length === 0) {
      return {
        ok: false,
        providerId: input.providerId ?? "none",
        providerType: "google_gemini",
        model: "none",
        status: "configuration_incomplete",
        errorCode: "AI_NO_ENABLED_PROVIDER",
        message: "No enabled AI provider with valid credentials is available for this scope.",
        retryable: false,
        httpStatus: 503,
        latencyMs: 0
      };
    }
    let lastFailure = null;
    for (let i = 0; i < orderedCandidates.length; i += 1) {
      const candidate = orderedCandidates[i];
      const adapter = AI_PROVIDER_ADAPTERS[candidate.providerType];
      const result = await adapter.generateText(
        {
          providerId: candidate.providerId,
          providerType: candidate.providerType,
          apiBaseUrl: candidate.apiBaseUrl,
          model: candidate.model,
          apiKey: candidate.apiKey,
          timeoutMs: candidate.timeoutMs
        },
        input.request,
        this.fetchImpl
      );
      this.recordUsage({
        userIdHash: hashOwner(input.userId),
        providerId: candidate.providerId,
        providerType: candidate.providerType,
        model: candidate.model,
        scope: input.request.scope,
        outcome: result.ok ? "success" : "error",
        status: result.ok ? "connected" : result.status,
        latencyMs: result.latencyMs,
        inputTokens: result.ok ? result.usage.inputTokens : null,
        outputTokens: result.ok ? result.usage.outputTokens : null,
        byokUsed: candidate.byokUsed,
        fallbackUsed: i > 0
      });
      if (result.ok) {
        return { ...result, usedFallback: i > 0 };
      }
      lastFailure = result;
      if (!result.retryable) break;
    }
    return lastFailure;
  }
  resolveApprovedCandidates(params) {
    const out = [];
    const allProviders = this.listProvidersPublic().filter(
      (p) => p.allowedScopes.includes(params.scope)
    );
    const ordered = params.requestedProviderId ? [
      ...allProviders.filter((p) => p.providerId === params.requestedProviderId),
      ...params.allowFallback ? allProviders.filter((p) => p.providerId !== params.requestedProviderId && p.allowFallbackFrom) : []
    ] : allProviders.filter((p, idx) => idx === 0 || params.allowFallback && p.allowFallbackFrom);
    for (const p of ordered) {
      if (params.preferByok && this.controls.byokConnectionsAllowed) {
        const byok = Array.from(this.byokConnections.values()).find(
          (b) => b.ownerUserId === params.userId && b.providerId === p.providerId
        );
        if (byok) {
          try {
            const apiKey = decryptApiKeySecret(byok.secretEnvelope, `${byok.ownerUserId}:${byok.providerId}`);
            out.push({
              providerId: p.providerId,
              providerType: p.providerType,
              apiBaseUrl: byok.customBaseUrl ?? p.apiBaseUrl,
              model: byok.selectedModel,
              apiKey,
              timeoutMs: p.timeoutMs,
              byokUsed: true
            });
            continue;
          } catch {
          }
        }
      }
      if (p.enabled && p.serverEnvVarName) {
        const serverKey = this.getServerKey(p.serverEnvVarName);
        if (serverKey) {
          out.push({
            providerId: p.providerId,
            providerType: p.providerType,
            apiBaseUrl: p.apiBaseUrl,
            model: p.defaultModel,
            apiKey: serverKey,
            timeoutMs: p.timeoutMs,
            byokUsed: false
          });
        }
      }
    }
    return out;
  }
  getAggregatedMetrics() {
    const total = this.usageLogs.length;
    const errors = this.usageLogs.filter((l) => l.outcome === "error").length;
    const blockedGate0 = this.usageLogs.filter((l) => l.outcome === "blocked_gate_0").length;
    const avgLatencyMs = total > 0 ? Math.round(this.usageLogs.reduce((acc, l) => acc + l.latencyMs, 0) / total) : 0;
    const byStatus = {};
    for (const l of this.usageLogs) {
      byStatus[l.status] = (byStatus[l.status] ?? 0) + 1;
    }
    return {
      totalRequests: total,
      errorCount: errors,
      blockedGate0Count: blockedGate0,
      avgLatencyMs,
      byStatus,
      totalByokConnections: this.byokConnections.size,
      totalFeedbackEvents: this.feedbackEvents.length
    };
  }
  recordUsage(entry) {
    this.usageLogs.unshift({
      logId: `ailog_${crypto6.randomUUID().slice(0, 10)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...entry
    });
    if (this.usageLogs.length > 500) this.usageLogs.length = 500;
  }
};

// apps/api/src/library-router.ts
import crypto7 from "node:crypto";
import express2 from "express";
import { z as z4 } from "zod";
var CreateBookBodySchema = z4.object({
  title: z4.string().trim().min(2).max(180),
  author: z4.string().trim().min(2).max(160),
  publisher: z4.string().trim().min(1).max(160).default("Authorized Upload"),
  edition: z4.string().trim().min(1).max(60),
  publicationYear: z4.number().int().min(1800).max(2100),
  isbn: z4.string().trim().min(2).max(60).default("N/A"),
  language: z4.string().trim().min(2).max(40).default("English"),
  specialty: z4.string().trim().min(2).max(80),
  departmentSlug: z4.string().trim().min(2).max(80),
  category: z4.string().trim().min(2).max(80).default("Clinical Reference"),
  description: z4.string().max(1200).default(""),
  tags: z4.array(z4.string().trim().min(1).max(40)).max(20).default([]),
  sourceInfo: z4.string().trim().min(2).max(300),
  licenseStatus: z4.enum([
    "open_cc_by_4",
    "public_domain",
    "institutional_permission",
    "casequill_authored_open",
    "restricted_internal"
  ]),
  permissionDetails: z4.string().trim().min(4).max(400),
  accessLevel: z4.enum(["public_open", "public_authenticated", "restricted_role", "admin_only"]).default("public_authenticated"),
  rawText: z4.string().max(2e5).optional(),
  pdfBase64: z4.string().max(1e6).optional()
}).strict();
var UpdatePageOcrBodySchema = z4.object({
  text: z4.string().trim().min(1).max(2e4),
  chapter: z4.string().trim().min(1).max(120).optional(),
  section: z4.string().trim().min(1).max(120).optional(),
  markVerified: z4.boolean().default(false)
}).strict();
var ReviewBookBodySchema = z4.object({
  decision: z4.enum(["approved", "rejected"]),
  notes: z4.string().trim().min(4).max(500)
}).strict();
var BookmarkBodySchema = z4.object({
  bookId: z4.string().trim().min(2).max(120),
  pageNumber: z4.number().int().min(1).max(5e3),
  label: z4.string().trim().max(120).default("")
}).strict();
var ProgressBodySchema = z4.object({
  bookId: z4.string().trim().min(2).max(120),
  lastPage: z4.number().int().min(1).max(5e3),
  totalPages: z4.number().int().min(1).max(5e3)
}).strict();
var AnnotationBodySchema = z4.object({
  bookId: z4.string().trim().min(2).max(120),
  pageNumber: z4.number().int().min(1).max(5e3),
  highlightText: z4.string().trim().min(1).max(600),
  note: z4.string().trim().max(1e3).default(""),
  color: z4.enum(["teal", "amber", "rose"]).default("teal")
}).strict();
var RagAskBodySchema = z4.object({
  query: z4.string().trim().min(2).max(1500),
  scope: z4.enum(["book", "selected_books", "specialty", "library"]).default("library"),
  targetBookIds: z4.array(z4.string().trim().min(1).max(120)).max(20).optional(),
  specialty: z4.string().trim().max(80).optional(),
  mode: z4.enum(["mode_a_learning", "mode_b_synthetic_case", "mode_c_cds_locked"]).default("mode_a_learning"),
  topK: z4.number().int().min(1).max(10).default(5)
}).strict();
var InMemoryLibraryStore = class {
  constructor() {
    this.books = /* @__PURE__ */ new Map();
    this.pages = /* @__PURE__ */ new Map();
    this.chunks = /* @__PURE__ */ new Map();
    this.jobs = /* @__PURE__ */ new Map();
    this.bookmarks = [];
    this.progress = /* @__PURE__ */ new Map();
    // `${ownerId}::${bookId}`
    this.annotations = [];
    this.auditLogs = [];
    for (const bundle of SEEDED_OPEN_MEDICAL_LIBRARY) {
      this.books.set(bundle.book.id, { ...bundle.book });
      this.pages.set(
        bundle.book.id,
        bundle.pages.map((p) => ({ ...p }))
      );
      this.chunks.set(bundle.book.id, chunkBookPages(bundle.book, bundle.pages));
    }
  }
  getAllChunks() {
    const out = [];
    for (const list of this.chunks.values()) out.push(...list);
    return out;
  }
  reindexBook(bookId) {
    const book = this.books.get(bookId);
    const pages = this.pages.get(bookId) ?? [];
    if (!book) return 0;
    const nextChunks = chunkBookPages(book, pages);
    this.chunks.set(bookId, nextChunks);
    return nextChunks.length;
  }
  deleteBookCascade(bookId) {
    if (!this.books.has(bookId)) return false;
    this.books.delete(bookId);
    this.pages.delete(bookId);
    this.chunks.delete(bookId);
    for (const [jobId, job] of this.jobs.entries()) {
      if (job.bookId === bookId) this.jobs.delete(jobId);
    }
    return true;
  }
};
function extractBearer(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith("bearer ")) return null;
  const tok = auth.slice(7).trim();
  return tok.length > 0 ? tok : null;
}
function setNoStore(res) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
}
function createLibraryRouters(options) {
  const libraryStore = new InMemoryLibraryStore();
  const libraryRouter = express2.Router();
  const ragRouter = express2.Router();
  const adminLibraryRouter = express2.Router();
  const resolveOptionalUser = async (req) => {
    const tok = extractBearer(req);
    if (!tok) return null;
    try {
      return await options.verifyToken(tok);
    } catch {
      return null;
    }
  };
  const requireUser = async (req, res) => {
    const user = await resolveOptionalUser(req);
    if (!user) {
      res.status(401).json({
        error: { code: "AUTH_REQUIRED", message: "Sign in required to access private reading data." }
      });
      return null;
    }
    return user;
  };
  const requireAdmin = async (req, res, allowedRoles, requireMfa = false) => {
    setNoStore(res);
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Frame-Options", "DENY");
    const tok = extractBearer(req);
    if (!tok || !options.verifyAdminToken) {
      res.status(401).json({
        error: { code: "ADMIN_AUTH_REQUIRED", message: "Privileged administrator authentication required." }
      });
      return null;
    }
    const admin = await options.verifyAdminToken(tok);
    if (!admin) {
      res.status(403).json({
        error: { code: "ADMIN_FORBIDDEN", message: "Insufficient privileges for library administration." }
      });
      return null;
    }
    if (!allowedRoles.includes(admin.adminRole)) {
      res.status(403).json({
        error: { code: "ADMIN_FORBIDDEN", message: `Role '${admin.adminRole}' is not permitted for this action.` }
      });
      return null;
    }
    if (requireMfa && !admin.mfaVerified) {
      res.status(403).json({
        error: { code: "ADMIN_MFA_REQUIRED", message: "Verified MFA session is required for library mutations." }
      });
      return null;
    }
    return admin;
  };
  libraryRouter.get("/books", async (req, res) => {
    const user = await resolveOptionalUser(req);
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const specialty = String(req.query.specialty ?? "").trim().toLowerCase();
    const allowedLevels = new Set(
      user ? ["public_open", "public_authenticated"] : ["public_open"]
    );
    const books = Array.from(libraryStore.books.values()).filter((b) => {
      if (b.status !== "published") return false;
      if (!allowedLevels.has(b.accessLevel)) return false;
      if (specialty && b.specialty.toLowerCase() !== specialty && b.departmentSlug.toLowerCase() !== specialty) {
        return false;
      }
      if (q) {
        const hay = `${b.title} ${b.author} ${b.specialty} ${b.category} ${b.description} ${b.tags.join(" ")}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
    res.json({ books, total: books.length });
  });
  libraryRouter.get("/books/:bookId", async (req, res) => {
    const user = await resolveOptionalUser(req);
    const book = libraryStore.books.get(req.params.bookId);
    if (!book || book.status !== "published") {
      res.status(404).json({ error: { code: "BOOK_NOT_FOUND", message: "Book not found or not published." } });
      return;
    }
    if (book.accessLevel !== "public_open" && !user) {
      res.status(401).json({ error: { code: "AUTH_REQUIRED", message: "Sign in required to read this book." } });
      return;
    }
    if (book.accessLevel === "admin_only" || book.accessLevel === "restricted_role") {
      res.status(403).json({ error: { code: "BOOK_ACCESS_DENIED", message: "You do not have access to this restricted book." } });
      return;
    }
    const pages = libraryStore.pages.get(book.id) ?? [];
    res.json({ book, pages });
  });
  libraryRouter.get("/bookmarks", async (req, res) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const bookId = String(req.query.bookId ?? "").trim();
    const items = libraryStore.bookmarks.filter(
      (b) => b.ownerId === user.userId && (!bookId || b.bookId === bookId)
    );
    res.json({ bookmarks: items });
  });
  libraryRouter.post("/bookmarks", async (req, res) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = BookmarkBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_BOOKMARK", message: "Invalid bookmark payload." } });
      return;
    }
    const bookmark = {
      id: `bm_${crypto7.randomUUID().slice(0, 12)}`,
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      pageNumber: parsed.data.pageNumber,
      label: parsed.data.label || `Page ${parsed.data.pageNumber}`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    libraryStore.bookmarks.unshift(bookmark);
    res.status(201).json({ bookmark });
  });
  libraryRouter.put("/progress", async (req, res) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = ProgressBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_PROGRESS", message: "Invalid reading progress payload." } });
      return;
    }
    const clampedPage = Math.min(parsed.data.lastPage, parsed.data.totalPages);
    const record = {
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      lastPage: clampedPage,
      totalPages: parsed.data.totalPages,
      percentComplete: Math.round(clampedPage / parsed.data.totalPages * 100),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    libraryStore.progress.set(`${user.userId}::${parsed.data.bookId}`, record);
    res.json({ progress: record });
  });
  libraryRouter.get("/annotations", async (req, res) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const bookId = String(req.query.bookId ?? "").trim();
    const items = libraryStore.annotations.filter(
      (a) => a.ownerId === user.userId && (!bookId || a.bookId === bookId)
    );
    res.json({ annotations: items });
  });
  libraryRouter.post("/annotations", async (req, res) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = AnnotationBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_ANNOTATION", message: "Invalid annotation payload." } });
      return;
    }
    const annotation = {
      id: `ann_${crypto7.randomUUID().slice(0, 12)}`,
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      pageNumber: parsed.data.pageNumber,
      highlightText: parsed.data.highlightText,
      note: parsed.data.note,
      color: parsed.data.color,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    libraryStore.annotations.unshift(annotation);
    res.status(201).json({ annotation });
  });
  ragRouter.get("/gates", (_req, res) => {
    res.json({
      gates: {
        mode_a_learning: { enabled: true, label: "Medical Learning Assistant" },
        mode_b_synthetic_case: { enabled: true, label: "Synthetic Case Analysis" },
        mode_c_cds_locked: {
          enabled: false,
          label: "Real-Patient Clinician Decision Support",
          reason: "Disabled pending regulatory, legal, security, and independent clinical validation."
        }
      }
    });
  });
  ragRouter.post("/ask", async (req, res) => {
    setNoStore(res);
    const parsed = RagAskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: "RAG_VALIDATION_FAILED", message: "Please enter a clear medical question." }
      });
      return;
    }
    const mode = parsed.data.mode;
    if (mode === "mode_c_cds_locked") {
      res.status(403).json({
        error: {
          code: "MODE_C_LOCKED",
          message: "Real-patient clinician decision support (Mode C) is permanently disabled pending regulatory and clinical approvals."
        },
        answer: buildGroundedRagAnswer({ query: parsed.data.query, mode, results: [] })
      });
      return;
    }
    const user = await resolveOptionalUser(req);
    const allowedAccessLevels = user ? ["public_open", "public_authenticated"] : ["public_open"];
    const results = retrieveBookChunks({
      query: parsed.data.query,
      chunks: libraryStore.getAllChunks(),
      scope: parsed.data.scope,
      targetBookIds: parsed.data.targetBookIds,
      activeSpecialty: parsed.data.specialty,
      allowedAccessLevels,
      allowUnpublishedForAdmin: false,
      topK: parsed.data.topK
    });
    const answer = buildGroundedRagAnswer({
      query: parsed.data.query,
      mode,
      results,
      providerUsed: "deterministic_extractive"
    });
    res.json({ answer });
  });
  adminLibraryRouter.get("/books", async (req, res) => {
    const admin = await requireAdmin(req, res, [
      "owner",
      "platform_admin",
      "operations_admin",
      "clinical_reviewer",
      "support_readonly",
      "security_admin"
    ]);
    if (!admin) return;
    res.json({
      books: Array.from(libraryStore.books.values()),
      jobs: Array.from(libraryStore.jobs.values()),
      auditLogs: libraryStore.auditLogs.slice(0, 50)
    });
  });
  adminLibraryRouter.post("/books", async (req, res) => {
    const admin = await requireAdmin(req, res, ["owner", "platform_admin", "operations_admin"], true);
    if (!admin) return;
    const parsed = CreateBookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: "INVALID_BOOK_METADATA", message: "Complete all required book & licence fields." }
      });
      return;
    }
    const data = parsed.data;
    const bookId = `book_${crypto7.randomUUID().slice(0, 10)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    let pages = [];
    let sha256 = "";
    let securityFlags = [];
    if (data.pdfBase64) {
      const bytes = Uint8Array.from(Buffer.from(data.pdfBase64, "base64"));
      const inspected = validateAndInspectPdfBytes(bytes);
      securityFlags = inspected.securityFlags;
      if (!inspected.valid) {
        res.status(400).json({
          error: {
            code: "UNSAFE_OR_INVALID_PDF",
            message: inspected.reason ?? "Uploaded PDF failed safety validation.",
            securityFlags
          }
        });
        return;
      }
      sha256 = crypto7.createHash("sha256").update(bytes).digest("hex");
      pages = inspected.extractedPages.map((ep) => ({
        id: `${bookId}_v1_p${ep.pageNumber}`,
        bookId,
        version: 1,
        pageNumber: ep.pageNumber,
        chapter: "Uploaded PDF Content",
        section: `Page ${ep.pageNumber}`,
        text: sanitizeUntrustedDocumentText(ep.text).sanitized,
        extractionMethod: "native_pdf_text",
        extractionQuality: ep.extractionQuality,
        ocrRequired: ep.ocrRequired,
        ocrConfidence: ep.ocrConfidence,
        ocrVerified: false,
        needsAdminReview: ep.ocrRequired
      }));
    } else if (data.rawText?.trim()) {
      sha256 = crypto7.createHash("sha256").update(data.rawText).digest("hex");
      pages = parseTextDocumentToPages(bookId, 1, data.rawText, "markdown");
    } else {
      res.status(400).json({
        error: { code: "MISSING_CONTENT", message: "Provide either an authorized PDF or text/Markdown content." }
      });
      return;
    }
    const duplicate = Array.from(libraryStore.books.values()).find((b) => b.sha256 === sha256);
    if (duplicate) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_BOOK",
          message: `This file matches existing book "${duplicate.title}" (${duplicate.id}).`
        }
      });
      return;
    }
    const job = createIngestionJob(bookId, pages, 3);
    const status = job.ocrQueuedPages.length > 0 ? "processing" : "ocr_review_pending";
    const book = {
      id: bookId,
      title: data.title,
      author: data.author,
      publisher: data.publisher,
      edition: data.edition,
      publicationYear: data.publicationYear,
      isbn: data.isbn,
      language: data.language,
      specialty: data.specialty,
      departmentSlug: data.departmentSlug,
      category: data.category,
      description: data.description,
      tags: data.tags,
      sourceInfo: data.sourceInfo,
      licenseStatus: data.licenseStatus,
      permissionDetails: data.permissionDetails,
      accessLevel: data.accessLevel,
      status,
      version: 1,
      pageCount: pages.length,
      sha256,
      uploadedBy: admin.userId,
      hasOriginalPdfBlob: Boolean(data.pdfBase64),
      createdAt: now,
      updatedAt: now
    };
    libraryStore.books.set(bookId, book);
    libraryStore.pages.set(bookId, pages);
    libraryStore.jobs.set(job.jobId, job);
    libraryStore.reindexBook(bookId);
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto7.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: "library.book_uploaded",
      bookId,
      notes: `Uploaded "${book.title}" (${pages.length} page(s), ${job.ocrQueuedPages.length} queued for OCR).`,
      createdAt: now
    });
    res.status(201).json({ book, job, securityFlags });
  });
  adminLibraryRouter.post("/books/:bookId/process-ocr", async (req, res) => {
    const admin = await requireAdmin(req, res, ["owner", "platform_admin", "operations_admin"], true);
    if (!admin) return;
    const book = libraryStore.books.get(req.params.bookId);
    if (!book) {
      res.status(404).json({ error: { code: "BOOK_NOT_FOUND", message: "Book not found." } });
      return;
    }
    const job = Array.from(libraryStore.jobs.values()).find((j) => j.bookId === book.id);
    const pages = libraryStore.pages.get(book.id) ?? [];
    if (!job) {
      res.status(404).json({ error: { code: "JOB_NOT_FOUND", message: "No ingestion job for this book." } });
      return;
    }
    const next = await processNextIngestionBatch(job, pages);
    libraryStore.jobs.set(next.job.jobId, next.job);
    libraryStore.pages.set(book.id, next.pages);
    book.status = next.job.status === "completed" ? "ocr_review_pending" : "processing";
    book.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    libraryStore.reindexBook(book.id);
    res.json({ book, job: next.job, pages: next.pages });
  });
  adminLibraryRouter.patch("/books/:bookId/pages/:pageNumber", async (req, res) => {
    const admin = await requireAdmin(req, res, ["owner", "platform_admin", "operations_admin", "clinical_reviewer"], true);
    if (!admin) return;
    const parsed = UpdatePageOcrBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_PAGE_EDIT", message: "Invalid page update payload." } });
      return;
    }
    const pages = libraryStore.pages.get(req.params.bookId);
    const pageNum = Number(req.params.pageNumber);
    const page = pages?.find((p) => p.pageNumber === pageNum);
    if (!page) {
      res.status(404).json({ error: { code: "PAGE_NOT_FOUND", message: "Book page not found." } });
      return;
    }
    const { sanitized } = sanitizeUntrustedDocumentText(parsed.data.text);
    page.text = sanitized;
    if (parsed.data.chapter) page.chapter = parsed.data.chapter;
    if (parsed.data.section) page.section = parsed.data.section;
    page.ocrVerified = parsed.data.markVerified;
    page.needsAdminReview = !parsed.data.markVerified;
    if (parsed.data.markVerified) page.ocrConfidence = Math.max(page.ocrConfidence, 95);
    const chunkCount = libraryStore.reindexBook(req.params.bookId);
    res.json({ page, chunkCount });
  });
  adminLibraryRouter.post("/books/:bookId/review", async (req, res) => {
    const admin = await requireAdmin(req, res, ["clinical_reviewer", "owner"], true);
    if (!admin) return;
    const book = libraryStore.books.get(req.params.bookId);
    if (!book) {
      res.status(404).json({ error: { code: "BOOK_NOT_FOUND", message: "Book not found." } });
      return;
    }
    if (book.uploadedBy === admin.userId) {
      res.status(403).json({
        error: {
          code: "SEPARATION_OF_DUTIES",
          message: "An uploader cannot approve their own uploaded book. Independent review is required."
        }
      });
      return;
    }
    const parsed = ReviewBookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_REVIEW", message: "Review decision and notes required." } });
      return;
    }
    book.status = parsed.data.decision === "approved" ? "published" : "rejected";
    book.reviewedBy = admin.userId;
    book.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    book.updatedAt = book.reviewedAt;
    libraryStore.reindexBook(book.id);
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto7.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: `library.book_${parsed.data.decision}`,
      bookId: book.id,
      notes: parsed.data.notes,
      createdAt: book.reviewedAt
    });
    res.json({ book });
  });
  adminLibraryRouter.delete("/books/:bookId", async (req, res) => {
    const admin = await requireAdmin(req, res, ["owner", "platform_admin"], true);
    if (!admin) return;
    const deleted = libraryStore.deleteBookCascade(req.params.bookId);
    if (!deleted) {
      res.status(404).json({ error: { code: "BOOK_NOT_FOUND", message: "Book not found." } });
      return;
    }
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto7.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: "library.book_deleted",
      bookId: req.params.bookId,
      notes: "Removed book, pages, chunks, and ingestion jobs.",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ deleted: true, bookId: req.params.bookId });
  });
  return { libraryStore, libraryRouter, ragRouter, adminLibraryRouter };
}

// apps/api/src/router.ts
var CreateCaseBodySchema = z5.object({
  caseType: CaseTypeSchema,
  templateId: z5.string().trim().min(2).max(120).optional(),
  title: z5.string().max(200).optional(),
  caseRef: z5.string().regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/).optional(),
  facts: z5.record(z5.string(), CaseFactSchema).optional()
}).strict();
var PatchCaseBodySchema = z5.object({
  expectedVersion: z5.number().int().min(1),
  title: z5.string().max(200).optional(),
  status: CaseStatusSchema.optional(),
  acknowledgedMissingInfo: z5.boolean().optional(),
  openedCaseSheet: z5.boolean().optional()
}).strict();
var PatchProfileBodySchema = z5.object({
  displayName: z5.string().min(1).max(120).optional(),
  academicRole: UserRoleSchema.optional()
}).strict();
var PutFactBodySchema = z5.object({
  expectedVersion: z5.number().int().min(1).optional(),
  factState: FactStateSchema,
  value: FactValueSchema,
  detailNote: z5.string().max(500).optional(),
  unit: z5.string().max(32).optional()
}).strict();
var ComposeBodySchema = z5.object({
  outputType: z5.enum(["case_sheet", "isbar", "viva_cue_card"]).default("case_sheet")
}).strict();
var SyncOperationItemSchema = z5.object({
  idempotencyKey: z5.string().min(8).max(128),
  caseId: z5.string().min(1).max(64),
  baseVersion: z5.number().int().min(0),
  operation: z5.enum([
    "create_case",
    "update_title",
    "upsert_fact",
    "upsert_case_snapshot",
    "archive_case",
    "restore_case"
  ]),
  payload: z5.object({
    caseType: CaseTypeSchema.optional(),
    templateId: z5.string().trim().min(2).max(120).optional(),
    caseRef: z5.string().regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/).optional(),
    title: z5.string().max(200).optional(),
    status: CaseStatusSchema.optional(),
    fieldId: z5.string().min(1).max(100).optional(),
    factState: FactStateSchema.optional(),
    value: FactValueSchema.optional(),
    detailNote: z5.string().max(500).optional(),
    unit: z5.string().max(32).optional(),
    facts: z5.record(z5.string(), CaseFactSchema).optional()
  }).strict()
}).strict();
var SyncBatchBodySchema = z5.object({
  operations: z5.array(SyncOperationItemSchema).min(1).max(50)
}).strict();
var DeleteAccountBodySchema = z5.object({
  confirmPhrase: z5.literal("DELETE MY ACCOUNT")
}).strict();
var RegisterDeviceBodySchema = z5.object({
  deviceId: z5.string().min(4).max(80),
  deviceName: z5.string().min(1).max(120),
  platform: z5.string().min(1).max(60),
  browser: z5.string().min(1).max(60)
}).strict();
var CreateCloudBackupBodySchema = z5.object({
  snapshots: z5.array(CaseVersionSnapshotSchema).max(500).optional(),
  deletedCases: z5.array(LocalDeletedCaseSchema).max(200).optional()
}).strict();
var PaymentWebhookBodySchema = z5.object({
  eventId: z5.string().min(6).max(120),
  provider: z5.string().min(2).max(40),
  eventType: z5.enum([
    "payment.captured",
    "subscription.activated",
    "subscription.upgraded",
    "subscription.charged",
    "subscription.payment_failed",
    "subscription.cancelled",
    "subscription.expired",
    "subscription.downgraded",
    "refund.processed"
  ]),
  userId: z5.string().min(3).max(80),
  targetPlan: z5.enum(["free", "starter", "plus", "pro"]).optional(),
  amountInr: z5.number().int().min(0).optional(),
  taxInrPaise: z5.number().int().min(0).optional(),
  daysSincePayment: z5.number().int().min(0).max(365).optional(),
  refundAmountInr: z5.number().int().min(0).optional()
}).strict();
var CouponValidateBodySchema = z5.object({
  code: z5.string().trim().min(2).max(32),
  planTier: PlanTierSchema,
  interval: BillingIntervalSchema
}).strict();
var CheckoutOrderBodySchema = z5.object({
  planTier: PlanTierSchema,
  interval: BillingIntervalSchema,
  couponCode: z5.string().trim().max(32).optional(),
  useWalletCredit: z5.boolean().optional(),
  cloudConsentGranted: z5.boolean()
}).strict();
var CheckoutSandboxConfirmBodySchema = z5.object({
  orderId: z5.string().min(6).max(80),
  simulateDaysElapsed: z5.number().int().min(0).max(60).optional()
}).strict();
var GrowthClickBodySchema = z5.object({
  code: z5.string().trim().min(3).max(32),
  campaignSlug: z5.string().trim().max(64).optional().nullable()
}).strict();
var ClaimReferralBodySchema = z5.object({
  code: z5.string().trim().min(3).max(32),
  campaignSlug: z5.string().trim().max(64).optional().nullable(),
  emailVerified: z5.boolean().optional(),
  onboardingActivated: z5.boolean().optional()
}).strict();
var AffiliateApplyBodySchema = z5.object({
  displayName: z5.string().trim().min(2).max(100),
  channelName: z5.string().trim().min(2).max(120),
  channelType: z5.enum([
    "youtube",
    "instagram",
    "telegram_discord",
    "medical_blog",
    "newsletter",
    "student_org",
    "education_partner"
  ]),
  channelUrl: z5.string().trim().max(240),
  tier: z5.enum(["campus_ambassador", "standard_affiliate", "approved_creator_partner", "institutional_partner"]).optional(),
  requestedCouponCode: z5.string().trim().max(16).optional(),
  disclosureAccepted: z5.boolean()
}).strict();
var AmbassadorApplyBodySchema = z5.object({
  applicantName: z5.string().trim().min(2).max(100),
  medicalCollege: z5.string().trim().min(3).max(160),
  cityState: z5.string().trim().min(2).max(100),
  academicCohort: z5.enum(["mbbs_year_1_2", "mbbs_year_3_final", "intern_crri", "pg_student", "club_lead"]),
  complianceConfirmed: z5.boolean()
}).strict();
var GrowthDisputeBodySchema = z5.object({
  category: z5.enum(["missing_referral", "pending_wallet_credit", "commission_query", "ambassador_certificate"]),
  summary: z5.string().trim().min(10).max(500)
}).strict();
var SubscriptionCancelBodySchema = z5.object({
  mode: z5.enum(["at_period_end", "immediate_downgrade"]).default("at_period_end")
}).strict();
var SubscriptionChangePlanBodySchema = z5.object({
  targetPlan: z5.enum(["free", "starter", "plus", "pro"]),
  interval: BillingIntervalSchema.default("monthly")
}).strict();
function hashUserId(userId) {
  return crypto8.createHash("sha256").update(userId).digest("hex").slice(0, 12);
}
function resolveTemplateForType(caseType, templateId) {
  if (templateId) {
    const exact = ALL_TEMPLATES.find((t) => t.templateId === templateId);
    if (exact) return exact;
  }
  if (caseType === "quick") return MEDICINE_QUICK_NOTE_V1;
  if (caseType === "short") return MEDICINE_SHORT_CASE_V1;
  return MEDICINE_LONG_CASE_V1;
}
var InMemoryCaseContractStore = class {
  constructor() {
    this.cases = /* @__PURE__ */ new Map();
    this.profiles = /* @__PURE__ */ new Map();
    this.revisions = [];
    this.auditEvents = [];
    this.idempotencyCache = /* @__PURE__ */ new Map();
    this.deletionRequests = /* @__PURE__ */ new Map();
  }
  listCasesByOwner(ownerId, includeArchived = false) {
    return Array.from(this.cases.values()).filter(
      (c) => c.ownerId === ownerId && !c.deletedAt && (includeArchived || c.status !== "archived")
    );
  }
  getOwnedCase(ownerId, caseId) {
    const found = this.cases.get(caseId);
    if (!found || found.ownerId !== ownerId || found.deletedAt) {
      return null;
    }
    return found;
  }
  getOrCreateProfile(principal) {
    const existing = this.profiles.get(principal.userId);
    if (existing) return existing;
    const created = {
      userId: principal.userId,
      displayName: principal.displayName ?? "Clinician",
      academicRole: principal.role,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.profiles.set(principal.userId, created);
    return created;
  }
  recordAudit(ownerId, action, resourceType, resourceId) {
    this.auditEvents.push({
      id: `aud_${crypto8.randomUUID().slice(0, 10)}`,
      ownerId,
      action,
      resourceType,
      resourceId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
};
function createCaseQuillApiApp(options) {
  const store = new InMemoryCaseContractStore();
  const billingStore = new ServerBillingStore();
  const entitlementStore = new AccountEntitlementStore(
    options.defaultPlanTier ?? "free",
    billingStore
  );
  const growthStore = new ServerGrowthStore(billingStore, entitlementStore);
  const aiGateway = new AiProviderGateway({
    probeEnv: options.probeIntegrationEnv,
    fetchImpl: options.aiFetchImpl,
    initialGatewayEnabled: options.aiGatewayEnabled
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
    getCasesForMetrics: () => Array.from(store.cases.values()).filter((c) => !c.deletedAt)
  });
  const allowedOrigins = new Set(
    options.allowedOrigins ?? ["http://localhost:3000", "https://app-staging.casequill.in"]
  );
  const rateLimitMax = options.rateLimitMax ?? 60;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 6e4;
  const environment = options.environment ?? "local";
  const releaseVersion = options.releaseVersion ?? "0.1.0-local";
  const isMaintenance = options.maintenanceMode ?? (() => false);
  const rateBuckets = /* @__PURE__ */ new Map();
  const app2 = express3();
  app2.disable("x-powered-by");
  app2.use(
    express3.json({
      limit: "256kb",
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString("utf8");
      }
    })
  );
  app2.get("/healthz", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      status: "ok",
      service: "casequill-api",
      environment,
      releaseVersion,
      aiGate: "GATE_0_DISABLED",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app2.get("/readyz", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (isMaintenance()) {
      res.status(503).json({
        status: "maintenance",
        ready: false,
        environment,
        releaseVersion
      });
      return;
    }
    const dbReady = options.checkDatabaseReady ? await options.checkDatabaseReady() : true;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? "ready" : "degraded",
      ready: dbReady,
      database: dbReady ? "connected" : "unavailable",
      environment,
      releaseVersion,
      aiGate: "GATE_0_DISABLED"
    });
  });
  const router = express3.Router();
  router.use((req, res, next) => {
    const requestId = `req_${crypto8.randomUUID().slice(0, 12)}`;
    res.locals.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store, private");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    res.on("finish", () => {
      if (options.onLog) {
        const principal = res.locals.principal;
        options.onLog({
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          userIdHash: principal ? hashUserId(principal.userId) : null,
          errorCode: res.locals.errorCode
        });
      }
    });
    next();
  });
  router.get("/status", (_req, res) => {
    const supabaseConfigured2 = Boolean(options.supabaseConfigured);
    const aiConfigured = Boolean(options.aiConfigured);
    res.json({
      status: isMaintenance() ? "maintenance" : "operational",
      environment,
      releaseVersion,
      operationMode: supabaseConfigured2 ? "supabase_connected" : "local_first",
      readiness: {
        localFirst: true,
        supabaseConfigured: supabaseConfigured2,
        aiConfigured,
        modeCLocked: true
      },
      aiPolicy: {
        enabled: false,
        gate: "GATE_0_DISABLED"
      }
    });
  });
  router.get("/departments", (_req, res) => {
    res.json({
      departments: DEPARTMENTS_CATALOGUE.map((d) => ({
        id: d.slug,
        slug: d.slug,
        name: d.name,
        shortLabel: d.shortLabel,
        status: d.status,
        reviewStatus: ALL_TEMPLATES.find((t) => t.departmentSlug === d.slug)?.reviewStatus ?? "draft_review_pending",
        templateCount: ALL_TEMPLATES.filter((t) => t.departmentSlug === d.slug).length
      }))
    });
  });
  router.get("/templates", (_req, res) => {
    res.json({
      templates: ALL_TEMPLATES.map((t) => ({
        templateId: t.templateId,
        version: t.version,
        name: t.name,
        caseType: t.caseType,
        reviewStatus: t.reviewStatus,
        reviewNotice: t.reviewNotice,
        sectionCount: t.sections.length,
        fieldCount: t.fields.length
      }))
    });
  });
  const ALLOWED_TELEMETRY_EVENTS = /* @__PURE__ */ new Set([
    "page_view",
    "surface_switch",
    "public_cta_clicked",
    "utm_landing_captured",
    "onboarding_started",
    "onboarding_completed",
    "onboarding_skipped",
    "sample_case_explored",
    "case_created_type",
    "workspace_tab_viewed",
    "export_action_completed",
    "pwa_install_prompt_shown",
    "pwa_install_accepted",
    "pwa_install_dismissed",
    "pwa_standalone_launched",
    "ios_install_guide_opened",
    "offline_mode_entered",
    "web_vital_measured",
    "compatibility_fallback_active",
    "client_error_scrubbed",
    "consent_updated"
  ]);
  const TELEMETRY_FORBIDDEN_KEY_RX = /^(notes?|facts?|case_?id|case_?ref|patient.*|name|email|phone|mobile|uhid|mrn|aadhaar|token|jwt|auth.*|password|secret|diagnosis|complaint.*|text|body|content|lat|lng|latitude|longitude|ip.*|user_?id)$/i;
  const TELEMETRY_PII_VALUE_RX = /(\bCQ-[A-Z0-9]{2,8}-[A-Z0-9]\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(?:\+91[\s-]?)?[6-9]\d{9}\b|\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b|\b(?:UHID|MRN|IPD|OPD)[\s:#-]*[A-Z0-9-]{4,}\b)/i;
  const TelemetryIngestSchema = z5.object({
    event: z5.string().min(2).max(60),
    surface: z5.enum(["site", "docs", "clinical", "states"]),
    consentGranted: z5.literal(true),
    browserName: z5.string().min(1).max(40).default("Unknown"),
    osName: z5.string().min(1).max(40).default("Unknown"),
    deviceCategory: z5.enum(["mobile", "tablet", "desktop"]).default("desktop"),
    resolutionBucket: z5.string().max(40).optional(),
    props: z5.record(z5.string(), z5.union([z5.string().max(120), z5.number().finite(), z5.boolean()])).optional()
  }).strict();
  const telemetryRingBuffer = [];
  router.post("/telemetry", (req, res) => {
    const parsed = TelemetryIngestSchema.safeParse(req.body);
    if (!parsed.success || !ALLOWED_TELEMETRY_EVENTS.has(parsed.data.event)) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Telemetry payload rejected: only allowlisted non-PII events with explicit consent are accepted.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const props = parsed.data.props ?? {};
    for (const [k, v] of Object.entries(props)) {
      if (TELEMETRY_FORBIDDEN_KEY_RX.test(k) || typeof v === "string" && TELEMETRY_PII_VALUE_RX.test(v)) {
        res.locals.errorCode = "CASE_VALIDATION_FAILED";
        res.status(400).json({
          error: {
            code: "CASE_VALIDATION_FAILED",
            message: "Telemetry payload rejected by HealthTech PII/clinical leakage filter.",
            requestId: res.locals.requestId
          }
        });
        return;
      }
    }
    telemetryRingBuffer.unshift({
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      event: parsed.data.event,
      surface: parsed.data.surface,
      browserName: parsed.data.browserName,
      osName: parsed.data.osName,
      deviceCategory: parsed.data.deviceCategory,
      props
    });
    if (telemetryRingBuffer.length > 500) {
      telemetryRingBuffer.length = 500;
    }
    res.status(202).json({
      accepted: true,
      storedEventsInWindow: telemetryRingBuffer.length
    });
  });
  router.get("/pricing", (_req, res) => {
    const probe = options.probeIntegrationEnv ?? ((name) => Boolean(process.env[name]?.trim()));
    const hasLiveRazorpay = probe("RAZORPAY_KEY_ID") && probe("RAZORPAY_KEY_SECRET");
    res.json({
      catalogue: billingStore.publishedCatalogue,
      gatewayStatus: hasLiveRazorpay ? "razorpay_live" : "sandbox_mock_awaiting_credentials",
      currency: "INR",
      activePromoCount: billingStore.coupons.filter((c) => c.active).length
    });
  });
  router.post("/billing/coupons/validate", (req, res) => {
    const parsed = CouponValidateBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Coupon code, plan tier, and billing interval are required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const result = billingStore.validateCouponForPlan(parsed.data);
    res.status(result.valid ? 200 : 400).json(result);
  });
  router.get("/growth/public-config", (_req, res) => {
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
        milestones: growthStore.config.milestones.filter((m) => m.active)
      },
      activeCampaigns: growthStore.campaigns.filter((c) => c.status === "active")
    });
  });
  router.post("/growth/click", (req, res) => {
    const parsed = GrowthClickBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid referral code required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const outcome = growthStore.recordClick(parsed.data);
    res.status(outcome.recorded ? 202 : 404).json(outcome);
  });
  const handlePaymentWebhook = (req, res) => {
    const secret = options.paymentWebhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.PAYMENT_WEBHOOK_SECRET ?? "";
    if (!secret) {
      res.locals.errorCode = "WEBHOOK_SECRET_NOT_CONFIGURED";
      res.status(503).json({
        error: {
          code: "WEBHOOK_SECRET_NOT_CONFIGURED",
          message: "Payment webhook processor is not configured in this environment.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const signature = req.headers["x-casequill-webhook-signature"] ?? req.headers["x-razorpay-signature"];
    const sigStr = typeof signature === "string" ? signature : void 0;
    const rawBody = req.rawBody ?? JSON.stringify(req.body ?? {});
    if (!verifyPaymentWebhookSignature(rawBody, sigStr, secret)) {
      res.locals.errorCode = "WEBHOOK_SIGNATURE_INVALID";
      res.status(401).json({
        error: {
          code: "WEBHOOK_SIGNATURE_INVALID",
          message: "Invalid or missing webhook HMAC signature.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const parsed = PaymentWebhookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Malformed payment webhook payload.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const outcome = entitlementStore.applyPaymentWebhook(parsed.data);
    let growthResult = null;
    if (!outcome.deduplicated) {
      if (parsed.data.eventType === "payment.captured" || parsed.data.eventType === "subscription.activated" || parsed.data.eventType === "subscription.upgraded" || parsed.data.eventType === "subscription.charged") {
        const sub = billingStore.getOrInitSubscription(parsed.data.userId, outcome.entitlement.planTier);
        const grossPaise = (parsed.data.amountInr ?? 149) * 100;
        const taxPaise = parsed.data.taxInrPaise ?? Math.floor(grossPaise * 18 / 118);
        growthResult = growthStore.onPaymentCaptured({
          userId: parsed.data.userId,
          transactionId: parsed.data.eventId,
          planTier: outcome.entitlement.planTier,
          billingInterval: sub.billingInterval,
          grossCollectedInrPaise: grossPaise,
          taxInrPaise: taxPaise,
          daysSincePayment: parsed.data.daysSincePayment ?? 0
        });
      } else if (parsed.data.eventType === "refund.processed") {
        growthResult = growthStore.onPaymentRefunded({
          userId: parsed.data.userId,
          reason: `Webhook ${parsed.data.eventId}`
        });
      }
    }
    store.recordAudit(
      parsed.data.userId,
      `billing.${parsed.data.eventType}`,
      "entitlement",
      parsed.data.eventId
    );
    res.status(200).json({
      processed: true,
      deduplicated: outcome.deduplicated,
      entitlement: outcome.entitlement,
      growthImpact: growthResult
    });
  };
  router.post("/billing/webhooks/payment", handlePaymentWebhook);
  router.post("/billing/webhooks/razorpay", handlePaymentWebhook);
  router.use((req, res, next) => {
    if (isMaintenance() && req.method !== "GET" && req.method !== "HEAD") {
      res.locals.errorCode = "INTERNAL_ERROR";
      res.status(503).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Service is temporarily in maintenance mode. Local drafts remain safe on your device.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    next();
  });
  const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.locals.errorCode = "AUTH_REQUIRED";
      res.status(401).json({
        error: {
          code: "AUTH_REQUIRED",
          message: "Valid Bearer authentication is required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    let principal = null;
    try {
      principal = await options.verifyToken(token);
    } catch {
      principal = null;
    }
    if (!principal) {
      res.locals.errorCode = "AUTH_INVALID";
      res.status(401).json({
        error: {
          code: "AUTH_INVALID",
          message: "Authentication token is invalid or expired.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    res.locals.principal = principal;
    const now = Date.now();
    const bucketKey = `user:${principal.userId}`;
    const existing = (rateBuckets.get(bucketKey) ?? []).filter(
      (ts) => now - ts < rateLimitWindowMs
    );
    if (existing.length >= rateLimitMax) {
      res.setHeader("Retry-After", String(Math.ceil(rateLimitWindowMs / 1e3)));
      res.locals.errorCode = "RATE_LIMITED";
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please wait before retrying.",
          requestId: res.locals.requestId
        }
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
  router.get("/me", (_req, res) => {
    const principal = res.locals.principal;
    const profile = store.getOrCreateProfile(principal);
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      user: {
        id: profile.userId,
        role: profile.academicRole,
        displayName: profile.displayName
      },
      plan: {
        tier: ent.account.planTier,
        subscriptionStatus: ent.account.subscriptionStatus,
        cloudSyncEnabled: ent.limits.cloudSyncEnabled,
        cloudBackupEnabled: ent.limits.cloudBackupEnabled
      },
      aiPolicy: {
        enabled: false,
        gate: "GATE_0_DISABLED"
      }
    });
  });
  router.get("/entitlements", (_req, res) => {
    const principal = res.locals.principal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const usedBytes = entitlementStore.getCloudUsageBytes(principal.userId, ownedCases);
    const activeDeviceCount = entitlementStore.listDevices(principal.userId).filter((d) => !d.revokedAt).length;
    res.json({
      account: ent.account,
      limits: ent.limits,
      readAndExportAllowed: ent.readAndExportAllowed,
      usage: {
        cloudBytesUsed: usedBytes,
        cloudQuotaBytes: ent.limits.cloudStorageQuotaBytes,
        cloudCaseCount: ownedCases.length,
        activeCaseCount: ownedCases.filter((c) => c.status !== "archived").length,
        maxActiveCases: ent.limits.maxActiveCases,
        activeDeviceCount,
        maxActiveDevices: ent.limits.maxActiveDevices
      },
      controls: {
        pauseCloudSync: entitlementStore.controls.pauseCloudSync,
        pauseCloudUploads: entitlementStore.controls.pauseCloudUploads,
        pauseReason: entitlementStore.controls.pauseReason
      },
      catalog: [...ACTIVE_MVP_PLANS, PLAN_CATALOG.institution_future]
    });
  });
  router.get("/billing/me", (_req, res) => {
    const principal = res.locals.principal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    const sub = billingStore.syncSubscriptionFromEntitlement({
      userId: principal.userId,
      planTier: ent.account.planTier,
      status: ent.account.subscriptionStatus
    });
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const usedBytes = entitlementStore.getCloudUsageBytes(principal.userId, ownedCases);
    const activeDevices = entitlementStore.listDevices(principal.userId).filter((d) => !d.revokedAt).length;
    res.json({
      subscription: sub,
      limits: ent.limits,
      usage: {
        activeCaseCount: ownedCases.filter((c) => c.status !== "archived").length,
        maxActiveCases: ent.limits.maxActiveCases,
        cloudBytesUsed: usedBytes,
        cloudQuotaBytes: ent.limits.cloudStorageQuotaBytes,
        activeDeviceCount: activeDevices,
        maxActiveDevices: ent.limits.maxActiveDevices
      },
      invoices: billingStore.getInvoicesForUser(principal.userId),
      transactions: billingStore.getTransactionsForUser(principal.userId)
    });
  });
  router.post("/billing/checkout/order", (req, res) => {
    const principal = res.locals.principal;
    const parsed = CheckoutOrderBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid checkout order payload.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const probe = options.probeIntegrationEnv ?? ((name) => Boolean(process.env[name]?.trim()));
    const hasLiveGatewayCredentials = probe("RAZORPAY_KEY_ID") && probe("RAZORPAY_KEY_SECRET");
    const allowSandbox = environment !== "production" && process.env.ENABLE_BILLING_SANDBOX_CHECKOUT !== "false";
    const walletSummary = parsed.data.useWalletCredit ? growthStore.getWalletSummary(principal.userId) : null;
    const orderResult = billingStore.createCheckoutOrder({
      userId: principal.userId,
      planTier: parsed.data.planTier,
      interval: parsed.data.interval,
      couponCode: parsed.data.couponCode,
      walletCreditAppliedPaise: walletSummary?.availableBalanceInrPaise ?? 0,
      cloudConsentGranted: parsed.data.cloudConsentGranted,
      hasLiveGatewayCredentials,
      allowSandbox
    });
    if (!orderResult.ok) {
      res.locals.errorCode = orderResult.code;
      res.status(orderResult.httpStatus).json({
        error: {
          code: orderResult.code,
          message: orderResult.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    res.status(201).json({ order: orderResult.order });
  });
  router.post("/billing/checkout/sandbox-confirm", (req, res) => {
    const principal = res.locals.principal;
    if (environment === "production" || process.env.ENABLE_BILLING_SANDBOX_CHECKOUT === "false") {
      res.locals.errorCode = "SANDBOX_CHECKOUT_DISABLED";
      res.status(403).json({
        error: {
          code: "SANDBOX_CHECKOUT_DISABLED",
          message: "Sandbox payment confirmation is disabled in this environment.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const parsed = CheckoutSandboxConfirmBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid orderId is required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const order = billingStore.orders.get(parsed.data.orderId);
    if (order && order.gatewayMode === "razorpay_live") {
      res.locals.errorCode = "SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER";
      res.status(403).json({
        error: {
          code: "SANDBOX_NOT_ALLOWED_FOR_LIVE_ORDER",
          message: "Live Razorpay orders must settle via verified Razorpay webhook signatures.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const result = billingStore.completeOrderAndIssueInvoice({
      orderId: parsed.data.orderId,
      userId: principal.userId,
      isSandbox: true
    });
    if (!result.ok) {
      res.locals.errorCode = result.code;
      res.status(result.httpStatus).json({
        error: {
          code: result.code,
          message: result.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    let walletDebitPaise = 0;
    if (order && order.walletCreditAppliedPaise > 0) {
      const debited = growthStore.debitWalletForOrder({
        userId: principal.userId,
        orderId: order.orderId,
        requestedAmountInrPaise: order.walletCreditAppliedPaise
      });
      walletDebitPaise = debited.appliedWalletInrPaise;
    }
    entitlementStore.setAccountPlan(
      principal.userId,
      result.subscription.planTier,
      result.subscription.status,
      null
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
      daysSincePayment: parsed.data.simulateDaysElapsed ?? 0
    });
    store.recordAudit(
      principal.userId,
      "billing.sandbox_checkout_confirmed",
      "subscription",
      result.subscription.subscriptionId
    );
    res.json({ ...result, growthImpact });
  });
  router.get("/growth/dashboard", (_req, res) => {
    const principal = res.locals.principal;
    growthStore.markUserVerifiedAndActivated(principal.userId, true, true);
    res.json(growthStore.getUserReferralDashboard(principal.userId));
  });
  router.post("/growth/claim-referral", (req, res) => {
    const principal = res.locals.principal;
    const parsed = ClaimReferralBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid referral code required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const serverEmailVerified = principal.emailVerified ?? environment !== "production";
    const outcome = growthStore.claimReferralAttribution({
      referredUserId: principal.userId,
      code: parsed.data.code,
      campaignSlug: parsed.data.campaignSlug,
      emailVerified: serverEmailVerified,
      onboardingActivated: environment !== "production"
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: {
          code: outcome.code,
          message: outcome.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    res.status(201).json(outcome);
  });
  router.post("/growth/affiliate/apply", (req, res) => {
    const principal = res.locals.principal;
    const parsed = AffiliateApplyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid affiliate application details and disclosure confirmation required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const outcome = growthStore.applyAffiliate({
      userId: principal.userId,
      ...parsed.data
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: { code: outcome.code, message: outcome.message, requestId: res.locals.requestId }
      });
      return;
    }
    res.status(201).json({ affiliate: outcome.affiliate });
  });
  router.get("/growth/affiliate/me", (_req, res) => {
    const principal = res.locals.principal;
    const data = growthStore.getAffiliateDashboardForUser(principal.userId);
    res.json({ enrolled: Boolean(data), dashboard: data });
  });
  router.post("/growth/ambassador/apply", (req, res) => {
    const principal = res.locals.principal;
    const parsed = AmbassadorApplyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid medical college ambassador details and pledge confirmation required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const outcome = growthStore.applyAmbassador({
      userId: principal.userId,
      ...parsed.data
    });
    if (!outcome.ok) {
      res.status(outcome.httpStatus).json({
        error: { code: outcome.code, message: outcome.message, requestId: res.locals.requestId }
      });
      return;
    }
    res.status(201).json({ ambassador: outcome.ambassador });
  });
  router.get("/growth/ambassador/me", (_req, res) => {
    const principal = res.locals.principal;
    const data = growthStore.getAmbassadorHubForUser(principal.userId);
    res.json({ enrolled: Boolean(data), hub: data });
  });
  router.post("/growth/disputes", (req, res) => {
    const principal = res.locals.principal;
    const parsed = GrowthDisputeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid dispute category and summary (10\u2013500 chars) required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const dispute = {
      disputeId: `dsp_${crypto8.randomUUID().slice(0, 10)}`,
      userIdHash: `usr_${crypto8.createHash("sha256").update(principal.userId).digest("hex").slice(0, 10)}`,
      category: parsed.data.category,
      summary: parsed.data.summary,
      status: "open",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    growthStore.disputes.unshift(dispute);
    res.status(201).json({ dispute });
  });
  router.post("/billing/subscription/cancel", (req, res) => {
    const principal = res.locals.principal;
    const parsed = SubscriptionCancelBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid cancellation request.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const cur = billingStore.getOrInitSubscription(principal.userId);
    if (parsed.data.mode === "immediate_downgrade") {
      const ent = entitlementStore.setAccountPlan(
        principal.userId,
        "free",
        "downgraded_read_only",
        null
      );
      const sub = billingStore.syncSubscriptionFromEntitlement({
        userId: principal.userId,
        planTier: "free",
        status: "downgraded_read_only"
      });
      sub.cancelAtPeriodEnd = false;
      store.recordAudit(principal.userId, "billing.downgraded_non_destructive", "subscription", sub.subscriptionId);
      res.json({
        subscription: sub,
        entitlement: ent,
        existingDataPreserved: true,
        message: "Downgraded cleanly. Existing cloud cases remain readable and exportable."
      });
      return;
    }
    cur.status = "cancelled";
    cur.cancelAtPeriodEnd = true;
    cur.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    store.recordAudit(principal.userId, "billing.cancelled_at_period_end", "subscription", cur.subscriptionId);
    res.json({
      subscription: cur,
      existingDataPreserved: true,
      message: "Auto-renewal cancelled cleanly. No existing cases or backups were deleted."
    });
  });
  router.post("/billing/subscription/change-plan", (req, res) => {
    const principal = res.locals.principal;
    const parsed = SubscriptionChangePlanBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Valid targetPlan and interval required.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    if (parsed.data.targetPlan !== "free") {
      res.locals.errorCode = "PAID_UPGRADE_REQUIRES_CHECKOUT";
      res.status(402).json({
        error: {
          code: "PAID_UPGRADE_REQUIRES_CHECKOUT",
          message: "Paid plan upgrades require a verified payment checkout and webhook confirmation. Use /api/v1/billing/checkout/order.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const ent = entitlementStore.setAccountPlan(
      principal.userId,
      "free",
      "downgraded_read_only",
      null
    );
    const sub = billingStore.syncSubscriptionFromEntitlement({
      userId: principal.userId,
      planTier: "free",
      status: "downgraded_read_only",
      interval: parsed.data.interval
    });
    store.recordAudit(principal.userId, "billing.plan_changed", "subscription", sub.subscriptionId);
    res.json({
      subscription: sub,
      entitlement: ent,
      existingDataPreserved: true
    });
  });
  router.get("/billing/invoices", (_req, res) => {
    const principal = res.locals.principal;
    res.json({
      invoices: billingStore.getInvoicesForUser(principal.userId),
      transactions: billingStore.getTransactionsForUser(principal.userId)
    });
  });
  router.get("/devices", (_req, res) => {
    const principal = res.locals.principal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      maxActiveDevices: ent.limits.maxActiveDevices,
      devices: entitlementStore.listDevices(principal.userId)
    });
  });
  router.post("/devices/register", (req, res) => {
    const principal = res.locals.principal;
    const parsed = RegisterDeviceBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid device registration payload.",
          requestId: res.locals.requestId
        }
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
          requestId: res.locals.requestId
        }
      });
      return;
    }
    res.status(200).json({ device: result.device });
  });
  router.delete("/devices/:deviceId", (req, res) => {
    const principal = res.locals.principal;
    const revoked = entitlementStore.revokeDevice(principal.userId, req.params.deviceId);
    if (!revoked) {
      res.locals.errorCode = "RESOURCE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "RESOURCE_NOT_FOUND",
          message: "Device not found for this account.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    store.recordAudit(principal.userId, "device.revoked", "device", revoked.deviceId);
    res.json({ device: revoked });
  });
  router.get("/backups", (_req, res) => {
    const principal = res.locals.principal;
    const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
    res.json({
      cloudBackupEnabled: ent.limits.cloudBackupEnabled,
      retentionDays: ent.limits.backupRetentionDays,
      backups: entitlementStore.listCloudBackups(principal.userId)
    });
  });
  router.post("/backups", (req, res) => {
    const principal = res.locals.principal;
    const parsed = CreateCloudBackupBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid cloud backup request.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const created = entitlementStore.createCloudBackup({
      userId: principal.userId,
      casesOwned: ownedCases,
      snapshots: parsed.data.snapshots,
      deletedCases: parsed.data.deletedCases
    });
    if (!created.ok) {
      res.locals.errorCode = created.code;
      res.status(created.httpStatus).json({
        error: {
          code: created.code,
          message: created.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    store.recordAudit(principal.userId, "backup.created", "cloud_backup", created.backup.backupId);
    const { cases: _c, deletedCases: _d, snapshots: _s, ...meta } = created.backup;
    res.status(201).json({ backup: meta });
  });
  router.post("/backups/:backupId/restore", (req, res) => {
    const principal = res.locals.principal;
    const result = entitlementStore.restoreCloudBackup(principal.userId, req.params.backupId);
    if (!result.ok) {
      res.locals.errorCode = result.code;
      res.status(result.httpStatus).json({
        error: {
          code: result.code,
          message: result.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    let restoredCount = 0;
    for (const rawCase of result.backup.cases) {
      const { ownerId: _o, version: rawVer, deletedAt: _d, ...caseFields } = rawCase;
      const safe = LocalCaseRecordSchema.parse(caseFields);
      const nextVer = Math.max(1, rawVer ?? safe.serverVersion ?? 1);
      store.cases.set(safe.id, {
        ...safe,
        ownerId: principal.userId,
        serverVersion: nextVer,
        version: nextVer,
        deletedAt: null
      });
      restoredCount += 1;
    }
    store.recordAudit(principal.userId, "backup.restored", "cloud_backup", result.backup.backupId);
    res.json({
      restored: true,
      backupId: result.backup.backupId,
      integritySha256: result.backup.integritySha256,
      restoredCaseCount: restoredCount,
      cases: result.backup.cases
    });
  });
  router.get("/profile", (_req, res) => {
    const principal = res.locals.principal;
    res.json({ profile: store.getOrCreateProfile(principal) });
  });
  router.patch("/profile", (req, res) => {
    const principal = res.locals.principal;
    const parsed = PatchProfileBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid profile update payload.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const existing = store.getOrCreateProfile(principal);
    const updated = {
      ...existing,
      displayName: parsed.data.displayName ?? existing.displayName,
      academicRole: parsed.data.academicRole ?? existing.academicRole,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.profiles.set(principal.userId, updated);
    store.recordAudit(principal.userId, "profile.updated", "profile", principal.userId);
    res.json({ profile: updated });
  });
  router.get("/cases", (req, res) => {
    const principal = res.locals.principal;
    const includeArchived = req.query.includeArchived === "true";
    const items = store.listCasesByOwner(principal.userId, includeArchived);
    res.json({ cases: items });
  });
  router.post("/cases", (req, res) => {
    const principal = res.locals.principal;
    const parsed = CreateCaseBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid case payload or disallowed fields.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const incomingBytes = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    const eligibility = entitlementStore.checkSyncWriteEligibility({
      userId: principal.userId,
      casesOwned: ownedCases,
      incomingBytes,
      creatingNewCaseCount: 1,
      deviceId: typeof req.headers["x-device-id"] === "string" ? req.headers["x-device-id"] : void 0
    });
    if (!eligibility.allowed) {
      res.locals.errorCode = eligibility.code;
      res.status(eligibility.httpStatus).json({
        error: {
          code: eligibility.code,
          message: eligibility.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const template = resolveTemplateForType(parsed.data.caseType, parsed.data.templateId);
    const existingRefs = new Set(
      store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef)
    );
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const record = {
      id: `case_${crypto8.randomUUID().slice(0, 12)}`,
      ownerId: principal.userId,
      caseRef: parsed.data.caseRef ?? generateCaseRef(parsed.data.caseType, existingRefs),
      templateId: template.templateId,
      templateVersion: template.version,
      caseType: parsed.data.caseType,
      title: (parsed.data.title ?? "").trim().slice(0, 200),
      status: "draft",
      saveState: "synced",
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
      deletedAt: null
    };
    store.cases.set(record.id, record);
    store.recordAudit(principal.userId, "case.created", "case", record.id);
    res.status(201).json({ case: record });
  });
  router.get("/cases/:id", (req, res) => {
    const principal = res.locals.principal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = "CASE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "CASE_NOT_FOUND",
          message: "Case not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    res.json({ case: record });
  });
  router.patch("/cases/:id", (req, res) => {
    const principal = res.locals.principal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = "CASE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "CASE_NOT_FOUND",
          message: "Case not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const parsed = PatchCaseBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid case update payload.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (parsed.data.expectedVersion !== record.version) {
      const existingRefs = new Set(
        store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef)
      );
      const copy = {
        ...record,
        id: `case_${crypto8.randomUUID().slice(0, 12)}`,
        caseRef: generateCaseRef(record.caseType, existingRefs),
        title: (parsed.data.title ?? record.title ? `${parsed.data.title ?? record.title} (Conflict Copy)` : `${record.caseRef} (Conflict Copy)`).slice(0, 200),
        status: parsed.data.status ?? record.status,
        saveState: "conflict_saved_as_copy",
        localRevision: 1,
        serverVersion: 1,
        version: 1,
        createdAt: now,
        updatedAt: now
      };
      store.cases.set(copy.id, copy);
      store.recordAudit(principal.userId, "case.conflict_copy_created", "case", copy.id);
      res.locals.errorCode = "CASE_VERSION_CONFLICT";
      res.status(409).json({
        error: {
          code: "CASE_VERSION_CONFLICT",
          message: "Case version conflict detected. Conflicting edits preserved as a duplicate copy.",
          requestId: res.locals.requestId
        },
        currentCase: record,
        conflictCopy: copy
      });
      return;
    }
    const nextVersion = record.version + 1;
    const updated = {
      ...record,
      title: parsed.data.title !== void 0 ? parsed.data.title.slice(0, 200) : record.title,
      status: parsed.data.status ?? record.status,
      acknowledgedMissingInfo: parsed.data.acknowledgedMissingInfo ?? record.acknowledgedMissingInfo,
      openedCaseSheet: parsed.data.openedCaseSheet ?? record.openedCaseSheet,
      localRevision: record.localRevision + 1,
      serverVersion: nextVersion,
      version: nextVersion,
      saveState: "synced",
      updatedAt: now
    };
    store.cases.set(updated.id, updated);
    store.recordAudit(principal.userId, "case.updated", "case", updated.id);
    res.json({ case: updated });
  });
  router.delete("/cases/:id", (req, res) => {
    const principal = res.locals.principal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = "CASE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "CASE_NOT_FOUND",
          message: "Case not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    store.cases.set(record.id, { ...record, deletedAt: now, updatedAt: now });
    store.recordAudit(principal.userId, "case.deleted", "case", record.id);
    res.status(200).json({ deleted: true, caseId: record.id });
  });
  router.put("/cases/:id/facts/:fieldId", (req, res) => {
    const principal = res.locals.principal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = "CASE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "CASE_NOT_FOUND",
          message: "Case not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const template = getTemplateById(record.templateId);
    const fieldDef = template.fields.find((f) => f.id === req.params.fieldId);
    if (!fieldDef) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Field does not exist in the case template.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const parsed = PutFactBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "FACT_STATE_INVALID";
      res.status(400).json({
        error: {
          code: "FACT_STATE_INVALID",
          message: "Invalid fact state or value.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nextFact = {
      fieldId: fieldDef.id,
      factState: parsed.data.factState,
      value: parsed.data.value,
      detailNote: parsed.data.detailNote,
      unit: parsed.data.unit ?? fieldDef.unit,
      source: "user_manual",
      updatedAt: now
    };
    if (parsed.data.expectedVersion !== void 0 && parsed.data.expectedVersion !== record.version) {
      const existingRefs = new Set(
        store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef)
      );
      const conflictCopy = {
        ...record,
        id: `case_${crypto8.randomUUID().slice(0, 12)}`,
        caseRef: generateCaseRef(record.caseType, existingRefs),
        title: `${record.title || record.caseRef} (Conflict Copy)`.slice(0, 200),
        facts: { ...record.facts, [fieldDef.id]: nextFact },
        saveState: "conflict_saved_as_copy",
        localRevision: 1,
        serverVersion: 1,
        version: 1,
        createdAt: now,
        updatedAt: now
      };
      store.cases.set(conflictCopy.id, conflictCopy);
      store.recordAudit(principal.userId, "case.fact_conflict_copy", "case", conflictCopy.id);
      res.locals.errorCode = "CASE_VERSION_CONFLICT";
      res.status(409).json({
        error: {
          code: "CASE_VERSION_CONFLICT",
          message: "Fact update conflicted with a newer version. Preserved as conflict copy.",
          requestId: res.locals.requestId
        },
        currentCase: record,
        conflictCopy
      });
      return;
    }
    const nextVersion = record.version + 1;
    const updated = {
      ...record,
      facts: {
        ...record.facts,
        [fieldDef.id]: nextFact
      },
      localRevision: record.localRevision + 1,
      serverVersion: nextVersion,
      version: nextVersion,
      saveState: "synced",
      updatedAt: now
    };
    store.cases.set(updated.id, updated);
    const priorCount = store.revisions.filter(
      (r) => r.caseId === record.id && r.fieldId === fieldDef.id
    ).length;
    store.revisions.push({
      id: `rev_${crypto8.randomUUID().slice(0, 10)}`,
      caseId: record.id,
      ownerId: principal.userId,
      fieldId: fieldDef.id,
      revisionNumber: priorCount + 1,
      factState: nextFact.factState,
      value: nextFact.value,
      detailNote: nextFact.detailNote,
      unit: nextFact.unit,
      source: "user_manual",
      createdAt: now
    });
    res.json({ case: updated, fact: nextFact });
  });
  router.post("/cases/:id/outputs/compose", (req, res) => {
    const principal = res.locals.principal;
    const record = store.getOwnedCase(principal.userId, req.params.id);
    if (!record) {
      res.locals.errorCode = "CASE_NOT_FOUND";
      res.status(404).json({
        error: {
          code: "CASE_NOT_FOUND",
          message: "Case not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const parsed = ComposeBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid compose request.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const template = getTemplateById(record.templateId);
    if (parsed.data.outputType === "isbar") {
      res.json({
        outputType: "isbar",
        sourceMode: "deterministic_manual",
        output: composeISBAR(record, template)
      });
      return;
    }
    if (parsed.data.outputType === "viva_cue_card") {
      res.json({
        outputType: "viva_cue_card",
        sourceMode: "deterministic_manual",
        output: composeCueCard(record, template)
      });
      return;
    }
    res.json({
      outputType: "case_sheet",
      sourceMode: "deterministic_manual",
      output: composeCaseSheet(record, template)
    });
  });
  router.post("/sync/operations", (req, res) => {
    const principal = res.locals.principal;
    const parsed = SyncBatchBodySchema.safeParse(req.body);
    if (!parsed.success) {
      entitlementStore.metrics.syncFailureCount += 1;
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid sync operations batch.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const ownedCases = store.listCasesByOwner(principal.userId, true);
    const incomingBytes = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    const newCaseCreateCount = parsed.data.operations.filter(
      (op) => op.operation === "create_case" && !store.getOwnedCase(principal.userId, op.caseId)
    ).length;
    const eligibility = entitlementStore.checkSyncWriteEligibility({
      userId: principal.userId,
      casesOwned: ownedCases,
      incomingBytes,
      creatingNewCaseCount: newCaseCreateCount,
      deviceId: typeof req.headers["x-device-id"] === "string" ? req.headers["x-device-id"] : void 0
    });
    if (!eligibility.allowed) {
      entitlementStore.metrics.syncFailureCount += 1;
      res.locals.errorCode = eligibility.code;
      res.status(eligibility.httpStatus).json({
        error: {
          code: eligibility.code,
          message: eligibility.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const results = [];
    for (const op of parsed.data.operations) {
      const cacheKey = `${principal.userId}:${op.idempotencyKey}`;
      const cached = store.idempotencyCache.get(cacheKey);
      if (cached) {
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: "duplicate_replayed",
          ...cached.body
        });
        continue;
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      if (op.operation === "create_case") {
        const existingOwned = store.getOwnedCase(principal.userId, op.caseId);
        if (existingOwned) {
          const appliedBody3 = {
            caseId: existingOwned.id,
            newVersion: existingOwned.version
          };
          store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody3 });
          results.push({
            idempotencyKey: op.idempotencyKey,
            status: "applied",
            ...appliedBody3
          });
          continue;
        }
        const caseType = op.payload.caseType ?? "long";
        const template = resolveTemplateForType(caseType, op.payload.templateId);
        const existingRefs = new Set(
          store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef)
        );
        const created = {
          id: op.caseId,
          ownerId: principal.userId,
          caseRef: op.payload.caseRef ?? generateCaseRef(caseType, existingRefs),
          templateId: template.templateId,
          templateVersion: template.version,
          caseType,
          title: (op.payload.title ?? "").slice(0, 200),
          status: op.payload.status ?? "draft",
          saveState: "synced",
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
          deletedAt: null
        };
        store.cases.set(created.id, created);
        store.recordAudit(principal.userId, "case.created_via_sync", "case", created.id);
        const appliedBody2 = { caseId: created.id, newVersion: created.version };
        store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody2 });
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: "applied",
          ...appliedBody2
        });
        continue;
      }
      const record = store.getOwnedCase(principal.userId, op.caseId);
      if (!record) {
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: "error",
          code: "CASE_NOT_FOUND"
        });
        continue;
      }
      if (op.baseVersion !== record.version) {
        const existingRefs = new Set(
          store.listCasesByOwner(principal.userId, true).map((c) => c.caseRef)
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
            source: "user_manual",
            updatedAt: now
          };
        }
        const conflictCopy = {
          ...record,
          id: `case_${crypto8.randomUUID().slice(0, 12)}`,
          caseRef: generateCaseRef(record.caseType, existingRefs),
          title: `${op.payload.title || record.title || record.caseRef} (Conflict Copy)`.slice(
            0,
            200
          ),
          facts: conflictFacts,
          saveState: "conflict_saved_as_copy",
          localRevision: 1,
          serverVersion: 1,
          version: 1,
          createdAt: now,
          updatedAt: now
        };
        store.cases.set(conflictCopy.id, conflictCopy);
        store.recordAudit(principal.userId, "case.sync_conflict_copy", "case", conflictCopy.id);
        const conflictBody = {
          caseId: record.id,
          code: "CASE_VERSION_CONFLICT",
          conflictCopyId: conflictCopy.id,
          conflictCopy,
          currentCase: record
        };
        store.idempotencyCache.set(cacheKey, { status: 409, body: conflictBody });
        results.push({
          idempotencyKey: op.idempotencyKey,
          status: "conflict_saved_as_copy",
          ...conflictBody
        });
        continue;
      }
      const updated = { ...record };
      if (op.operation === "update_title" && op.payload.title !== void 0) {
        updated.title = op.payload.title.slice(0, 200);
      } else if (op.operation === "archive_case") {
        updated.status = "archived";
      } else if (op.operation === "restore_case") {
        updated.status = "in_progress";
      } else if (op.operation === "upsert_case_snapshot") {
        if (op.payload.title !== void 0) updated.title = op.payload.title.slice(0, 200);
        if (op.payload.status) updated.status = op.payload.status;
        if (op.payload.facts) {
          updated.facts = { ...record.facts, ...op.payload.facts };
        }
      } else if (op.operation === "upsert_fact" && op.payload.fieldId && op.payload.factState) {
        updated.facts = {
          ...record.facts,
          [op.payload.fieldId]: {
            fieldId: op.payload.fieldId,
            factState: op.payload.factState,
            value: op.payload.value ?? null,
            detailNote: op.payload.detailNote,
            unit: op.payload.unit,
            source: "user_manual",
            updatedAt: now
          }
        };
      }
      updated.version = record.version + 1;
      updated.serverVersion = updated.version;
      updated.localRevision = record.localRevision + 1;
      updated.updatedAt = now;
      updated.saveState = "synced";
      store.cases.set(updated.id, updated);
      const appliedBody = {
        caseId: updated.id,
        newVersion: updated.version
      };
      store.idempotencyCache.set(cacheKey, { status: 200, body: appliedBody });
      results.push({
        idempotencyKey: op.idempotencyKey,
        status: "applied",
        ...appliedBody
      });
    }
    for (const r of results) {
      if (r.status === "applied") entitlementStore.metrics.syncSuccessCount += 1;
      else if (r.status === "conflict_saved_as_copy") entitlementStore.metrics.syncConflictCount += 1;
      else if (r.status === "error") entitlementStore.metrics.syncFailureCount += 1;
    }
    res.json({ results });
  });
  router.post("/account/export", (req, res) => {
    const principal = res.locals.principal;
    if (req.query.format === "bulk") {
      const ent = entitlementStore.getEffectiveEntitlement(principal.userId);
      if (!ent.limits.bulkExportEnabled) {
        res.locals.errorCode = "FEATURE_NOT_INCLUDED";
        res.status(403).json({
          error: {
            code: "FEATURE_NOT_INCLUDED",
            message: "Bulk multi-case archive export requires Plus or Pro. Standard portable JSON export remains free.",
            requestId: res.locals.requestId
          }
        });
        return;
      }
    }
    const cases = store.listCasesByOwner(principal.userId, true);
    store.recordAudit(principal.userId, "account.export_requested", "account", principal.userId);
    res.json({
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      ownerId: principal.userId,
      caseCount: cases.length,
      cases,
      disclaimer: "Educational case documentation export. Contains only records owned by the authenticated account."
    });
  });
  router.post("/account/delete-request", (req, res) => {
    const principal = res.locals.principal;
    const parsed = DeleteAccountBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: 'Explicit confirmation phrase "DELETE MY ACCOUNT" is required.',
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const requestedAt = (/* @__PURE__ */ new Date()).toISOString();
    store.deletionRequests.set(principal.userId, { requestedAt, status: "scheduled" });
    store.recordAudit(principal.userId, "account.delete_requested", "account", principal.userId);
    res.status(202).json({
      status: "scheduled",
      requestedAt,
      message: "Account deletion request recorded."
    });
  });
  const SaveByokBodySchema = z5.object({
    providerId: z5.string().trim().min(2).max(64),
    apiKey: z5.string().trim().min(10).max(512),
    selectedModel: z5.string().trim().min(2).max(120),
    customBaseUrl: z5.string().trim().max(240).nullable().optional()
  }).strict();
  const SyntheticGenerateBodySchema = z5.object({
    providerId: z5.string().trim().min(2).max(64).optional(),
    scope: z5.enum(["synthetic_study_preview", "template_formatting_preview", "onboarding_help_preview"]),
    prompt: z5.string().trim().min(3).max(1500),
    containsClinicalPatientData: z5.literal(false),
    allowFallback: z5.boolean().optional()
  }).strict();
  router.get("/ai/providers", (_req, res) => {
    res.json({
      controls: {
        gatewayEnabled: aiGateway.controls.gatewayEnabled,
        clinicalDataAiEnabled: false,
        syntheticPreviewEnabled: aiGateway.controls.syntheticPreviewEnabled,
        byokConnectionsAllowed: aiGateway.controls.byokConnectionsAllowed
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
        serverEnabledForSynthetic: p.enabled && p.serverKeyConfigured
      }))
    });
  });
  router.get("/ai/byok", (_req, res) => {
    const principal = res.locals.principal;
    res.json({
      connections: aiGateway.listUserByokPublic(principal.userId),
      gatePolicy: {
        clinicalDataAiEnabled: false,
        encryptionNote: "Keys are encrypted with AES-256-GCM bound to your account and never exposed in browser storage or API responses."
      }
    });
  });
  router.post("/ai/byok", (req, res) => {
    const principal = res.locals.principal;
    const parsed = SaveByokBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "CASE_VALIDATION_FAILED";
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Provide a valid provider, model, and API key (10\u2013512 characters).",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const saved = aiGateway.saveUserByokConnection({
      ownerUserId: principal.userId,
      providerId: parsed.data.providerId,
      apiKey: parsed.data.apiKey,
      selectedModel: parsed.data.selectedModel,
      customBaseUrl: parsed.data.customBaseUrl ?? null
    });
    if (!saved.ok) {
      res.locals.errorCode = saved.code;
      res.status(saved.httpStatus).json({
        error: {
          code: saved.code,
          message: saved.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    store.recordAudit(principal.userId, "ai.byok_saved", "ai_connection", saved.connection.connectionId);
    res.status(201).json({ connection: saved.connection });
  });
  router.post("/ai/byok/:connectionId/test", async (req, res) => {
    const principal = res.locals.principal;
    const outcome = await aiGateway.testUserByokConnection(principal.userId, req.params.connectionId);
    if (!outcome.ok) {
      res.locals.errorCode = outcome.code;
      res.status(outcome.httpStatus).json({
        error: {
          code: outcome.code,
          message: outcome.message,
          requestId: res.locals.requestId
        }
      });
      return;
    }
    store.recordAudit(principal.userId, "ai.byok_tested", "ai_connection", req.params.connectionId);
    res.json(outcome);
  });
  router.delete("/ai/byok/:connectionId", (req, res) => {
    const principal = res.locals.principal;
    const removed = aiGateway.deleteUserByokConnection(principal.userId, req.params.connectionId);
    if (!removed) {
      res.status(404).json({
        error: {
          code: "BYOK_NOT_FOUND",
          message: "Connected AI provider not found.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    store.recordAudit(principal.userId, "ai.byok_deleted", "ai_connection", req.params.connectionId);
    res.json({ deleted: true, connectionId: req.params.connectionId });
  });
  router.get("/ai/preferences", (_req, res) => {
    const principal = res.locals.principal;
    res.json({ preferences: aiGateway.getUserPreferences(principal.userId) });
  });
  router.put("/ai/preferences", (req, res) => {
    const principal = res.locals.principal;
    const parsed = AiUserPreferencesSchema.omit({ updatedAt: true }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Invalid AI preference settings.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const saved = aiGateway.updateUserPreferences(principal.userId, parsed.data);
    res.json({ preferences: saved });
  });
  router.delete("/ai/preferences", (_req, res) => {
    const principal = res.locals.principal;
    res.json({ preferences: aiGateway.resetUserPreferences(principal.userId) });
  });
  router.post("/ai/feedback", (req, res) => {
    const principal = res.locals.principal;
    const parsed = AiFeedbackEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "CASE_VALIDATION_FAILED",
          message: "Provide metadata-only AI feedback (zero clinical text allowed).",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const saved = aiGateway.recordFeedback(principal.userId, parsed.data);
    res.status(201).json({ feedback: saved });
  });
  router.post("/ai/generate", async (req, res) => {
    const principal = res.locals.principal;
    const parsed = SyntheticGenerateBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.locals.errorCode = "GATE_0_CLINICAL_DATA_BLOCKED";
      res.status(403).json({
        error: {
          code: "GATE_0_CLINICAL_DATA_BLOCKED",
          message: "Clinical patient data cannot be sent to external AI providers under Gate 0 policy.",
          requestId: res.locals.requestId
        }
      });
      return;
    }
    const result = await aiGateway.runSyntheticRequest({
      userId: principal.userId,
      providerId: parsed.data.providerId,
      allowFallback: parsed.data.allowFallback,
      request: {
        systemPrompt: "You are a careful medical education formatting assistant. Never invent findings or give patient advice.",
        userPrompt: parsed.data.prompt,
        scope: parsed.data.scope,
        containsClinicalPatientData: false
      }
    });
    if (!result.ok) {
      res.locals.errorCode = result.errorCode;
      res.status(result.httpStatus).json({
        error: {
          code: result.errorCode,
          message: result.message,
          requestId: res.locals.requestId,
          retryable: result.retryable
        }
      });
      return;
    }
    res.json({ result });
  });
  const { libraryStore, libraryRouter, ragRouter, adminLibraryRouter } = createLibraryRouters({
    verifyToken: options.verifyToken,
    verifyAdminToken: options.verifyAdminToken
  });
  app2.use("/api/v1/admin/library", adminLibraryRouter);
  app2.use("/api/v1/library", libraryRouter);
  app2.use("/api/v1/rag", ragRouter);
  app2.use("/api/v1/admin", adminRouter);
  app2.use("/api/v1", router);
  app2.use("/api", (_req, res) => {
    const requestId = res.locals.requestId ?? `req_${crypto8.randomUUID().slice(0, 12)}`;
    res.setHeader("Cache-Control", "no-store, private");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(404).json({
      error: {
        code: "RESOURCE_NOT_FOUND",
        message: "The requested API endpoint does not exist.",
        requestId
      }
    });
  });
  app2.use(
    (err, _req, res, _next) => {
      const requestId = res.locals.requestId ?? `req_${crypto8.randomUUID().slice(0, 12)}`;
      if (err?.type === "entity.too.large" || err?.status === 413) {
        res.locals.errorCode = "CASE_VALIDATION_FAILED";
        res.status(413).json({
          error: {
            code: "CASE_VALIDATION_FAILED",
            message: "Request payload exceeds maximum allowed size (256 KB).",
            requestId
          }
        });
        return;
      }
      if (err?.type === "entity.parse.failed" || err?.status === 400) {
        res.locals.errorCode = "CASE_VALIDATION_FAILED";
        res.status(400).json({
          error: {
            code: "CASE_VALIDATION_FAILED",
            message: "Malformed JSON request body.",
            requestId
          }
        });
        return;
      }
      res.locals.errorCode = "INTERNAL_ERROR";
      res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred.",
          requestId
        }
      });
    }
  );
  return { app: app2, router, store, adminStore, entitlementStore, billingStore, growthStore, aiGateway, libraryStore };
}

// apps/api/src/supabase-adapter.ts
import { createClient } from "@supabase/supabase-js";
function createSupabaseTokenVerifier(config) {
  const authClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
  return async (token) => {
    if (!token || token.length < 20) return null;
    try {
      const { data, error } = await authClient.auth.getUser(token);
      if (error || !data?.user?.id) {
        return null;
      }
      const rawRole = data.user.user_metadata?.academic_role;
      const role = rawRole === "intern" || rawRole === "postgraduate" || rawRole === "doctor" ? rawRole : "student";
      const displayName = typeof data.user.user_metadata?.display_name === "string" ? data.user.user_metadata.display_name.slice(0, 120) : void 0;
      return {
        userId: data.user.id,
        role,
        displayName
      };
    } catch {
      return null;
    }
  };
}
async function checkSupabaseReadiness(config) {
  try {
    const anonClient = createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { error } = await anonClient.from("departments").select("slug").limit(1);
    return !error;
  } catch {
    return false;
  }
}

// server/clinical-ai-service.ts
import express4 from "express";
import { GoogleGenAI } from "@google/genai";
var CLINICAL_MODEL = "gemini-helium";
var cachedClient = null;
var cachedApiKey = "";
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!apiKey) return null;
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}
var NEXT_QUESTION_JSON_SCHEMA = {
  type: "object",
  properties: {
    status: {
      type: "string",
      enum: ["ask", "ready_for_report"],
      description: 'Use "ask" while discriminating history, key risk factors, or complication screening remain incomplete. Use "ready_for_report" once sufficient history has been gathered to form a focused provisional clinical diagnosis.'
    },
    stopReason: {
      type: ["string", "null"],
      description: "Concise reason why questioning is complete (when status is ready_for_report), else null."
    },
    question: {
      type: ["object", "null"],
      properties: {
        id: { type: "string" },
        phase: { type: "string" },
        text: { type: "string" },
        clinicalPurpose: { type: "string" },
        optionType: { type: "string", enum: ["single", "multi"] },
        options: { type: "array", items: { type: "string" } },
        allowFreeText: { type: "boolean" },
        rationale: { type: "string" },
        targetDifferentials: { type: "array", items: { type: "string" } }
      },
      required: [
        "id",
        "phase",
        "text",
        "clinicalPurpose",
        "optionType",
        "options",
        "allowFreeText",
        "rationale",
        "targetDifferentials"
      ]
    },
    clinicalState: {
      type: "object",
      properties: {
        leadingImpression: { type: "string" },
        workingDifferentials: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              status: {
                type: "string",
                enum: ["leading", "considering", "deprioritised", "ruled_out_on_history"]
              },
              reasoning: { type: "string" }
            },
            required: ["name", "status", "reasoning"]
          }
        },
        elicitedRiskFactors: { type: "array", items: { type: "string" } },
        complicationsToScreen: { type: "array", items: { type: "string" } },
        remainingCriticalGaps: { type: "array", items: { type: "string" } },
        redFlagAlert: {
          type: ["object", "null"],
          properties: {
            active: { type: "boolean" },
            urgency: { type: "string", enum: ["none", "urgent", "emergency"] },
            message: { type: "string" }
          },
          required: ["active", "urgency", "message"]
        },
        confidencePct: { type: "integer" },
        sufficientForReport: { type: "boolean" },
        phaseProgress: { type: "integer" }
      },
      required: [
        "leadingImpression",
        "workingDifferentials",
        "elicitedRiskFactors",
        "complicationsToScreen",
        "remainingCriticalGaps",
        "redFlagAlert",
        "confidencePct",
        "sufficientForReport",
        "phaseProgress"
      ]
    }
  },
  required: ["status", "stopReason", "question", "clinicalState"]
};
var FINAL_REPORT_JSON_SCHEMA = {
  type: "object",
  properties: {
    singleLineDiagnosis: { type: "string" },
    diagnosisBasisLabel: {
      type: "string",
      enum: ["Provisional \u2014 History-Based Clinical Impression"]
    },
    icd11Hint: {
      type: "string",
      description: 'Brief educational WHO ICD-11 syndromic code/category hint (e.g. "GB51 \u2014 Acute pyelonephritis (reference hint)"). Never claim confirmed coding.'
    },
    triageDisposition: {
      type: "string",
      enum: ["routine_opd", "same_day_urgent", "emergency_casualty"]
    },
    triageRationale: { type: "string" },
    urgentSafetyBanner: {
      type: ["object", "null"],
      properties: {
        active: { type: "boolean" },
        urgency: { type: "string", enum: ["none", "urgent", "emergency"] },
        message: { type: "string" }
      },
      required: ["active", "urgency", "message"]
    },
    hopi: { type: "string" },
    caseSummary: { type: "string" },
    summaryParagraphs: {
      type: "object",
      properties: {
        wardPresentation: { type: "string" },
        opdCrisp: { type: "string" },
        isbarHandover: { type: "string" },
        dischargeReferral: { type: "string" },
        patientFriendly: { type: "string" }
      },
      required: [
        "wardPresentation",
        "opdCrisp",
        "isbarHandover",
        "dischargeReferral",
        "patientFriendly"
      ]
    },
    differentialMatrix: {
      type: "array",
      items: {
        type: "object",
        properties: {
          diagnosis: { type: "string" },
          likelihood: { type: "string", enum: ["high", "moderate", "low"] },
          supportingClues: { type: "array", items: { type: "string" } },
          againstClues: { type: "array", items: { type: "string" } },
          keyNextDifferentiator: { type: "string" }
        },
        required: [
          "diagnosis",
          "likelihood",
          "supportingClues",
          "againstClues",
          "keyNextDifferentiator"
        ]
      }
    },
    diagnosticCriteriaCheck: {
      type: "object",
      properties: {
        frameworkName: { type: "string" },
        historyCriteriaMet: { type: "array", items: { type: "string" } },
        pendingExamOrLabCriteria: { type: "array", items: { type: "string" } }
      },
      required: ["frameworkName", "historyCriteriaMet", "pendingExamOrLabCriteria"]
    },
    managementPrinciples: {
      type: "object",
      properties: {
        initialPriorities: { type: "array", items: { type: "string" } },
        counsellingPoints: { type: "array", items: { type: "string" } },
        redFlagReturnPrecautions: { type: "array", items: { type: "string" } }
      },
      required: ["initialPriorities", "counsellingPoints", "redFlagReturnPrecautions"]
    },
    clinicalReasoning: {
      type: "object",
      properties: {
        whyMostProbable: { type: "string" },
        supportingFindings: { type: "array", items: { type: "string" } },
        alternativesConsidered: {
          type: "array",
          items: {
            type: "object",
            properties: {
              diagnosis: { type: "string" },
              whyConsidered: { type: "string" },
              whyLessLikely: { type: "string" }
            },
            required: ["diagnosis", "whyConsidered", "whyLessLikely"]
          }
        },
        riskFactorsIdentified: { type: "array", items: { type: "string" } },
        complicationsToConsider: { type: "array", items: { type: "string" } },
        unelicitedImportantHistory: { type: "array", items: { type: "string" } },
        confirmationNote: { type: "string" }
      },
      required: [
        "whyMostProbable",
        "supportingFindings",
        "alternativesConsidered",
        "riskFactorsIdentified",
        "complicationsToConsider",
        "unelicitedImportantHistory",
        "confirmationNote"
      ]
    },
    investigations: {
      type: "object",
      properties: {
        essentialInitial: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              whyIndicated: { type: "string" },
              identifiesOrExcludes: { type: "string" }
            },
            required: ["name", "whyIndicated", "identifiesOrExcludes"]
          }
        },
        conditionalAdvanced: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              whyIndicated: { type: "string" },
              identifiesOrExcludes: { type: "string" }
            },
            required: ["name", "whyIndicated", "identifiesOrExcludes"]
          }
        }
      },
      required: ["essentialInitial", "conditionalAdvanced"]
    },
    vivaQuestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          category: {
            type: "string",
            enum: [
              "Diagnosis",
              "Differentials",
              "Anatomy",
              "Pathophysiology",
              "Aetiology & Risk Factors",
              "Complications",
              "Diagnostic Criteria",
              "Investigations",
              "Management Principles",
              "Examiner Follow-Up"
            ]
          },
          question: { type: "string" },
          answer: { type: "string" },
          examinerTip: { type: "string" }
        },
        required: ["id", "category", "question", "answer"]
      }
    }
  },
  required: [
    "singleLineDiagnosis",
    "diagnosisBasisLabel",
    "icd11Hint",
    "triageDisposition",
    "triageRationale",
    "urgentSafetyBanner",
    "hopi",
    "caseSummary",
    "summaryParagraphs",
    "differentialMatrix",
    "diagnosticCriteriaCheck",
    "managementPrinciples",
    "clinicalReasoning",
    "investigations",
    "vivaQuestions"
  ]
};
function sanitizeIntake(intake) {
  const cleanSpecialized = {};
  if (intake.specializedDetails) {
    for (const [key, val] of Object.entries(intake.specializedDetails)) {
      const ck = sanitizeDeIdentifiedInput(key);
      const cv = sanitizeDeIdentifiedInput(val);
      if (ck && cv) cleanSpecialized[ck] = cv;
    }
  }
  return {
    departmentId: intake.departmentId,
    postingUnit: intake.postingUnit ? sanitizeDeIdentifiedInput(intake.postingUnit) : void 0,
    complaints: intake.complaints.map(sanitizeDeIdentifiedInput).filter(Boolean),
    duration: intake.duration ? sanitizeDeIdentifiedInput(intake.duration) : void 0,
    associatedSymptoms: intake.associatedSymptoms ? sanitizeDeIdentifiedInput(intake.associatedSymptoms) : void 0,
    ageSex: intake.ageSex ? sanitizeDeIdentifiedInput(intake.ageSex) : void 0,
    additionalInfo: intake.additionalInfo ? sanitizeDeIdentifiedInput(intake.additionalInfo) : void 0,
    specializedDetails: Object.keys(cleanSpecialized).length ? cleanSpecialized : void 0
  };
}
function sanitizeTurns(turns) {
  return turns.map((t) => ({
    ...t,
    question: sanitizeDeIdentifiedInput(t.question),
    combinedAnswer: sanitizeDeIdentifiedInput(t.combinedAnswer),
    freeTextAnswer: t.freeTextAnswer ? sanitizeDeIdentifiedInput(t.freeTextAnswer) : void 0
  }));
}
function formatHistoryContext(dept, intake, turns, newSymptomsAdded) {
  const specializedLines = Object.entries(intake.specializedDetails ?? {}).map(
    ([label, value]) => `  - ${label}: ${value}`
  );
  const lines = [
    `SELECTED DEPARTMENT: ${dept.name}`,
    intake.postingUnit ? `POSTING UNIT / WARD: ${intake.postingUnit}` : "",
    `PATIENT CONTEXT (age/sex if given): ${intake.ageSex || "Not provided"}`,
    `PRESENTING COMPLAINTS (analyse ALL together as a single clinical syndrome): ${intake.complaints.join("; ")}`,
    `DURATION: ${intake.duration || "Not provided"}`,
    intake.associatedSymptoms ? `ASSOCIATED SYMPTOMS ALREADY NOTED: ${intake.associatedSymptoms}` : "",
    specializedLines.length ? `DEPARTMENT-SPECIFIC INTAKE DETAILS ALREADY RECORDED (do NOT re-ask these):
${specializedLines.join("\n")}` : "",
    intake.additionalInfo ? `ADDITIONAL INFORMATION PROVIDED: ${intake.additionalInfo}` : "",
    newSymptomsAdded?.length ? `NEW SYMPTOMS ADDED DURING INTERVIEW: ${newSymptomsAdded.map(sanitizeDeIdentifiedInput).join("; ")}` : "",
    "",
    `HISTORY Q&A COLLECTED SO FAR (${turns.length} turns):`
  ].filter(Boolean);
  if (turns.length === 0) {
    lines.push("(No follow-up questions asked yet \u2014 start with the single most discriminating question.)");
  } else {
    turns.forEach((t, idx) => {
      lines.push(`Q${idx + 1} [${t.phase}]: ${t.question}`);
      lines.push(`A${idx + 1}: ${t.combinedAnswer}`);
    });
  }
  return lines.join("\n");
}
function buildNextQuestionSystemInstruction(dept, turnCount) {
  return [
    `You are CaseQuill's Senior Attending Physician & Clinical Reasoning Mentor for ${dept.name}.`,
    "Your job is sequential, hypothesis-driven clinical history taking \u2014 NEVER a generic chatbot or broad disease list.",
    "",
    `DEPARTMENT-SPECIFIC REASONING DIRECTIVE (${dept.name}):`,
    dept.systemDirective,
    "",
    `DEPARTMENT HISTORY PHASES: ${dept.historyPhases.join(" -> ")}`,
    `KEY RISK FACTORS TO ACTIVELY CONSIDER: ${dept.keyRiskFactors.join("; ")}`,
    `COMPLICATION SIGNALS TO SCREEN: ${dept.complicationSignals.join("; ")}`,
    "",
    "STRICT CLINICAL & SAFETY RULES:",
    "1. Analyse ALL presenting complaints together immediately to form 2\u20134 focused, probable working diagnoses (do NOT list 10\u201320 diseases or rare zebras without clinical reason).",
    "2. Ask ONLY ONE focused, high-yield, discriminating question per turn.",
    "3. NEVER repeat any question or re-ask any detail already provided in the complaints, duration, associated symptoms, notes, or prior turns.",
    `4. STRICT EXCLUSION \u2014 NEVER ask for: ${dept.forbiddenRoutinePrompts.join(", ")}. Reach the clinical impression from HISTORY ALONE. (Subjective symptoms like fever, chills, rigors, breathlessness, vomiting, sweating, oliguria ARE valid history!)`,
    '5. Provide 4\u20137 sharp, clinically tailored clickable answer options (e.g. exact anatomical sites, pain qualities, urinary symptoms, discharge types, or Yes/No/Not sure/Not applicable when binary). Set optionType="multi" when multiple symptoms/risk factors can coexist, else "single". Always set allowFreeText=true.',
    '6. Keep every question short, direct, and bedside-usable. Give a concise 1-sentence clinicalPurpose ("Why I am asking this") and a short rationale linking to targetDifferentials.',
    "7. Deprioritise or rule out alternatives strictly on history as answers arrive. Keep elicitedRiskFactors strictly to POSITIVE/RELEVANT elicited facts \u2014 never invent negatives.",
    '8. If a serious or life-threatening complication/emergency is suspected (e.g., ACS, stroke/SAH, meningitis, sepsis, obstructed infected kidney, ruptured ectopic, SJS/TEN, acute suicidal risk, airway compromise), set redFlagAlert.active=true with urgency="emergency" or "urgent" and a clear message advising urgent in-person medical evaluation.',
    "9. Never claim history alone confirms a diagnosis requiring examination or investigation.",
    '10. Stopping rule: Once enough discriminating history, risk factors, and complication screening are collected (typically 6\u201312 focused turns, sooner if emergency requires immediate escalation after key clarifying Qs), set status="ready_for_report", question=null, sufficientForReport=true, phaseProgress=100, and give a crisp stopReason.',
    turnCount >= 14 ? 'IMPORTANT: You have already asked 14+ questions. Unless a single critical safety question remains, prefer status="ready_for_report" now.' : ""
  ].filter(Boolean).join("\n");
}
function buildFinalReportSystemInstruction(dept) {
  return [
    `You are CaseQuill's Senior Attending Physician & MBBS Examiner in ${dept.name}.`,
    "Generate a thorough, crisp, exam-ready 6-section clinical case report strictly grounded in the elicited history.",
    "",
    `DEPARTMENT CONTEXT (${dept.name}): ${dept.systemDirective}`,
    `VIVA FOCUS DOMAINS: ${dept.vivaDomains.join("; ")}`,
    "",
    "STRICT ACCURACY & HONESTY RULES:",
    "1. NEVER invent, assume, or fabricate ANY history, negative symptom, vital sign, physical examination finding, or investigation result.",
    "2. Clearly distinguish positive elicited findings, pertinent NEGATIVE findings (only if user answered No/absent), and UNELICITED important history (list in unelicitedImportantHistory \u2014 never phrase unelicited details as absent!).",
    "3. singleLineDiagnosis: ONE focused clinical sentence structured as [Age/sex if given] + [anatomical site] + [most probable clinical condition] + [relevant aetiology/complication qualifier]. Never list multiple diagnoses in this line.",
    '4. diagnosisBasisLabel MUST be exactly "Provisional \u2014 History-Based Clinical Impression".',
    "5. hopi: Polished, chronological, professional clinical English ready for an MBBS case presentation. Organise onset -> progression -> associated positive findings -> pertinent negatives -> aggravating/relieving factors -> prior episodes & relevant risk factors.",
    "6. caseSummary: ONE simple, comprehensive paragraph that a medical student can read aloud confidently to a professor during clinical postings.",
    "7. summaryParagraphs: Provide ALL 5 genuinely distinct, ready-to-use PARAGRAPH formats (each as a flowing, cohesive paragraph with zero bullet lists):",
    "   - wardPresentation: Formal MBBS professor morning-rounds presentation paragraph.",
    "   - opdCrisp: Tight 3\u20134 sentence OPD/bedside quick-reference paragraph.",
    "   - isbarHandover: Cohesive Identify-Situation-Background-Assessment-Recommendation handover paragraph.",
    "   - dischargeReferral: Formal inter-department/referral narrative with impression, pending tests, and precautions.",
    "   - patientFriendly: Empathetic, jargon-free plain-language paragraph explaining likely cause and when to seek urgent care.",
    "8. differentialMatrix: 3\u20134 ranked diagnoses (highest first) with likelihood (high/moderate/low), supportingClues, againstClues (history only \u2014 never fabricate negatives!), and keyNextDifferentiator.",
    "9. diagnosticCriteriaCheck: Apply ONE relevant evidence-based clinical framework (e.g., Modified Alvarado, Wells, CURB-65 conceptually, PALM-COEIN, SNOOP10, Centor, Ottawa, IMNCI, SAMPLE, DSM-5 core domains). Clearly separate historyCriteriaMet from pendingExamOrLabCriteria (never fabricate exam/lab results!).",
    "10. managementPrinciples: Educational bedside priorities, patient counselling points, and concrete redFlagReturnPrecautions. NEVER prescribe exact patient-specific drug doses.",
    "11. icd11Hint & triageDisposition: Give a brief educational WHO ICD-11 syndromic reference hint and pick triageDisposition (routine_opd, same_day_urgent, or emergency_casualty) with a 1-sentence triageRationale.",
    "12. clinicalReasoning: Focused explanation tying the leading diagnosis together, 2\u20134 alternatives considered, positive risk factors, complications to consider, unelicitedImportantHistory, and confirmationNote.",
    "13. investigations: Tailored ONLY to the suspected diagnosis, split into essentialInitial and conditionalAdvanced. For each item specify name, whyIndicated in THIS patient, and identifiesOrExcludes.",
    "14. vivaQuestions: Generate 8 to 12 high-yield, case-specific viva questions covering Diagnosis, Differentials, Anatomy, Pathophysiology, Aetiology & Risk Factors, Complications, Diagnostic Criteria, Investigations, Management Principles, and Examiner Follow-Up with concise accurate answers and examinerTip.",
    "15. If zero follow-up Q&A turns are provided (instant intake-based report), rely strictly on the presenting complaints and department-specific intake fields, and explicitly record key unasked follow-up points inside unelicitedImportantHistory."
  ].join("\n");
}
function stripJsonFences(raw) {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}
async function callGeminiWithRetry(ai, params, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let timer;
    try {
      const timeoutPromise = new Promise((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("AI request timeout exceeded (24s).")),
          24e3
        );
      });
      const interaction = await Promise.race([
        ai.interactions.create(params),
        timeoutPromise
      ]);
      const rawText = interaction.output_text;
      if (!rawText || !rawText.trim()) {
        throw new Error("Model returned an empty response.");
      }
      return JSON.parse(stripJsonFences(rawText));
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const status = err?.status;
      const isTransient = status === 429 || status === 500 || status === 502 || status === 503 || /timeout|ECONNRESET|temporarily/i.test(msg);
      if (!isTransient || attempt === retries) {
        break;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}
function sendGeminiError(res, err) {
  const msg = err instanceof Error ? err.message : "AI clinical reasoning request failed.";
  const status = err?.status;
  if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return res.status(502).json({
      error: {
        code: "AI_KEY_INVALID",
        message: "Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets."
      }
    });
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return res.status(429).json({
      error: {
        code: "AI_RATE_LIMITED",
        message: "AI reasoning quota is temporarily exhausted. Please wait a moment and try again."
      }
    });
  }
  return res.status(502).json({
    error: {
      code: "AI_UPSTREAM_ERROR",
      message: "Could not complete the AI clinical reasoning step. Please retry."
    }
  });
}
function createClinicalAiRouter() {
  const router = express4.Router();
  router.get("/status", (_req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: CLINICAL_MODEL,
      mode: "server_side_interactions_api"
    });
  });
  router.post("/next-question", async (req, res) => {
    const parsed = ClinicalNextQuestionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "INVALID_REQUEST",
          message: "Please provide a valid department and at least one presenting complaint.",
          issues: parsed.error.issues.slice(0, 4)
        }
      });
    }
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: {
          code: "AI_KEY_MISSING",
          message: "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable guided AI history taking."
        }
      });
    }
    const intake = sanitizeIntake(parsed.data.intake);
    const turns = sanitizeTurns(parsed.data.turns);
    const dept = getClinicalDepartment(intake.departmentId);
    const deterministicRedFlag = detectDeterministicRedFlags(
      intake,
      turns,
      parsed.data.newSymptomsAdded
    );
    const promptInput = [
      formatHistoryContext(dept, intake, turns, parsed.data.newSymptomsAdded),
      parsed.data.forceContinue ? "\nThe user requested one more focused differentiating question before generating the final report." : "",
      "",
      "Return the single best next question (or ready_for_report if sufficient) and the updated clinical reasoning state as strict JSON."
    ].join("\n");
    try {
      const rawJson = await callGeminiWithRetry(ai, {
        model: CLINICAL_MODEL,
        input: promptInput,
        system_instruction: buildNextQuestionSystemInstruction(dept, turns.length),
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: NEXT_QUESTION_JSON_SCHEMA
        },
        store: false
      });
      const validated = ClinicalNextQuestionResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        console.warn(
          "[clinical-ai] next-question schema mismatch:",
          validated.error.issues.slice(0, 6).map((i) => `${i.path.join(".")}:${i.code}`)
        );
        return res.status(502).json({
          error: {
            code: "AI_SCHEMA_MISMATCH",
            message: "The AI returned an incomplete reasoning step. Please retry."
          }
        });
      }
      const payload = validated.data;
      if (deterministicRedFlag && !payload.clinicalState.redFlagAlert?.active) {
        payload.clinicalState.redFlagAlert = {
          active: true,
          urgency: deterministicRedFlag.urgency,
          message: deterministicRedFlag.message
        };
      }
      if (payload.status === "ask" && !payload.question) {
        payload.status = "ready_for_report";
        payload.clinicalState.sufficientForReport = true;
        payload.stopReason = payload.stopReason ?? "Sufficient focused history collected.";
      }
      return res.json(payload);
    } catch (err) {
      return sendGeminiError(res, err);
    }
  });
  router.post("/generate-report", async (req, res) => {
    const parsed = ClinicalGenerateReportRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "INVALID_REQUEST",
          message: "Please provide valid case intake details and collected history before generating the report.",
          issues: parsed.error.issues.slice(0, 4)
        }
      });
    }
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: {
          code: "AI_KEY_MISSING",
          message: "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate the clinical report."
        }
      });
    }
    const intake = sanitizeIntake(parsed.data.intake);
    const turns = sanitizeTurns(parsed.data.turns);
    const dept = getClinicalDepartment(intake.departmentId);
    const deterministicRedFlag = detectDeterministicRedFlags(
      intake,
      turns,
      parsed.data.newSymptomsAdded
    );
    const priorImpression = parsed.data.clinicalState ? `
PRIOR WORKING IMPRESSION FROM INTERVIEW:
Leading: ${parsed.data.clinicalState.leadingImpression}
Risk factors elicited: ${parsed.data.clinicalState.elicitedRiskFactors.join(", ") || "None explicitly recorded"}
Complications flagged: ${parsed.data.clinicalState.complicationsToScreen.join(", ") || "None"}
Remaining unelicited gaps: ${parsed.data.clinicalState.remainingCriticalGaps.join(", ") || "None"}` : "";
    const promptInput = [
      formatHistoryContext(dept, intake, turns, parsed.data.newSymptomsAdded),
      turns.length === 0 ? "\nNOTE: The student requested an Instant Diagnosis Report directly from the department-specific intake form before adaptive questioning. Do not invent missing answers; highlight key unasked history in unelicitedImportantHistory." : "",
      priorImpression,
      "",
      "Generate the complete enriched clinical diagnosis report including ICD-11 hint, triage disposition, 5 paragraph summary styles, differential matrix, diagnostic criteria check, educational management principles, prioritised investigations, and examiner viva Q&As as strict JSON."
    ].join("\n");
    try {
      const rawJson = await callGeminiWithRetry(ai, {
        model: CLINICAL_MODEL,
        input: promptInput,
        system_instruction: buildFinalReportSystemInstruction(dept),
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: FINAL_REPORT_JSON_SCHEMA
        },
        store: false
      });
      const validated = ClinicalReportResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        console.warn(
          "[clinical-ai] generate-report schema mismatch:",
          validated.error.issues.slice(0, 6).map((i) => `${i.path.join(".")}:${i.code}`)
        );
        return res.status(502).json({
          error: {
            code: "AI_SCHEMA_MISMATCH",
            message: "The AI returned an incomplete clinical report. Please retry."
          }
        });
      }
      const report = validated.data;
      if (deterministicRedFlag && !report.urgentSafetyBanner?.active) {
        report.urgentSafetyBanner = {
          active: true,
          urgency: deterministicRedFlag.urgency,
          message: deterministicRedFlag.message
        };
      }
      return res.json(report);
    } catch (err) {
      return sendGeminiError(res, err);
    }
  });
  return router;
}

// api/_vercel-entry.ts
import express5 from "express";
function resolveEnvironment() {
  const explicit = process.env.CASEQUILL_ENV?.trim().toLowerCase();
  if (explicit === "production") return "production";
  if (explicit === "staging") return "staging";
  if (process.env.VERCEL_ENV === "production") return "production";
  if (process.env.VERCEL_ENV === "preview") return "staging";
  return "local";
}
function resolveAllowedOrigins() {
  const origins = /* @__PURE__ */ new Set();
  const configured = process.env.API_ALLOWED_ORIGINS ?? "";
  for (const item of configured.split(",")) {
    const trimmed = item.trim();
    if (trimmed) origins.add(trimmed);
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) origins.add(appUrl);
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) origins.add(`https://${vercelUrl}`);
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) origins.add(`https://${vercelProdUrl}`);
  if (origins.size === 0) {
    origins.add("http://localhost:3000");
  }
  return Array.from(origins);
}
var supabaseUrl = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
var supabaseAnonKey = (process.env.SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
var supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
var { app: coreApp } = createCaseQuillApiApp({
  verifyToken: supabaseConfigured ? createSupabaseTokenVerifier({ url: supabaseUrl, anonKey: supabaseAnonKey }) : () => null,
  defaultPlanTier: "free",
  paymentWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.PAYMENT_WEBHOOK_SECRET,
  allowedOrigins: resolveAllowedOrigins(),
  environment: resolveEnvironment(),
  releaseVersion: process.env.CASEQUILL_RELEASE_VERSION ?? "0.2.0-vercel",
  maintenanceMode: () => process.env.CASEQUILL_MAINTENANCE_MODE === "true",
  checkDatabaseReady: supabaseConfigured ? () => checkSupabaseReadiness({ url: supabaseUrl, anonKey: supabaseAnonKey }) : async () => false,
  supabaseConfigured,
  aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  onLog: (entry) => {
    console.log(JSON.stringify(entry));
  }
});
var app = express5();
app.disable("x-powered-by");
app.use(
  express5.json({
    limit: "512kb",
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString("utf8");
    }
  })
);
app.use("/api/clinical", createClinicalAiRouter());
app.use(coreApp);
var caseQuillVercelApp = app;
function handler(req, res) {
  return app(req, res);
}
export {
  caseQuillVercelApp,
  handler as default
};
