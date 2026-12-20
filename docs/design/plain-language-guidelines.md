# CaseQuill — Plain-Language Writing Guidelines

## 1. Writing Rule
Write for a busy MBBS student or intern reading on a phone between ward beds — and for non-engineer clinical or operations staff using the Admin Control Centre. Use short sentences, everyday verbs, and zero unnecessary engineering jargon.

## 2. Approved Everyday English Replacements (`PLAIN_LANGUAGE_GLOSSARY`)

| Avoid Technical Jargon | Use Everyday English | Where Applied |
| :--- | :--- | :--- |
| Synchronization | **Sync your notes** | Today, Cases, Account, Onboarding |
| Authentication | **Sign in** | Account, Auth states |
| Configuration | **Settings** | Account, Admin |
| Credentials | **Connection details** | Admin Setup & Registry |
| Persisted locally / IndexedDB | **Saved on this phone** | Today, Cases, Sidebar, Learn |
| Queued Ops | **Waiting to sync** | Today rail, Account |
| Validation error | **Please check this field** | Feedback & Forms |
| Conflict resolution | **Two versions need checking** | Sync & HTTP 409 |
| De-identification | **Remove patient details** | Privacy cards, Feedback, Help |
| Unauthorized (401/403) | **You cannot open this page** | System states, Admin notices |
| API unavailable (502/503) | **Service is temporarily unavailable** | System states |

## 3. Non-Engineer Admin Diagnostic Translation (`translateAdminErrorToPlainLanguage`)
When an error occurs in the Admin Control Centre, CaseQuill presents:
1. **Plain-English Headline** (e.g., `"Database connection needs attention"`, `"AI features are safely locked off"`, `"Your role cannot make this change"`).
2. **Reassuring Explanation** confirming what happened and that student drafts remain safe.
3. **Clear Next Step** telling the operator what to do.
4. **Expandable Technical Details (`<details>`)** preserving the raw error code (`SUPABASE_CONNECTION_FAILED`, `403 GATE_0_LOCKED`, etc.) for engineers without intimidating non-engineers.

## 4. Clinical Terms That Must Remain Exact
Never oversimplify core medical safety terms:
- Preserve all **9 explicit clinical fact states** (`Present`, `Pertinent Negative`, `Measured`, `Not Asked`, `Not Examined`, `Pending`, `Unable`, `Not Applicable`, `Uncertain`).
- Preserve mandatory legal/clinical notices verbatim: `SYNTHETIC — NOT A REAL PATIENT`, `Draft template — clinical review pending`, and `Draft v1.0 — Pending Qualified Indian Legal Review`.
