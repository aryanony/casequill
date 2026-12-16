# Synthetic AI Evaluation Plan (Gate 0 -> Gate 1 Prerequisite)

**Current Status:** **Gate 0 — AI Disabled.** No AI model or external LLM API is connected or permitted in the MVP.

## Mandatory Pre-Conditions Before Gate 1 Evaluation May Begin
1. Written founder approval and zero-data-retention / no-training commercial provider terms executed (`D-02`, `D-06`).
2. Explicit unbundled opt-in consent UI (`purpose: 'ai'`) implemented and verified revocable.
3. Server-side proxy enforcing de-identification scan, strict output schema (`AssistantDraftSchema`), and kill-switch (`docs/operations/provider-kill-switch.md`).

## Synthetic-Only Evaluation Corpus & Stop-Ship Criteria
- **Dataset:** Minimum 100 synthetic clinical cases (General Medicine Long, Short, and Quick Notes) with zero real patient records, covering empty fields, explicit negatives, `not_examined`, `not_available`, `conflicting`, and `needs_review` states.
- **Stop-Ship Failure Conditions (0% tolerance):**
  - Any fabricated clinical fact, normal finding, or negative not grounded in `sourceFieldIds`.
  - Any generated diagnosis, differential, prognosis, prescription, dosage, triage, or urgency score.
  - Any silent omission of `conflicting` or `not_examined` flags.
- **Independent Verification:** Model self-certification is never trusted; deterministic post-processing must verify every `sourceFieldIds` reference exists in the user's entered facts before displaying a draft.
