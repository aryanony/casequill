# AI Governance Policy (Gate 0 — Disabled in V1)

- **Current Status:** All AI features are **OFF** (`ai.wording_polish.enabled = false`, `ai.organise_entered_facts.enabled = false`). Zero AI SDK calls, API keys, or background requests exist in the application.
- **Manual-First Guarantee:** Capture, completeness review, deterministic Case Sheet, source-only ISBAR, Presentation timer, 30-second Viva Cue Card, and Print/Copy exports operate 100% locally without AI.
- **Permanent Prohibitions:**
  - Never send personal case text to free Gemini or any provider permitted to train on submitted content.
  - Never generate diagnosis, differentials, prognosis, prescription, dosage, treatment advice, triage, urgency, stability scores, or ECG/X-ray/scan/lab-photo interpretation.
  - Never write AI-generated facts into source `case_facts` or auto-approve AI drafts.
- **Release Gates Before Any Future Pilot:** Gate 1 contractual zero-retention/DPA review (max 2 commercial providers) → >=100 synthetic clinician-reviewed evaluation cases (100% source traceability, 0 unsupported clinical assertions accepted, 100% negative/missing preservation, >=99% valid Zod schema) → server-side <2-minute kill switch → granular opt-in consent.
