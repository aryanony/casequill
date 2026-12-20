# CaseQuill --- Final Product PRD, Technical Architecture & AI Development Master Plan

**Document type:** Implementation-ready product specification and build
instruction for Google AI Studio\
**Product codename:** CaseQuill (working name; trademark, domain and
app-store availability not verified)\
**Version:** 1.0 --- 16 December 2026\
**Market:** India first; internationally extensible\
**Principle:** Clinical content first, privacy by design, offline-first
capture, deterministic core, AI as an optional assistant.

# 0. Instructions to Google AI Studio

Act as principal product architect, senior full-stack engineer, database
architect, UX engineer, security engineer, QA lead and technical writer.
Build exactly to this specification. Do not silently broaden scope or
invent clinical, legal, regulatory or provider facts.

## Non-negotiable execution rules

1.  Read the entire specification before editing code.
2.  First return an architecture summary, repository tree,
    implementation milestones, unresolved decisions and risk register.
    Then implement Phase 1 only.
3.  Build small vertical slices. After each slice run formatting, lint,
    typecheck, unit, integration, end-to-end and relevant accessibility
    tests.
4.  Maintain `IMPLEMENTATION_STATUS.md` and `DECISIONS.md`.
5.  Use synthetic data only for development, demos, screenshots, tests
    and AI evaluation.
6.  Never put real patient identifiers or clinical records into Google
    AI Studio prompts, model context, fixtures, analytics, logs or
    third-party AI services.
7.  Never claim "NMC approved", "college approved", "DPDP compliant",
    "ABDM integrated", "unhackable", clinically validated or
    production-safe without evidence and required approvals.
8.  Verify current stable package versions and peer compatibility on
    installation day. No beta, alpha, RC or canary packages. Commit
    `pnpm-lock.yaml`.
9.  The manual product must remain fully useful when all AI providers
    are disabled.
10. Do not create payment, referral payout, KYC, CMS, support-ticket,
    college hierarchy or multi-provider tables in the first migration.
11. Never report a test as passed unless it was actually run.
12. If a requirement conflicts with law, platform/provider terms or
    security, stop and document it. Privacy and safety outrank feature
    completion.

# 1. Product Vision

CaseQuill is a mobile-first clinical learning and documentation workspace
for medical students, interns and doctors. It helps users capture
structured case information, see what is missing, prepare a clear
presentation, create source-faithful handovers and export their own
notes.

**Core promise:** Capture once → structure clearly → identify gaps →
prepare confidently → present professionally.

CaseQuill is a documentation, learning and presentation tool. It is not a
diagnostic system, treatment decision system, hospital EMR or official
college logbook.

## Product principles

-   The form is the product; chat is not the home screen.
-   Clinical content quality matters more than feature count.
-   Launch with one excellent clinician-reviewed General Medicine long
    case and one short case.
-   Show a finished synthetic Medicine case on the first screen; never
    greet users with a blank intimidating form.
-   Manual entry, editing, saving, search and export work without AI.
-   Offline-first capture is important, but phone/browser storage is not
    a safe medical archive.
-   "Not entered" is never the same as "negative" or "normal".
-   Distinguish `not_entered`, `not_asked`, `not_examined`,
    `not_available`, `not_applicable`, `negative` and `present`.
-   AI output is a draft, traceable to source fields and subject to
    human review.
-   Students own private notes. Faculty/institutions cannot browse them
    unless the user specifically shares a selected snapshot.
-   No shame-based streaks, leaderboards or coercive paywalls.
-   Users can export their own data without paying.
-   Avoid collecting patient identifiers. Use a random non-identifying
    case reference.

## Users

MBBS students (including first-year students who may be 17), interns, PG
residents, practising doctors, supervising clinicians reviewing
explicitly shared snapshots, and institutions much later under a
separate governance model.

## Outcomes

-   Learn how a structured case is organised.
-   Capture a short bedside note quickly.
-   Complete a Medicine long case.
-   See missing fields before a practical/presentation.
-   Generate source-only ISBAR.
-   Prepare a timed presentation and cue card.
-   Export or copy a clean document.
-   Draft during weak connectivity and understand whether it is saved
    locally or synced.

# 2. Scope

## MVP --- build

-   Public landing site and a few high-quality educational pages.
-   Responsive installable PWA.
-   Google OAuth plus email magic-link sign-in for eligible accounts;
    safe fallback where Google is unavailable.
-   Public synthetic demo without login or personalised AI.
-   Profile and basic preferences.
-   One clinician-reviewed Medicine long-case template and one
    short-case template.
-   90-second intern quick-capture path.
-   Structured facts with explicit states and provenance.
-   Local autosave, sync queue and visible sync status.
-   Case list, search, filters and case detail.
-   Deterministic completeness/missing-information list.
-   Deterministic case-sheet composer.
-   Source-only ISBAR handover.
-   Presentation mode with 3-, 7- and 15-minute timers.
-   One-page 30-second viva cue card.
-   Browser print CSS, plain-text copy and WhatsApp-formatted copy with
    de-identification confirmation.
-   User-controlled export and deletion.
-   Minimal audit events.
-   Section-level template feedback.
-   Local deterministic reference calculators only after formula and
    wording review.
-   English clinical case sheets; localisation architecture ready for
    Hindi.

## Later, only after evidence/review

-   Surgery, OBGYN and Paediatrics templates.
-   Teacher comments on a snapshot the user explicitly shares.
-   Personal posting/procedure count, clearly not an official logbook.
-   Hindi interface.
-   One approved commercial AI provider for a narrow wording-polish
    pilot.
-   Paid plans after retention and willingness-to-pay evidence.
-   One payment provider (Razorpay or Cashfree) after commercial/legal
    gate.
-   College pilot after written agreements and security/privacy review.
-   Capacitor wrapper after PWA use validates demand.

## Out of scope unless a separately governed product is approved

-   Diagnosis, differentials, prognosis, disease prediction.
-   Prescription, medication choice, dosage, treatment advice.
-   Triage, emergency alerts, early-warning scores or patient-stability
    claims.
-   ECG/X-ray/scan/lab-photo interpretation.
-   AI writing generated facts into source forms.
-   Real hospital records mode in V1.
-   ABDM integration, ABHA capture or compliance claims.
-   Appointments, billing-for-care, pharmacy, inventory or full EMR/HMS.
-   Required patient name, phone, address, ABHA or hospital number.
-   Patient photos, report uploads, OCR or identifiable encounter audio.
-   Public case library or public student cases.
-   Faculty/college access to cases not specifically shared.
-   Psychiatry/medico-legal templates until specialist and legal design
    review.
-   Personalised accounts and AI for under-18s in initial release.
-   Cash referral payouts, KYC payout flows or multi-level commissions.
-   Unlimited AI on cheap plans.
-   Twelve provider adapters, custom AI endpoints, multiple payment
    gateways.
-   Microservices, Kubernetes, separate Flutter/React Native rewrite.
-   Custom CMS, support-ticket platform, admin impersonation of case
    content.
-   Covert tracking or absolute security claims.

# 3. Age, Eligibility and Consent

Do not apply a blanket age rule without legal review.

-   Public synthetic examples and general educational pages may be
    available without a personalised account.
-   Under-18 users must not receive personalised AI in the initial
    release.
-   Do not send under-18 account text to Google AI services.
-   A first-year MBBS student may be 17. Do not automatically block all
    manual notes solely because of age without Indian legal counsel
    reviewing the product purpose, consent model and applicable law.
-   Until counsel approves the account model, restrict personalised
    accounts to the legally approved age group and explain the
    limitation.
-   Do not collect date of birth unless necessary and legally reviewed.
-   Enforce eligibility server-side.
-   Consent must be purpose-specific, versioned and revocable where
    applicable. A checkbox is not a substitute for a lawful basis or
    required guardian process.

# 4. Core User Experience

## 4.1 First screen

Show: 1. A polished completed synthetic Medicine case. 2. "Explore
sample case" --- no login. 3. "Start a 90-second note" --- eligible
signed-in user. 4. "Create a Medicine long case". 5. "Your notes are
private. Do not enter patient identifiers." 6. Clear explanation of
local storage versus server sync.

Never show an empty long form first.

## 4.2 Synthetic guided cases

Ship one synthetic Medicine long case and one short case. Label them
**SYNTHETIC --- NOT A REAL PATIENT**. They must demonstrate positive and
negative findings, missing fields, history, examination, text-entered
investigations and case presentation. They must be quick to complete and
clinician-reviewed. Do not teach diagnosis/treatment decisions through
generated output.

## 4.3 90-second intern path

Fields: random non-identifying case label, presenting complaint,
duration, vitals only if measured and entered, one brief note, save. All
other details can be added later. Status is Draft/Incomplete.

## 4.4 Medicine long-case flow

New case → Medicine → Long case → learning notes mode → random case
reference → presenting complaints → history of presenting illness →
relevant past/family/personal/medication/allergy history → general
examination → system examination → text-entered investigations →
completeness review → deterministic case sheet → optional ISBAR →
edit/review → mark ready or export.

Do not tell the user what diagnosis or treatment to choose.

## 4.5 ISBAR

-   **I:** non-identifying case reference; user role/name only if
    chosen.
-   **S:** entered presenting issue and duration.
-   **B:** entered relevant history.
-   **A:** only user-entered assessment text; otherwise "Not entered".
-   **R:** only user-entered request/next-step text; otherwise "Not
    entered".

No invented recommendation, urgency, diagnosis or stability. Label
"User-prepared handover draft --- verify before use".

## 4.6 Presentation mode

Large type, low distraction, user's own opening lines, 3/7/15-minute
timer with pause/resume/reset, and one-page cue card showing only
entered chief complaints, positive findings, pertinent negatives and
vitals. No diagnosis quiz or treatment suggestion.

## 4.7 Missing information

Group fields as not entered, not asked, not examined, not available, not
applicable, needs review and conflicting entries. Use neutral language.
Template authors define required/optional/conditional fields. Do not
imply every field is mandatory in every clinical context.

## 4.8 WhatsApp/copy

Offer plain text, formatted text, ISBAR and presentation copy. Before
copying: - Require de-identification confirmation. - Warn against
patient names, phone numbers, addresses, hospital numbers, ABHA IDs,
photos and other identifiers. - Locally flag obvious identifier patterns
as warning only; do not claim perfect detection. - Stronger warning or
block if a likely identifier is detected, according to approved
policy. - Default output excludes direct identifiers and uses
non-identifying case reference. - Never silently remove or rewrite
clinical facts. - Copy only; never auto-send.

## 4.9 Dictation

Prefer OS keyboard dictation (e.g. Gboard) with normal text entry
fallback. Do not record/upload audio in V1. If Web Speech API is later
evaluated, disclose browser/OS processing and possible network use, make
it opt-in, and do not call it offline unless tested on the exact
device/browser.

## 4.10 Bedside chips and shorthand

Candidate chips such as Pallor, Icterus, Cyanosis, Clubbing,
Lymphadenopathy and Edema require clinician approval. A tap cannot
assert positive/negative automatically. User selects actual state. Never
prefill normal findings. Shorthand expansion (c/o, k/c/o, H/O, O/E, P/A,
B/L) must show expansion and require confirmation; never silently change
laterality, units or meaning.

## 4.11 Offline calculators

Optional local-only educational arithmetic: BMI, EDD/gestational age
from LMP, true/apparent limb length arithmetic and per-capita income for
PSM. Each requires clinician review of formulas, assumptions, wording
and tests. Display formula, units and assumptions; validate input; never
infer missing values. Label "Educational calculation --- verify
independently; not a diagnosis or clinical decision". Do not release an
unreviewed calculator.

# 5. Information Architecture and UX

## Public site --- `casequill.in` (Next.js)

Routes: `/`, `/how-it-works`, `/for-students`, `/for-interns`,
`/templates/medicine-long-case`, `/templates/medicine-short-case`,
`/guides/...`, `/privacy`, `/terms`, `/security`, `/contact`, `/status`,
`/llms.txt`, `/robots.txt`, `/sitemap.xml`.

SEO/GEO/AEO/AIO/SMO: - Server-render public content; semantic headings;
accurate metadata/canonical URLs. - JSON-LD only when page genuinely
matches schema. - `next/og` social/WhatsApp preview cards with no user
data. - Sitemap, robots rules, `llms.txt`, internal links and accessible
images. - Public template previews use shared versioned template
definitions, never private case data. - Noindex private app routes,
account pages, case URLs, internal search and preview drafts. - Do not
publish thin AI-generated articles at scale. - A handful of genuinely
useful pages only; retention and clinical quality outrank SEO volume.

## Private app --- `app.casequill.in` (React + Vite PWA)

Routes: dashboard, sample, cases, new case, case detail, presentation,
export, templates, settings, privacy/consent, account export and account
deletion.

Require authentication and server-side authorisation for synced records.
Configure private pages against indexing. `robots.txt` is not access
control.

## Mobile UX

Android-first, also desktop/iOS. One-handed capture, large touch
targets, WCAG 2.2 AA target, focus states, screen-reader labels, status
not conveyed by colour alone, readable line length, progressive
disclosure, save-and-return, preserve text during navigation, reduced
motion, portrait support and common viewport testing.

## Save-state labels

-   **Saved on this phone:** IndexedDB write succeeded; not confirmed on
    server.
-   **Syncing**
-   **Synced:** server acknowledged latest revision.
-   **Sync paused**
-   **Sync needs attention**
-   **Conflict saved as a copy**

Never display ambiguous "Saved".

# 6. Technical Architecture --- Monorepo Split

Use one GitHub repository and pnpm workspace:

``` text
casequill/
├── apps/
│   ├── site/                 # Next.js App Router — public SEO/content
│   ├── app/                  # React + Vite — private offline-first PWA
│   └── mobile/               # Capacitor wrapper — later, after PWA validation
├── packages/
│   ├── ui/                   # Shared React UI, design tokens, accessible primitives
│   ├── domain/               # Types, fact-state rules, completeness, lifecycle
│   ├── templates/            # Shared versioned department JSON
│   ├── composer/             # Deterministic case sheet, ISBAR, cue-card composer
│   ├── schemas/              # Shared Zod schemas/API contracts
│   ├── i18n/                 # Typed translation resources
│   └── config/               # Shared tooling configuration
├── supabase/
│   ├── migrations/
│   ├── seed.sql              # Synthetic data only
│   ├── functions/
│   └── config.toml
├── docs/
│   ├── product/ architecture/ clinical/ security/ legal/ operations/ decisions/
├── tests/
│   ├── e2e/ security/ accessibility/ performance/ fixtures/
├── .github/workflows/
├── pnpm-workspace.yaml
├── package.json
├── pnpm-lock.yaml
├── README.md
├── IMPLEMENTATION_STATUS.md
└── DECISIONS.md
```

## App responsibilities

**`apps/site`:** Next.js App Router, Server Components by default,
public content only, static generation/revalidation, `next/og`, no
private case table access.

**`apps/app`:** React + Vite, authenticated workspace, PWA,
Dexie/IndexedDB, offline forms/completeness/composer/calculators, sync
queue, visible sync state, route-level code splitting. Do not cache
authenticated API responses, tokens or private case content in generic
service-worker cache. Store local drafts in controlled IndexedDB layer.

**`apps/mobile`:** do not build initially. Later Capacitor wrapper
around same app. Review secure storage, deep links, permissions, local
database encryption, backup behaviour and app-store privacy. A wrapper
does not automatically make local clinical data secure.

**Supabase:** managed PostgreSQL, Auth and private storage only as
approved. Keep schema and business logic portable. Add Edge Functions
only where needed.

**Hosting:** site and PWA can deploy from same repo. Vercel/Cloudflare
terms, region, security and commercial suitability must be checked.
Select and document Supabase region. Do not assume zero hosting cost or
that free/hobby plans are suitable for commercial or sensitive
production data. No real-patient data without legal/security/provider
review.

## Dependencies

Verify stable compatible versions on installation day. Suggested
families: supported Node LTS, pnpm, Next.js, React, Vite, TypeScript
strict, Tailwind, accessible primitives, React Hook Form, Zod, Dexie,
Supabase SDK, PostgreSQL, Vitest, Playwright, axe checks, Capacitor
later, OpenTelemetry-compatible instrumentation later. Do not blindly
copy versions from AI answers. Check peer compatibility, run clean
install/build/tests, record exact versions/date in
`docs/architecture/dependency-inventory.md`, commit lockfile and use
reviewed dependency update PRs.

# 7. Offline-First Storage and Sync

**Important:** Phone/browser storage is not a safe medical archive.
Browser data can be cleared, evicted, lost with uninstall or device
failure. Unsynced notes can disappear. Communicate this plainly; never
promise local drafts are backed up.

Dexie/IndexedDB stores local drafts, facts, revision metadata, pending
sync operations and the template snapshot needed to render the draft. Do
not store provider keys or long-lived secrets. Do not cache private API
responses in generic service-worker cache.

Each sync operation: UUID `operation_id`, entity type/id, base server
version, local revision, created time, payload, status and bounded retry
metadata. Server validates ownership/schema/version. Client-supplied
user/workspace ID is never proof of authorisation.

V1 conflict handling: - Optimistic version numbers. - Accept only if
server version matches client's base version. - If both changed,
preserve both versions. - Save incoming local version as duplicate draft
with clear conflict label. - Tell user both versions were preserved. -
No silent overwrite. - Full side-by-side merge UI only after
multi-device usage justifies it.

Use TLS, server-side authorization, no payload logs, approved token
handling, explicit logout/local-draft choice, shared-device removal
option and clear distinction between local and synced data.

# 8. Clinical Template System

Templates live in `packages/templates` and power forms, public previews,
completeness, case-sheet composer, ISBAR mapping, cue cards and tests. A
published version is immutable; changes create a new version. Existing
cases remain pinned unless user explicitly migrates them.

Each field: stable ID, label, help text, section, input type, options,
required/optional/conditional status, applicable fact states,
units/validation, display order, output mappings, sharing sensitivity,
author/reviewer metadata, version and review date.

Fact states: `present`, `negative`, `not_entered`, `not_asked`,
`not_examined`, `not_available`, `not_applicable`, `needs_review`,
`conflicting`.

## Medicine content

The actual field list must be authored with a qualified doctor. The
template engine is not the clinical content. Do not invent/finalise a
Medicine template from generic knowledge alone. Create
`docs/clinical/medicine-template-authoring.md` with clinician worksheet
covering case type/objective, complaints, duration/chronology, HPI,
relevant past/family/personal/medication/allergy history, general/system
examination, text-entered investigations, user-entered assessment,
missing-information rules, presentation order, ISBAR mapping,
required/optional/conditional fields, local format variation and unsafe
wording. Until approved, label "Draft template --- clinical review
pending".

## Definition of Ready

A template can publish only when: 1. Every field has stable ID and clear
label. 2. Required/optional/conditional rules are defined. 3. Fact
states are defined. 4. Units/options are reviewed. 5. No field implies
unapproved diagnosis/treatment. 6. Clinician reviews terminology and
order. 7. At least five synthetic test cases cover normal, missing and
edge conditions. 8. Completeness tests pass. 9. Composer matches
approved sample format. 10. ISBAR/cue-card mappings checked. 11.
Accessibility and mobile usability tested. 12. Reviewer role, review
date and version recorded. 13. Status is explicit: draft, review
pending, approved or retired.

## Adding a department

Product owner validates demand → identify clinician author and
independent reviewer → workshop → draft fields/sample output → versioned
JSON → five synthetic cases →
schema/completeness/composer/accessibility/mobile tests → clinician
sign-off → publish immutable version → monitor feedback. Never
auto-migrate old cases.

# 9. Database Architecture

The first database should know only what is required for the core flow.
Do not create payment, referral, payout/KYC, CMS, support, college
hierarchy or twelve-provider tables upfront.

Initial migration: approximately 10 core tables: 1. `profiles` 2.
`departments` 3. `templates` 4. `template_versions` 5. `cases` 6.
`case_facts` 7. `case_fact_revisions` 8. `case_outputs` 9.
`consent_records` 10. `audit_events`

Optional only when the first slice requires them: `exports`,
`case_approvals`. Do not add organisations, org units, payments, payment
events, referrals, payouts, KYC, provider-key tables, support tickets,
CMS pages or break-glass infrastructure initially.

## Table definitions

-   `profiles`: auth user UUID, display name nullable, role constrained
    to student/intern/postgraduate/doctor, locale default en,
    timestamps. No patient data; no DOB unless necessary.
-   `departments`: UUID, unique slug, name, draft/active/retired status,
    timestamps.
-   `templates`: UUID, department FK, slug, name, long/short/quick case
    type, status, timestamps.
-   `template_versions`: UUID, template FK, integer version, JSONB
    definition validated by shared schema, review status, reviewer and
    review date, created time, unique template/version. Published
    versions immutable.
-   `cases`: UUID, owner FK, template version FK, random non-identifying
    `case_ref`, user title with identifier warning,
    draft/in_progress/ready/archived status, server version, timestamps,
    controlled deletion marker. No patient
    name/phone/address/ABHA/hospital number.
-   `case_facts`: UUID, case FK, stable field ID, fact state, JSONB
    value, unit, source, entered/updated time, unique case/field current
    value.
-   `case_fact_revisions`: UUID, case FK, field ID, revision number,
    state/value/unit, actor, changed time/reason, unique
    case/field/revision.
-   `case_outputs`: UUID, case FK, output type
    (case_sheet/isbar/presentation/cue_card/plain_text), source
    revision, text/JSON content, draft/user_approved/superseded status,
    timestamp. AI output is never clinician-approved by default.
-   `consent_records`: UUID, user FK, purpose
    (analytics/AI/notifications/sharing), notice version,
    granted/denied/withdrawn, capture/withdrawal time, minimal metadata.
    Never bundle unrelated purposes.
-   `audit_events`: UUID, actor nullable, action, entity type/id,
    timestamp, request ID, allowlisted non-sensitive metadata. Never
    store case text, tokens, secrets or identifiers.

Rules: UUIDs, snake_case, UTC timestamps, foreign keys, constraints,
indexes, transactions, optimistic versioning, reviewed migrations,
tested RLS, least privilege, no service-role key in client, no provider
keys in ordinary tables/browser. Backups and restore drills before
production. Define retention/deletion before sensitive data.

RLS tests must prove User A cannot read/update/delete User B's case;
guessed UUIDs do not bypass checks; anonymous users cannot query private
tables; mass assignment cannot change owner/role; service secrets are
absent from bundles; retired templates cannot be modified; future shared
snapshots are accessible only to explicit recipients.

# 10. Domain and API

`packages/domain`: fact states, case status, template version rules,
completeness, finished-case definition, lifecycle, safe share/export
rules.

`packages/schemas`: Zod request/response, template JSON, API error, sync
and AI schemas.

`packages/composer`: deterministic case sheet, ISBAR, presentation
outline, cue card, plain text and WhatsApp formatting.

Do not duplicate domain logic across UI, SQL and prompts.

Version API under `/api/v1`, whether implemented with Supabase functions
or a server. Initial endpoints only as needed: - `GET /me` -
`GET /departments`, `/templates` -
`GET /templates/:id/versions/:version` - `GET/POST /cases` -
`GET/PATCH/DELETE /cases/:id` - `PUT /cases/:id/facts/:fieldId` -
`GET /cases/:id/outputs` - `POST /cases/:id/outputs/compose` -
`POST /sync/operations` - `POST /account/export` -
`POST /account/delete-request`

Stable error codes: `AUTH_REQUIRED`, `AUTH_INVALID`,
`ACCOUNT_NOT_ELIGIBLE`, `CASE_NOT_FOUND`, `CASE_NOT_OWNED`,
`CASE_VERSION_CONFLICT`, `CASE_VALIDATION_FAILED`, `TEMPLATE_NOT_FOUND`,
`TEMPLATE_VERSION_RETIRED`, `TEMPLATE_NOT_APPROVED`,
`FACT_STATE_INVALID`, `SYNC_OPERATION_DUPLICATE`,
`SYNC_REQUIRES_REVIEW`, `EXPORT_FAILED`, `CONSENT_REQUIRED`,
`AI_DISABLED`, `AI_QUOTA_EXCEEDED`, `AI_PROVIDER_UNAVAILABLE`,
`RATE_LIMITED`, `INTERNAL_ERROR`.

Validate all inputs server-side, authorise every object, paginate, use
idempotency keys, limit request size, reject/strip unexpected fields
deliberately, prevent mass assignment, return minimal data, never log
case payloads, use request IDs, avoid resource enumeration. `/v1`
changes should be additive where possible; announce deprecations and
provide migration window.

# 11. Privacy, Security and Legal Gates

## Data modes

MVP supports: - Synthetic cases. - Personal learning notes, with clear
instruction not to enter identifiable patient information.

Real-patient mode is not implemented. Do not create a toggle suggesting
it is approved. Treat personal notes as potentially sensitive even when
identifiers are discouraged.

## Consent UX

Separate notices/consent for terms/privacy where required, optional
analytics, optional AI processing after approval, notifications,
explicit snapshot sharing and dictation processing. Record purpose,
notice version, decision and timestamp. Declining optional analytics/AI
must not block manual notes.

Privacy notice explains data collected/purpose, local vs synced storage,
providers, regions where known, retention/deletion, export, withdrawal,
contact, incident process, dictation processing and prohibition on
patient identifiers/uploads.

## Legal review timeline

-   Before public beta: terms, privacy, age eligibility, user-generated
    content and intended purpose.
-   Before external AI: provider terms, data use/training, retention,
    region, DPA, subprocessors, security, consent and age.
-   Before billing: consumer terms, refunds/cancellation, tax/GST,
    gateway contract.
-   Before college pilot: signed pilot agreement, roles, DPA, security,
    notices and no unauthorised faculty access.
-   Before real-patient use: separate written regulatory, privacy,
    clinical safety and security assessment; not an MVP milestone.

India's medical-device-software classification depends on intended
purpose and functionality. A disclaimer alone may not remove regulatory
obligations. Obtain qualified Indian legal/regulatory assessment. DPDP
Act/Rules have phased commencement provisions; counsel must map the
schedule applicable at launch. Do not claim compliance. Assess CERT-In
directions and other applicable privacy/security laws with counsel.
ABDM/FHIR is not an MVP integration; do not claim
integration/certification.

## Subprocessor register

Maintain `docs/security/subprocessors.md`: provider, purpose, data
categories, region, retention/training settings, DPA status, security
review date, features depending on it, whether it receives case content,
owner and review date. Potential vendors (not automatically approved):
Supabase, Vercel/Cloudflare, email provider, error monitoring, AI API if
enabled, payment provider later.

## Security baseline

TLS, encryption at rest, documented key management, secret manager, MFA
for privileged accounts, least privilege, RLS, server-side
authorization, dependency scanning, secure headers/CSP, CSRF controls
where applicable, rate limits, validation/output encoding, file uploads
disabled, no case content in logs/analytics, no admin impersonation,
`security.txt`, disclosure process, incident response, backup restore
drills and threat model before beta.

# 12. AI Architecture --- Optional and Controlled

## Core rule

AI is optional wording/organisation assistance, not a clinical
decision-maker. Manual workflows must work with AI off.

**Never send personal case text to free Gemini or a provider permitted
to train on submitted content.** Synthetic data may be used for testing.
Personal learning notes must not be sent externally until provider
terms, retention, training use, region, DPA, security, consent, age and
legal basis are reviewed and approved.

## Release gates

-   Gate 0: no AI on user content. MVP AI disabled; synthetic demo only.
-   Gate 1: review one commercial API provider's current terms, data
    controls, retention, region, DPA, subprocessors and security. Verify
    zero-retention contractually; do not trust marketing language.
-   Gate 2: narrow opt-in wording-polish pilot.
-   Gate 3: expand only after retention, quality and correction metrics
    support it.
-   Maximum two providers: primary and justified fallback. No
    twelve-provider platform.

## Allowed after approval

Grammar polish preserving meaning; organisation of entered facts;
concise draft from entered fields; missing-field flagging (deterministic
engine remains authoritative); possible contradiction flagging;
confirmed abbreviation expansion; translation only after
privacy/fidelity review.

## Forbidden

Diagnosis/differential, prognosis,
treatment/medication/dose/prescription, triage/urgency/stability,
image/ECG/scan/lab interpretation, inferred history/examination, turning
blank into normal, inventing values/units/dates/negatives, changing
laterality/chronology, writing generated facts into source form,
auto-approval/export.

## Pipeline

User action → server eligibility check → consent and feature-flag check
→ data-mode check → payload minimisation → approved provider check →
rate limit → provider call → strict Zod validation → source-field
traceability check → missing/negative preservation check →
contradiction/unsupported claim flags → save separate draft → show
source references/warning → user edits/reviews → explicit approval
before export.

On failure, preserve notes and provide manual workflow.

## Minimal adapter

``` ts
export interface TextAssistantProvider {
  id: string;
  generate(input: {
    task: "wording_polish" | "organise_entered_facts";
    locale: string;
    sourceFields: Array<{
      fieldId: string;
      label: string;
      factState: string;
      value?: string;
      unit?: string;
    }>;
  }): Promise<unknown>;
}
```

Keep credentials server-side. No arbitrary user-supplied URLs or custom
endpoints. Do not log prompt/response bodies. Store only provider/model
ID, latency, usage metadata and result status where needed. Add a kill
switch that disables AI in under two minutes. If unavailable: "AI
assistance is temporarily unavailable. Your notes are safe; continue
manually."

## Output schema concept

``` ts
type AssistantDraft = {
  status: "draft";
  task: "wording_polish" | "organise_entered_facts";
  sections: Array<{
    sectionId: string;
    text: string;
    sourceFieldIds: string[];
  }>;
  missingInformation: Array<{
    fieldId: string;
    reason: "not_entered" | "not_asked" | "not_examined" |
            "not_available" | "not_applicable";
  }>;
  possibleContradictions: Array<{
    fieldIds: string[];
    explanation: string;
  }>;
  unsupportedClaims: string[];
  requiresHumanReview: true;
};
```

Model self-certification is not trusted. Independently validate source
IDs and claims. Reject/flag unsupported text; never quietly accept it.

## Evaluation

Use at least 100 synthetic clinician-reviewed cases with missing data,
contradictions, abbreviations, units, spelling errors and adversarial
instructions. Score faithfulness, unsupported claims, omissions,
negative preservation, missing-state preservation, laterality/units,
grammar, latency, cost, refusals, terms/region and correction rate.

Engineering release gates (not claims of clinical safety): - 100%
accepted factual statements trace to source fields in test set. - Zero
unsupported clinical assertions accepted in release test set. - 100%
preservation of explicit negatives and missing states in defined
tests. - At least 99% valid schema in test set; invalid output safely
rejected. - No auto-approval. - Manual fallback passes all tests.

## Self-learning and continuous improvement

**Do not continuously train/fine-tune on private case notes.** Do not
call analytics, prompt edits or retrieval "model training".

Implement a privacy-preserving human-governed improvement loop: 1.
Collect minimal thumbs-up/down and correction category; optional
free-text feedback is separate. 2. Separate opt-in product-improvement
consent. 3. No raw case text, prompts or outputs for training by
default. 4. Aggregate privacy-preserving metrics: completion,
abandonment by section, template feedback, sync failures, output
rejection, correction categories and latency. 5. Improve templates using
section feedback plus clinician review; never auto-publish. 6. Version
prompts and evaluate against synthetic regression suite before release.
7. Compare approved models using synthetic data; no silent
provider/model switching. 8. Product owner and qualified clinical
reviewer approve clinical changes; security/legal approve data-flow
changes. 9. Feature-flag releases, monitor, rollback if quality worsens.
10. Explain collected feedback, purpose and opt-out.

The system can improve templates, UX and prompts through controlled
releases. It must not autonomously retrain on private notes or alter
clinical rules from individual users' data.

Default AI retention: do not retain full prompts/responses server-side
beyond immediate operation unless user saves a draft. Saved AI output is
not training data. Define deletion/backup expiry with counsel/provider.

# 13. Metrics and Analytics

**North-star --- Weekly Finished Cases (WFC):** unique cases per week
where user opened case sheet, reviewed/acknowledged missing-information
list, then exported/copied or explicitly marked ready. Opening or typing
one field does not count.

Supporting metrics: activation, first-case completion time, WAU, WFC,
7/28-day return, cases per active user, section completion/abandonment,
local save failures, sync success/failure, conflict copies, export/copy,
template feedback, output correction, AI success/cost after pilot, paid
conversion/churn after billing.

Event allowlist: `sample_case_opened`, `case_started`,
`case_section_saved`, `case_gaps_reviewed`, `case_marked_ready`,
`case_exported`, `case_text_copied`, `isbar_copied`, `sync_failed`,
`sync_succeeded`, `template_feedback_submitted`, `ai_action_requested`,
`ai_draft_accepted`, `ai_draft_rejected`.

Only allowlisted non-PII properties: template slug/version, section ID,
app version, coarse device class and timestamp. No free text, patient
data, names, email, exact location, prompt content or cross-site
tracking IDs. Analytics is optional and consent-controlled.

# 14. Rate Limits

Initial server-side limits; tune after beta. IP limits must account for
shared hospital/college networks.

  Action                  Starting limit
  ----------------------- --------------------------------------------
  Auth initiation         5 / 15 min / account and IP signal
  Case creation           30 / hour / account
  Fact mutation           120 / min / account, burst controlled
  Case list/search        60 / min / account
  Output composition      30 / hour / account
  Export                  20 / hour / account
  Share creation          Disabled in MVP; later 10 / hour
  AI                      Disabled in MVP; later plan/provider quota
  Export/delete request   3 / day / account, idempotent

# 15. Observability and Operations

Structured logs: timestamp, severity, service/environment, request ID,
route name, error code, duration, app version and provider status. Never
log case text, facts, prompts, outputs, tokens, API keys, patient
identifiers or export content.

Use OpenTelemetry-compatible traces when runtime supports it; avoid
complex observability before first vertical slice.

Dashboards: availability/error rate, API p50/p95, auth failures,
case-save success, sync queue age/failures, DB health, RLS test status,
export failures, AI latency/errors/cost after activation.

Initial alert suggestions: sustained 5xx \>2% for 5 min; p95 core API
\>2 sec for 10 min; save failures \>1% for 5 min; material sync queue
older than 15 min; DB/backup failure immediate; any cross-user access
SEV1; AI errors \>10% for 10 min triggers kill switch. Tune from
observed baseline.

Severity: - SEV1: confirmed unauthorised access, data loss, critical
security or broad outage. Stop affected processing, preserve evidence,
contact counsel and follow applicable reporting duties. - SEV2: major
feature outage or significant sync/export failure without confirmed
exposure. - SEV3: minor UI/non-critical content issue.

Do not promise an SLA without staffing. Publish beta support hours and
best-effort target.

Prepare user notices for outage, sync issue, security incident, data
correction and AI outage. Communicate confirmed facts only; do not
speculate or falsely reassure.

Provider failure runbook: kill switch → stop calls → preserve source
notes → user-visible outage message → alert owner → assess provider
status/terms → use fallback only if pre-approved → otherwise manual-only
→ incident record/postmortem.

# 16. Accessibility and Localisation

Target WCAG 2.2 AA for core flows: keyboard, visible focus, semantic
labels, contrast, input error associations, screen-reader save/sync
announcements, touch targets, reduced motion, zoom and manual review.
Run axe in CI; quarterly manual audit.

Use a stable i18n library verified at install. Keys:
`feature.section.element.state`; English source strings; separate locale
files e.g. `en/common.json`, `hi/common.json`; avoid concatenated
sentence fragments; locale-aware dates/numbers/units. Clinical sheets
English initially. Hindi UI later after translation review. RTL not
required initially but avoid layout assumptions that block it. Clinical
terms require clinician translation review.

# 17. Printing and Export

V1: browser print CSS, not a large PDF library in capture bundle. Clean
print route, hide navigation/buttons, semantic headings/page breaks,
test Android Chrome and desktop browsers. Browser "Save as PDF" where
supported. Plain-text copy. If dedicated PDF library later required,
lazy-load only on export route and measure bundle/Unicode font
behaviour. Test Hindi fonts if introduced.

Default export contains no patient identifiers, shows de-identification
warning, never auto-shares, includes template/version/date/status and
appropriate "User-prepared learning/documentation note --- verify before
use". User's own data export remains available without payment.

# 18. Public Content and Growth

Start with a handful of high-quality pages. Prioritise Medicine preview,
synthetic case, quick-capture demo and onboarding. Clinical educational
content requires clinician review. No search-bait claims, user cases or
identifiable stories. Do not let SEO delay ward workflow.

Validation targets (not guarantees): 10 MBBS interviews, 5 interns, 5
PG/doctor interviews, 3 clinician reviewers, one approved Medicine long
and short template, 20 beta testers, 10 post-use feedback interviews,
and 20 users returning over at least three weeks before paid-feature
decisions. Retention and finished cases matter more than registrations.

# 19. Payments --- Future Gate

No billing tables/gateway adapters/referral systems in MVP. Before
billing: 20 repeat users over three weeks, willingness-to-pay
interviews, cost model, feature-value proof,
legal/tax/GST/consumer/refund review. Choose one gateway only (Razorpay
or Cashfree after comparison). Gateway handles payment instrument data;
never store card/bank credentials. Implement verified webhooks,
idempotency, reconciliation and refunds only when approved.

Pricing hypotheses for research only: free core, low-cost student,
intern/PG, doctor, institution later. No validated price until tested.
No unlimited AI on cheap plan. Preserve core manual workflow and user
export.

# 20. Testing Strategy

Layers: 1. Unit: domain, fact states, completeness, composers,
calculators. 2. Component: forms, validation, save states,
accessibility. 3. Integration: API, DB constraints, auth, RLS, sync. 4.
E2E: onboarding, sample, quick note, long case, export, offline
recovery. 5. Security: ownership, RLS, mass assignment, secrets, rate
limits, XSS/CSRF where applicable. 6. Accessibility: axe plus manual
keyboard/screen reader. 7. Performance: mobile bundles, first load,
interaction, API p95. 8. Resilience: offline, reconnect, retry,
conflict, provider outage, DB interruption. 9. AI: synthetic only,
schema/source traceability/missing data/adversarial instructions. 10.
Clinical: clinician-reviewed test cases and sign-off.

Critical tests: offline draft shows local save; reopen draft while
browser data persists; reconnect syncs; invalid field rejected; conflict
preserves both; User A cannot access B by URL/API; blank never becomes
negative; explicit negative remains; empty ISBAR says not entered;
WhatsApp warning appears; likely identifier triggers stronger warning;
print hides controls; crawler cannot index private data; AI off leaves
manual flow operational; provider outage does not corrupt notes;
logs/analytics contain no case content; export/deletion work.

Performance: test representative mid-range Android and constrained
networks. Keep capture route lean and route-split; exclude Next public
bundle and PDF tooling. Measure LCP/INP/CLS on public pages,
time-to-interactive/input latency in app, set measured budget after
first build and enforce CI.

Load test synthetic data: initial target 50 concurrent active sessions
and 100-user burst. Pass: no cross-user access, no lost acknowledged
writes, \<1% error rate at expected beta load, p95 latency target
documented/met, rate limits correct, DB within limits, no sensitive
logs.

# 21. Release Readiness

No release until critical journeys pass; RLS/cross-user tests pass; no
unresolved critical/high security issues; backup restore tested;
sync/conflict verified; export/deletion tested; legal/privacy notices
reviewed; subprocessors current; clinical template signed off; synthetic
cases labelled; accessibility blockers resolved; performance measured;
monitoring/incident response active; status/security disclosure
available; rollback tested; legal gates complete for shipped features.

"Production grade" is demonstrated by evidence, not by code compiling.

# 22. Minimum Viable College Pilot

Before pilot: purpose/duration, written responsibilities,
counsel-reviewed agreement, data-processing roles, no admin browsing
private student cases, explicit snapshot sharing only, support
escalation, appropriate notices/consent, security review, synthetic
demos, no real patient data, exit/export/deletion agreed. Never call it
an official NMC/college logbook without formal authorisation.

# 23. Support, Status and Security Disclosure

Before public beta: simple status page, `security.txt` and responsible
disclosure contact, support email/lightweight form, realistic
best-effort hours, FAQ and internal incident log without case content.
Do not build a ticketing platform or expose user records to support
staff by default.

# 24. Naming and Conventions

-   DB tables/columns: `snake_case`.
-   TypeScript variables/functions: `camelCase`.
-   React components/types: `PascalCase`.
-   API paths: lowercase plural nouns.
-   Error codes: `SCREAMING_SNAKE_CASE`.
-   Flags: `area.feature.enabled`, e.g. `ai.wording_polish.enabled`.
-   Audit actions: `case.created`, `case.updated`, `case.exported`,
    `consent.withdrawn`.
-   Template IDs: stable lowercase dotted IDs
    e.g. `history.presenting_complaints`.
-   Never rename stable IDs without migration plan.
-   Never put user/patient identifiers in flags or analytics.

# 25. Required Documentation

Maintain useful, non-empty documents: - `README.md` -
`IMPLEMENTATION_STATUS.md` - `DECISIONS.md` - `docs/product/PRD.md` -
`docs/architecture/system-architecture.md` -
`docs/architecture/database.md` - `docs/architecture/sync-design.md` -
`docs/architecture/dependency-inventory.md` -
`docs/clinical/medicine-template-authoring.md` -
`docs/clinical/template-review-checklist.md` -
`docs/security/threat-model.md` - `docs/security/subprocessors.md` -
`docs/security/incident-response.md` -
`docs/security/security-disclosure.md` -
`docs/legal/legal-review-register.md` -
`docs/operations/backup-restore.md` -
`docs/operations/provider-kill-switch.md` -
`docs/operations/account-export-deletion.md` -
`docs/operations/release-checklist.md` -
`docs/operations/support-policy.md` - `docs/ai/ai-governance.md` -
`docs/ai/synthetic-evaluation-plan.md`

Do not create empty files just to tick boxes. Mark unresolved decisions
clearly.

# 26. Development Roadmap

**Phase 0 --- Discovery and clinical content (Weeks 1--2):** 10 student,
5 intern, 5 PG/doctor interviews; 3 clinician reviewers; Medicine
long/short field lists; synthetic cases; finished-case definition;
intended-purpose/legal risk review. Exit: clinician agrees first
template scope.

**Phase 1 --- Architecture/design (Weeks 3--4):** monorepo, pnpm, CI,
design system, shared schemas, template JSON, threat model/data flow,
small migration, public sample. Exit: clean install/build, reviewed
architecture, no speculative tables.

**Phase 2 --- Core capture (Weeks 5--7):** auth/profile, sample, quick
capture, Medicine form after review, IndexedDB save, save-state UI, case
list/detail, completeness, tests. Exit: synthetic case on phone without
AI.

**Phase 3 --- Sync and outputs (Weeks 8--10):** Supabase sync, RLS
tests, revisions, conflict duplicate draft, deterministic sheet, ISBAR,
presentation/cue card, print CSS, plain text/WhatsApp warning. Exit:
offline/reconnect tested; no acknowledged write loss.

**Phase 4 --- Template quality (Weeks 11--13):** approved Medicine
templates, 5+ synthetic cases each, chips, section feedback, usability,
accessibility, optional calculator only if reviewed. Exit: clinician
sign-off and users complete unaided.

**Phase 5 --- Security and private beta (Weeks 14--16):** threat
remediation, legal review, export/delete, audit, subprocessor list,
monitoring/status, backup restore, load/resilience, 20-user beta. Exit:
no critical security issues and stable manual workflow.

**Phase 6 --- Retention and AI decision (Weeks 17--20):** 3-week
retention, correction/feedback analysis, provider scorecard,
legal/provider review for one commercial provider, synthetic evaluation,
narrow opt-in wording pilot only if all gates pass. Exit: AI safely
piloted or remains disabled.

**Phase 7 --- Public beta (Weeks 21--24):** few reviewed guides, PWA
install, support/security disclosure, rollback, clear local/sync
warnings, pricing research only. Exit: readiness checklist and owner
approval.

Timeline is an estimate. Never sacrifice clinical review, security or
user testing for schedule.

# 27. Exact First Build Order

1.  Monorepo/workspace.
2.  CI and dependency inventory.
3.  Shared TS/Zod schemas.
4.  Synthetic Medicine case.
5.  Public sample screen.
6.  Private responsive app shell.
7.  Auth/profile.
8.  Small initial migration.
9.  RLS and isolation tests.
10. Template renderer.
11. IndexedDB persistence.
12. Quick capture.
13. Clinician-approved Medicine fields.
14. Fact states.
15. Completeness engine.
16. Sync queue and visible status.
17. Conflict duplicate draft.
18. Deterministic composer.
19. ISBAR.
20. Presentation/timer/cue card.
21. Print CSS/plain text.
22. WhatsApp warning.
23. Section feedback.
24. Observability/incident handling.
25. Security/accessibility/performance tests.
26. Private beta.
27. Retention review.
28. Provider approval decision.
29. Payments only after willingness-to-pay evidence.
30. Capacitor only after PWA demand.

# 28. Definition of Finished Case

A **finished case** is a case where the user opened the case sheet,
reviewed or acknowledged the missing-information list, and then
exported/copied the output or explicitly marked the case ready. Merely
creating, opening or partially filling a case does not count.

# 29. Final Guardrails

Never collect patient identity fields; encourage no identifiable patient
data; never interpret findings; never generate
diagnosis/treatment/prescription/dose/triage; never auto-fill source
facts with AI; never auto-approve AI; never send personal notes to
free/training-permitted AI; never call phone storage a medical archive;
never claim unsynced notes are backed up; never allow faculty browsing
without explicit share; never paywall user export; never add
billing/referral/admin complexity before retention; never publish
unreviewed templates as approved; never claim compliance without
assessment; never expose private data to SEO; never trade privacy for
analytics; never auto-change clinical rules; never silently discard
conflicts; never use real patient data in synthetic testing; keep manual
workflows complete with AI off.

# 30. Final Instruction to the Development Agent

Build CaseQuill as a reliable, privacy-conscious, offline-first
documentation and learning product---not an AI doctor, hospital system
or giant SaaS platform.

The first proof of value: a student or intern opens a synthetic Medicine
example, creates a short note on a phone, completes a structured case,
sees what is missing, prepares a source-faithful ISBAR/presentation and
exports/copies it---even with AI disabled.

Before coding, return: 1. One-page architecture summary. 2. Exact
repository tree. 3. Milestone implementation plan. 4. Unresolved
decisions requiring owner/clinician. 5. Security/privacy risk register.
6. First vertical slice.

Then implement Phase 1 only. Do not proceed until acceptance criteria
pass and product owner approves.
