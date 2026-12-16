# Database Architecture (`0001_initial_core_schema.sql`)

## Scope Rule (PRD Section 9)
The initial migration defines **strictly 10 core tables**:
1. `profiles` — User role (`student | intern | postgraduate | doctor`) and locale (`en | hi`). No patient data; no DOB.
2. `departments` — Clinical department catalogue (`draft | active | retired`).
3. `templates` — Department templates (`long | short | quick`).
4. `template_versions` — Versioned JSONB template definitions. Published/retired versions are immutable via database trigger.
5. `cases` — User-owned cases with random non-identifying `case_ref`, optimistic `version`, and controlled soft-deletion (`deleted_at`). **Zero patient identity columns.**
6. `case_facts` — Current fact state (9-state CHECK constraint) and JSONB value per `(case_id, field_id)`.
7. `case_fact_revisions` — Append-only revision history per `(case_id, field_id, revision_number)`.
8. `case_outputs` — Composed outputs (`case_sheet | isbar | presentation | cue_card | plain_text`).
9. `consent_records` — Granular, versioned, revocable consent records (`analytics | ai | notifications | sharing`).
10. `audit_events` — Allowlisted non-sensitive metadata events only. Never stores case text, tokens, secrets, or identifiers.

## Excluded from Initial Migration
Payments, billing, referrals, KYC, CMS, support tickets, college/org hierarchies, and multi-provider key tables are intentionally omitted.

## Deployment Status
`supabase/migrations/0001_initial_core_schema.sql` has **not** been applied to any remote Supabase instance. Phase 1 uses local IndexedDB and synthetic fixtures only.
