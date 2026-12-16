# Responsible Security Disclosure Policy

CaseQuill welcomes responsible security research to protect medical learners and clinicians.

## Reporting Channel
- Contact channel to be finalized and published at `https://casequill.in/.well-known/security.txt` prior to public launch (`D-01` / `D-02`).

## Rules of Engagement
- **Synthetic Data Only:** Never submit, test with, or include real patient names, phone numbers, UHIDs, ABHA IDs, or clinical records in vulnerability reports.
- **No Destructive Testing:** Do not run denial-of-service floods, brute-force attacks against other users' accounts, or automated scanners against live production infrastructure without written authorization.
- **In-Scope Areas:** `apps/app`, `apps/api`, `apps/site`, `packages/*`, `public/sw.js`, and database RLS policies in `supabase/migrations/`.

## Response Targets (Post-Launch)
- Initial acknowledgement: within 3 business days.
- Triage & severity assessment: within 7 business days.
- Coordinated disclosure after patch verification.
