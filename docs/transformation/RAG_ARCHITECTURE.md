# CaseQuill — Permission-Aware Hybrid RAG Architecture

## Retrieval & Grounding Pipeline
- **Chunking (`chunkBookPages`):** Section/chapter-aware chunking preserving `bookId`, `bookTitle`, `edition`, `pageNumber`, `chapter`, `section`, `specialty`, `accessLevel`, and `status`.
- **Hybrid Scoring (`retrieveBookChunks`):** Combines lexical keyword match (`0.68`) and L2-normalized 64-dim deterministic vector cosine similarity (`0.32`). Runs fully offline in-browser and deterministically on Express without paid LLM calls or external key leaks.
- **Permission Filtering:** Excludes unpublished/draft books and enforces `allowedAccessLevels` (`public_open` for anonymous users; `public_open` + `public_authenticated` for signed-in users).
- **Prompt-Injection Defense:** `detectPromptInjectionSignals` and `sanitizeUntrustedDocumentText` strip hostile instruction overrides inside ingested documents before indexing.
- **Conflict Detection:** Flags multi-edition or multi-book differences (e.g., 2024 vs 2026 Medicine notes) so learners verify cited pages directly.
- **Citation Verification & Honest Refusal (`buildGroundedRagAnswer`):** Every returned excerpt links directly to book title, edition, chapter, and clickable page number. Empty retrieval refuses cleanly without inventing citations.
- **Governance Modes:** Mode A (Study Q&A) and Mode B (Synthetic Case Analysis) are active. **Mode C (real-patient CDS) is permanently hard-locked OFF (`403 MODE_C_LOCKED`).**
