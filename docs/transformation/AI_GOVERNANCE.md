# CaseQuill — AI Governance & Safety Locks

| Mode | Status | Scope | Enforcement |
| :--- | :--- | :--- | :--- |
| **Mode A: Medical Learning Assistant** | Enabled | Textbook Q&A grounded strictly in authorized indexed books | Verified source excerpts + clickable page citations + honest refusal |
| **Mode B: Synthetic Case Analysis** | Enabled | De-identified educational practice cases | Explicit synthetic disclaimer; no real-patient diagnosis/dosing |
| **Mode C: Real-Patient CDS** | **PERMANENTLY LOCKED OFF** | Real patient diagnosis, triage, or medication dosing | Hard-locked in `libraryRag.ts`, Express API (`403 MODE_C_LOCKED`), UI lock badge, and DB `CHECK (mode_c_real_patient_cds = FALSE)` |

## Safety Rules
- Blank clinical facts never convert to normal.
- Automated OCR results are never marked verified without human review.
- No API key, frontend toggle, or admin UI override can unlock Mode C.
- All prompt-injection patterns in ingested document pages are neutralized before chunking/indexing.
