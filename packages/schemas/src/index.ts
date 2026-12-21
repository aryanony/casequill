import { z } from 'zod';

/**
 * Exact 9 clinical fact states defined in PRD Section 8.
 * Rule: Blank (not_entered) NEVER converts to negative or normal.
 */
export const FACT_STATES = [
  'present',
  'negative',
  'not_entered',
  'not_asked',
  'not_examined',
  'not_available',
  'not_applicable',
  'needs_review',
  'conflicting',
] as const;

export const FactStateSchema = z.enum(FACT_STATES);
export type FactState = z.infer<typeof FactStateSchema>;

/**
 * Exact 6 save-state codes mapped to PRD Section 5 labels.
 * Ambiguous "Saved" is strictly disallowed.
 */
export const SAVE_STATE_CODES = [
  'saved_on_phone',
  'syncing',
  'synced',
  'sync_paused',
  'sync_needs_attention',
  'conflict_saved_as_copy',
] as const;

export const SaveStateCodeSchema = z.enum(SAVE_STATE_CODES);
export type SaveStateCode = z.infer<typeof SaveStateCodeSchema>;

export const CaseStatusSchema = z.enum(['draft', 'in_progress', 'ready', 'archived']);
export type CaseStatus = z.infer<typeof CaseStatusSchema>;

export const CaseTypeSchema = z.enum(['long', 'short', 'quick']);
export type CaseType = z.infer<typeof CaseTypeSchema>;

export const ReviewStatusSchema = z.enum(['draft', 'review_pending', 'approved', 'retired']);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const UserRoleSchema = z.enum(['student', 'intern', 'postgraduate', 'doctor']);
export type UserRole = z.infer<typeof UserRoleSchema>;

/**
 * Exact 20 stable API error codes defined in PRD Section 10.
 */
export const ERROR_CODES = [
  'AUTH_REQUIRED',
  'AUTH_INVALID',
  'ACCOUNT_NOT_ELIGIBLE',
  'CASE_NOT_FOUND',
  'CASE_NOT_OWNED',
  'CASE_VERSION_CONFLICT',
  'CASE_VALIDATION_FAILED',
  'TEMPLATE_NOT_FOUND',
  'TEMPLATE_VERSION_RETIRED',
  'TEMPLATE_NOT_APPROVED',
  'FACT_STATE_INVALID',
  'SYNC_OPERATION_DUPLICATE',
  'SYNC_REQUIRES_REVIEW',
  'EXPORT_FAILED',
  'CONSENT_REQUIRED',
  'AI_DISABLED',
  'AI_QUOTA_EXCEEDED',
  'AI_PROVIDER_UNAVAILABLE',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;

export const ApiErrorCodeSchema = z.enum(ERROR_CODES);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorSchema = z
  .object({
    code: ApiErrorCodeSchema,
    message: z.string().min(1),
    requestId: z.string().min(1),
  })
  .strict();
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const FieldInputTypeSchema = z.enum([
  'text',
  'textarea',
  'number',
  'range_slider',
  'bp_pair',
  'fact_sign',
  'complaints_list',
  'investigations_list',
  'segmented',
  'radio_inline',
  'radio_cards',
  'checkbox_group',
  'multi_chips',
  'select',
  'date',
  'duration',
  'laterality',
  'region_select',
]);
export type FieldInputType = z.infer<typeof FieldInputTypeSchema>;

export const FieldRequirementSchema = z.enum(['required', 'optional', 'conditional']);
export type FieldRequirement = z.infer<typeof FieldRequirementSchema>;

export const FieldImportanceSchema = z.enum([
  'essential',
  'recommended',
  'optional',
  'conditional',
]);
export type FieldImportance = z.infer<typeof FieldImportanceSchema>;

export const FieldOptionSchema = z
  .object({
    value: z.string().min(1).max(120),
    label: z.string().min(1).max(160),
    helpText: z.string().max(240).optional(),
  })
  .strict();
export type FieldOption = z.infer<typeof FieldOptionSchema>;

export const ConditionalRuleSchema = z
  .object({
    fieldId: z.string().min(1),
    equals: z.union([z.string(), z.array(z.string()).min(1)]).optional(),
    isState: z.array(FactStateSchema).min(1).optional(),
  })
  .strict();
export type ConditionalRule = z.infer<typeof ConditionalRuleSchema>;

export const ReportProfileIdSchema = z.enum([
  'full_case_sheet',
  'concise_summary',
  'history_only',
  'examination_only',
  'investigations_only',
  'isbar_handover',
  'blank_template',
]);
export type ReportProfileId = z.infer<typeof ReportProfileIdSchema>;

export const ExportFormatSchema = z.enum([
  'pdf_print',
  'txt',
  'md',
  'json',
  'csv',
  'html',
]);
export type ExportFormat = z.infer<typeof ExportFormatSchema>;

export const ExtendedCaseTypeSchema = z.enum([
  'long',
  'short',
  'quick',
  'history',
  'examination',
  'followup',
  'presentation',
  'handover',
  'custom',
]);
export type ExtendedCaseType = z.infer<typeof ExtendedCaseTypeSchema>;

export const DepartmentCatalogueEntrySchema = z
  .object({
    slug: z.string().min(2).max(64),
    name: z.string().min(2).max(100),
    shortLabel: z.string().min(2).max(40),
    description: z.string().min(4).max(260),
    iconKey: z.string().min(2).max(40),
    accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    status: z.enum(['available', 'planned']),
    sensitivityNote: z.string().max(240).optional(),
    templateIds: z.array(z.string().min(1)),
  })
  .strict();
export type DepartmentCatalogueEntry = z.infer<typeof DepartmentCatalogueEntrySchema>;

export const OutputMappingSchema = z.enum([
  'case_sheet',
  'isbar_identify',
  'isbar_situation',
  'isbar_background',
  'isbar_assessment',
  'isbar_request',
  'cue_complaints',
  'cue_vitals',
  'cue_positives',
  'cue_negatives',
  'presentation',
]);
export type OutputMapping = z.infer<typeof OutputMappingSchema>;

export const TemplateFieldSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/, 'Stable lowercase dotted field ID required'),
    label: z.string().min(1),
    helpText: z.string().optional(),
    placeholder: z.string().optional(),
    sectionId: z.string().min(1),
    inputType: FieldInputTypeSchema,
    requirement: FieldRequirementSchema,
    importance: FieldImportanceSchema.optional(),
    applicableFactStates: z.array(FactStateSchema).min(2),
    primaryFactStates: z.array(FactStateSchema).min(2).max(4).optional(),
    unit: z.string().optional(),
    durationUnits: z.array(z.string().min(1)).optional(),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    step: z.number().positive().finite().optional(),
    milestones: z.array(z.number().finite()).optional(),
    quickPresets: z.array(z.string().min(1).max(80)).optional(),
    options: z.array(FieldOptionSchema).optional(),
    conditionalRule: ConditionalRuleSchema.optional(),
    sensitive: z.boolean().optional(),
    displayOrder: z.number().int().positive(),
    outputMappings: z.array(OutputMappingSchema),
    sharingSensitivity: z.enum(['standard', 'caution_identifier']),
    allowDetailNote: z.boolean().optional(),
  })
  .strict();
export type TemplateField = z.infer<typeof TemplateFieldSchema>;

export const TemplateSectionSchema = z
  .object({
    id: z.string().min(1),
    order: z.number().int().positive(),
    title: z.string().min(1),
    shortTitle: z.string().min(1),
    description: z.string().min(1),
    category: z.enum(['history', 'examination', 'investigations', 'summary', 'other']).optional(),
    isUserWrittenOnly: z.boolean().optional(),
    isSensitive: z.boolean().optional(),
  })
  .strict();
export type TemplateSection = z.infer<typeof TemplateSectionSchema>;

export const TemplateDefinitionSchema = z
  .object({
    templateId: z.string().min(1),
    departmentSlug: z.string().min(1),
    departmentName: z.string().min(1),
    slug: z.string().min(1),
    name: z.string().min(1),
    description: z.string().max(300).optional(),
    caseType: CaseTypeSchema,
    extendedCaseType: ExtendedCaseTypeSchema.optional(),
    version: z.number().int().positive(),
    reviewStatus: ReviewStatusSchema,
    reviewNotice: z.string().min(1),
    authorRole: z.string().min(1),
    reviewerRole: z.string().nullable(),
    reviewDate: z.string().nullable(),
    supportedReportProfiles: z.array(ReportProfileIdSchema).optional(),
    sections: z.array(TemplateSectionSchema).min(1),
    fields: z.array(TemplateFieldSchema).min(1),
  })
  .strict();
export type TemplateDefinition = z.infer<typeof TemplateDefinitionSchema>;

export const ComplaintEntrySchema = z
  .object({
    id: z.string().min(1),
    complaint: z.string().max(300),
    duration: z.string().max(120),
  })
  .strict();
export type ComplaintEntry = z.infer<typeof ComplaintEntrySchema>;

export const InvestigationEntrySchema = z
  .object({
    id: z.string().min(1),
    testName: z.string().max(160),
    resultText: z.string().max(300),
    unit: z.string().max(32).optional(),
    enteredDate: z.string().max(40).optional(),
  })
  .strict();
export type InvestigationEntry = z.infer<typeof InvestigationEntrySchema>;

export const FactValueSchema = z.union([
  z.string().max(5000),
  z.number().finite(),
  z.array(ComplaintEntrySchema),
  z.array(InvestigationEntrySchema),
  z.null(),
]);
export type FactValue = z.infer<typeof FactValueSchema>;

export const CaseFactSchema = z
  .object({
    fieldId: z.string().min(1),
    factState: FactStateSchema,
    value: FactValueSchema,
    detailNote: z.string().max(500).optional(),
    unit: z.string().max(32).optional(),
    source: z.enum(['user_manual', 'synthetic_fixture']),
    updatedAt: z.string().min(1),
  })
  .strict();
export type CaseFact = z.infer<typeof CaseFactSchema>;

export const LocalCaseRecordSchema = z
  .object({
    id: z.string().min(1),
    caseRef: z.string().regex(/^CQ-[A-Z0-9]{3,6}-[MSQ]$/),
    title: z.string().max(200),
    templateId: z.string().min(1),
    templateVersion: z.number().int().positive(),
    caseType: CaseTypeSchema,
    status: CaseStatusSchema,
    saveState: SaveStateCodeSchema,
    isSyntheticSample: z.boolean(),
    derivedFromSampleId: z.string().nullable(),
    localRevision: z.number().int().positive(),
    serverVersion: z.number().int().nonnegative(),
    facts: z.record(z.string(), CaseFactSchema),
    openedCaseSheet: z.boolean(),
    acknowledgedMissingInfo: z.boolean(),
    exportedOrCopied: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();
export type LocalCaseRecord = z.infer<typeof LocalCaseRecordSchema>;

export const SyncOperationSchema = z
  .object({
    operationId: z.string().uuid(),
    entityType: z.enum(['case', 'case_fact', 'case_output']),
    entityId: z.string().min(1),
    baseServerVersion: z.number().int().nonnegative(),
    localRevision: z.number().int().positive(),
    createdAt: z.string().min(1),
    status: z.enum(['pending', 'paused_local_only', 'failed', 'synced']),
    retryCount: z.number().int().nonnegative().max(10),
  })
  .strict();
export type SyncOperation = z.infer<typeof SyncOperationSchema>;

export const ConsentPurposeSchema = z.enum([
  'analytics',
  'public_analytics',
  'ai',
  'notifications',
  'sharing',
]);
export type ConsentPurpose = z.infer<typeof ConsentPurposeSchema>;

export const LocalConsentRecordSchema = z
  .object({
    purpose: ConsentPurposeSchema,
    noticeVersion: z.string().min(1).max(40),
    decision: z.enum(['granted', 'denied', 'withdrawn']),
    capturedAt: z.string().min(1),
    withdrawnAt: z.string().nullable(),
  })
  .strict();
export type LocalConsentRecord = z.infer<typeof LocalConsentRecordSchema>;

export const SectionFeedbackSchema = z
  .object({
    id: z.string().min(1),
    templateId: z.string().min(1),
    templateVersion: z.number().int().positive(),
    sectionId: z.string().min(1),
    category: z.enum(['missing_field', 'wording_unclear', 'order_issue', 'clinical_suggestion']),
    note: z.string().min(1).max(400),
    createdAt: z.string().min(1),
  })
  .strict();
export type SectionFeedback = z.infer<typeof SectionFeedbackSchema>;

/**
 * Schema contract for future gated AI output (Gate 0: disabled in MVP).
 * Model self-certification is never trusted; independent verification required.
 */
export const AssistantDraftSchema = z
  .object({
    status: z.literal('draft'),
    task: z.enum(['wording_polish', 'organise_entered_facts']),
    sections: z.array(
      z
        .object({
          sectionId: z.string().min(1),
          text: z.string().min(1),
          sourceFieldIds: z.array(z.string().min(1)).min(1),
        })
        .strict(),
    ),
    missingInformation: z.array(
      z
        .object({
          fieldId: z.string().min(1),
          reason: z.enum([
            'not_entered',
            'not_asked',
            'not_examined',
            'not_available',
            'not_applicable',
          ]),
        })
        .strict(),
    ),
    possibleContradictions: z.array(
      z
        .object({
          fieldIds: z.array(z.string().min(1)).min(2),
          explanation: z.string().min(1),
        })
        .strict(),
    ),
    unsupportedClaims: z.array(z.string()),
    requiresHumanReview: z.literal(true),
  })
  .strict();
export type AssistantDraft = z.infer<typeof AssistantDraftSchema>;

/**
 * Storage, History, Backup, Sync Conflict & Freemium Plan Schemas.
 */
export const PlanTierSchema = z.enum(['free', 'starter', 'plus', 'pro', 'institution_future']);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const SubscriptionStatusSchema = z.enum([
  'active',
  'grace',
  'past_due',
  'cancelled',
  'expired',
  'downgraded_read_only',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const BillingIntervalSchema = z.enum(['monthly', 'yearly', 'forever']);
export type BillingInterval = z.infer<typeof BillingIntervalSchema>;

export const TaxDisplayModeSchema = z.enum([
  'exclusive_gst',
  'inclusive_gst',
  'tax_exempt',
]);
export type TaxDisplayMode = z.infer<typeof TaxDisplayModeSchema>;

export const FeatureAvailabilitySchema = z.enum(['available', 'planned', 'disabled']);
export type FeatureAvailability = z.infer<typeof FeatureAvailabilitySchema>;

export const FeatureCategorySchema = z.enum([
  'workspace',
  'storage_sync',
  'backup_recovery',
  'exports',
  'support',
]);
export type FeatureCategory = z.infer<typeof FeatureCategorySchema>;

export const FeatureDefinitionSchema = z
  .object({
    id: z.string().min(2).max(64),
    key: z
      .string()
      .regex(/^[a-z][a-z0-9_]{1,60}$/, 'Reusable lowercase snake_case feature key required'),
    name: z.string().min(2).max(120),
    description: z.string().min(4).max(300),
    category: FeatureCategorySchema,
    iconKey: z.string().min(1).max(40),
    unitLabel: z.string().max(40).default(''),
    enabled: z.boolean().default(true),
    availability: FeatureAvailabilitySchema.default('available'),
    displayOrder: z.number().int().positive(),
  })
  .strict();
export type FeatureDefinition = z.infer<typeof FeatureDefinitionSchema>;

export const PlanFeatureEntitlementSchema = z
  .object({
    featureKey: z.string().min(2).max(64),
    enabled: z.boolean(),
    quotaValue: z.number().nonnegative().nullable().default(null),
    quotaUnit: z.string().max(32).nullable().default(null),
    retentionDays: z.number().int().nonnegative().nullable().default(null),
    displayValue: z.string().min(1).max(80),
  })
  .strict();
export type PlanFeatureEntitlement = z.infer<typeof PlanFeatureEntitlementSchema>;

export const PlanPriceConfigSchema = z
  .object({
    currency: z.literal('INR').default('INR'),
    monthlyPriceInr: z.number().nonnegative(),
    yearlyPriceInr: z.number().nonnegative(),
    taxDisplayMode: TaxDisplayModeSchema.default('exclusive_gst'),
    gstRatePct: z.number().min(0).max(28).default(18),
    promoLabel: z.string().max(60).nullable().default(null),
    promoDiscountPct: z.number().min(0).max(90).default(0),
    promoExpiresAt: z.string().nullable().default(null),
  })
  .strict();
export type PlanPriceConfig = z.infer<typeof PlanPriceConfigSchema>;

export const PlanVisibilitySchema = z.enum(['draft', 'preview', 'published', 'archived']);
export type PlanVisibility = z.infer<typeof PlanVisibilitySchema>;

export const DynamicPlanConfigSchema = z
  .object({
    id: PlanTierSchema,
    slug: z.string().min(2).max(40),
    name: z.string().min(2).max(120),
    shortLabel: z.string().min(2).max(60),
    tagline: z.string().min(4).max(240),
    audienceSubtitle: z.string().max(160).default(''),
    badgeLabel: z.string().max(40).nullable().default(null),
    recommended: z.boolean().default(false),
    displayOrder: z.number().int().positive(),
    visibility: PlanVisibilitySchema.default('published'),
    isEnabledInMvp: z.boolean(),
    ctaLabel: z.string().min(2).max(60),
    pricing: PlanPriceConfigSchema,
    cloudSyncEnabled: z.boolean(),
    cloudBackupEnabled: z.boolean(),
    multiDeviceEnabled: z.boolean(),
    maxActiveCases: z.number().int().positive(),
    maxLocalCasesSoftLimit: z.number().int().positive(),
    cloudStorageQuotaBytes: z.number().int().nonnegative(),
    maxActiveDevices: z.number().int().nonnegative(),
    localSnapshotLimitPerCase: z.number().int().nonnegative(),
    cloudSnapshotLimitPerCase: z.number().int().nonnegative(),
    backupRetentionDays: z.number().int().nonnegative(),
    deletedRecoveryDays: z.number().int().nonnegative(),
    advancedExportsEnabled: z.boolean(),
    bulkExportEnabled: z.boolean(),
    prioritySupportEnabled: z.boolean(),
    highlights: z.array(z.string().min(2).max(200)).min(1),
    featureEntitlements: z.record(z.string(), PlanFeatureEntitlementSchema).default({}),
  })
  .strict();
export type DynamicPlanConfig = z.infer<typeof DynamicPlanConfigSchema>;

export const PricingFaqItemSchema = z
  .object({
    id: z.string().min(1).max(64),
    question: z.string().min(4).max(240),
    answer: z.string().min(8).max(800),
    category: z.string().min(2).max(40),
  })
  .strict();
export type PricingFaqItem = z.infer<typeof PricingFaqItemSchema>;

export const PricingDisplayCopySchema = z
  .object({
    heroHeadline: z.string().min(4).max(200),
    heroSubheadline: z.string().min(4).max(400),
    valuePillars: z.array(z.string().min(2).max(80)).min(2).max(6),
    taxNotice: z.string().min(4).max(260),
    trustNotice: z.string().min(4).max(360),
    comparisonFootnote: z.string().min(4).max(360),
    closingCtaHeadline: z.string().min(4).max(160),
    closingCtaSubtext: z.string().min(4).max(300),
    faqs: z.array(PricingFaqItemSchema).min(1),
  })
  .strict();
export type PricingDisplayCopy = z.infer<typeof PricingDisplayCopySchema>;

export const PricingCatalogueBundleSchema = z
  .object({
    publicationId: z.string().min(1),
    version: z.number().int().positive(),
    status: z.enum(['draft', 'published']),
    publishedAt: z.string().nullable(),
    updatedAt: z.string().min(1),
    updatedByHash: z.string().nullable().default(null),
    displayCopy: PricingDisplayCopySchema,
    plans: z.array(DynamicPlanConfigSchema).min(1),
    features: z.array(FeatureDefinitionSchema).min(1),
  })
  .strict();
export type PricingCatalogueBundle = z.infer<typeof PricingCatalogueBundleSchema>;

export const CouponTypeSchema = z.enum(['percent', 'flat_inr']);
export type CouponType = z.infer<typeof CouponTypeSchema>;

export const CouponDefinitionSchema = z
  .object({
    code: z.string().min(3).max(32),
    description: z.string().min(2).max(200),
    discountType: CouponTypeSchema,
    discountValue: z.number().positive(),
    applicablePlans: z.array(PlanTierSchema).min(1),
    applicableIntervals: z.array(z.enum(['monthly', 'yearly'])).min(1),
    active: z.boolean().default(true),
    maxRedemptions: z.number().int().positive().nullable().default(null),
    redemptionCount: z.number().int().nonnegative().default(0),
    validFrom: z.string().nullable().default(null),
    expiresAt: z.string().nullable().default(null),
  })
  .strict();
export type CouponDefinition = z.infer<typeof CouponDefinitionSchema>;

export const PaymentTransactionStatusSchema = z.enum([
  'created',
  'authorized',
  'captured',
  'failed',
  'refunded',
  'voided',
]);
export type PaymentTransactionStatus = z.infer<typeof PaymentTransactionStatusSchema>;

export const PaymentTransactionRecordSchema = z
  .object({
    transactionId: z.string().min(4),
    ownerId: z.string().min(2),
    subscriptionId: z.string().min(2),
    orderId: z.string().min(2),
    provider: z.enum(['razorpay_sandbox', 'razorpay_live', 'admin_override']),
    planTier: PlanTierSchema,
    billingInterval: BillingIntervalSchema,
    currency: z.literal('INR').default('INR'),
    baseAmountInr: z.number().nonnegative(),
    discountInr: z.number().nonnegative(),
    taxInr: z.number().nonnegative(),
    totalAmountInr: z.number().nonnegative(),
    refundedAmountInr: z.number().nonnegative().default(0),
    couponCode: z.string().nullable().default(null),
    status: PaymentTransactionStatusSchema,
    failureReason: z.string().nullable().default(null),
    createdAt: z.string().min(1),
    settledAt: z.string().nullable().default(null),
  })
  .strict();
export type PaymentTransactionRecord = z.infer<typeof PaymentTransactionRecordSchema>;

export const InvoiceRecordSchema = z
  .object({
    invoiceId: z.string().min(4),
    invoiceNumber: z.string().min(4),
    ownerId: z.string().min(2),
    transactionId: z.string().min(4),
    planTier: PlanTierSchema,
    planName: z.string().min(2),
    billingInterval: BillingIntervalSchema,
    currency: z.literal('INR').default('INR'),
    subtotalInr: z.number().nonnegative(),
    discountInr: z.number().nonnegative(),
    taxInr: z.number().nonnegative(),
    totalInr: z.number().nonnegative(),
    taxMode: TaxDisplayModeSchema,
    status: z.enum(['issued', 'paid', 'refunded', 'void']),
    issuedAt: z.string().min(1),
  })
  .strict();
export type InvoiceRecord = z.infer<typeof InvoiceRecordSchema>;

export const LocalSaveHealthSchema = z.enum([
  'idle',
  'saving',
  'saved_on_device',
  'save_failed',
  'storage_nearly_full',
]);
export type LocalSaveHealth = z.infer<typeof LocalSaveHealthSchema>;

export const SnapshotOriginSchema = z.enum([
  'autosave',
  'milestone',
  'manual_checkpoint',
  'pre_restore',
  'conflict_backup',
  'import',
]);
export type SnapshotOrigin = z.infer<typeof SnapshotOriginSchema>;

export const CaseVersionSnapshotSchema = z
  .object({
    id: z.string().min(1),
    caseId: z.string().min(1),
    caseRef: z.string().min(1),
    title: z.string().max(200),
    caseStatus: CaseStatusSchema,
    caseType: CaseTypeSchema,
    localRevision: z.number().int().positive(),
    facts: z.record(z.string(), CaseFactSchema),
    contentHash: z.string().min(8).max(128),
    origin: SnapshotOriginSchema,
    summaryLabel: z.string().min(1).max(200),
    restoredFromSnapshotId: z.string().nullable().default(null),
    isProtected: z.boolean().default(false),
    sizeBytes: z.number().int().nonnegative(),
    createdAt: z.string().min(1),
  })
  .strict();
export type CaseVersionSnapshot = z.infer<typeof CaseVersionSnapshotSchema>;

export const LocalDeletedCaseSchema = z
  .object({
    caseId: z.string().min(1),
    record: LocalCaseRecordSchema,
    deletedAt: z.string().min(1),
    expiresAt: z.string().min(1),
    deleteReason: z.string().max(160).default('user_deleted'),
  })
  .strict();
export type LocalDeletedCase = z.infer<typeof LocalDeletedCaseSchema>;

export const RegisteredDeviceSchema = z
  .object({
    deviceId: z.string().min(4).max(80),
    deviceName: z.string().min(1).max(120),
    platform: z.string().min(1).max(60),
    browser: z.string().min(1).max(60),
    lastActiveAt: z.string().min(1),
    isCurrent: z.boolean(),
    revokedAt: z.string().nullable().default(null),
  })
  .strict();
export type RegisteredDevice = z.infer<typeof RegisteredDeviceSchema>;

export const ConflictResolutionChoiceSchema = z.enum([
  'keep_local',
  'keep_cloud',
  'manual_merge',
  'save_both',
]);
export type ConflictResolutionChoice = z.infer<typeof ConflictResolutionChoiceSchema>;

export const LocalBackupExportV3Schema = z
  .object({
    schema: z.literal('casequill.local_export.v3'),
    backupId: z.string().min(1),
    exportedAt: z.string().min(1),
    integritySha256: z.string().min(16).max(128),
    notice: z.string().min(1),
    cases: z.array(LocalCaseRecordSchema),
    deletedCases: z.array(LocalDeletedCaseSchema).default([]),
    snapshots: z.array(CaseVersionSnapshotSchema).default([]),
    consentRecords: z.array(LocalConsentRecordSchema).default([]),
    sectionFeedback: z.array(SectionFeedbackSchema).default([]),
    pendingSyncOperationCount: z.number().int().nonnegative().default(0),
  })
  .strict();
export type LocalBackupExportV3 = z.infer<typeof LocalBackupExportV3Schema>;

// ============================================================================
// Stage 20 — Viral Growth, Student Referral, Affiliate & Campus Ambassador
// ============================================================================

export const AffiliateTierSchema = z.enum([
  'campus_ambassador',
  'standard_affiliate',
  'approved_creator_partner',
  'institutional_partner',
]);
export type AffiliateTier = z.infer<typeof AffiliateTierSchema>;

export const AmbassadorLevelSchema = z.enum([
  'campus_representative',
  'campus_ambassador',
  'senior_campus_ambassador',
  'regional_ambassador',
]);
export type AmbassadorLevel = z.infer<typeof AmbassadorLevelSchema>;

export const AttributionConflictPolicySchema = z.enum([
  'first_touch_preserved',
  'referral_for_preview_affiliate_for_sale',
  'explicit_last_touch_pre_signup',
]);
export type AttributionConflictPolicy = z.infer<typeof AttributionConflictPolicySchema>;

export const GrowthReferralStatusSchema = z.enum([
  'clicked',
  'signed_up',
  'verified_onboarded',
  'preview_active',
  'paid_pending_review',
  'qualified',
  'flagged_review',
  'reversed',
  'expired',
]);
export type GrowthReferralStatus = z.infer<typeof GrowthReferralStatusSchema>;

export const LedgerEntryStatusSchema = z.enum([
  'pending',
  'approved',
  'paid_or_redeemed',
  'rejected',
  'reversed',
]);
export type LedgerEntryStatus = z.infer<typeof LedgerEntryStatusSchema>;

export const ReferralMilestoneRuleSchema = z
  .object({
    threshold: z.number().int().min(1).max(1000),
    title: z.string().trim().min(2).max(80),
    badgeCode: z.string().trim().min(2).max(40),
    bonusPreviewDays: z.number().int().min(0).max(90),
    bonusWalletInrPaise: z.number().int().min(0).max(5_000_000),
    campusRecognitionLabel: z.string().trim().max(120).nullable().default(null),
    earlyAccessEnabled: z.boolean().default(false),
    active: z.boolean().default(true),
  })
  .strict();
export type ReferralMilestoneRule = z.infer<typeof ReferralMilestoneRuleSchema>;

export const GrowthProgrammeConfigSchema = z
  .object({
    version: z.number().int().positive(),
    referralProgrammeEnabled: z.boolean(),
    affiliateProgrammeEnabled: z.boolean(),
    ambassadorProgrammeEnabled: z.boolean(),
    friendPreviewDays: z.number().int().min(0).max(60),
    friendPreviewPlanTier: PlanTierSchema,
    referrerRewardInrPaise: z.number().int().min(0).max(1_000_000),
    requireEmailVerification: z.boolean(),
    requireActivationBeforeReward: z.boolean(),
    requireFirstPaidForWalletReward: z.boolean(),
    refundReviewHoldDays: z.number().int().min(0).max(60),
    monthlyReferralRewardCapCount: z.number().int().min(1).max(500),
    maxWalletBalanceInrPaise: z.number().int().min(0).max(10_000_000),
    walletCreditExpiryDays: z.number().int().min(30).max(1095),
    referralAttributionWindowDays: z.number().int().min(1).max(180),
    affiliateAttributionWindowDays: z.number().int().min(1).max(180),
    attributionConflictPolicy: AttributionConflictPolicySchema,
    defaultCommissionBpsByTier: z.object({
      campus_ambassador: z.number().int().min(0).max(5000),
      standard_affiliate: z.number().int().min(0).max(5000),
      approved_creator_partner: z.number().int().min(0).max(6000),
      institutional_partner: z.number().int().min(0).max(6000),
    }),
    defaultCommissionDurationMonths: z.number().int().min(1).max(36),
    minimumPayoutInrPaise: z.number().int().min(10_000).max(5_000_000),
    payoutCycleLabel: z.string().trim().min(3).max(60),
    maxCommissionPerConversionInrPaise: z.number().int().min(0).max(5_000_000),
    eligibleCommissionPlans: z.array(PlanTierSchema),
    eligibleCommissionIntervals: z.array(BillingIntervalSchema),
    autoPayoutsEnabled: z.boolean(),
    programmeBudgetCapInrPaise: z.number().int().min(0).max(1_000_000_000),
    milestones: z.array(ReferralMilestoneRuleSchema).min(1),
    updatedAt: z.string().min(1),
    updatedByHash: z.string().min(1),
  })
  .strict();
export type GrowthProgrammeConfig = z.infer<typeof GrowthProgrammeConfigSchema>;

export const GrowthCampaignSchema = z
  .object({
    id: z.string().min(3).max(64),
    slug: z.string().regex(/^[a-z0-9-]+$/).min(3).max(64),
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(5).max(400),
    campaignType: z.enum([
      'launch_referral',
      'invite_batch',
      'campus_ambassador',
      'semester_start',
      'internship_prep',
      'creator_affiliate',
      'promo_credit',
      'community_partnership',
    ]),
    audience: z.string().trim().min(2).max(120),
    targetInstitution: z.string().trim().max(160).nullable().default(null),
    startAt: z.string().min(1),
    endAt: z.string().nullable().default(null),
    rewardType: z.enum(['wallet_credit_paise', 'plus_preview_days', 'affiliate_bonus_bps']),
    rewardValue: z.number().int().min(0).max(1_000_000),
    budgetInrPaise: z.number().int().min(0).max(1_000_000_000),
    spentInrPaise: z.number().int().min(0).default(0),
    maxRewards: z.number().int().min(1).max(100_000),
    issuedRewardsCount: z.number().int().min(0).default(0),
    eligiblePlans: z.array(PlanTierSchema),
    linkedCouponCode: z.string().trim().max(32).nullable().default(null),
    status: z.enum(['active', 'paused', 'expired']),
    createdAt: z.string().min(1),
  })
  .strict();
export type GrowthCampaign = z.infer<typeof GrowthCampaignSchema>;

export const AffiliateProfileSchema = z
  .object({
    affiliateId: z.string().min(4).max(64),
    ownerUserHash: z.string().min(4).max(64),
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
    tier: AffiliateTierSchema,
    status: z.enum(['pending', 'approved', 'paused', 'rejected', 'terminated']),
    referralCode: z.string().regex(/^CQ-[A-Z0-9-]{4,24}$/),
    personalCouponCode: z.string().trim().max(32).nullable().default(null),
    commissionBps: z.number().int().min(0).max(6000),
    commissionDurationMonths: z.number().int().min(1).max(36),
    payoutMethodVerified: z.boolean().default(false),
    payoutMethodType: z.enum(['upi', 'bank_neft', 'pending_verification']).default('pending_verification'),
    payoutHandleMasked: z.string().trim().max(64).default('Pending verification'),
    disclosureAccepted: z.boolean().default(true),
    createdAt: z.string().min(1),
    approvedAt: z.string().nullable().default(null),
  })
  .strict();
export type AffiliateProfile = z.infer<typeof AffiliateProfileSchema>;

export const CampusAmbassadorProfileSchema = z
  .object({
    ambassadorId: z.string().min(4).max(64),
    ownerUserHash: z.string().min(4).max(64),
    applicantName: z.string().trim().min(2).max(100),
    medicalCollege: z.string().trim().min(3).max(160),
    cityState: z.string().trim().min(2).max(100),
    academicCohort: z.enum(['mbbs_year_1_2', 'mbbs_year_3_final', 'intern_crri', 'pg_student', 'club_lead']),
    level: AmbassadorLevelSchema,
    status: z.enum(['pending', 'approved', 'paused', 'rejected']),
    referralCode: z.string().regex(/^CQ-[A-Z0-9-]{4,24}$/),
    commissionBps: z.number().int().min(0).max(5000),
    demosConductedCount: z.number().int().min(0).default(0),
    qualifiedReferralsCount: z.number().int().min(0).default(0),
    complianceConfirmed: z.boolean().default(true),
    requirementsCompletedForCert: z.boolean().default(false),
    certificateIssuedAt: z.string().nullable().default(null),
    certificateId: z.string().nullable().default(null),
    createdAt: z.string().min(1),
  })
  .strict();
export type CampusAmbassadorProfile = z.infer<typeof CampusAmbassadorProfileSchema>;

export const ReferralAttributionRecordSchema = z
  .object({
    attributionId: z.string().min(4).max(64),
    referredUserHash: z.string().min(4).max(64),
    referrerUserHash: z.string().min(4).max(64).nullable().default(null),
    affiliateId: z.string().nullable().default(null),
    ambassadorId: z.string().nullable().default(null),
    codeUsed: z.string().min(3).max(32),
    sourceChannel: z.enum(['referral', 'affiliate', 'campus_ambassador', 'campaign']),
    campaignId: z.string().nullable().default(null),
    status: GrowthReferralStatusSchema,
    attributionReason: z.string().min(4).max(240),
    riskFlags: z.array(z.string()).default([]),
    previewGrantedPlan: PlanTierSchema.nullable().default(null),
    previewExpiresAt: z.string().nullable().default(null),
    qualifiedPaidAmountInrPaise: z.number().int().min(0).default(0),
    createdAt: z.string().min(1),
    qualifiedAt: z.string().nullable().default(null),
    expiresAt: z.string().min(1),
  })
  .strict();
export type ReferralAttributionRecord = z.infer<typeof ReferralAttributionRecordSchema>;

export const RewardLedgerEntrySchema = z
  .object({
    entryId: z.string().min(4).max(64),
    beneficiaryUserHash: z.string().min(4).max(64),
    sourceAttributionId: z.string().nullable().default(null),
    idempotencyKey: z.string().min(6).max(120),
    rewardType: z.enum(['referral_wallet_credit', 'milestone_bonus', 'admin_adjustment', 'redemption_debit']),
    amountInrPaise: z.number().int(),
    status: LedgerEntryStatusSchema,
    note: z.string().min(2).max(240),
    createdAt: z.string().min(1),
    approvedAt: z.string().nullable().default(null),
    settledAt: z.string().nullable().default(null),
    expiresAt: z.string().nullable().default(null),
    reversalRefId: z.string().nullable().default(null),
  })
  .strict();
export type RewardLedgerEntry = z.infer<typeof RewardLedgerEntrySchema>;

export const CommissionLedgerEntrySchema = z
  .object({
    entryId: z.string().min(4).max(64),
    affiliateId: z.string().min(4).max(64),
    sourceTransactionId: z.string().min(4).max(64),
    idempotencyKey: z.string().min(6).max(120),
    grossCollectedInrPaise: z.number().int().min(0),
    taxExcludedInrPaise: z.number().int().min(0),
    netCommissionableInrPaise: z.number().int().min(0),
    commissionBps: z.number().int().min(0).max(6000),
    commissionInrPaise: z.number().int(),
    status: LedgerEntryStatusSchema,
    payoutBatchId: z.string().nullable().default(null),
    reversalRefId: z.string().nullable().default(null),
    createdAt: z.string().min(1),
    approvedAt: z.string().nullable().default(null),
    settledAt: z.string().nullable().default(null),
  })
  .strict();
export type CommissionLedgerEntry = z.infer<typeof CommissionLedgerEntrySchema>;

export const PayoutRecordSchema = z
  .object({
    payoutId: z.string().min(4).max(64),
    affiliateId: z.string().min(4).max(64),
    periodLabel: z.string().min(3).max(40),
    totalInrPaise: z.number().int().min(0),
    payoutMethod: z.enum(['upi', 'bank_neft']),
    destinationMasked: z.string().min(3).max(80),
    status: z.enum(['queued', 'approved_manual_review', 'paid', 'rejected', 'held']),
    commissionEntryIds: z.array(z.string()),
    statementNumber: z.string().min(4).max(48),
    createdAt: z.string().min(1),
    approvedAt: z.string().nullable().default(null),
    paidAt: z.string().nullable().default(null),
    notes: z.string().max(240).default(''),
  })
  .strict();
export type PayoutRecord = z.infer<typeof PayoutRecordSchema>;

export const GrowthExperimentSchema = z
  .object({
    experimentId: z.string().min(3).max(64),
    name: z.string().trim().min(3).max(120),
    hypothesis: z.string().trim().min(10).max(320),
    principalVariable: z.enum([
      'referral_cta_placement',
      'share_message_wording',
      'friend_reward_days',
      'referrer_reward_amount',
      'milestone_structure',
      'referral_landing_copy',
      'affiliate_commission_tier',
      'ambassador_onboarding',
      'pricing_conversion_copy',
      'onboarding_completion_nudge',
    ]),
    audience: z.string().trim().min(2).max(120),
    primaryMetric: z.string().trim().min(2).max(120),
    controlLabel: z.string().trim().min(2).max(80),
    variantLabel: z.string().trim().min(2).max(80),
    evaluationWindowDays: z.number().int().min(7).max(90),
    status: z.enum(['draft', 'running', 'rolled_out', 'rolled_back']),
    controlExposures: z.number().int().min(0).default(0),
    controlConversions: z.number().int().min(0).default(0),
    variantExposures: z.number().int().min(0).default(0),
    variantConversions: z.number().int().min(0).default(0),
    createdAt: z.string().min(1),
  })
  .strict();
export type GrowthExperiment = z.infer<typeof GrowthExperimentSchema>;

// ============================================================================
// Multi-Provider AI Gateway, BYOK Metadata & User AI Preference Schemas
// (Gate 0 locked for clinical data; zero raw secrets in read/client DTOs)
// ============================================================================

export const AiProviderTypeSchema = z.enum([
  'google_gemini',
  'openai',
  'anthropic',
  'openai_compatible',
]);
export type AiProviderType = z.infer<typeof AiProviderTypeSchema>;

export const AiConnectionStatusSchema = z.enum([
  'connected',
  'not_configured',
  'invalid_api_key',
  'unsupported_model',
  'insufficient_permissions',
  'rate_limited',
  'quota_exceeded',
  'provider_unavailable',
  'configuration_incomplete',
  'network_error',
  'gate_locked',
]);
export type AiConnectionStatus = z.infer<typeof AiConnectionStatusSchema>;

export const AiFeatureScopeSchema = z.enum([
  'synthetic_study_preview',
  'template_formatting_preview',
  'onboarding_help_preview',
  'system_eval_synthetic',
]);
export type AiFeatureScope = z.infer<typeof AiFeatureScopeSchema>;

export const AiProviderConfigPublicSchema = z
  .object({
    providerId: z.string().min(2).max(64),
    providerType: AiProviderTypeSchema,
    displayName: z.string().trim().min(2).max(80),
    enabled: z.boolean(),
    apiBaseUrl: z.string().trim().min(8).max(240),
    defaultModel: z.string().trim().min(2).max(120),
    allowedModels: z.array(z.string().trim().min(2).max(120)).min(1),
    timeoutMs: z.number().int().min(1000).max(60_000),
    maxRetries: z.number().int().min(0).max(3),
    priority: z.number().int().min(1).max(100),
    allowFallbackFrom: z.boolean().default(false),
    allowNonSensitiveSyntheticOnly: z.boolean().default(true),
    allowedScopes: z.array(AiFeatureScopeSchema),
    serverEnvVarName: z.string().trim().max(80).nullable().default(null),
    serverKeyConfigured: z.boolean().default(false),
    byokAllowed: z.boolean().default(true),
    officialDocsUrl: z.string().trim().max(240),
    apiKeyPortalUrl: z.string().trim().max(240),
    keyFormatHint: z.string().trim().max(120),
    billingResponsibilityNotice: z.string().trim().max(320),
    lastTestedAt: z.string().nullable().default(null),
    lastTestStatus: AiConnectionStatusSchema.default('not_configured'),
    lastTestLatencyMs: z.number().int().min(0).nullable().default(null),
    lastTestErrorSummary: z.string().max(240).nullable().default(null),
    updatedAt: z.string().min(1),
  })
  .strict();
export type AiProviderConfigPublic = z.infer<typeof AiProviderConfigPublicSchema>;

export const AiByokConnectionPublicSchema = z
  .object({
    connectionId: z.string().min(4).max(64),
    providerId: z.string().min(2).max(64),
    providerType: AiProviderTypeSchema,
    displayName: z.string().trim().min(2).max(80),
    selectedModel: z.string().trim().min(2).max(120),
    customBaseUrl: z.string().trim().max(240).nullable().default(null),
    keyFingerprintLast4: z.string().min(2).max(8),
    status: AiConnectionStatusSchema,
    lastTestedAt: z.string().nullable().default(null),
    lastErrorSummary: z.string().max(240).nullable().default(null),
    encryptionMode: z.enum(['aes_256_gcm_env', 'aes_256_gcm_ephemeral_local']),
    persistentAcrossRestarts: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();
export type AiByokConnectionPublic = z.infer<typeof AiByokConnectionPublicSchema>;

export const AiUserPreferencesSchema = z
  .object({
    responseDetailLevel: z.enum(['concise', 'balanced', 'detailed']).default('balanced'),
    formattingStyle: z.enum(['bulleted', 'structured_soap', 'checklist']).default('structured_soap'),
    preferredTone: z.enum(['academic_clinical', 'direct_ward', 'exam_viva']).default('academic_clinical'),
    preferredProviderId: z.string().trim().max(64).nullable().default(null),
    preferredModel: z.string().trim().max(120).nullable().default(null),
    allowFallbackWithinApprovedProviders: z.boolean().default(false),
    preferByokWhenConnected: z.boolean().default(true),
    updatedAt: z.string().min(1),
  })
  .strict();
export type AiUserPreferences = z.infer<typeof AiUserPreferencesSchema>;

export const AiFeedbackEventSchema = z
  .object({
    providerId: z.string().trim().min(2).max(64),
    model: z.string().trim().min(2).max(120),
    scope: AiFeatureScopeSchema,
    rating: z.enum(['helpful', 'needs_improvement', 'unsafe_or_inaccurate']),
    reasonCode: z
      .enum(['tone', 'length', 'formatting', 'clarity', 'speed', 'other_non_clinical'])
      .default('clarity'),
  })
  .strict();
export type AiFeedbackEvent = z.infer<typeof AiFeedbackEventSchema>;

export const StandardApiErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string().min(2).max(80),
        message: z.string().min(2).max(400),
        requestId: z.string().min(2).max(80).optional(),
        retryable: z.boolean().optional(),
      })
      .strict(),
  })
  .strict();
export type StandardApiError = z.infer<typeof StandardApiErrorSchema>;



