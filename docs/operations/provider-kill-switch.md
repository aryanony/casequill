# AI & External Provider Kill-Switch Procedure

## Current State: Gate 0 (Permanently Disabled in MVP)
- All AI feature flags (`ai.wording_polish.enabled`, `ai.organise_entered_facts.enabled`) are locked to `false` in `packages/config`.
- Zero `@google/genai` or external LLM SDK imports exist in `src/`, `apps/`, or `packages/` (enforced automatically by test `ARC-004`).
- The `/api/v1/me` contract explicitly reports `aiPolicy: { enabled: false, gate: 'GATE_0_DISABLED' }`.

## Post-MVP Emergency Kill-Switch Procedure (Gate 1+ Only)
If any optional AI wording feature is ever enabled after passing legal, zero-training provider terms, clinician evaluation, and security gates:
1. Set `CASEQUILL_AI_ENABLED=false` (server) and feature flags to `false` to immediately return `503 AI_DISABLED` on all AI endpoints.
2. Revoke the server-side provider API key in secret manager if data leakage or provider policy violation is suspected.
3. Verify manual capture, deterministic Case Sheet, ISBAR, Viva Cue Card, A4 print, and JSON export continue working uninterrupted (100% manual fallback guarantee).
