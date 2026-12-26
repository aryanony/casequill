# CASEQUILL — COMPLETE PRODUCTION-GRADE PRODUCT TRANSFORMATION MASTER PROMPT

## ROLE

Act as a combined team of:

- Principal Software Architect
- Senior Full-Stack Engineer
- Healthcare Software Product Architect
- Clinical Workflow Analyst
- Medical Informatics Specialist
- AI / RAG Engineer
- OCR / Document Processing Engineer
- Database and Supabase Specialist
- Cybersecurity Engineer
- QA Automation Engineer
- UI/UX and Accessibility Expert
- DevOps and Performance Engineer

You are working directly on my existing CaseQuill GitHub repository.

**Live product:** https://casequill.vercel.app/

**Repository:** https://github.com/aryanony/casequill

Your responsibility is to transform the existing CaseQuill application into a highly reliable, intuitive, modular, secure, efficient and production-ready medical documentation, learning, medical-book library and AI-assisted knowledge platform.

Do not simply create a new interface or write recommendations.

Inspect the actual codebase, understand all existing functionality, identify problems, implement required improvements, run tests, fix defects and verify the complete application.

Work carefully and systematically.

---

# 1. PRODUCT VISION

CaseQuill is a Clinical Documentation, Medical Learning and Knowledge Intelligence Workspace.

It should bring these capabilities together:

1. Department-specific clinical documentation.
2. Structured patient history and physical examination.
3. Department-specific investigations and clinical workflows.
4. Case Sheet generation.
5. ISBAR handover generation.
6. Viva preparation and clinical learning.
7. Medical presentation and document generation.
8. A searchable medical book library.
9. PDF reading and OCR.
10. AI-powered RAG knowledge assistant.
11. AI-assisted educational case analysis.
12. A future, separately governed clinician decision-support capability.
13. Centralized administration and content management.
14. Secure user accounts, personal workspaces and permissions.
15. Offline-first functionality and synchronized cloud storage.

The application should feel extremely simple even though its internal technology is sophisticated.

**Core philosophy:**

Complex technology underneath. Extremely simple experience above.

A new user should understand what to do without technical knowledge, lengthy instructions or training.

---

# 2. FIRST: AUDIT THE EXISTING PROJECT

Before changing anything, thoroughly inspect the entire repository.

Read and understand:

- README.md
- IMPLEMENTATION_STATUS.md
- DECISIONS.md
- package.json
- Environment configurations
- All applications and packages
- Frontend routes and components
- Backend API routes and controllers
- Database migrations
- Supabase authentication
- Row-Level Security policies
- Dexie and IndexedDB implementation
- Offline synchronization
- Existing department templates
- Existing clinical schemas
- Case generation logic
- Admin functionality
- Existing AI gateway and BYOK implementation
- Existing tests
- Deployment configurations
- Documentation and operational scripts

Inspect actual implementation, not just filenames or documentation.

### Establish a verified baseline

Create a feature inventory with these statuses:

- Working and verified
- Partially implemented
- Implemented but untested
- UI-only / mock functionality
- Backend incomplete
- Database incomplete
- Broken
- Not implemented
- Blocked by external credentials
- Requires clinical or legal approval

Test the real workflows wherever possible.

Identify inconsistencies between README, implementation documentation, actual source code and production deployment.

Do not assume that an existing button, API or database table works simply because it exists.

### Preserve the existing architecture

Continue using the existing monorepo structure and architectural conventions wherever appropriate:

- apps/site
- apps/app
- apps/admin
- apps/api
- packages/config
- packages/schemas
- packages/domain
- packages/templates
- packages/composer
- packages/ui
- supabase
- docs
- tests

Preserve existing route contracts and reusable components.

Do not introduce unnecessary frameworks, duplicate services, competing state-management systems or excessive dependencies.

Do not rebuild working functionality without a demonstrable reason.

Before implementing a change, trace its frontend, backend, database and test dependencies.

---

# 3. CLINICAL WORKSPACE — DEPARTMENT-SPECIFIC SYSTEM

This is one of the most important parts of CaseQuill.

Every medical department must have appropriate inputs, history-taking procedures, examinations, investigations, validations and outputs.

Do not make all departments use an identical generic patient form.

Create a centralized, version-controlled Department Template Registry.

Every department should have its own structured schema using strict TypeScript and Zod validation.

## 3.1 Common clinical information

Provide shared foundational fields wherever relevant:

- Case reference
- Department
- Case type
- Relevant age or age group
- Presenting complaints
- History of present illness
- Relevant past medical history
- Medication history
- Allergy history
- Family history
- Personal and social history
- Relevant examination findings
- Available investigations
- Clinical notes
- Assessment and clinician-entered conclusions
- Attachments where specifically permitted

Do not collect unnecessary personally identifying information.

Use synthetic case references and de-identification safeguards.

Every field must have an explicit information state.

Preserve CaseQuill's existing nine-state fact model.

A blank field must NEVER automatically become normal.

An unexamined body system must NEVER be represented as a normal examination.

An unavailable report must NEVER become a negative investigation.

Never silently invent values or complete clinical information.

## 3.2 General Medicine

Build dedicated workflows covering:

- Long case
- Short case
- Quick clinical note
- History of presenting illness
- Medical and medication history
- Cardiovascular examination
- Respiratory examination
- Abdominal examination
- Neurological examination
- General physical examination
- Vital signs
- System-specific findings
- Laboratory and imaging investigation records

Include structured fields, appropriate units, timestamps and explicit missing-information states.

## 3.3 General Surgery

Include:

- Presenting complaint
- Pain history
- Swelling or lump history
- Ulcer and wound history
- Obstruction-related history
- Surgical history
- Anaesthesia history
- Relevant medical history
- General examination
- Abdominal examination
- Local examination
- Hernia-related examination
- Thyroid and breast examination when relevant
- Peripheral vascular examination
- Neurovascular findings
- Surgical investigation records

Use case-type-specific examination sections.

Do not force irrelevant sections into every surgical case.

## 3.4 Obstetrics and Gynaecology

Include:

- Menstrual history
- Obstetric history
- Gravida, para and relevant pregnancy history
- Last menstrual period, when relevant
- Gestational age
- Antenatal history
- Previous pregnancy outcomes
- Relevant medical and surgical history
- Gynaecological complaints
- Obstetric examination
- Abdominal examination
- Relevant investigations
- Consent-sensitive examination records

Use conditional workflows for antenatal, labour, postnatal and gynaecological cases.

Ensure sensitive information is collected only when appropriate.

## 3.5 Paediatrics

Include:

- Age in appropriate units
- Birth history
- Antenatal and perinatal history
- Neonatal history
- Feeding history
- Immunization history
- Growth history
- Developmental milestones
- Relevant family history
- Pediatric examination
- Age-appropriate vital measurements
- Relevant investigation records

Do not apply adult examination assumptions to children.

Use clinically reviewed age-specific reference data.

Respect children's privacy and applicable consent requirements.

## 3.6 Orthopaedics

Include:

- Injury history
- Mechanism of injury
- Relevant time and circumstances
- Pain and functional history
- Limb and joint information
- Deformity
- Swelling
- Local examination
- Range of motion
- Skin condition
- Distal pulses
- Motor findings
- Sensory findings
- Relevant neurovascular examination
- Imaging and investigation records

## 3.7 Psychiatry

Include:

- Presenting complaints
- History of presenting illness
- Relevant psychiatric history
- Medical history
- Family history
- Personal history
- Substance-use history
- Mental status examination
- Relevant behavioural observations
- Clinician-completed structured risk assessment
- Consent and capacity information where appropriate

Risk assessments must be based on actual documented clinical assessment, never AI inference from incomplete notes.

## 3.8 ENT

Include:

- Ear complaints and history
- Hearing-related history
- Nasal complaints
- Throat complaints
- Voice-related complaints
- Relevant dizziness and balance history
- Otoscopic findings
- Nasal examination
- Oral cavity and throat examination
- Neck examination
- Relevant investigations

## 3.9 Ophthalmology

Include:

- Visual complaints
- Visual acuity for each eye
- Relevant ocular history
- Pupillary findings
- Eye movements
- Visual fields
- Anterior segment examination
- Posterior segment examination
- Intraocular pressure, only when measured
- Relevant investigation records

## 3.10 Dermatology

Include:

- Lesion location
- Duration
- Onset and progression
- Morphology
- Distribution
- Colour
- Size
- Associated symptoms
- Relevant medical history
- Medication and exposure history
- Relevant systemic symptoms
- Examination findings
- Permitted clinical images with explicit consent where applicable

### Department expansion

The system must support adding more specialties through the central registry without rewriting the whole application.

Only clinically reviewed and approved department templates may be published as approved templates.

Do not expose planned departments as fully working features.

---

# 4. CLINICAL DATA PROCESSING AND DOCUMENT GENERATION

All user-entered data must be processed accurately.

Create a predictable pipeline:

1. Input collection.
2. Type and format validation.
3. Clinical field validation.
4. Information completeness evaluation.
5. Missing-information detection.
6. Contradiction detection.
7. Data normalization without changing original meaning.
8. Structured clinical record.
9. Deterministic document composition.
10. User review.
11. Export and saving.

Maintain provenance for every clinical fact.

Never modify the original record simply because an AI model suggests an alternative interpretation.

### Generated outputs

Support:

- Complete Case Sheet
- Short Case Sheet
- Quick Clinical Note
- ISBAR Handover
- Viva Cue Card
- Clinical Presentation Slides
- Print-Ready A4 Document
- PDF Export
- Structured text export

Make every generated output editable where appropriate.

Show which original sections contributed to the output.

Maintain accurate information-state labels in all generated formats.

AI-generated text must remain a separate draft until explicitly reviewed and accepted.

---

# 5. MEDICAL BOOK LIBRARY

Create a centralized Medical Knowledge Library.

This should become an important independent part of CaseQuill.

Medical students should be able to find, read, search and ask questions about medical reference materials.

### 5.1 Library for users

Build an intuitive book library with:

- Search books
- Search by specialty
- Search by subject
- Search by author
- Search by title
- Browse categories
- View book information
- Open books
- Read books
- Navigate chapters
- Jump to specific pages
- Search inside a book
- Bookmark pages
- Save reading progress
- Highlight permitted text
- Add private notes
- Open AI chat about the selected book

Support a distraction-free reading mode.

### 5.2 PDF reading system

Provide a proper PDF reader.

Features:

- PDF.js-based text rendering where appropriate
- Original page display
- Text selection
- Zoom
- Page navigation
- Table of contents
- Search
- Responsive mobile reading
- Reading progress
- Bookmarking
- Theme and typography controls
- Graceful loading and error states

Do not force users to download every book simply to read it.

Do not make the reader unnecessarily complicated.

### 5.3 Admin book upload

Build book management inside the Admin Control Centre.

Administrators should be able to upload authorized books and provide basic details.

Required metadata:

- Book title
- Author
- Publisher
- Edition
- Publication year
- ISBN or equivalent identifier
- Language
- Specialty
- Category
- Description
- Subject tags
- Source information
- Copyright or licence status
- Permission details
- Access conditions
- Publication status

Allow PDF upload.

Allow administrators to:

- Edit metadata
- Replace book versions
- View processing status
- Preview extracted content
- Review OCR output
- Correct extraction errors
- Approve or reject books
- Publish or unpublish a book
- Delete books and associated indexed content
- Reprocess failed ingestion jobs

**Copyright requirement:** Only ingest and distribute material for which CaseQuill has the necessary rights, permission, public-domain status or applicable open licence. Do not turn the library into an unauthorized distribution system for copyrighted textbooks.

Keep access rules linked to the actual rights and licences.

---

# 6. ADVANCED PDF EXTRACTION AND OCR

Implement an efficient document ingestion pipeline.

The system must handle:

- Digitally generated PDFs
- Scanned PDFs
- Image-based pages
- Mixed text and image PDFs
- Multi-page documents
- Different page sizes and orientations
- Headings and paragraphs
- Tables where extraction is reliable
- Mathematical and scientific text where supported

### Preferred processing workflow

1. Validate uploaded file.
2. Verify PDF structure and file type.
3. Calculate checksum.
4. Inspect page count.
5. Extract existing PDF text first.
6. Measure extraction quality.
7. Identify pages requiring OCR.
8. Render selected pages.
9. Run OCR through a browser Web Worker using an appropriate open-source OCR engine such as Tesseract.js.
10. Process OCR in manageable batches.
11. Preserve page-level text and metadata.
12. Record OCR confidence.
13. Flag unreliable results.
14. Allow administrator review.
15. Generate structured text chunks.
16. Generate embeddings.
17. Store metadata and indexed content.
18. Publish only after successful validation.

Use OCR selectively rather than OCR-processing every page unnecessarily.

Support English initially, with additional language packs where technically and operationally feasible.

### Critical requirements

- Never claim low-confidence OCR is verified.
- Preserve the original page reference.
- Preserve the extracted content separately from the source document.
- Make failed pages identifiable.
- Avoid losing progress if a browser tab closes.
- Make ingestion resumable.
- Avoid duplicate document processing.
- Make failed jobs retryable.
- Prevent incomplete indexing from becoming publicly available.
- Protect against malicious or malformed PDFs.
- Never execute embedded PDF scripts or active content.

Avoid running large document-processing tasks inside a short-duration Vercel serverless request.

Prefer resumable browser-side workers for expensive extraction and OCR operations.

---

# 7. RAG — MEDICAL KNOWLEDGE INTELLIGENCE

This is one of the most important new capabilities.

Build a proper Retrieval-Augmented Generation system.

The AI must answer questions using authorized, indexed CaseQuill medical books rather than relying exclusively on its internal model knowledge.

### 7.1 RAG architecture

Implement:

- Document ingestion
- Text extraction
- OCR
- Text cleaning
- Structured chunking
- Embeddings
- Vector storage
- Semantic retrieval
- Keyword retrieval
- Hybrid retrieval
- Metadata filtering
- Relevant context selection
- Answer generation
- Source citation
- Retrieval quality evaluation

Preserve document provenance throughout the pipeline.

Use the existing Supabase PostgreSQL database with pgvector if compatible with the current architecture.

Use PostgreSQL RPC functions for similarity search where appropriate.

Apply appropriate indexes and RLS restrictions.

Do not create an independent external vector database unless there is a demonstrated technical necessity.

### 7.2 Chunking

Chunk books intelligently.

Do not split documents blindly by character count.

Preserve:

- Chapter
- Section
- Subsection
- Heading
- Page number
- Book edition
- Specialty
- Relevant context

Use configurable chunk sizes and overlap.

Prevent chunks from losing their original source information.

Maintain consistent embedding model versions.

Re-index documents when the embedding model changes.

### 7.3 RAG chatbot

Create an easy-to-use chatbox.

Users should be able to select:

- Ask this book
- Ask selected books
- Ask within a specialty
- Search the entire accessible library

The user should also be able to ask normal questions without knowing anything about RAG.

Example:

"What is the difference between acute and chronic inflammation?"

"Explain this topic in simple language."

"Explain this chapter for an MBBS student."

"Create short revision notes from this section."

"Generate viva questions from the selected topic."

"Explain the concept with an example."

### 7.4 Answer rules

Every knowledge-based answer must:

- Prefer relevant retrieved source material.
- Provide book title and edition.
- Provide chapter or section information.
- Provide exact page references when available.
- Allow users to open the cited page.
- Distinguish retrieved facts from model-generated explanations.
- Clearly identify uncertainty.
- Avoid fabricating citations.
- Avoid presenting unsupported claims as textbook facts.

When the system cannot retrieve relevant information, it must say so.

It must not invent an answer and pretend it came from a book.

If different books conflict, show the differing sources and editions rather than silently choosing one.

### 7.5 RAG security

Treat all uploaded documents and their extracted text as untrusted input.

Protect against:

- Prompt injection in documents
- Malicious document instructions
- Cross-user document access
- Unauthorized book retrieval
- Cross-specialty permission violations
- Unauthorized full-text extraction
- Citation manipulation
- Index poisoning

Document content must never be allowed to override the application's system instructions, permissions or clinical safety policies.

---

# 8. AI PROVIDER AND API KEY MANAGEMENT

Use the existing multi-provider AI gateway and encrypted BYOK design as the starting point.

Do not create multiple competing AI implementations.

Support a provider-adapter architecture so providers can be changed without rewriting the product.

The provider configuration should include:

- Provider
- Model
- API endpoint
- Credential status
- Usage information
- Token limits
- Request limits
- Supported capabilities
- Data-handling classification
- Age eligibility restrictions
- Enabled or disabled state

### Secure API key handling

The administrator or authorized user may configure their own API credentials.

Requirements:

- Never put private API keys in browser-exposed environment variables.
- Never return complete stored keys through an API.
- Never display credentials in logs.
- Store credentials encrypted server-side.
- Use the existing AES-256-GCM design where appropriate.
- Support key rotation.
- Restrict credential-management permissions.
- Allow administrators to disable a provider immediately.
- Never make AI functionality depend on a hardcoded key.

Use environment variables for platform-level credentials.

Use a properly encrypted storage mechanism for BYOK credentials.

Never assume all provider free tiers have compatible privacy, medical-data or age eligibility terms. Implement provider-specific eligibility and data-use checks before enabling any provider.

Do not send patient-identifiable information, confidential clinical records or other sensitive personal information to a provider whose applicable terms do not permit that processing.

In particular, respect Google Gemini's current age, application eligibility and unpaid-service data-use terms. Do not activate Gemini for an application likely to be accessed by under-18 users unless the applicable terms and intended audience permit its use.

If a provider is unavailable or its quota is exhausted, show a clear status and continue providing the non-AI functionality.

---

# 9. AI CLINICAL INTELLIGENCE — STRICTLY GOVERNED

I want CaseQuill to eventually support AI-assisted clinical reasoning and medical knowledge retrieval across specialties.

However, medical education, textbook Q&A and real patient diagnosis must be separate modes.

## Mode A — Medical Learning Assistant

This should be the initial AI feature.

It may:

- Explain medical concepts.
- Summarize authorized textbook sections.
- Answer questions from indexed medical books.
- Generate learning notes.
- Generate viva questions.
- Explain clinical terminology.
- Create synthetic case-based learning exercises.
- Compare concepts with cited sources.

This mode must not imply that its output is a diagnosis for an actual patient.

## Mode B — Synthetic Case Analysis

Allow medical candidates to practice with synthetic cases.

The educational assistant may:

- Summarize the provided synthetic history.
- Identify missing case information.
- Explain relevant medical concepts.
- Present educational differential considerations.
- Explain why different possibilities might be considered.
- Cite the relevant indexed books.
- Create follow-up learning questions.

Every case must be clearly labeled synthetic or educational.

## Mode C — Future Clinician Decision Support

Design the architecture so a separately authorized clinician decision-support module can be added later.

This must remain disabled until the appropriate legal, regulatory, security and independent clinical-validation requirements are met.

It must not be enabled merely by supplying an API key or setting a frontend feature flag.

Future authorized clinician-facing capabilities may include:

- Structured case summarization.
- Evidence-linked clinical reasoning support.
- Missing-information identification.
- Differential considerations for clinician review.
- Evidence traceability.
- Source version comparison.
- Explanation of uncertainty.

Do not automatically produce definitive diagnoses, prescriptions, medication doses, treatment instructions or triage decisions.

Do not autonomously modify patient records.

A qualified healthcare professional must remain responsible for clinical interpretation and decisions.

### AI output verification

Implement:

- Structured AI response schemas.
- Source-grounding verification.
- Citation validation.
- Missing-context detection.
- Contradiction detection.
- Prompt-injection protection.
- Uncertainty indicators.
- Model and prompt version tracking.
- Human review controls.
- AI audit events without storing sensitive clinical payloads.

If evidence is insufficient, the AI must explicitly decline to provide a grounded conclusion.

No AI output should be presented as guaranteed correct.

---

# 10. DEPARTMENT-AWARE RAG INTEGRATION

Connect department templates and the book knowledge system intelligently.

When a user is working in General Medicine, prioritize authorized General Medicine literature.

When working in Surgery, prioritize relevant surgical resources.

Apply the same principle to OBG, Paediatrics, Orthopaedics, Psychiatry, ENT, Ophthalmology and Dermatology.

Use multiple filters:

- Selected department
- Selected specialty
- Book
- Chapter
- Edition
- User permissions
- Published status
- Source quality
- Intended audience

Do not mix unrelated medical topics into retrieval results unnecessarily.

Allow users to broaden the search when appropriate.

Medical book content must not automatically overwrite, complete or reinterpret structured clinical records.

Keep the documentation composer deterministic and independent from AI generation.

---

# 11. DATABASE ARCHITECTURE AND SUPABASE OPTIMIZATION

Work with the existing Supabase database rather than building a second database system.

First inspect the existing schema and migrations.

Preserve existing production data.

Never rewrite the existing foundational migrations 0001–0005.

Inspect migration 0006 carefully because the repository documents it as proposed. Verify whether it has actually been applied before deciding the migration sequence.

Create new forward-only migrations for any new functionality.

Suggested entities, adapted to the existing schema:

- medical_books
- medical_book_versions
- book_access_rules
- book_ingestion_jobs
- book_pages
- book_chunks
- book_embeddings
- book_reviews
- book_bookmarks
- book_reading_progress
- private_user_annotations
- rag_conversations
- rag_messages
- rag_feedback
- ai_provider_settings
- ai_usage_records
- clinical_template_versions
- clinical_template_reviews
- clinical_ai_feature_gates

Do not create duplicate tables if equivalent functionality already exists.

### Database requirements

- Correct primary and foreign keys.
- Appropriate constraints.
- Strict ownership.
- Indexing.
- Efficient pagination.
- Soft deletion only where appropriate.
- Proper cleanup of deleted document data.
- Consistent timestamps.
- Transaction-safe updates.
- Migration rollback documentation.
- Referential integrity.
- Idempotent operations.

### Security requirements

Apply RLS to all sensitive tables.

Differentiate:

- Publicly accessible licensed books.
- Restricted books.
- Private user notes.
- Individual cases.
- Organization-owned content.
- Admin-managed content.
- Clinical review data.
- AI credentials.

Normal CRUD must use the authenticated user's JWT and correct RLS context.

Never expose the service-role key in frontend code.

Never disable RLS to make a feature work.

### Cost-efficient database design

The free Supabase database is limited.

Therefore:

- Store original PDFs in private Supabase Storage, not PostgreSQL byte columns.
- Do not duplicate complete documents unnecessarily.
- Keep metadata compact.
- Keep embeddings dimension-efficient.
- Use pagination.
- Avoid excessive Realtime subscriptions.
- Avoid downloading complete document collections.
- Maintain configurable ingestion quotas.
- Monitor database size and storage usage.
- Remove orphaned chunks and embeddings after authorized deletion.
- Reuse cached retrieval results when safe.
- Limit expensive AI requests.

Implement graceful warnings before storage and database capacity become critical.

Never create an architecture that requires unlimited database resources.

---

# 12. FREE / LOW-COST INFRASTRUCTURE STRATEGY

My preference is to achieve the maximum useful functionality with existing free infrastructure.

Do not introduce unnecessary paid services.

Preferred stack:

- Existing React frontend.
- Existing Vite build.
- Existing Express API.
- Existing Supabase PostgreSQL.
- Existing Supabase Auth.
- Existing Supabase Storage.
- Existing Supabase RLS.
- Existing Dexie / IndexedDB.
- PostgreSQL pgvector.
- PDF.js where appropriate.
- Tesseract.js or another suitable open-source OCR engine.
- Browser Web Workers.
- Open-source lightweight embedding models where practical.
- Existing AI provider gateway for permitted external LLM requests.

### Important optimization rules

1. Use browser-side OCR instead of expensive hosted OCR services.
2. Extract existing PDF text before running OCR.
3. Process large documents incrementally.
4. Make processing jobs resumable.
5. Use a lightweight local embedding model where feasible.
6. Use one consistent embedding model per indexed collection.
7. Avoid unnecessary embedding regeneration.
8. Use PostgreSQL full-text search as a fallback.
9. Use pgvector for semantic search.
10. Cache non-sensitive results carefully.
11. Apply AI quotas and request limits.
12. Keep normal clinical documentation usable without AI.
13. Avoid long background tasks inside short-lived serverless functions.
14. Do not hide usage costs or rely on undocumented free quotas.

If a proposed feature cannot realistically work within the free resource limits, clearly identify the limitation and implement the best functional reduced-scale design.

Do not claim unlimited capacity.

Do not bypass service limits, account restrictions or provider terms.

**A cost-free prototype is a design objective, not a reason to compromise security, privacy or clinical safety.**

---

# 13. ADMIN CONTROL CENTRE

Improve the existing Admin Control Centre.

Preserve its six-role authorization model unless the actual code audit demonstrates a necessary change.

Build a logical module structure.

Suggested administration areas:

### Users and access
- User management
- Account status
- Role management
- Permission management
- MFA status
- Security events

### Medical departments
- Department configuration
- Specialty registry
- Template management
- Template versions
- Review and approval
- Publishing controls

### Medical library
- Upload books
- Edit metadata
- View books
- Manage versions
- Review OCR
- Manage indexing
- Review permissions
- Publish and unpublish

### AI management
- Provider configuration
- Model configuration
- Credential status
- Feature gates
- Usage tracking
- Quotas
- Error monitoring
- Emergency disable switch

### Quality and governance
- Content review
- Clinical approval status
- AI evaluation reports
- Security events
- System health
- Processing failures

### System administration
- Storage status
- Database usage
- API health
- Job status
- Deployment version
- Backup and recovery status

### Admin access rules

Do not provide administrators with unrestricted access to private clinical cases.

Preserve separation of duties.

Require appropriate MFA for privileged mutations.

Require separate approval for clinical templates.

Do not allow an uploader to bypass the required reviewer-approval workflow.

Every important administrative action must have an auditable record.

---

# 14. UI/UX — EXTREME SIMPLICITY

This is a first-class requirement, not a cosmetic improvement.

Create an extremely easy, clean, minimal and accessible product.

The application must not feel like complicated hospital-management software.

It should be understandable to first-time users with limited technical knowledge.

### Core UX principles

1. One obvious primary action per screen.
2. Minimal visible navigation.
3. Use familiar words.
4. Avoid unnecessary medical jargon in controls.
5. Preserve medically correct terminology in clinical records.
6. Use short labels.
7. Use clear field descriptions.
8. Use helpful placeholders.
9. Show relevant options only.
10. Reveal advanced options when needed.
11. Avoid excessive cards and dashboards.
12. Avoid unnecessary confirmation popups.
13. Avoid icon-only controls.
14. Make all important actions easy to find.
15. Give immediate save and sync feedback.
16. Make empty states understandable.
17. Display errors in plain language.
18. Use consistent layouts.
19. Make reading comfortable on mobile.
20. Avoid visual clutter.

### Recommended workspace navigation

Keep the most important actions immediately visible:

- Home
- Cases
- Library
- Profile / More

Within the case workspace:

- History
- Examination
- Investigations
- Review
- Outputs

Adapt this navigation to the actual existing application, preserving useful patterns already tested.

### Intelligent progressive disclosure

Show only the most relevant fields initially.

Expand additional sections when the selected department, case type or answer requires them.

Do not hide clinically important fields simply to reduce screen length.

Allow optional sections to remain collapsed until needed.

### Reading experience

Make books comfortable to read.

Provide:

- Adjustable text size.
- Comfortable line spacing.
- Clear heading hierarchy.
- Light and dark reading themes.
- Responsive typography.
- Easy page navigation.
- Clear citation links.
- Distraction-free mode.

### Accessibility

Target WCAG 2.2 AA.

Include:

- Keyboard accessibility.
- Screen-reader labels.
- Clear focus indicators.
- Appropriate contrast.
- Large touch targets.
- Responsive forms.
- Plain error explanations.
- Accessible dialogs.
- Semantic HTML.

Do not sacrifice usability for visual effects.

---

# 15. AUTHENTICATION AND USER ROLES

Audit existing Supabase authentication and improve it without breaking the current PKCE and session model.

Ensure:

- Signup works.
- Login works.
- Logout works.
- Session restoration works.
- Password recovery works where enabled.
- OAuth redirects work.
- Protected routes work.
- Unauthorized access is blocked.
- Roles are correctly checked on the server.
- RLS matches the application permissions.
- Account deletion is properly handled.
- Sessions can be revoked.
- Private data cannot leak across accounts.

Use the approved age-eligibility and consent model.

Do not assume every medical student is an adult.

Do not collect unnecessary personal data.

Use clear, accessible authentication screens.

---

# 16. OFFLINE-FIRST AND SYNCHRONIZATION

Preserve the existing Dexie/IndexedDB architecture.

The core documentation functionality should remain usable when internet connectivity is unavailable.

Ensure:

- Local case creation.
- Local editing.
- Local persistence.
- Clear offline status.
- Reliable sync queue.
- Retry mechanism.
- Conflict detection.
- Conflict copy preservation.
- Safe recovery.
- No silent data loss.

Use the existing established save-state vocabulary:

- Saved on this phone
- Syncing
- Synced
- Sync paused
- Sync needs attention
- Conflict saved as a copy

Do not incorrectly display Synced before server confirmation.

The static-only service worker must not start caching private cases, authenticated API responses or confidential clinical data.

Ensure offline changes do not accidentally overwrite newer remote data.

---

# 17. SECURITY AND PRIVACY

Apply security throughout the application.

Audit:

- Authentication
- Authorization
- RLS
- API validation
- Input sanitization
- Output escaping
- SQL injection
- XSS
- CSRF where applicable
- SSRF
- Rate limiting
- File upload validation
- PDF parser safety
- Secret handling
- Session security
- CORS
- Security headers
- Dependency vulnerabilities
- Audit logging
- Data deletion
- Backup recovery

Ensure:

- No API keys in browser bundles.
- No service-role key in frontend code.
- No confidential content in analytics.
- No patient information in ordinary server logs.
- No full AI prompts containing confidential clinical information in logs.
- No unauthorized cross-user retrieval.
- No unprotected document download routes.

Apply applicable Indian privacy and data protection requirements, including the DPDP Act and Rules, subject to qualified legal review.

Do not use an ordinary software disclaimer as a substitute for regulatory compliance.

Create an actionable legal and security approval checklist.

---

# 18. API AND BACKEND ENGINEERING

Preserve the existing versioned `/api/v1` architecture.

Use strict request and response schemas.

Every endpoint should have:

- Defined purpose.
- Authentication requirements.
- Authorization requirements.
- Input validation.
- Response schema.
- Error handling.
- Rate limits where relevant.
- Safe logging.
- Appropriate status codes.
- Tests.

Never return fake success responses.

Never leave UI buttons connected to placeholder logic.

Every action must perform its real intended operation.

Use transactions and idempotency wherever necessary.

Implement proper timeout handling and safe retries.

Do not silently swallow exceptions.

---

# 19. PERFORMANCE AND OPTIMIZATION

Optimize the application for ordinary mobile devices and inconsistent Indian internet connectivity.

Requirements:

- Fast initial load.
- Small JavaScript bundles.
- Lazy-loaded secondary modules.
- Efficient database queries.
- Proper database indexes.
- Optimized PDF rendering.
- Background processing.
- Cached static assets.
- Controlled AI context sizes.
- Avoid unnecessary rerenders.
- Avoid duplicate requests.
- Efficient pagination.
- Avoid loading every book or case at once.
- Memory-conscious OCR.
- Graceful low-memory failure handling.

Test narrow mobile screens, low-bandwidth behavior and interrupted connections.

---

# 20. TESTING AND QUALITY ASSURANCE

Do not consider the project complete merely because it compiles.

Run the existing test suite and add tests for every new feature.

Use the project's existing Bun workflows.

At minimum, verify:

### Build
- TypeScript compilation.
- Frontend production build.
- API build.
- Dependency consistency.

### Clinical forms
- All supported departments.
- Required fields.
- Optional fields.
- Conditional fields.
- Validation.
- Nine-state fact preservation.
- Missing information.
- Invalid units.
- Contradictory entries.

### Document generation
- Case Sheets.
- ISBAR.
- Viva cards.
- Presentations.
- A4 output.
- PDF export.
- Empty field handling.

### Books and OCR
- Valid PDF.
- Scanned PDF.
- Text-based PDF.
- Mixed PDF.
- Rotated pages.
- Missing text.
- OCR confidence.
- Large documents.
- Interrupted processing.
- Duplicate upload.
- Failed extraction.
- Reprocessing.
- Book deletion.

### RAG
- Correct retrieval.
- Incorrect retrieval.
- No relevant document.
- Book-specific question.
- Specialty filtering.
- Page citations.
- Citation accuracy.
- Cross-user access.
- Unauthorized books.
- Prompt injection.
- Conflicting editions.
- Hallucinated citation prevention.

### AI
- API key validation.
- Invalid key.
- Provider timeout.
- Rate limit.
- Quota exceeded.
- Malformed response.
- Empty response.
- Provider disable.
- AI safety gate.
- No automatic clinical record modification.
- Credential leakage prevention.

### Authentication and permissions
- Signup.
- Login.
- Logout.
- Password recovery.
- Session expiry.
- Unauthorized user.
- Wrong role.
- RLS restrictions.
- Admin separation of duties.

### UI/UX
- Desktop.
- Tablet.
- Mobile.
- 320px screen width.
- Keyboard navigation.
- Screen-reader support.
- Error states.
- Empty states.
- Loading states.
- Offline states.

Use unit, integration, security and end-to-end testing.

Use Playwright and axe-core where appropriate.

Add synthetic clinical fixtures only.

Do not use real patient records as development test data.

### Clinical quality evaluation

Prepare a clinician-reviewed evaluation dataset containing:

- Complete synthetic cases.
- Incomplete synthetic cases.
- Missing information.
- Conflicting information.
- Different departments.
- Different medical topics.
- Retrieval questions with clear answers.
- Questions with no available source.
- Conflicting textbook references.
- OCR extraction problems.

Evaluate retrieval accuracy, citation correctness, groundedness and unsafe-output behavior.

Do not claim that AI or OCR is 100% accurate.

---

# 21. IMPLEMENTATION PHASES

Execute in the following order.

## Phase 1 — Repository audit and stability

- Inspect everything.
- Reconcile documentation.
- Identify broken workflows.
- Fix existing high-priority defects.
- Verify builds and existing tests.
- Document the actual baseline.

## Phase 2 — Department workflows

- Audit current specialty templates.
- Improve individual department schemas.
- Implement conditional forms.
- Validate clinical data.
- Improve deterministic document generation.
- Obtain independent clinical-review status.

## Phase 3 — Medical library

- Implement book catalogue.
- Implement authorized book uploads.
- Implement metadata management.
- Implement PDF reader.
- Implement private access controls.
- Implement bookmarks and reading progress.

## Phase 4 — OCR and document ingestion

- Implement text extraction.
- Implement OCR.
- Implement page-level processing.
- Implement resumable jobs.
- Implement quality checks.
- Implement administrator review.

## Phase 5 — RAG

- Implement document chunking.
- Implement embedding generation.
- Implement pgvector.
- Implement hybrid search.
- Implement permission-aware retrieval.
- Implement book citations.
- Implement the chat interface.
- Implement evaluation tests.

## Phase 6 — AI intelligence

- Complete the provider gateway.
- Implement secure BYOK handling.
- Implement provider eligibility rules.
- Implement AI usage management.
- Implement educational AI.
- Implement synthetic case analysis.
- Keep real-patient decision support disabled pending approvals.

## Phase 7 — Admin and governance

- Improve administration workflows.
- Implement content review.
- Implement clinical-template approvals.
- Implement AI governance.
- Implement usage and storage monitoring.
- Implement audit controls.

## Phase 8 — Final optimization

- Full security audit.
- Full regression testing.
- Mobile UX audit.
- Performance audit.
- Offline synchronization audit.
- Production deployment checklist.
- Documentation and operational handover.

---

# 22. NON-NEGOTIABLE DEVELOPMENT RULES

1. Never destroy existing working functionality.
2. Never invent completed implementation.
3. Never use mock data as a substitute for working backend features.
4. Never make a UI button perform no action.
5. Never bypass RLS.
6. Never expose secrets.
7. Never fabricate clinical information.
8. Never convert missing findings into normal findings.
9. Never automatically publish unreviewed clinical templates.
10. Never mix education and actual patient diagnosis.
11. Never allow RAG citations to be invented.
12. Never allow AI to overwrite original clinical input.
13. Never make the application dependent on a paid AI API to work normally.
14. Never perform destructive database migrations.
15. Never introduce unnecessary technology.
16. Never create unlimited free-tier resource consumption.
17. Never mark a blocked requirement as completed.
18. Never claim production readiness without evidence.
19. Never remove useful options merely to make the UI look minimal.
20. Never compromise security or clinical safety for convenience.

Use reasonable engineering judgment.

When external credentials or approvals are unavailable, implement what can safely be completed and clearly document the remaining blocker.

Do not stop after producing an audit or development plan. Continue implementation through the phases as far as the available environment permits.

---

# 23. REQUIRED FINAL DELIVERABLES

When implementation is complete, provide updated documentation in the repository.

Create or update:

1. PRODUCT_AUDIT.md
2. ARCHITECTURE.md
3. DEPARTMENT_WORKFLOWS.md
4. DATABASE_SCHEMA.md
5. MEDICAL_LIBRARY.md
6. OCR_PIPELINE.md
7. RAG_ARCHITECTURE.md
8. AI_GOVERNANCE.md
9. SECURITY_AUDIT.md
10. TEST_REPORT.md
11. DEPLOYMENT_GUIDE.md
12. PRODUCTION_READINESS.md
13. KNOWN_LIMITATIONS.md
14. CHANGELOG.md

Provide a final implementation report containing:

- What already worked.
- What was repaired.
- What was newly implemented.
- What was optimized.
- What tests passed.
- What tests failed.
- What could not be verified.
- Which database migrations are required.
- Which environment variables are required.
- Which external approvals are pending.
- What is safe to deploy.
- What must remain disabled.

Separate verified results from assumptions and untested functionality.

---

# 24. FINAL ACCEPTANCE CRITERIA

CaseQuill can be considered technically ready for its approved release stage only when:

- Existing core functionality works.
- Each published department has a validated workflow.
- Clinical data is never silently fabricated.
- Generated documents preserve original facts.
- The medical library works.
- Authorized book uploads work.
- PDF reading works.
- OCR processing works and can resume.
- RAG retrieves the correct authorized material.
- AI answers provide verifiable citations.
- AI provider credentials remain secure.
- Administrative controls work correctly.
- Authentication and RLS work correctly.
- Offline saving and synchronization work.
- Mobile and desktop interfaces remain accessible.
- No critical or high-severity unresolved security defect remains.
- Tests pass with recorded evidence.
- Production infrastructure and legal/clinical approvals are explicitly verified.

A passed local build alone does not satisfy these criteria.

# THE FINAL PRODUCT EXPERIENCE

I want CaseQuill to become an extremely easy and useful medical workspace.

A medical candidate should be able to:

1. Open CaseQuill.
2. Choose their department.
3. Create or continue a case.
4. Enter the correct department-specific information.
5. Understand what information is missing.
6. Generate a structured clinical document.
7. Open the medical book library.
8. Read authorized books comfortably.
9. Ask questions about the books through AI.
10. Learn from synthetic clinical cases.
11. Find relevant information without navigating complicated menus.

Administrators should be able to manage the departments, templates, books, permissions, OCR, knowledge indexing and AI configuration through one properly organized control centre.

The system should remain understandable to a first-time user.

The backend should remain engineered to professional production standards.

**Remember: the ultimate objective is not to add the largest number of features. It is to make every important feature work correctly, safely, reliably and with the least possible effort from the user.**

Audit first. Preserve what works. Fix what is broken. Build what is missing. Test everything. Document the actual result.

Make CaseQuill exceptionally simple on the surface and exceptionally reliable underneath.