# CaseQuill — Database Schema & Migrations

## Migration History (Forward-Only)
- `0001_initial_core_schema.sql` — Untouched core cases/facts/auth schema.
- `0002_admin_operations_feedback.sql` — Admin governance, RBAC, audit, feedback.
- `0003`–`0005` — Analytics, notifications, billing/growth tables (untouched).
- `0006` — Marked **PROPOSED ONLY** (not modified).
- **`0007_medical_library_ocr_rag_governance.sql` (NEW):** Additive forward-only migration enabling `pgvector`, creating 17 tables, indexes, hybrid RPC `match_book_chunks`, and `ENABLE + FORCE ROW LEVEL SECURITY`:
  - Catalogue & provenance: `medical_books`, `medical_book_versions`, `book_access_rules`, `book_reviews`
  - Ingestion & OCR: `book_ingestion_jobs`, `book_pages`
  - RAG indexing: `book_chunks` (generated `tsvector` GIN), `book_embeddings` (`VECTOR(64)`)
  - Private user study data: `book_bookmarks`, `book_reading_progress`, `private_user_annotations`, `rag_conversations`, `rag_messages`, `rag_feedback`
  - Governance & hard lock: `clinical_template_versions`, `clinical_template_reviews`, `clinical_ai_feature_gates` (`CHECK` locks `mode_c_real_patient_cds = FALSE`)

## Execution Status
- SQL file validated statically and stored under `/supabase/migrations/0007_medical_library_ocr_rag_governance.sql`.
- Remote Supabase execution and `pgTAP` RLS tests remain **BLOCKED** pending external Supabase credentials.
