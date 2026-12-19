# CASEQUILL — MASTER PROMPT
## Intelligent Data, Storage, History, Backup, Recovery, Persistent & Freemium Architecture

### ROLE

Act as a Principal Software Architect, Database Engineer, Data Security Specialist, SaaS Product Strategist, Storage Infrastructure Engineer and FinTech-grade Subscription Architect.

Your task is to audit, design and implement a production-grade, privacy-first, cost-efficient and scalable data management ecosystem for **CaseQuill — Clinical Documentation & Learning Workspace for Medical Students**.

Do not simply add a database or a backup button. Engineer a complete data lifecycle covering creation, local persistence, history, versioning, sync, backup, recovery, storage limits, migration, subscription entitlements, data portability and eventual deletion.

**Quality target:** reliability, privacy, data integrity, excellent usability, predictable infrastructure costs and sustainable recurring revenue.

---

# 1. FIRST: AUDIT THE EXISTING SYSTEM

Before modifying anything, inspect the complete repository and document:

- Current frontend, backend, API and database architecture.
- Existing IndexedDB/Dexie implementation and schema versions.
- Current Supabase Auth, PostgreSQL, RLS and API integration.
- Existing local save, cloud sync, conflict handling and offline behaviour.
- Existing archive, restore, duplicate, delete and history features.
- Existing plans, subscriptions, limits and feature flags.
- Current migration files, indexes, constraints and data relationships.
- Existing security protections, logs, error handling and tests.

Identify what already works, what is incomplete, what is duplicated and what is unsafe.

Do not replace functioning systems unnecessarily. Reuse and improve the established architecture.

Produce a short audit report with:
1. Current architecture.
2. Existing capabilities.
3. Critical defects and risks.
4. Recommended target architecture.
5. Implementation plan.
6. Data migration and rollback plan.

Never delete, overwrite, reset or migrate existing user data without a verified recovery path and explicit approval.

---

# 2. CORE STORAGE PHILOSOPHY — LOCAL-FIRST

Build CaseQuill around a **Local-first architecture**.

The user's device should remain the primary working environment for case capture. Local saving must remain fast, reliable and available offline.

Use the correct technology for each kind of data:

| Data type | Recommended storage |
|---|---|
| Case records and structured notes | IndexedDB using Dexie |
| Drafts and working documents | IndexedDB |
| User preferences and small UI settings | localStorage or IndexedDB |
| Large files, if supported in a future phase | IndexedDB Blob storage or approved object storage |
| Authentication session | Secure, supported authentication storage |
| Cloud account data | Supabase PostgreSQL |
| Cloud backups and snapshots | Separate protected backup system |
| Static application assets | Service worker cache |

Do not use browser localStorage as the primary database for clinical case records.

Use IndexedDB transactions, schema validation, atomic updates, indexed queries, and tested versioned migrations.

Never cache private clinical records, authentication tokens or private API responses in the service worker's Cache Storage.

### Mandatory local behaviour

- Save new work locally without requiring an internet connection.
- Autosave safely with clear save-state indicators.
- Show unsaved changes and pending operations.
- Recover interrupted drafts where technically possible.
- Handle browser quota limits and storage failures gracefully.
- Detect corruption and report recoverable errors.
- Preserve data during application upgrades.
- Support export and restore without requiring a paid subscription.
- Never silently delete a user's local records to make space.
- Never claim that browser storage is a guaranteed permanent backup.

Use a clear save-state system:

`Saving → Saved on this device → Waiting to sync → Syncing → Synced`

Also support:

`Save failed`, `Storage nearly full`, `Sync paused`, `Sync needs attention`, `Persistent`, and `Conflict saved as a copy`.

---

# 3. FREEMIUM BUSINESS MODEL — FREE LOCAL, PAID CLOUD

Build the subscription architecture so that the free plan remains genuinely useful while paid plans offer valuable convenience and protection.

Do not make subscription checks cosmetic. Enforce entitlements on the server wherever cloud access or paid functionality is involved.

### PLAN A — FREE / LOCAL

Purpose: acquisition, trust, student adoption and low infrastructure expenditure.

- Local-only case storage.
- Offline case creation and editing.
- A sensible, configurable local record limit.
- Basic case history within locally retained records.
- Basic archive, restore and duplicate.
- Basic export and manual backup.
- Essential templates and core documentation tools.
- Local search and filtering.
- Local storage usage indicator.
- No automatic cloud sync.
- No cloud backup.
- No multi-device synchronisation.
- No cloud-based retention or restore points.
- Persistent.

Important:
- Clearly disclose that records remain on the user's device.
- Warn that clearing browser data, losing a device or resetting a device can destroy locally stored records.
- Provide an easy export/backup experience.
- Do not secretly upload free-plan case content to a server.
- Do not send private case text to analytics or third-party services.
- Do not put users' existing records behind a paywall.
- Do not use a quota limit as an excuse to silently delete data.

### PLAN B — PLUS / CLOUD

Purpose: individual students and interns who need continuity and protection.

- All Free features.
- Account-linked encrypted cloud sync.
- Multi-device access.
- Cloud backup and recovery.
- Cross-device history and version snapshots.
- Configurable cloud storage allowance.
- Sync-status monitoring.
- Conflict detection and resolution.
- Cloud restore points.
- Backup retention policy.
- Secure account data export.

### PLAN C — PRO / ADVANCED

Purpose: power users, postgraduate students and professionals.

- Higher cloud storage allowance.
- Higher configurable history/version limits.
- More restore points and longer backup retention.
- Advanced filtering and archive organisation.
- Advanced export formats and bulk export.
- Device management and active-session overview.
- Detailed sync and backup health.
- Priority support entitlement, only if operationally available.

Do not activate features that are not actually implemented.

### FUTURE — INSTITUTION / TEAM

Keep the architecture extensible for a later phase:

- College or institution accounts.
- Organisation-level subscription and billing.
- Managed seats and invitations.
- Explicit user-controlled sharing.
- Role-based access.
- Institution-managed templates.
- Administrative usage and operational reports.

Private case content must never become automatically visible to an institution, faculty member or administrator.

Do not build unnecessary multi-tenancy in the MVP.

### Business strategy

Design the free tier to create trust and adoption. Monetise:

1. Automatic cloud protection.
2. Seamless multi-device continuity.
3. Longer history and more restore points.
4. Higher storage capacity.
5. Advanced productivity and export capabilities.
6. Future institution-level services.

Use transparent limits, no hidden charges, no deceptive upgrade prompts and no artificial loss of access to existing data.

---

# 4. INTELLIGENT DATA MODEL & STORAGE MANAGEMENT

Create a well-structured, versioned data model.

Separate entities appropriately, such as:

- User account and profile.
- User preferences.
- Case records and case sections.
- Case templates and template versions.
- Drafts and autosave metadata.
- Local operation queue.
- Sync state and device metadata.
- Version history and snapshots.
- Archive and deletion metadata.
- Backup metadata and restore points.
- Subscription and entitlement records.
- Storage usage and quota records.
- Audit/security events.

Avoid storing the same information redundantly across multiple tables or document copies.

Use:
- Stable UUIDs.
- Explicit ownership relationships.
- Creation and modification timestamps.
- Schema version numbers.
- Soft-delete metadata where appropriate.
- Referential integrity and proper foreign keys.
- Suitable indexes.
- Validated payloads.
- Atomic transactions for related data changes.

Keep storage accounting accurate. Define exactly what counts toward a user's cloud quota, how deleted data is treated, and when space is released.

Do not count temporary cache files as permanent user storage.

Implement configurable limits rather than scattering hard-coded plan limits throughout the codebase.

---

# 5. SMART HISTORY, VERSIONING & UNDO

Build a useful history system without creating unlimited duplicate copies.

Include:

- Recently edited cases.
- Last modified date.
- Creation date.
- Archive and restore history.
- Deleted-item recovery where supported.
- Meaningful version snapshots.
- Restore previous version.
- Undo and redo for appropriate editing operations.
- Duplicate a case as a separate record.
- Identify the origin and timestamp of a restored copy.

Use an efficient snapshot strategy:

- Autosave changes locally.
- Use debouncing and transactional writes.
- Avoid a full permanent snapshot for every keystroke.
- Create snapshots at meaningful intervals or milestones.
- Keep a configurable number of recent versions.
- Allow important versions to be protected where supported.
- Use content hashes or equivalent integrity checks.
- Use incremental/delta history only when its complexity and recovery benefits justify it.

Never claim that every historical state is recoverable unless the system actually retains it.

Make history understandable to non-technical users:

`Current version → Previous version → Older version`

Before restoring an older version, explain that the current version will be preserved or provide an explicit safe recovery route.

---

# 6. CLOUD SYNC — RELIABLE, CONTROLLED & CONFLICT-SAFE

Build cloud sync as a deliberate, observable process.

Recommended architecture:

`User action → Local transaction → Local save → Sync queue → Authenticated API → Ownership/RLS validation → Cloud database → Sync acknowledgement`

Requirements:

- Local save must not wait for cloud response.
- Sync should work after connectivity is restored.
- Maintain a durable local operation queue.
- Use retry with exponential backoff and jitter.
- Make operations idempotent.
- Prevent duplicate records during retries.
- Use per-record revision numbers or equivalent concurrency control.
- Track device and operation identifiers.
- Validate ownership on the server.
- Enforce database RLS on every user-owned record.
- Verify authorization for every API operation.
- Handle deleted, updated and stale records correctly.
- Avoid data loss when two devices edit the same case.

### Conflict handling

Never silently use last-write-wins for meaningful clinical documentation.

Detect conflicting edits and preserve both versions where appropriate.

Show the user a clear choice:

- Keep this device's version.
- Keep the cloud version.
- Review differences and merge manually.
- Save both as separate copies.

Never silently merge clinical facts or change a present, negative, unknown or missing fact state.

Keep original source data recoverable during conflict resolution.

A successful API request is not enough: mark data as synced only after the server has confirmed persistence and the response matches the expected record revision.

---

# 7. BACKUP, RESTORE & DISASTER RECOVERY

Design backups as a separate reliability feature, not merely as another copy of the live database.

### Local backup

Provide user-controlled export and backup:

- Structured JSON export with schema version.
- Human-readable PDF or print export where appropriate.
- Clear file naming and timestamps.
- Export validation.
- Integrity verification.
- Restore preview before import.
- Duplicate detection during restoration.
- Safe merge or replace options where supported.

Allow Free users to export and back up their own data without paying.

Clearly distinguish:
- Export: a copy the user downloads.
- Sync: ongoing replication between devices and cloud.
- Backup: a recoverable historical copy.
- Archive: organisation of records without necessarily deleting them.
- Delete: removal under a defined deletion policy.

### Cloud backup

For eligible paid plans, implement:

- Automated scheduled backups.
- Point-in-time recovery only if the selected database/provider configuration genuinely supports it.
- Backup encryption and restricted access.
- Retention policies by plan.
- Backup integrity checks.
- Restore procedures.
- Recovery audit trail.
- Backup failure alerts for operators without exposing case content.

Keep backups logically and operationally separate from ordinary live records wherever practical.

Never assume database replication alone equals backup.

### Recovery objectives

Define and document realistic:
- RPO: maximum acceptable data loss window.
- RTO: expected recovery time.
- Backup frequency.
- Retention duration.
- Restore scope.
- Tested recovery procedure.

Choose values according to the actual infrastructure and plan. Do not advertise an RPO, RTO or recovery guarantee that has not been tested.

Perform a test restoration in staging. A backup is not proven until a restore has succeeded and its integrity has been checked.

---

# 8. DEVICE, STORAGE & DATA HEALTH CENTRE

Create a simple, attractive **Storage & Data Centre** in the user settings.

Show:

- Local storage used.
- Local storage available or estimated, where supported.
- Cloud storage used and quota, for paid plans.
- Number of local records.
- Number of cloud-synced records.
- Pending sync count.
- Last successful sync.
- Last successful backup.
- Backup status.
- Active device list.
- Storage warnings.
- Export and restore controls.
- Data deletion and account deletion options.

Use simple visual indicators, such as:

`Local: 120 MB used`

`Cloud: 350 MB / 2 GB`

Only show numbers that the application can actually measure or retrieve. Label estimates clearly.

Provide actionable guidance:
- Review large records.
- Export a local backup.
- Resolve pending sync.
- Review archived items.
- Upgrade for additional cloud capacity, where relevant.

Never recommend deletion as the default solution to a storage warning.

---

# 9. SUBSCRIPTION, QUOTAS & BILLING INTEGRITY

Build a reliable entitlement system.

The server must decide the user's current plan and permissions. Never trust a client-side plan name or price.

Support:

- Free, Plus, Pro and future Institution plan definitions.
- Configurable storage limits.
- Configurable local record limits.
- Configurable history and backup retention limits.
- Plan status and renewal state.
- Grace periods only when explicitly defined.
- Payment webhook verification.
- Idempotent payment processing.
- Subscription cancellation.
- Upgrade and downgrade.
- Refund and failed-payment states.
- Accurate entitlement recalculation.

### Upgrade

When a Free user upgrades:
- Preserve all local data.
- Authenticate and verify ownership.
- Show what will be uploaded.
- Obtain clear consent.
- Upload safely in manageable batches.
- Verify the cloud copy.
- Preserve local data until cloud integrity is confirmed.
- Resume interrupted migrations safely.

### Downgrade or cancellation

When a paid user moves to Free:
- Do not abruptly erase cloud data.
- Explain which cloud features will stop.
- Provide an adequate export and transition period according to the published policy.
- Preserve access to the user's existing data according to the documented retention policy.
- Keep local records untouched.
- Never silently delete data to enforce a plan quota.

Treat payment state, cloud access and data deletion as separate systems.

---

# 10. PRIVACY, SECURITY & CLINICAL DATA SAFETY

CaseQuill handles sensitive clinical documentation. Design for privacy by default.

Mandatory requirements:

- TLS for network communication.
- Encryption at rest through properly configured providers.
- Strong authentication and secure session handling.
- Server-side authorization and Supabase RLS.
- Least-privilege access.
- Server-only secret keys.
- No secrets in browser bundles or `VITE_*` variables.
- No private case text in application logs.
- No clinical content in analytics, error trackers or notifications.
- No clinical content in push notification previews.
- No admin browsing of private case records.
- No staff impersonation of user accounts.
- No automatic AI processing of case records.
- No automatic sharing with colleges or faculty.
- Safe account deletion and documented retention workflows.

Do not claim end-to-end encryption unless it is actually implemented across all relevant clients, sync operations, backup systems and recovery flows. Document any encryption/key-management trade-offs.

Respect CaseQuill's current clinical safety boundaries:
- No real-patient mode in V1.
- No patient-identifying information as required data.
- No image, report or audio upload in V1.
- Do not transform missing fields into negative or normal findings.
- Preserve the nine existing fact states.
- Never silently rewrite user-entered clinical facts.

Keep AI disabled unless a separately approved future phase passes privacy, legal, security and provider review.

---

# 11. PERFORMANCE & INFRASTRUCTURE COST OPTIMISATION

Design for thousands of users without paying for unnecessary infrastructure.

Evaluate:
- IndexedDB query and indexing efficiency.
- Pagination and lazy loading.
- Batch sync.
- Delta updates where justified.
- Compression where safe and beneficial.
- Database index efficiency.
- Connection pooling.
- API request limits.
- Storage quotas.
- Background task frequency.
- Backup costs.
- Database growth and retention.
- Monitoring and alerting costs.

Avoid:
- Uploading a complete case after every keystroke.
- Unlimited unbounded history.
- Unnecessary duplicate cloud records.
- Frequent polling when a more efficient strategy exists.
- Expensive cloud infrastructure for users who only use local storage.
- Premature microservices or complex event infrastructure.
- Storing large unnecessary payloads in PostgreSQL.

Estimate the approximate storage and infrastructure cost per active paid user using explicit assumptions. Show how costs change at 100, 1,000, 10,000 and 100,000 users.

Do not invent actual provider pricing. Use current verified provider prices when available or label figures as estimates.

---

# 12. USER EXPERIENCE

Make storage and data management extremely easy for non-technical users.

Create clear interfaces for:

1. Storage & Data Centre.
2. Case History.
3. Version History.
4. Archived Records.
5. Recently Deleted, if supported.
6. Backup & Restore.
7. Cloud Sync.
8. Connected Devices.
9. Subscription & Storage Plan.
10. Export My Data.
11. Delete My Data.

Use the existing CaseQuill design system and responsive patterns.

Include:
- Clear icons and short labels.
- Friendly empty states.
- Progress indicators.
- Autosave feedback.
- Non-alarming error messages.
- Confirmation before destructive actions.
- Recovery instructions.
- Mobile-first layouts.
- Accessible keyboard and screen-reader interactions.

Never use confusing technical language when a simple phrase will work.

---

# 13. ADMIN & OPERATIONS CONTROL CENTRE

Implement a privacy-safe operations dashboard showing only necessary system information:

- Total registered users.
- Plan distribution.
- Cloud storage consumption.
- Database health.
- API health.
- Sync success/failure rates.
- Backup success/failure rates.
- Queue and retry health.
- Error categories.
- System usage trends.
- Subscription and entitlement health.
- Infrastructure cost indicators.

Administrators must not see private case content.

Use role-based permissions, MFA for privileged access, and auditable administrative actions.

Provide safe operational controls:
- Pause/resume cloud sync.
- Pause new cloud uploads.
- Enable maintenance mode.
- Adjust plan limits.
- Adjust backup retention.
- Manage feature flags.
- View system-level incident status.

Future-only features must be visibly marked as not enabled, not presented as working controls.

---

# 14. TESTING — NO COMPROMISE

Create automated tests covering:

**Local persistence**
- Create, edit, reload and reopen records.
- Offline autosave.
- Browser restart recovery.
- IndexedDB transaction failure.
- Quota exceeded behaviour.
- Schema upgrades.
- Data export and import.

**History and archive**
- Version snapshots.
- Restore previous version.
- Undo/redo.
- Duplicate and archive.
- Deleted-item recovery where supported.
- No accidental loss of newer versions.

**Sync**
- Offline-to-online recovery.
- Retry and idempotency.
- Multiple device updates.
- Duplicate request prevention.
- Concurrent edit conflict.
- Authentication expiry.
- Unauthorized access.
- Network interruptions.

**Backup and recovery**
- Backup generation.
- Integrity checks.
- Restore to staging.
- Partial failure.
- Duplicate detection.
- Recovery from an older schema version.

**Plans and quotas**
- Free local-only behaviour.
- Free user cannot initiate cloud sync.
- Paid cloud entitlements.
- Upgrade migration.
- Downgrade handling.
- Payment webhook duplication.
- Expired or cancelled subscription.
- Server-side quota enforcement.

**Security**
- RLS policies.
- Cross-user record access.
- API authorization.
- Secret leakage.
- Sensitive logging.
- Admin access boundaries.
- Export and deletion authorization.

**User experience**
- Mobile and desktop.
- Slow and unreliable networks.
- Storage warnings.
- Empty states.
- Screen-reader accessibility.
- Clear sync/backup status.

Run unit, integration, database, API, security, browser E2E and regression tests.

Every result must be labelled accurately:

- PASS — verified with evidence.
- FAIL — failed test.
- BLOCKED — external dependency unavailable.
- NOT TESTED — no valid test performed.

Do not mark a feature complete merely because code was generated.

---

# 15. IMPLEMENTATION RULES

Use the existing CaseQuill architecture:

- `apps/app`: React + Vite PWA.
- `apps/api`: Node.js/Express API.
- Supabase Auth and PostgreSQL.
- Dexie/IndexedDB for local-first persistence.
- Existing shared domain, schema and template packages.

Maintain the current repository structure unless a documented architectural reason requires a change.

Rules:
1. Do not rewrite the entire project.
2. Do not delete existing working functionality.
3. Do not fabricate integrations or successful test results.
4. Do not introduce unnecessary paid third-party services.
5. Do not commit secrets.
6. Do not expose Supabase secret/service-role credentials in the browser.
7. Do not run destructive production migrations without approval.
8. Do not deploy unverified data migrations to production.
9. Preserve existing user data and provide rollback paths.
10. Keep the MVP scope controlled.

Implement in controlled stages:

**Stage 1:** Repository audit and target architecture.

**Stage 2:** Local database reliability, versioning and history.

**Stage 3:** Free-tier local storage and data export.

**Stage 4:** Paid entitlement system and cloud storage boundaries.

**Stage 5:** Sync queue, conflict resolution and multi-device sync.

**Stage 6:** Backup, restore and disaster recovery.

**Stage 7:** Storage & Data Centre UI.

**Stage 8:** Admin monitoring, cost controls and operational alerts.

**Stage 9:** Security, performance, migration and full regression testing.

**Stage 10:** Documentation, staging verification and production-readiness report.

Do not implement all stages blindly in one uncontrolled code change. Complete, test and document each stage before moving to the next.

---

# 16. FINAL DELIVERABLES

Provide:

1. Existing versus proposed architecture diagram.
2. Free/Plus/Pro feature and storage comparison.
3. Complete data lifecycle diagram.
4. Local storage architecture.
5. Cloud sync and conflict-resolution architecture.
6. Backup and restore architecture.
7. Database schema and migration files.
8. API contracts and authorization rules.
9. Subscription entitlement and quota implementation.
10. Storage & Data Centre UI.
11. Admin monitoring capabilities.
12. Test cases, results and evidence.
13. Infrastructure cost model with stated assumptions.
14. Security and privacy risk register.
15. Backup/restore runbook.
16. Data migration and rollback runbook.
17. Updated technical documentation.
18. A final list of unresolved external dependencies and human approvals.

### FINAL ACCEPTANCE STANDARD

CaseQuill must provide:

- Reliable offline-first local saving.
- A genuinely usable Free local-only experience.
- Clear and honest upgrade benefits.
- Secure paid cloud sync.
- Safe multi-device conflict handling.
- Meaningful history and version recovery.
- Verified backup and restore.
- Data portability for every user.
- Server-enforced subscription limits.
- Predictable storage and infrastructure costs.
- No silent deletion or alteration of clinical documentation.
- No administrator access to private case content.
- Persistency & Consistency.

**The central principle: Users own their data. Local saving must be dependable. Cloud services must be secure and optional. Paid plans should monetise convenience, continuity and additional capacity—not hold a student's records hostage.**

Begin with the repository audit. Then implement the safest, simplest production-ready architecture that fits the actual codebase.