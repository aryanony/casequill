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
  'fact_sign',
  'complaints_list',
  'investigations_list',
]);
export type FieldInputType = z.infer<typeof FieldInputTypeSchema>;

export const FieldRequirementSchema = z.enum(['required', 'optional', 'conditional']);
export type FieldRequirement = z.infer<typeof FieldRequirementSchema>;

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
    applicableFactStates: z.array(FactStateSchema).min(2),
    primaryFactStates: z.array(FactStateSchema).min(2).max(4).optional(),
    unit: z.string().optional(),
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
    isUserWrittenOnly: z.boolean().optional(),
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
    caseType: CaseTypeSchema,
    version: z.number().int().positive(),
    reviewStatus: ReviewStatusSchema,
    reviewNotice: z.string().min(1),
    authorRole: z.string().min(1),
    reviewerRole: z.string().nullable(),
    reviewDate: z.string().nullable(),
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
