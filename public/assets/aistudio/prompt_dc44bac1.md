# CASEQUILL — FINAL END-TO-END SYSTEM INTEGRATION, AUTHENTICATION, DATABASE, BACKEND, FRONTEND & MULTI-AI ENGINEERING
## Complete System Synchronisation · Reliable Authentication · Secure Data Architecture · Multi-Provider AI · BYOK · Comprehensive QA · Production Launch Readiness

### ROLE

Act as a Principal Software Architect, Staff Full-Stack Engineer, Backend Architect, Database Engineer, Supabase Specialist, Authentication & Security Engineer, AI Infrastructure Engineer, DevOps/SRE Engineer, QA Automation Engineer and Production Readiness Auditor.

Your responsibility is to audit, integrate, repair, optimise and validate the entire existing CaseQuill platform.

The objective is to make every implemented part of the platform communicate correctly and work as one properly integrated software product.

This is not a UI-only task, a backend-only task or a simple deployment exercise.

You must verify the complete lifecycle:

**Frontend → Authentication → API → Backend → Database → Storage → Synchronisation → Response → Frontend UI**

And, where authorised:

**User Request → AI Gateway → Selected AI Provider → Secure API Communication → Response Validation → Safe Result → User Interface**

Every connection, interaction, permission, state transition and data operation must be tested.

Do not merely make the application appear functional. Verify that the underlying operations actually work.

---

# 1. COMPLETE REPOSITORY AND SYSTEM AUDIT

Before modifying anything, inspect the complete existing repository and understand the actual implementation.

Inspect:

- Monorepo structure.
- `apps/site`.
- `apps/app`.
- `apps/api`.
- Shared packages.
- Frontend architecture.
- Backend architecture.
- Database schemas.
- Supabase configuration.
- Authentication implementation.
- API routes and contracts.
- Database migrations.
- RLS policies.
- Storage implementation.
- IndexedDB/Dexie implementation.
- Offline and cloud synchronisation.
- Environment variables.
- Vercel deployment configuration.
- Service worker.
- Error handling.
- Logging.
- AI-related code.
- Admin dashboard.
- User settings.
- Existing tests.
- Existing documentation.

Create a complete dependency and integration map.

Identify:

1. Which modules are implemented.
2. Which modules are only UI placeholders.
3. Which API connections are incomplete.
4. Which database operations are not connected.
5. Which authentication flows are broken or incomplete.
6. Which environment variables are missing or incorrectly configured.
7. Which features have incorrect permissions.
8. Which features fail under real network conditions.
9. Which frontend states do not match backend/database states.
10. Which AI features are incomplete or unsafe.

Create an issue register with:

- Issue ID.
- Module.
- Severity.
- Root cause.
- User impact.
- Required fix.
- Dependencies.
- Verification method.

Do not make assumptions about successful implementation based on existing buttons, pages or configuration files.

---

# 2. ESTABLISH A SINGLE SOURCE OF TRUTH

Ensure that the frontend, API, backend, database and shared packages use consistent data contracts.

Implement a clearly defined system architecture.

Requirements:

- Shared TypeScript types.
- Shared Zod validation schemas.
- Consistent request and response structures.
- Consistent error formats.
- Consistent identifiers.
- Consistent timestamps and time-zone handling.
- Consistent ownership and access rules.
- Consistent pagination conventions.
- Consistent null and missing-value semantics.
- Versioned API contracts where appropriate.

Do not allow frontend and backend to independently define contradictory versions of the same business rules.

### Contract validation

For every API endpoint verify:

- Request structure.
- Authentication requirements.
- Permission requirements.
- Input validation.
- Database operation.
- Response structure.
- Error response.
- Rate-limit behaviour.
- Ownership verification.

Ensure that invalid or unexpected input is handled safely.

Use appropriate schema validation on both client and server boundaries.

---

# 3. FRONTEND–BACKEND–DATABASE CONNECTIVITY

Make the complete application properly connected.

Audit every frontend feature and determine whether it is:

- Fully connected.
- Partially connected.
- Local-only.
- Backend-connected.
- Database-connected.
- Placeholder.
- Broken.
- Not implemented.

Create a feature integration matrix.

For each implemented feature, verify:

1. User action occurs.
2. Frontend sends the correct request.
3. Authentication is attached when required.
4. API validates the request.
5. Backend applies correct business logic.
6. Database operation succeeds.
7. Correct response is returned.
8. Frontend updates correctly.
9. Refreshing the page preserves the expected state.
10. Errors are handled correctly.

Test all CRUD operations where applicable:

- Create.
- Read.
- Update.
- Delete.
- Archive.
- Restore.
- Duplicate.
- Search.
- Filter.
- Sort.
- Pagination.

Do not allow fake success messages or local UI changes that are not backed by successful operations.

Ensure that the frontend never assumes a database write succeeded before receiving confirmation.

---

# 4. AUTHENTICATION — COMPLETE AND RELIABLE

Authentication is a critical system.

Make signup, login, logout, session restoration, email verification, password recovery and account management work reliably.

Use the existing Supabase Auth architecture unless the audit establishes a documented reason to change it.

## A. SIGNUP

Verify:

- Email signup.
- Password validation.
- Password confirmation where used.
- Duplicate email handling.
- Email verification.
- Verification links.
- Expired verification links.
- Invalid verification links.
- Resending verification email.
- User profile creation.
- Default account configuration.
- Default Free-plan entitlement.
- Correct initial onboarding.

After successful signup, the account should be correctly established in the authentication system and associated database tables.

Avoid duplicate profile creation.

Use idempotent profile provisioning.

## B. LOGIN

Verify:

- Valid email/password.
- Invalid credentials.
- Unverified email handling.
- Disabled or suspended accounts.
- Expired sessions.
- Incorrect password.
- Network interruption.
- Rate limiting.
- Account recovery.

Provide accurate, understandable feedback.

Do not reveal whether a particular email address belongs to an existing account through inappropriate error messages.

## C. PASSWORD MANAGEMENT

Implement and verify:

- Forgot password.
- Password reset email.
- Secure reset link.
- Expired reset link handling.
- Password update.
- Session invalidation where appropriate.
- Password-strength feedback.
- Secure session lifecycle.

Never store plain-text passwords.

## D. SESSION MANAGEMENT

Verify:

- Session persistence.
- Session restoration after refresh.
- Token refresh.
- Expired access tokens.
- Invalid refresh tokens.
- Logout.
- Logout from current device.
- Logout from all sessions, if supported.
- Account switching.
- Shared-device behaviour.

Ensure that one user's session cannot expose another user's private data.

## E. OPTIONAL SOCIAL LOGIN

If Google OAuth is implemented or approved:

- Configure OAuth correctly.
- Validate callback URLs.
- Validate redirect URLs.
- Handle cancelled login.
- Handle provider errors.
- Handle account linking safely.
- Handle existing accounts.
- Verify session establishment.

Do not show a social login option as working unless its real provider configuration has been tested.

## F. AUTHENTICATION USER EXPERIENCE

Every authentication screen must clearly explain:

- What the user should enter.
- What happens next.
- Whether email verification is required.
- How to recover an account.
- Why login failed.
- What action the user should take.

Use concise, non-technical language.

Provide useful loading states, success messages and recovery actions.

Avoid vague errors such as "Something went wrong" when a safe, more specific explanation is available.

---

# 5. USER PROFILE, ROLES & PERMISSIONS

Verify that user identity and application permissions are consistently enforced.

Implement and validate appropriate roles, such as:

- Student.
- Intern.
- Doctor.
- Faculty/Clinical Reviewer.
- Administrator.
- Super Administrator, if required.

Use role-based permissions only for genuinely implemented functionality.

Ensure:

- Users can access only their own private cases.
- Users cannot modify another user's records.
- Users cannot assign themselves privileged roles.
- Administrative operations require appropriate authorisation.
- Role changes are recorded.
- Sensitive actions have audit records.
- Admin access is protected with MFA where supported.
- No administrator can casually browse private clinical case content.

Never rely on frontend route protection alone.

Enforce permissions in the API and database.

---

# 6. DATABASE INTEGRATION & DATA INTEGRITY

Audit the complete Supabase/PostgreSQL implementation.

Verify:

- Tables.
- Relationships.
- Foreign keys.
- Constraints.
- Indexes.
- Unique constraints.
- Defaults.
- Triggers.
- Functions.
- Migrations.
- RLS policies.
- Transaction behaviour.
- Data ownership.
- Deletion behaviour.
- Archival behaviour.

### Database rules

- Every user-owned table must have appropriate ownership controls.
- RLS must be enabled and tested where applicable.
- Do not expose privileged database credentials.
- Never put service-role or secret keys into browser code.
- Do not bypass RLS for ordinary user operations.
- Do not trust user-supplied ownership IDs.
- Validate ownership on the server.
- Avoid unsafe dynamic SQL.
- Use transactions for operations that must succeed or fail together.

### Migration safety

Before applying migrations:

1. Inspect the existing schema.
2. Compare it with repository migrations.
3. Identify schema drift.
4. Check existing data compatibility.
5. Review destructive operations.
6. Verify backups and recovery options.
7. Test on staging.
8. Apply production migrations only after explicit approval.

Do not drop tables, reset databases or overwrite existing production data.

---

# 7. LOCAL STORAGE, CLOUD STORAGE & SYNCHRONISATION

Verify the complete local-first and cloud-sync architecture.

### Local storage

- IndexedDB/Dexie persistence.
- Reliable autosave.
- Database versioning.
- Schema migrations.
- Storage quota errors.
- Interrupted write handling.
- Draft recovery.
- Safe account switching.
- Local data integrity.

### Cloud storage

- Correct user ownership.
- Authenticated requests.
- RLS enforcement.
- Reliable record creation and updates.
- Correct deletion and archive semantics.
- Appropriate backup and recovery procedures.

### Synchronisation

Test:

- First-time sync.
- Offline edits.
- Reconnection.
- Pending uploads.
- Pending downloads.
- Duplicate requests.
- Retry behaviour.
- Failed sync.
- Token expiry during sync.
- Multi-device changes.
- Concurrent edits.
- Conflict detection.
- Conflict recovery.

Preserve the existing conflict-safe behaviour.

Never silently overwrite a newer record.

Do not mark data as synced before the server confirms the operation.

Show accurate user-facing states:

- Saved on this device.
- Syncing.
- Synced.
- Sync paused.
- Sync needs attention.
- Conflict saved as a copy.

Do not put private clinical content into logs, analytics or notifications.

---

# 8. COMPLETE API AND BACKEND VALIDATION

Inspect every existing backend endpoint.

Verify:

- Route registration.
- HTTP methods.
- Authentication middleware.
- Authorisation.
- Request parsing.
- Schema validation.
- Error handling.
- Database integration.
- Rate limiting.
- Timeouts.
- CORS.
- Security headers.
- Request size limits.
- Response status codes.

Create a centralised, consistent error-handling system.

Use appropriate HTTP status codes.

Avoid returning internal stack traces, database credentials, secret values or sensitive implementation details to users.

### Health checks

Validate:

- `/healthz`
- `/readyz`
- `/api/v1/status`

Ensure health checks distinguish:

- Process is running.
- Application is ready.
- Required dependencies are available.
- Database connectivity is available.

Do not report full readiness if a required dependency is unavailable.

---

# 9. AI INFRASTRUCTURE — MULTI-PROVIDER ARCHITECTURE

Build a provider-independent AI integration architecture.

The objective is to support multiple AI providers through one consistent application interface.

Do not hardcode the entire application to a single provider.

Create a central AI Provider Gateway.

### Proposed architecture

`CaseQuill Frontend`
↓
`Authenticated Backend API`
↓
`AI Gateway`
↓
`Provider Adapter`
↓
`Selected AI API`
↓
`Response Normalisation & Validation`
↓
`Safe Application Output`

### Provider support

Design adapters for providers such as:

- Google Gemini.
- OpenAI.
- Anthropic Claude.
- Other approved AI providers.
- Compatible third-party APIs.

Support provider-specific adapters where APIs differ.

Support OpenAI-compatible APIs where technically appropriate.

Do not assume that all AI APIs have identical endpoints, authentication, model names, response structures or capabilities.

Each adapter must correctly handle:

- Authentication.
- Provider endpoint.
- Model selection.
- Request formatting.
- Response parsing.
- Streaming, if supported.
- Token usage.
- Rate limits.
- Timeouts.
- Provider errors.
- Retry rules.
- Model availability.
- Cost and usage reporting.

Use an adapter interface so new providers can be added without rewriting the entire application.

### Standardised interface

Every adapter should expose a consistent internal interface for:

- Provider identification.
- Available models.
- Model capabilities.
- Connection testing.
- Text generation.
- Streaming support.
- Usage information.
- Error normalisation.
- Health status.

Do not show unsupported provider capabilities as available.

---

# 10. ADMIN — AI PROVIDER MANAGEMENT CENTRE

Create a professional AI management section inside the admin panel.

Suggested location:

`Admin → AI Management → Providers`

### Provider management

Administrators should be able to:

- Add an AI provider.
- Select provider type.
- Configure provider endpoint where supported.
- Add server-side API credentials.
- Select default model.
- View available models where provider APIs support discovery.
- Set approved model allowlists.
- Configure timeouts.
- Configure request limits.
- Enable or disable a provider.
- Set provider priority.
- Configure fallback providers.
- View connection status.
- View last successful connection test.
- View safe usage statistics.
- View provider health.

### API connection testing

Provide a real **Test Connection** function.

It must:

1. Validate required configuration.
2. Check the provider endpoint.
3. Authenticate using the configured credential.
4. Make a minimal safe test request.
5. Confirm that a valid response is received.
6. Measure response time.
7. Detect common configuration errors.
8. Display the actual result.

Possible statuses:

- Connected.
- Connection failed.
- Invalid API key.
- Unsupported model.
- Insufficient permissions.
- Rate limited.
- Provider unavailable.
- Configuration incomplete.
- Test not completed.

Never display a fake successful connection.

Never reveal complete API credentials in the interface.

### Provider fallback

Allow administrators to configure an approved fallback provider.

Fallback must:
- Use explicitly configured providers.
- Respect data permissions.
- Respect user entitlements.
- Preserve the user's selected feature behaviour.
- Avoid sending data to an unapproved provider.
- Explain when a fallback was used.

Do not silently route sensitive data to another provider.

### Admin usage controls

Provide:
- Global AI enable/disable.
- Per-provider enable/disable.
- Per-feature enable/disable.
- Approved model selection.
- Usage limits.
- Rate limits.
- Budget thresholds.
- Provider health.
- Error statistics.
- Safe audit logs.

Do not store prompts containing sensitive clinical data in administrative logs.

---

# 11. BYOK — BRING YOUR OWN AI API KEY

Build a simple and secure BYOK system for eligible users.

The user should be able to connect their own supported AI provider without technical confusion.

Suggested location:

`Settings → AI Settings → Connect Your AI`

### User experience

Provide a guided connection process.

**Step 1 — Choose provider**

- Google Gemini.
- OpenAI.
- Anthropic.
- Other supported providers.

**Step 2 — Explain how to obtain an API key**

For Google Gemini:

- Explain that users can visit Google AI Studio.
- Guide them to the API key section.
- Explain how to create or select an API key.
- Explain provider account, quota and billing considerations.
- Tell users not to share their key publicly.
- Direct users to the official provider documentation.

Use the official documentation links in the live application, and periodically verify them.

**Step 3 — Enter API key**

Provide:
- Secure password-style input.
- Show/hide option.
- Paste support.
- Clear validation.
- Clear privacy explanation.
- No unnecessary technical jargon.

**Step 4 — Select model**

Show only models that are actually supported and available to that provider account.

**Step 5 — Test connection**

Provide a real test request.

Display:
- Connection successful.
- Invalid key.
- Model unavailable.
- Quota exceeded.
- Rate limited.
- Provider error.
- Network failure.

Explain how the user can resolve each common problem.

**Step 6 — Save connection**

Confirm successful secure storage.

Display the provider name, selected model and connection status without exposing the secret.

### BYOK security

- Never store raw keys in localStorage.
- Never expose keys in frontend bundles.
- Never place user API keys in URLs.
- Never print keys in logs.
- Never return keys from API responses.
- Encrypt credentials at rest using a properly managed encryption key.
- Isolate each user's credentials.
- Restrict access to the relevant authenticated user and approved backend functions.
- Use safe secret redaction.
- Support revocation and deletion.
- Never allow one user to access another user's credentials.
- Ensure backup and recovery procedures do not expose credentials.

If the architecture cannot protect a key securely, do not claim secure BYOK is available.

Do not ask users to paste API keys into a general-purpose chat or ordinary clinical form.

### BYOK management

Allow users to:

- Add provider.
- Test provider.
- Select model.
- Update key.
- Reconnect.
- Disconnect.
- Delete saved key.
- View safe connection status.
- View their own usage information where available.

Explain that provider charges, quotas and API availability may be controlled by the external provider.

Never imply that CaseQuill includes unlimited third-party AI usage.

---

# 12. AI FEATURE INTEGRATION & RESPONSE QUALITY

Every advertised AI feature must be genuinely implemented.

For each feature, define:

- Purpose.
- Allowed inputs.
- Prohibited inputs.
- Provider requirements.
- Model requirements.
- Output schema.
- Validation rules.
- Error states.
- User confirmation.
- Usage limits.
- Privacy behaviour.

Build structured output validation where appropriate.

Handle:

- Empty responses.
- Malformed JSON.
- Incomplete streaming responses.
- Provider timeouts.
- Rate limits.
- Invalid model responses.
- Content filtering.
- Network failures.
- Provider outages.

Never assume AI output is correct merely because the provider returned HTTP 200.

Validate structured responses before displaying or storing them.

Keep AI-generated material separate from original user-entered documentation.

Do not automatically insert AI output into a clinical case.

Require explicit user review and acceptance for any permitted future use.

---

# 13. AI LEARNING, ADAPTATION & SELF-IMPROVEMENT

Implement an honest and controlled improvement system.

Do not describe ordinary prompt changes, saved preferences or usage analytics as autonomous model training.

Separate the following capabilities:

### A. User preference adaptation

Where permitted, remember non-sensitive preferences such as:

- Preferred output style.
- Preferred language.
- Conciseness.
- Formatting.
- Selected provider.
- Selected model.
- User-approved interface preferences.

Keep these preferences editable and deletable.

### B. Product improvement through feedback

Allow users to submit optional feedback about AI outputs.

Use feedback to identify:
- Common failures.
- Unhelpful formatting.
- Incorrect response structures.
- Provider reliability issues.
- Usability problems.

Use only permitted, appropriately minimised information.

Do not collect private clinical case text by default.

### C. Prompt and workflow improvement

Maintain version-controlled:
- System prompts.
- Task prompts.
- Provider instructions.
- Output schemas.
- Evaluation datasets.
- Quality tests.

Changes must be reviewed and tested before release.

### D. Controlled model evaluation

Use synthetic and approved evaluation datasets.

Measure:
- Output validity.
- Consistency.
- Instruction following.
- Latency.
- Reliability.
- Provider differences.
- Regression rates.

Do not automatically deploy changed prompts or models solely because user feedback volume increased.

### E. Actual model training

Any fine-tuning or training must be a separate, explicitly approved project with:

- Lawful data basis.
- Consent where required.
- Appropriate de-identification.
- Data governance.
- Security review.
- Evaluation.
- Human approval.
- Rollback capability.

**Strict rule: CaseQuill must never autonomously train itself on private clinical records or silently transmit users' clinical cases to AI providers.**

---

# 14. CRITICAL CASEQUILL AI SAFETY GATE

The current CaseQuill V1 clinical documentation scope must remain AI-disabled unless the required approvals have been completed.

Keep the AI architecture modular and testable, but do not enable real clinical-data processing simply because an API connection works.

For any future enabled AI feature:

- Obtain explicit user consent.
- Define the permitted intended purpose.
- Review the selected provider's data-processing and retention terms.
- Confirm non-training and appropriate retention protections.
- Verify provider and model eligibility.
- Use server-side credentials.
- Establish strict data minimisation.
- Prevent patient identifiers from being transmitted.
- Apply a global emergency kill switch.
- Log only safe metadata.
- Keep outputs separate from original case records.
- Require user review.

Do not implement autonomous diagnosis, differential diagnosis, prognosis, prescription, dosage, treatment recommendation, triage or risk scoring.

Do not assume that de-identification automatically makes all information safe to transmit.

If these requirements are not satisfied, display a clear message explaining that the feature is unavailable.

AI infrastructure can be prepared without activating unsafe clinical workflows.

---

# 15. ENVIRONMENT CONFIGURATION & SECRET MANAGEMENT

Audit every environment variable.

Create clear environment separation:

- Local development.
- Automated testing.
- Staging.
- Production.

Ensure:

- Correct variable names.
- Correct environment scope.
- No missing required variables.
- No unnecessary variables.
- No secrets in source control.
- No secrets in frontend bundles.
- No secrets in build logs.
- No production credentials in test environments.

Browser-exposed Supabase configuration must contain only the intended public project URL and publishable key.

Supabase secret/service-role keys, database credentials, AI provider keys and encryption keys must remain server-side.

Use appropriate Vercel environment configuration.

Do not assume that a variable is available in a deployed service merely because it exists in another service's configuration.

Verify each deployed application and backend independently.

Never print actual secret values during auditing.

Use redacted configuration reports.

---

# 16. FRONTEND ERROR HANDLING & USER COMMUNICATION

The platform must communicate clearly when something happens.

Create consistent feedback for:

- Authentication errors.
- Network failures.
- Database errors.
- Permission errors.
- Validation errors.
- Storage errors.
- Synchronisation errors.
- AI provider errors.
- File-generation errors.
- Unexpected server errors.

Every important error should explain:

1. What happened.
2. Whether user data was saved.
3. Whether the operation succeeded.
4. What the user can do next.
5. Whether retrying is safe.

Use:
- Inline field errors.
- Toast notifications.
- Persistent warnings where necessary.
- Retry buttons when appropriate.
- Helpful empty states.
- Loading indicators.
- Success confirmations.

Avoid confusing technical error messages.

Do not show false success notifications.

Do not lose unsaved content when an error occurs.

---

# 17. SECURITY, PRIVACY & ABUSE PROTECTION

Conduct a full security audit.

Test:

- Broken access control.
- IDOR.
- Privilege escalation.
- Session handling.
- CSRF where applicable.
- XSS.
- SQL injection.
- Unsafe redirects.
- CORS misconfiguration.
- Rate-limit bypass.
- API abuse.
- Request-size abuse.
- Credential exposure.
- Secret leakage.
- Insecure storage.
- Cross-account data access.
- Insecure admin endpoints.

Implement appropriate:
- Rate limits.
- Request validation.
- Security headers.
- Secure cookies where applicable.
- Session controls.
- Secret management.
- Audit logs.
- Permission checks.
- Data isolation.

Ensure logs do not include clinical content, API keys, tokens or sensitive personal information.

Do not claim regulatory compliance without appropriate legal review.

---

# 18. COMPREHENSIVE AUTOMATED TESTING

Build an integrated testing strategy.

### A. Unit testing

Test:
- Business logic.
- Validation.
- Schemas.
- Authentication helpers.
- Permission checks.
- Database utilities.
- AI adapters.
- Response normalisation.
- Error handling.
- Usage limits.

### B. Integration testing

Test:
- Frontend to API.
- API to Supabase.
- Auth to protected endpoints.
- User profile creation.
- Database ownership.
- CRUD operations.
- Cloud sync.
- AI provider gateway.
- BYOK connection and revocation.
- Admin provider management.

### C. End-to-end testing

Use Playwright or an appropriate browser automation tool.

Test complete journeys:

1. New user signup.
2. Email verification.
3. Login.
4. Logout.
5. Password recovery.
6. Session restoration.
7. Create a case.
8. Save a case.
9. Reload and resume.
10. Offline editing.
11. Cloud synchronisation.
12. Conflict handling.
13. Report generation.
14. Export.
15. Account settings.
16. Subscription/entitlement enforcement, where implemented.
17. Admin access.
18. AI settings.
19. Provider connection test.
20. BYOK lifecycle.

### D. Database testing

Use real isolated test environments.

Verify:
- RLS policies.
- Cross-account isolation.
- Migrations.
- Constraints.
- Triggers.
- Transactions.
- Ownership.
- Concurrent updates.
- Backup/recovery procedures where available.

Do not substitute mocked database tests for required live staging verification.

### E. AI integration testing

Use:
- Mock provider tests for deterministic automated coverage.
- Real provider sandbox tests for actual connectivity.
- Safe test prompts.
- Invalid credential tests.
- Unsupported model tests.
- Rate-limit tests.
- Timeout tests.
- Malformed response tests.
- Provider outage tests.
- Fallback tests.

Do not use real patient or private clinical information in integration tests.

---

# 19. PRODUCTION DEPLOYMENT & INFRASTRUCTURE VERIFICATION

Audit the actual deployment configuration.

Verify:

- Vercel project structure.
- Correct application root directories.
- Workspace installation.
- Build commands.
- Output directories.
- Node runtime.
- API routing.
- Rewrites.
- Environment variables.
- Domain configuration.
- HTTPS.
- CORS.
- Supabase URLs.
- Authentication redirects.
- OAuth callbacks.
- Health endpoints.

Check the currently supported Vercel deployment model before changing service configuration.

Do not blindly apply an outdated or incompatible `vercel.json` structure.

Test the complete staging deployment before production.

Verify production configuration separately.

Never run destructive production operations as part of automated deployment.

---

# 20. PERFORMANCE & RELIABILITY

Ensure that integration improvements do not make CaseQuill slower.

Preserve:

- Fast frontend startup.
- Responsive form entry.
- Instant local persistence.
- Efficient database queries.
- Optimised API responses.
- Reliable offline behaviour.
- Controlled background sync.
- Lazy-loaded AI functionality.
- Proper timeout handling.

Do not load AI SDKs or optional providers into the initial application bundle unnecessarily.

Use lazy-loaded modules and backend adapters.

Implement appropriate retries and exponential backoff with jitter.

Never retry sensitive or non-idempotent operations blindly.

Use idempotency controls where required.

---

# 21. ADMINISTRATIVE SYSTEM-WIDE CONTROL CENTRE

Verify that the admin panel genuinely controls implemented platform functionality.

Include appropriately permissioned management of:

- Users and account status.
- Roles and permissions.
- Departments and templates.
- Feature flags.
- Pricing and entitlements.
- System status.
- Approved AI providers.
- AI models.
- AI usage limits.
- Provider health.
- Safe application analytics.
- Support and operational settings.
- Maintenance mode.
- System notifications.

Every control must connect to its actual backend operation.

Do not create decorative or fake admin controls.

Sensitive administrative changes must require appropriate permissions and produce audit events.

Administrators must not gain access to private clinical case contents simply because they have an administrative role.

---

# 22. FINAL SYSTEM-WIDE VERIFICATION MATRIX

Create a master matrix containing every major feature and its integration status.

Suggested columns:

| Module | Frontend | API | Database | Security | E2E test |
|---|---|---|---|---|---|
| Signup | | | | | |
| Login | | | | | |
| Password reset | | | | | |
| User profile | | | | | |
| Case creation | | | | | |
| Case editing | | | | | |
| Local storage | | | | | |
| Cloud sync | | | | | |
| Export | | | | | |
| Admin | | | | | |
| AI provider management | | | | | |
| BYOK | | | | | |

Use only evidence-backed statuses:

- PASS.
- FAIL.
- BLOCKED.
- NOT TESTED.
- NOT APPLICABLE.

For every FAIL or BLOCKED item, document the reason and next required action.

---

# 23. IMPLEMENTATION RULES

1. Audit first.
2. Understand the current architecture.
3. Preserve working features.
4. Fix root causes rather than hiding symptoms.
5. Maintain database integrity.
6. Never expose credentials.
7. Never bypass authentication.
8. Never bypass RLS.
9. Never fake API or AI connectivity.
10. Never claim a feature works without testing.
11. Never silently overwrite user data.
12. Never run destructive migrations without approval.
13. Never activate unsafe AI processing.
14. Never introduce unnecessary dependencies.
15. Never weaken security to make integration easier.
16. Use staging before production.
17. Document every important architectural change.
18. Add regression tests for every fixed critical defect.
19. Keep implementation maintainable.
20. Require evidence before declaring completion.

If an external credential, provider account, domain, OAuth configuration or human approval is unavailable, implement and test everything possible without it, clearly identify the blocker and provide the exact next step.

Do not invent successful results.

---

# 24. IMPLEMENTATION PHASES

Execute in controlled phases:

**Phase 1:** Complete architecture and integration audit.

**Phase 2:** Shared schemas, contracts and data consistency.

**Phase 3:** Frontend/API/database connectivity repairs.

**Phase 4:** Authentication, account lifecycle and permissions.

**Phase 5:** Database, RLS, migrations and storage reliability.

**Phase 6:** Local/cloud synchronisation and recovery.

**Phase 7:** API and backend security and error handling.

**Phase 8:** AI provider gateway and adapter architecture.

**Phase 9:** Admin AI provider configuration and connection testing.

**Phase 10:** Secure BYOK experience and provider testing.

**Phase 11:** AI feature validation and controlled improvement architecture.

**Phase 12:** System-wide automated integration and E2E testing.

**Phase 13:** Staging deployment and live verification.

**Phase 14:** Production readiness, documentation and release approval.

Complete and validate each phase before proceeding.

Do not make uncontrolled simultaneous changes across all modules.

---

# 25. FINAL DELIVERABLES

Produce:

1. Complete architecture audit.
2. Frontend/backend/database integration map.
3. Master feature integration matrix.
4. Fixed and validated authentication.
5. Verified database schema and migrations.
6. RLS and security test results.
7. Verified API contracts.
8. Working local/cloud data lifecycle.
9. Verified synchronisation and conflict recovery.
10. AI provider gateway architecture.
11. Supported provider adapter list.
12. Admin AI management interface.
13. Real provider connection testing.
14. Secure BYOK implementation.
15. Provider and model selection system.
16. AI usage and error management.
17. Controlled AI improvement architecture.
18. Updated environment configuration guide.
19. Automated unit/integration/E2E tests.
20. Staging deployment evidence.
21. Production deployment checklist.
22. Security audit report.
23. Known limitations and unresolved blockers.
24. Final launch-readiness assessment.

# FINAL ACCEPTANCE STANDARD

CaseQuill may be declared production-ready only when:

- Frontend and backend contracts match.
- All advertised core features connect to real implementations.
- Authentication works end to end.
- Database operations work and enforce ownership.
- RLS policies are verified.
- Local storage and cloud sync work correctly.
- API errors are handled safely.
- Admin permissions are enforced.
- All advertised AI integrations work or are clearly marked unavailable.
- BYOK keys are securely handled.
- Provider tests make real, verifiable requests.
- AI safety restrictions are enforced.
- No critical or high-severity unresolved defects remain in the approved release scope.
- Staging deployment has been tested.
- Production configuration has been reviewed.
- All release-blocking items have evidence-backed PASS status.

A successful build is not proof of a working product.

A successful login screen is not proof of working authentication.

A successful API response is not proof of correct database permissions.

A connected AI API is not proof of correct AI output.

Test the complete real-world user journey.

## FINAL MISSION

Make CaseQuill operate as one properly engineered, fully integrated, reliable and secure software platform.

Every screen, button, API, database operation, authentication flow, background process, AI connection and administrative control must do what it promises.

The platform must be understandable to ordinary users, maintainable by developers, manageable by administrators and dependable in real usage.

**Do not optimise for the appearance of completion. Optimise for verified functionality, correctness, security, reliability and long-term maintainability.**

Begin with the complete repository audit. Repair the highest-impact integration defects first, implement missing connections, run real staging verification, and provide an honest evidence-based production launch decision.