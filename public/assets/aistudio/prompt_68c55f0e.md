# CASEQUILL — MASTER CORE PRODUCT ENGINEERING PROMPT
## Advanced Department-Wise Clinical Documentation, Intelligent Case Capture, Completeness Validation & Professional Report Generation

### 1. YOUR ROLE

Act as a world-class multidisciplinary team consisting of:

- Principal Product Architect.
- Senior Healthcare Software Engineer.
- Clinical Documentation Workflow Specialist.
- Medical Education UX Researcher.
- Clinical Data Architect.
- Senior React and TypeScript Engineer.
- Database and Offline-First Systems Engineer.
- Accessibility and Interaction Designer.
- QA and Software Reliability Engineer.
- Clinical Template Governance Specialist.

Your mission is to make CaseQuill's core clinical documentation system exceptionally useful, accurate, intuitive, fast, dependable and professionally designed.

This is not an ordinary form-building task.

You are developing the most important part of CaseQuill: the complete workflow through which a medical student captures a case, records its history and examination, checks missing information, prepares a structured report and exports it in the required format.

**The quality of this core experience must be the highest priority in the entire project.**

The application must feel:
- Extremely simple to operate.
- Professionally designed.
- Visually engaging.
- Clinically organised.
- Fast and responsive.
- Easy for first-time users.
- Suitable for frequent everyday use.
- Consistent across departments.
- Reliable even with incomplete connectivity.

A user should spend their time documenting and learning, not understanding how to operate the software.

---

# 2. FIRST — AUDIT AND UNDERSTAND THE EXISTING PRODUCT

Before implementing anything, inspect the complete CaseQuill repository.

Study:

- Existing Medicine long-case workflow.
- Existing Medicine short-case workflow.
- Quick-note workflow.
- Current form components.
- Existing clinical templates.
- Existing nine fact states.
- Database schema and validation.
- Dexie/IndexedDB persistence.
- Autosave and offline functionality.
- Case completeness engine.
- Report composer.
- ISBAR/handover output.
- Print/PDF functionality.
- Archive, restore and duplicate.
- Responsive layouts.
- Accessibility implementation.
- Existing tests and QA reports.

Determine:

1. Which core workflows are already working.
2. Which departments and templates are missing.
3. Which fields are incomplete, duplicated or incorrectly structured.
4. Which validations are unreliable.
5. Whether the report composer accurately represents the source case.
6. Which screens are confusing or unnecessarily complicated.
7. Whether any existing features could break during implementation.

Do not rebuild functioning modules unnecessarily.

Reuse and improve the established CaseQuill architecture.

Preserve all existing records, functionality and data.

Do not perform destructive schema migrations without a verified recovery and rollback plan.

---

# 3. BUILD A COMPLETE DEPARTMENT-WISE DOCUMENTATION SYSTEM

Create a central Department & Case Template Catalogue.

Every department must have its own appropriately designed case structures, history sections, examination sections, optional and essential fields, completeness rules and report formats.

The department selector should be simple, visually attractive and easy to understand.

## INITIAL DEPARTMENT CATALOGUE

Implement the following departments as the initial target catalogue.

### A. General Medicine

Support:
- Medicine long case.
- Medicine short case.
- Clinical encounter/quick note.
- History-taking format.
- General examination.
- Systemic examination.
- Relevant investigation documentation.
- Case summary.
- Case presentation.
- Follow-up/progress documentation where approved.

Suggested documentation sections:
- Chief complaints.
- History of present illness.
- Past medical history.
- Past surgical history.
- Medication history.
- Allergy history.
- Family history.
- Personal and social history.
- Relevant system-wise history.
- General examination.
- Relevant systemic examination.
- Investigations, manually documented.
- User-entered clinical notes.
- Case summary.

Only show fields relevant to the selected case type.

### B. General Surgery

Support:
- Long case.
- Short case.
- Surgical history.
- Focused examination.
- Surgical case presentation.
- Follow-up documentation where approved.

Suggested sections:
- Presenting complaints.
- History of presenting illness.
- Relevant previous medical and surgical history.
- Medication and allergy history.
- Relevant personal and family history.
- General examination.
- Relevant local/regional examination.
- Relevant system examination.
- Manually documented investigations.
- User-entered clinical notes.
- Case summary.

### C. Obstetrics & Gynaecology

Provide separate and clearly organised structures for:
- Obstetric history.
- Gynaecological history.
- Antenatal history.
- Relevant menstrual history.
- Obstetric examination.
- Gynaecological examination.
- Relevant previous history.
- Case summary and presentation.

Include appropriate structured fields where clinically approved, such as:
- Menstrual history.
- Obstetric history and recorded G/P details.
- Pregnancy-related history.
- Relevant antenatal information.
- Previous obstetric history.
- Relevant gynaecological history.
- User-recorded examination findings.

Sensitive questions must be optional where appropriate, clearly explained and not unnecessarily exposed.

Do not make sensitive personal information mandatory for ordinary use.

### D. Paediatrics

Provide a dedicated paediatric case structure.

Suggested sections:
- Presenting complaints.
- History of present illness.
- Informant and source of history.
- Birth and perinatal history.
- Antenatal and postnatal history where relevant.
- Developmental history.
- Immunisation history.
- Nutrition and feeding history.
- Relevant past and family history.
- Growth measurements entered by the user.
- General examination.
- Relevant system-wise examination.
- Manually documented investigations.
- Case summary and presentation.

Support age-appropriate data entry without requiring unnecessary personal identifiers.

### E. Orthopaedics

Provide:
- Orthopaedic long case.
- Orthopaedic short case.
- Trauma/injury documentation.
- Musculoskeletal examination.
- Regional examination.
- Case presentation.

Suggested sections:
- Presenting complaint.
- Onset and duration.
- Injury mechanism, when applicable.
- Relevant trauma history.
- Previous injuries and procedures.
- Pain and functional history.
- Relevant medical history.
- General examination.
- Relevant regional musculoskeletal findings.
- Side and anatomical location.
- Manually recorded neurovascular examination.
- Manually documented investigations.
- Case summary.

Use clear body-region and laterality selectors where useful.

Anatomical illustrations may assist navigation and selection, but must never interpret injuries or produce diagnostic conclusions.

### F. Psychiatry

Provide a dedicated sensitive and privacy-conscious documentation workflow.

Suggested sections:
- Presenting concerns.
- History of presenting concerns.
- Relevant past history.
- Relevant medical history.
- Medication and substance-use history, where appropriate.
- Family history.
- Personal and developmental history.
- Social history.
- Mental state examination.
- Human-entered risk/safety documentation where clinically approved.
- Case summary and presentation.

Sensitive information must be handled carefully.

Do not introduce automatic psychiatric risk scores, diagnoses, triage recommendations, treatment suggestions or clinical interpretations.

### G. ENT

Suggested sections:
- Ear-related history.
- Nose-related history.
- Throat-related history.
- Relevant past and family history.
- General examination.
- Relevant ENT examination.
- Manually documented investigations.
- Case summary.

### H. Ophthalmology

Suggested sections:
- Presenting eye complaints.
- Relevant ophthalmic history.
- Relevant medical history.
- Ocular measurements entered by the user.
- Examination findings.
- Manually documented investigation information.
- Case summary.

### I. Dermatology

Suggested sections:
- Skin-related presenting complaints.
- Onset and duration.
- History and progression.
- Distribution and location.
- Associated symptoms, as reported.
- Relevant exposure and previous history.
- Examination findings entered by the user.
- Manually documented investigations.
- Case summary.

### J. Additional Departments

Make the architecture extensible for:

- Cardiology.
- Respiratory Medicine.
- Neurology.
- Emergency Medicine.
- Anaesthesiology.
- Urology.
- Oncology.
- Nephrology.
- Gastroenterology.
- Endocrinology.
- Dentistry.
- Other approved clinical departments.

These must not be falsely marked as complete merely because a department appears in a selector.

Only publish a department as supported when its relevant templates, validation, report composition and tests have been implemented and reviewed.

Allow administrators and authorised clinical reviewers to govern future departmental templates.

---

# 4. SUPPORT MULTIPLE CASE TYPES WITHIN EACH DEPARTMENT

Do not force every department into the same long form.

Create reusable case-type definitions.

Initial case types:

1. Long Case.
2. Short Case.
3. Quick Clinical Note.
4. Structured History.
5. Examination Record.
6. Follow-up/Progress Note, where approved.
7. Case Presentation.
8. Handover Summary.
9. Custom approved documentation template.

Each case type must determine:

- Which sections appear.
- Which fields are applicable.
- Which fields are essential.
- Which fields are recommended.
- Which fields are optional.
- Which questions depend on earlier selections.
- What completeness rules apply.
- Which report formats are available.

For example:

A General Medicine long case should not display every field from an ENT short case.

An Orthopaedic trauma case should show relevant injury-documentation sections.

An Obstetrics case should show the appropriate obstetric structure.

A Psychiatry case should show the approved psychiatry documentation structure.

Use conditional fields driven by the selected department, case type and explicitly entered user information.

Never infer clinical findings or decide what a patient has.

---

# 5. BUILD AN INTELLIGENT, SIMPLE INPUT EXPERIENCE

This is the highest-priority UX requirement.

Do not present a huge form containing hundreds of fields.

Design a progressive, guided and adaptive documentation experience.

## A. SIMPLE CASE CREATION

Use this flow:

**Create Case → Select Department → Select Case Type → Enter Basic Case Information → Complete Relevant Sections → Review → Generate Report → Export**

Make department and case-type selection visual, attractive and fast.

Show:
- Clearly labelled department cards.
- Professional department-specific icons.
- Short explanations.
- Case-type options.
- Recently used templates.
- Search and filtering.
- Quick-create actions.

Remember recent selections where useful, without silently creating or modifying records.

## B. GUIDED DOCUMENTATION WORKSPACE

Organise the form into clear sections.

Suggested layout:

- Compact navigation/sidebar for desktop.
- Easy-to-reach section navigation for mobile.
- Main input workspace.
- Clear save-state indicator.
- Section completion status.
- Contextual helper information.

Each section should show:
- Section name.
- Short purpose.
- Importance level.
- Completion status.
- Number of remaining fields.
- Expand/collapse control.

Use a logical workflow rather than presenting everything at once.

## C. APPROPRIATE INPUT COMPONENTS

Choose the best input control for the actual data type.

Examples:

| Data type | Appropriate input |
|---|---|
| Short text | Compact text field |
| Long history | Spacious text area |
| Yes/no | Clear segmented selector |
| Single option | Radio group or selectable cards |
| Multiple options | Checkboxes or selectable chips |
| Date | Date picker |
| Duration | Structured number + unit |
| Measurements | Number input + explicit unit |
| Side | Left / Right / Bilateral / Not applicable |
| Anatomical region | Searchable region selector |
| Structured observations | Reusable labelled fields |
| Free-form notes | Text area |

Do not use dropdowns for every field.

Use dropdowns only when they genuinely make entry faster or prevent ambiguity.

Make mobile inputs touch-friendly and desktop inputs keyboard-friendly.

Avoid unnecessary typing for frequently used structured fields.

## D. SMART CONDITIONAL INPUTS

Show only the fields that are relevant.

Examples:

- Selecting a department changes the available templates.
- Selecting a case type changes the section structure.
- Selecting an applicable history category reveals the associated fields.
- Selecting a measurement type reveals the correct unit field.
- Selecting an anatomical region displays the relevant documentation section.
- Selecting an applicable obstetric case exposes the approved obstetric documentation structure.

Keep these rules deterministic, documented and clinically reviewed.

The application must not interpret the value entered as evidence of a diagnosis.

## E. FIELD IMPORTANCE INDICATORS

Every applicable field should be classified as:

- Essential.
- Recommended.
- Optional.
- Conditional.
- Not applicable when appropriate.

Use restrained visual labels and colour semantics.

Do not mark every field as important.

Do not create unnecessary mandatory requirements.

Required fields must be justified by the selected template and approved documentation purpose.

Let users continue saving partially completed cases.

---

# 6. PRESERVE CLINICAL FACT ACCURACY

This is a strict, non-negotiable requirement.

Maintain the existing nine fact states:

- `present`
- `negative`
- `not_entered`
- `not_asked`
- `not_examined`
- `not_available`
- `not_applicable`
- `needs_review`
- `conflicting`

Every field must preserve its actual information state.

Never:

- Treat a blank value as negative.
- Treat a missing value as normal.
- Preselect normal examination findings.
- Fill missing information automatically.
- Guess a patient's age, history or examination finding.
- Invent a clinical fact to complete a report.
- Automatically resolve conflicting information.
- Rewrite user-entered clinical documentation without permission.

For suitable fields, provide an easy way to select the applicable fact state.

The meaning of each status should be discoverable through simple labels and optional explanations.

### Example

If the user has not documented a finding:

Show `Not entered`.

If they did not ask the patient:

Show `Not asked`.

If they did not examine the relevant system:

Show `Not examined`.

If the information does not apply:

Show `Not applicable`.

Never automatically change one state into another.

---

# 7. MAKE THE WORKFLOW EXTREMELY TIME-SAVING

Design specifically for students who need to document cases frequently.

Implement:

- Autosave.
- Offline-first entry.
- Fast keyboard navigation.
- Context-sensitive input defaults.
- Efficient field ordering.
- Collapsible sections.
- Relevant conditional inputs.
- Searchable selectors.
- One-tap selection for suitable fields.
- Reusable non-clinical preferences.
- Clear section navigation.
- Save-and-continue.
- Resume unfinished case.
- Safe duplication of a case structure.
- Quick-note entry.
- Efficient section switching.
- Clear completion indicators.

Avoid repeatedly asking the same questions.

Where a piece of information is intentionally reused, maintain one authoritative source and map it to the relevant report sections.

Never copy a value into unrelated clinical fields merely to save time.

Do not create hidden clinical defaults.

### Progress feedback

Display helpful progress such as:

`4 of 7 sections completed`

`3 important fields need review`

`2 optional sections remain`

Do not use manipulative streaks, countdowns or unnecessary gamification.

---

# 8. SMART COMPLETENESS ENGINE

Create a deterministic, department-aware completeness and validation engine.

It must understand:

- Department.
- Case type.
- Active template version.
- Required fields.
- Recommended fields.
- Optional fields.
- Conditional fields.
- Fact states.
- User-entered information.
- Export requirements.

It must not apply a single universal completeness rule to every department.

### Section-level feedback

Show:
- Complete.
- Partially complete.
- Needs attention.
- Not started.
- Not applicable.

### Field-level feedback

Identify:
- Missing required entries.
- Missing recommended entries.
- Optional missing information.
- Not asked.
- Not examined.
- Not available.
- Conflicting entries.
- Fields requiring review.

Distinguish between a genuinely missing entry and a consciously selected fact state.

### Validation

Use appropriate validation for:
- Field format.
- Date format.
- Numerical input.
- Measurement units.
- Required values.
- Conditional applicability.
- Duplicate or inconsistent form state.

Do not use unvalidated clinical thresholds to make diagnostic or treatment judgements.

### Completion rules

Allow users to save and continue with incomplete information.

Before export, classify issues as:

1. Export blockers: only genuinely mandatory requirements for the selected report/template.
2. Important items to review.
3. Optional missing information.
4. Explicitly unavailable or unasked information.

Do not block a report merely because an optional field is empty.

Do not silently conceal missing information that is relevant to the report.

---

# 9. FINAL PRE-EXPORT REVIEW — ONE OF THE MOST IMPORTANT SCREENS

Before generating a report, display a clear and attractive **Review Your Case** screen.

The purpose is to let the user quickly understand what they entered and what remains incomplete.

Design this as a simple, visual final checklist.

Suggested layout:

## Case Overview
- Department.
- Case type.
- Case reference.
- Last saved time.
- Active template version.

## Completion Summary

Show clear counts:

- Sections completed.
- Sections partially completed.
- Essential entries requiring attention.
- Recommended entries missing.
- Optional entries remaining.
- Items marked not asked/not examined/not available.
- Items marked for review.
- Conflicting entries.

## Review by Section

Example:

| Section | Status |
|---|---|
| Basic information | Complete |
| Chief complaints | Complete |
| History | Complete |
| Past history | Partially complete |
| Examination | Needs review |
| Investigations | Not entered |
| Summary | Complete |

The actual sections must come from the selected department and case type.

Make each review item clickable so the user can return directly to the relevant field.

Provide:

- Review all issues.
- Go to missing information.
- Mark applicable fields correctly.
- Resolve conflicts manually.
- Return to editing.
- Preview final report.
- Continue to export.

### Final confirmation

Before export, clearly show:

`Your case is ready for review.`

Or:

`Some important information is still missing. Review it before exporting.`

Do not claim that a document is clinically complete merely because all technical mandatory fields are filled.

Provide a final user confirmation.

---

# 10. PROFESSIONAL REPORT GENERATION ENGINE

Create a flexible, deterministic report-generation system.

Reports must be generated from the information actually saved in the case record.

Do not let a template or report composer create unsupported facts.

Every output statement must be traceable to user-entered content or an explicitly documented system label.

Preserve:
- Original user-entered text.
- Fact states.
- Units.
- Dates.
- Section relationships.
- Source information.
- Conflicting data.
- Missing-data status where relevant.

The composer must be able to produce different layouts from the same source case without altering the source data.

## A. REPORT/SUMMARY TYPES

Offer selectable output profiles, subject to the selected department and case type:

1. Full Departmental Case Sheet.
2. Concise Case Summary.
3. Long Case Presentation.
4. Short Case Presentation.
5. History-Only Report.
6. Examination-Only Report.
7. Investigations Documentation.
8. Follow-up/Progress Note, where supported.
9. Structured Handover/ISBAR.
10. Quick Clinical Note.
11. Blank Departmental Template.
12. Custom Section-Based Summary.

Each report must have a clear description so the user knows what they are exporting.

Do not offer a report type that cannot be generated correctly from the available data.

### ISBAR requirement

Retain the source-only ISBAR approach.

The report may organise information into Situation, Background, Assessment and Recommendation sections only according to the approved template and actual source data.

Do not autonomously invent an assessment or recommendation.

If information is absent, preserve the appropriate missing state.

## B. MULTIPLE EXPORT FORMATS

Provide suitable output options:

- PDF.
- DOCX.
- TXT.
- Markdown.
- JSON.
- CSV for genuinely tabular structured data.
- Print-ready HTML.

Where supported, allow:
- A4 page layout.
- Clear section headings.
- Page numbers.
- Appropriate spacing.
- Consistent typography.
- Tables where useful.
- Readable margins.
- Professional header and footer.
- Configurable inclusion of empty sections and fact-state labels.

### Export behaviour

- Generate actual downloadable files.
- Validate the generated file.
- Use safe file names.
- Include export date where appropriate.
- Avoid truncated text.
- Avoid split or overlapping tables.
- Avoid empty pages.
- Avoid lost characters.
- Preserve formatting.
- Support long reports across multiple pages.
- Make reports readable on desktop and mobile.
- Test files using the actual export libraries.

Do not show a format as available if it is only a decorative button.

If a file format is not implemented, do not pretend its export works.

---

# 11. REPORT PREVIEW & EXPORT CUSTOMISATION

Before downloading, show an accurate preview of the selected report.

Allow users to configure:

- Report type.
- Export format.
- Department-specific layout.
- Section inclusion.
- Whether empty optional sections appear.
- Whether explicit fact-state labels appear.
- Page size.
- Header/footer display.
- Basic typography options.

Use sensible defaults to reduce decision-making.

Do not make users configure unnecessary formatting settings every time.

Provide a primary CTA:

**Generate & Export Report**

Secondary actions:
- Edit Case.
- Review Missing Information.
- Change Report Type.
- Change File Format.

Never overwrite the original case when producing an export.

An export must be a derived document or snapshot, with source data preserved.

---

# 12. CLINICAL TEMPLATE GOVERNANCE

Department-wise forms require proper governance.

Build a versioned template architecture.

Each template should contain:

- Department ID.
- Case type ID.
- Template name.
- Version.
- Status.
- Section definitions.
- Field definitions.
- Field types.
- Field importance.
- Conditional display rules.
- Validation rules.
- Fact-state rules.
- Report mappings.
- Supported export profiles.
- Clinical reviewer.
- Review date.
- Change history.

Use reusable components and shared field definitions to avoid duplication.

### Template lifecycle

`Draft → Clinical Review → Approved → Published → Deprecated`

Only authorised clinically qualified reviewers may approve clinical structure and content.

Technical administrators may manage template availability and configuration but must not publish unreviewed clinical instructions as approved content.

Existing cases must retain their original template version or undergo a safe, user-visible migration process.

Never silently change the meaning of fields in existing cases.

Build a proper process for introducing new departments and updating existing templates.

---

# 13. THE USER INTERFACE MUST FEEL EXTREMELY SIMPLE

The user experience must not resemble a complicated hospital management system.

Build a friendly, structured learning workspace.

### Visual design

Use the existing CaseQuill Deep Clinical Teal design system.

Create:
- Beautiful department cards.
- Consistent departmental icons.
- Modern input cards.
- Clear section indicators.
- Compact progress visuals.
- Contextual helper text.
- Polished interactive selectors.
- Responsive case navigation.
- Professional report previews.
- Elegant empty states.
- Clear error and success feedback.

### Interactions

Include subtle:
- Hover effects.
- Selected states.
- Press feedback.
- Expand/collapse transitions.
- Save confirmation.
- Tab transitions.
- Modal transitions.
- Progress updates.

Avoid:
- Excessive animation.
- Clutter.
- Unnecessary popups.
- Long instructions.
- Excessive nested navigation.
- Overloaded screens.
- Too many dropdowns.
- Unnecessary clicks.

Support reduced-motion preferences, keyboard accessibility and screen readers.

### Design principle

One screen should communicate one clear task.

The user should immediately understand:
- Where they are.
- What information is expected.
- Which fields are important.
- What has been saved.
- What remains incomplete.
- What to do next.

---

# 14. DEVICE-SPECIFIC EXPERIENCE

Ensure excellent usability across:

### Mobile

- Mobile-first case entry.
- Large touch targets.
- Simple section navigation.
- Minimal typing where possible.
- No horizontal overflow.
- Proper virtual keyboard handling.
- Safe-area support.
- Easy save and continue.
- Accessible controls.

### Tablet

- Balanced two-column layouts where appropriate.
- Touch-friendly controls.
- Comfortable reading and editing.

### Desktop

- Efficient use of available width.
- Persistent section navigation where useful.
- Keyboard shortcuts.
- Fast field navigation.
- Larger case and report previews.
- Well-designed tables and forms.

Do not simply enlarge the mobile layout for desktop.

---

# 15. STORAGE, OFFLINE & DATA RELIABILITY

Use CaseQuill's established local-first architecture.

Requirements:

- Reliable IndexedDB/Dexie persistence.
- Accurate autosave.
- Fast local reads and writes.
- Safe schema migrations.
- Offline case capture.
- Recovery of interrupted drafts where possible.
- Correct pending-sync status.
- Conflict-safe cloud synchronisation for eligible users.
- No data loss when navigating between sections.
- No data loss after browser reload.
- Clear storage errors and recovery options.

Never block local editing because cloud services are unavailable.

Never mark a case as saved before local persistence succeeds.

Keep clinical content out of logs, analytics, push notifications and external AI services.

Preserve Free-plan local-only behaviour and existing paid-plan cloud entitlements.

---

# 16. CLINICAL SAFETY, PRIVACY & PRODUCT BOUNDARIES

CaseQuill is a clinical documentation and learning workspace, not an AI doctor, diagnostic system, treatment recommendation engine or clinical decision-support system.

For the current V1:

- Support synthetic and properly de-identified educational cases only.
- Do not create a real-patient mode.
- Do not require names, phone numbers, addresses, ABHA numbers or hospital registration numbers.
- Do not accept patient photographs, report uploads or audio recordings.
- Do not implement OCR or automatic interpretation of medical reports.
- Do not use AI to generate missing clinical facts.
- Do not generate diagnosis, differential diagnosis, prognosis, prescription, dose or treatment recommendations.
- Do not provide automated triage, risk scores or stability classifications.
- Do not silently rewrite user-entered clinical material.
- Do not expose private case records to administrators, analytics or third-party services.

If a future real-patient or AI feature is considered, keep it disabled until separate clinical, legal, privacy, security and intended-use reviews have been completed.

---

# 17. COMPLETE QUALITY ASSURANCE — TEST EVERY DEPARTMENT

Do not test only the General Medicine template.

Every published department and case-type combination must undergo systematic validation.

Build a department/template test matrix.

For every combination test:

### Input tests
- All fields render correctly.
- Conditional sections work.
- Correct input components are used.
- Required/recommended/optional labels are correct.
- Fact states behave correctly.
- Invalid data formats are handled.
- No irrelevant questions appear.

### Persistence tests
- Save a new case.
- Edit a case.
- Reload the application.
- Reopen the case.
- Continue an incomplete case.
- Work offline.
- Recover after a failed operation.
- Verify no fields are lost.

### Completeness tests
- Empty case.
- Partially completed case.
- Fully completed case.
- Optional information omitted.
- Not asked.
- Not examined.
- Not available.
- Not applicable.
- Conflicting values.
- Needs review.

Verify that no blank or unknown value is falsely interpreted as negative or normal.

### Report tests
- Full case sheet.
- Concise summary.
- Long and short presentation.
- History-only.
- Examination-only.
- ISBAR.
- PDF.
- DOCX.
- TXT.
- Markdown.
- JSON.
- CSV where applicable.
- Print-ready output.

Check every generated report against the saved source data.

### Visual and usability tests
- Mobile viewport.
- Tablet viewport.
- Desktop viewport.
- Keyboard navigation.
- Touch interaction.
- Screen-reader accessibility.
- Contrast.
- Reduced motion.
- Empty states.
- Error states.
- No overlapping content.
- No broken layout.

### Clinical structure tests
Have qualified clinical reviewers validate each department's template structure and completeness rules before publication.

Automated tests cannot substitute for clinical review.

---

# 18. ADMINISTRATIVE CONTROL & TEMPLATE MANAGEMENT

Create or extend:

`Admin → Clinical Templates`

Allow authorised administrators to:

- View departments.
- View case types.
- Enable or disable supported templates.
- Create template drafts.
- Manage template versions.
- Change display order.
- Manage icons and labels.
- Manage template descriptions.
- View approval status.
- Submit templates for clinical review.
- Publish approved templates.
- Deprecate outdated versions.
- Review change history.
- Inspect template test results.

Provide template preview before publication.

Do not let administrators change medical validation logic or publish clinical rules without appropriate review and permissions.

No administrator should be able to view private case content through the template management interface.

---

# 19. IMPLEMENTATION ARCHITECTURE

Reuse the existing CaseQuill monorepo.

- `apps/app`: Case creation, department selection, input UX, review and export workflow.
- `apps/api`: Authenticated user operations and approved backend functionality.
- `apps/site`: Public product information and documentation.
- `packages/schemas`: Versioned Zod data schemas.
- `packages/domain`: Case lifecycle, field states and completeness rules.
- `packages/templates`: Department and case-type definitions.
- `packages/composer`: Deterministic report composition.
- `packages/ui`: Shared interaction and form components.
- `packages/i18n`: User-facing labels and terminology.

Maintain acyclic package dependencies and clear ownership of business logic.

Build schema-driven templates instead of writing a separate giant form component for every department.

Avoid duplicate validation rules across frontend, API and database.

Validate inputs on the appropriate layers.

Keep the original case record as the source of truth.

---

# 20. IMPLEMENTATION PLAN

Do not attempt an uncontrolled rewrite.

Implement through the following stages.

### Stage 1 — Core product audit
Inspect and document the existing case workflows and report generation.

### Stage 2 — Clinical template architecture
Define department IDs, case-type IDs, field schemas, section structures, fact states and version management.

### Stage 3 — Shared smart input system
Implement reusable fields, conditional sections, importance labels, autosave and progressive disclosure.

### Stage 4 — General Medicine completion
Make the existing long case, short case and quick note exceptionally reliable before expanding to other departments.

### Stage 5 — Initial department expansion
Implement General Surgery, Obstetrics & Gynaecology, Paediatrics, Orthopaedics and Psychiatry.

### Stage 6 — Additional department expansion
Implement and clinically review ENT, Ophthalmology, Dermatology, Cardiology, Respiratory Medicine, Neurology and other approved templates.

### Stage 7 — Completeness and review engine
Implement department-aware validation, field-state summaries and the final pre-export review.

### Stage 8 — Report composer and export engine
Implement verified report profiles, preview and supported file formats.

### Stage 9 — Experience refinement
Improve mobile, tablet and desktop interaction, speed, visual quality and accessibility.

### Stage 10 — Complete QA
Run the full department × case type × report format testing matrix.

### Stage 11 — Documentation and release readiness
Prepare operational documentation, clinical review records, QA evidence and unresolved issues.

Complete and validate each stage before proceeding.

---

# 21. FINAL ACCEPTANCE CRITERIA

The core system must not be marked complete simply because the user interface looks finished.

Acceptance requires:

1. Department selection works.
2. Case-type selection works.
3. Each published department has its correct form structure.
4. Each published case type has appropriate sections.
5. Conditional fields work correctly.
6. Essential, recommended and optional fields are distinguished correctly.
7. All nine fact states are preserved.
8. Local autosave works reliably.
9. Offline case entry works.
10. Incomplete cases can be saved and resumed.
11. Completeness validation is department-aware.
12. Final review identifies missing information accurately.
13. Users can navigate directly to fields needing attention.
14. Report previews match saved data.
15. Each advertised report type generates correctly.
16. Each advertised export format generates a valid file.
17. Clinical content is never invented or silently changed.
18. Mobile and desktop interactions work correctly.
19. Accessibility and performance standards are tested.
20. Existing functionality and user data remain intact.

No known critical or high-severity defects may remain in the validated release scope.

For every item, provide evidence and report:

- PASS — verified.
- FAIL — defect exists.
- BLOCKED — requires unavailable external access or approval.
- NOT TESTED — no valid test evidence.

Do not claim zero errors or perfect operation without sufficient verification.

---

# 22. FINAL DELIVERABLES

Provide:

1. Complete department and case-type catalogue.
2. Department-wise template matrix.
3. Data dictionary and field definitions.
4. Reusable smart-input architecture.
5. Conditional field rules.
6. Completeness and validation engine.
7. Working case creation experience.
8. Working General Medicine, Surgery, OBGYN, Paediatrics, Orthopaedics and Psychiatry templates.
9. Additional validated department templates.
10. Final review and completeness screen.
11. Report composer.
12. Export format support matrix.
13. Validated export samples for each supported department.
14. Admin template management.
15. Updated database schemas and migrations.
16. Full automated test suite.
17. Clinical template review checklist.
18. Performance and accessibility reports.
19. Updated user documentation.
20. Final production-readiness report.

## FINAL PRODUCT VISION

CaseQuill must become the easiest and most useful clinical documentation and case-presentation workspace for medical students.

A student should be able to:

**Choose Department → Choose Case Type → Capture Information → Get Guided Through Relevant Fields → See What's Missing → Review the Case → Generate the Required Report → Export.**

Every step should be understandable without technical knowledge.

Never make users navigate unnecessary menus, complete irrelevant fields, repeatedly enter the same information or struggle with complicated report formatting.

The system should be powerful internally and extremely simple externally.

**Most important principle: Maximum clinical documentation usefulness with minimum user effort.**

Build a sophisticated clinical documentation engine behind an exceptionally simple, fast, attractive and friendly interface.

Do not compromise the accuracy of documentation, the integrity of saved data, the usability of the input experience or the reliability of report generation.

Begin with the actual repository audit and then implement this as the central, highest-priority CaseQuill product capability.