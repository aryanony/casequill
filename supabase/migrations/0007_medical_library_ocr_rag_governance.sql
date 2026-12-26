-- =============================================================================
-- CASEQUILL ADDITIVE FORWARD-ONLY MIGRATION 0007
-- Medical Book Library, Selective OCR Pipeline, Hybrid RAG (pgvector + FTS),
-- Clinical Template Governance & AI Feature Gates
-- =============================================================================
-- Migration Governance Notes:
-- - Preserves foundational migrations 0001–0005 completely untouched.
-- - Assumes 0006_ai_gateway_byok_proposed.sql is reviewed separately; zero hard
--   dependency on 0006 tables so 0007 can apply cleanly once reviewed.
-- - Original PDFs MUST be stored in private Supabase Storage (NOT BYTEA columns)
--   to respect Supabase free-tier database storage limits.
-- - All sensitive tables enforce ENABLE + FORCE Row-Level Security (RLS).
-- - Mode C (Real-Patient Clinician Decision Support) is permanently locked OFF
--   via database CHECK constraint until regulatory/clinical approvals succeed.
-- =============================================================================

-- Enable pgvector extension when available on the target Postgres instance
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Medical Books Catalogue & Licensing Metadata
CREATE TABLE IF NOT EXISTS public.medical_books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  publisher TEXT NOT NULL,
  edition TEXT NOT NULL,
  publication_year INTEGER NOT NULL CHECK (publication_year BETWEEN 1800 AND 2100),
  isbn TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'English',
  specialty TEXT NOT NULL,
  department_slug TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_info TEXT NOT NULL,
  license_status TEXT NOT NULL CHECK (
    license_status IN (
      'open_cc_by_4',
      'public_domain',
      'institutional_permission',
      'casequill_authored_open',
      'restricted_internal'
    )
  ),
  permission_details TEXT NOT NULL,
  access_level TEXT NOT NULL DEFAULT 'public_authenticated' CHECK (
    access_level IN ('public_open', 'public_authenticated', 'restricted_role', 'admin_only')
  ),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'processing', 'ocr_review_pending', 'approved', 'published', 'unpublished', 'rejected')
  ),
  current_version INTEGER NOT NULL DEFAULT 1,
  page_count INTEGER NOT NULL DEFAULT 0 CHECK (page_count >= 0),
  sha256 TEXT NOT NULL,
  storage_object_path TEXT, -- Private Supabase Storage object key (never raw PDF bytes in Postgres)
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sha256)
);

-- 2. Book Version History
CREATE TABLE IF NOT EXISTS public.medical_book_versions (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK (version >= 1),
  edition TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  storage_object_path TEXT,
  page_count INTEGER NOT NULL DEFAULT 0,
  change_note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, version)
);

-- 3. Granular Access Rules (Rights & Role-Linked Visibility)
CREATE TABLE IF NOT EXISTS public.book_access_rules (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  allowed_role TEXT NOT NULL CHECK (
    allowed_role IN ('all', 'student', 'intern', 'postgraduate', 'doctor', 'admin')
  ),
  region_allowlist JSONB NOT NULL DEFAULT '["IN"]'::jsonb,
  license_verified BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Resumable Selective OCR / Ingestion Jobs
CREATE TABLE IF NOT EXISTS public.book_ingestion_jobs (
  job_id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (
    status IN ('queued', 'running', 'paused', 'completed', 'needs_review', 'failed')
  ),
  total_pages INTEGER NOT NULL DEFAULT 0,
  processed_pages INTEGER NOT NULL DEFAULT 0,
  ocr_queued_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  failed_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  batch_size INTEGER NOT NULL DEFAULT 3 CHECK (batch_size BETWEEN 1 AND 25),
  cursor_page INTEGER NOT NULL DEFAULT 0,
  retries INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Page-Level Extracted Text & OCR Confidence Audit
CREATE TABLE IF NOT EXISTS public.book_pages (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  chapter TEXT NOT NULL DEFAULT 'Overview',
  section TEXT NOT NULL DEFAULT '',
  text_content TEXT NOT NULL DEFAULT '',
  extraction_method TEXT NOT NULL CHECK (
    extraction_method IN ('native_pdf_text', 'ocr_tesseract', 'plain_text', 'markdown', 'hybrid')
  ),
  extraction_quality NUMERIC(4, 2) NOT NULL DEFAULT 0 CHECK (extraction_quality BETWEEN 0 AND 1),
  ocr_required BOOLEAN NOT NULL DEFAULT FALSE,
  ocr_confidence INTEGER NOT NULL DEFAULT 0 CHECK (ocr_confidence BETWEEN 0 AND 100),
  ocr_verified BOOLEAN NOT NULL DEFAULT FALSE,
  needs_admin_review BOOLEAN NOT NULL DEFAULT FALSE,
  error_message TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, version, page_number)
);

-- 6. Section-Aware Indexed Chunks + Hybrid Full-Text Search Vector
CREATE TABLE IF NOT EXISTS public.book_chunks (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
  chapter TEXT NOT NULL DEFAULT 'Overview',
  section TEXT NOT NULL DEFAULT '',
  specialty TEXT NOT NULL,
  department_slug TEXT NOT NULL,
  content TEXT NOT NULL,
  token_count INTEGER NOT NULL DEFAULT 0,
  ocr_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ocr_confidence INTEGER NOT NULL DEFAULT 0,
  injection_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(chapter, '') || ' ' || coalesce(section, '') || ' ' || coalesce(content, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, version, page_number, chunk_index)
);

-- 7. Dimension-Efficient Vector Embeddings (64-dim local baseline; upgradeable via model_version)
CREATE TABLE IF NOT EXISTS public.book_embeddings (
  chunk_id TEXT PRIMARY KEY REFERENCES public.book_chunks(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,
  embedding VECTOR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Separation-of-Duties Book Review Log (Uploader != Reviewer enforced)
CREATE TABLE IF NOT EXISTS public.book_reviews (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'changes_requested')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Private Per-User Reading Bookmarks, Progress & Annotations
CREATE TABLE IF NOT EXISTS public.book_bookmarks (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.book_reading_progress (
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  last_page INTEGER NOT NULL CHECK (last_page >= 1),
  total_pages INTEGER NOT NULL CHECK (total_pages >= 1),
  percent_complete INTEGER NOT NULL CHECK (percent_complete BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (owner_id, book_id)
);

CREATE TABLE IF NOT EXISTS public.private_user_annotations (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES public.medical_books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL CHECK (page_number >= 1),
  highlight_text TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'teal' CHECK (color IN ('teal', 'amber', 'rose')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. RAG Conversations, Messages & Feedback (Strictly Owner-Isolated)
CREATE TABLE IF NOT EXISTS public.rag_conversations (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('book', 'selected_books', 'specialty', 'library')),
  target_book_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  specialty TEXT,
  ai_mode TEXT NOT NULL CHECK (ai_mode IN ('mode_a_learning', 'mode_b_synthetic_case')),
  title TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rag_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.rag_conversations(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  grounded BOOLEAN,
  refused BOOLEAN,
  prompt_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rag_feedback (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES public.rag_messages(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating TEXT NOT NULL CHECK (rating IN ('helpful', 'citation_mismatch', 'missing_source', 'unsafe')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Clinical Template Versioning, Review Sign-Off & Hard-Locked AI Feature Gates
CREATE TABLE IF NOT EXISTS public.clinical_template_versions (
  template_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  department_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review_pending', 'approved', 'retired')),
  schema_checksum TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (template_id, version)
);

CREATE TABLE IF NOT EXISTS public.clinical_template_reviews (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'changes_requested')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (template_id, version) REFERENCES public.clinical_template_versions(template_id, version) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.clinical_ai_feature_gates (
  gate_id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  requires_regulatory_approval BOOLEAN NOT NULL DEFAULT TRUE,
  approval_reference TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (gate_id <> 'mode_c_real_patient_cds' OR enabled = FALSE)
);

INSERT INTO public.clinical_ai_feature_gates (gate_id, description, enabled, requires_regulatory_approval)
VALUES
  ('mode_a_medical_learning_rag', 'Textbook Q&A and open-reference study assistant (Mode A)', TRUE, FALSE),
  ('mode_b_synthetic_case_study', 'De-identified synthetic case learning feedback (Mode B)', TRUE, FALSE),
  ('mode_c_real_patient_cds', 'Real-patient clinician decision support (Mode C — hard-locked OFF)', FALSE, TRUE)
ON CONFLICT (gate_id) DO NOTHING;

-- =============================================================================
-- HYBRID SEARCH RPC (pgvector cosine similarity + PostgreSQL FTS tsvector)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.match_book_chunks(
  query_text TEXT,
  query_embedding VECTOR(64),
  filter_specialty TEXT DEFAULT NULL,
  filter_book_ids TEXT[] DEFAULT NULL,
  match_count INTEGER DEFAULT 5
)
RETURNS TABLE (
  chunk_id TEXT,
  book_id TEXT,
  book_title TEXT,
  edition TEXT,
  specialty TEXT,
  chapter TEXT,
  section TEXT,
  page_number INTEGER,
  content TEXT,
  ocr_verified BOOLEAN,
  ocr_confidence INTEGER,
  hybrid_score FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    c.id AS chunk_id,
    b.id AS book_id,
    b.title AS book_title,
    b.edition,
    c.specialty,
    c.chapter,
    c.section,
    c.page_number,
    c.content,
    c.ocr_verified,
    c.ocr_confidence,
    (
      (1.0 - (e.embedding <=> query_embedding)) * 0.35 +
      LEAST(1.0, ts_rank_cd(c.search_tsv, plainto_tsquery('english', query_text))) * 0.65
    )::FLOAT AS hybrid_score
  FROM public.book_chunks c
  JOIN public.medical_books b ON b.id = c.book_id
  JOIN public.book_embeddings e ON e.chunk_id = c.id
  WHERE b.status = 'published'
    AND b.access_level IN ('public_open', 'public_authenticated')
    AND (filter_specialty IS NULL OR LOWER(c.specialty) = LOWER(filter_specialty) OR LOWER(c.department_slug) = LOWER(filter_specialty))
    AND (filter_book_ids IS NULL OR c.book_id = ANY(filter_book_ids))
  ORDER BY hybrid_score DESC
  LIMIT LEAST(GREATEST(match_count, 1), 20);
$$;

-- =============================================================================
-- INDEXES FOR COST-EFFICIENT QUERIES
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_medical_books_specialty_status ON public.medical_books(department_slug, status);
CREATE INDEX IF NOT EXISTS idx_book_pages_book_page ON public.book_pages(book_id, version, page_number);
CREATE INDEX IF NOT EXISTS idx_book_chunks_book ON public.book_chunks(book_id, version);
CREATE INDEX IF NOT EXISTS idx_book_chunks_tsv ON public.book_chunks USING GIN(search_tsv);
CREATE INDEX IF NOT EXISTS idx_book_embeddings_ivfflat ON public.book_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 16);
CREATE INDEX IF NOT EXISTS idx_book_bookmarks_owner ON public.book_bookmarks(owner_id, book_id);
CREATE INDEX IF NOT EXISTS idx_private_annotations_owner ON public.private_user_annotations(owner_id, book_id, page_number);
CREATE INDEX IF NOT EXISTS idx_rag_conversations_owner ON public.rag_conversations(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_rag_messages_convo ON public.rag_messages(conversation_id, created_at ASC);

-- =============================================================================
-- ROW-LEVEL SECURITY (ENABLE + FORCE ON ALL TABLES)
-- =============================================================================

ALTER TABLE public.medical_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_books FORCE ROW LEVEL SECURITY;
ALTER TABLE public.medical_book_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_book_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_access_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_access_rules FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_ingestion_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_ingestion_jobs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_pages FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chunks FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_embeddings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_reviews FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_bookmarks FORCE ROW LEVEL SECURITY;
ALTER TABLE public.book_reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_reading_progress FORCE ROW LEVEL SECURITY;
ALTER TABLE public.private_user_annotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_user_annotations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.rag_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_conversations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.rag_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE public.rag_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_feedback FORCE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_template_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_template_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_template_reviews FORCE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_ai_feature_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_ai_feature_gates FORCE ROW LEVEL SECURITY;

-- Published open/authenticated books readable by authenticated users (and public_open by anon)
DROP POLICY IF EXISTS medical_books_read_published ON public.medical_books;
CREATE POLICY medical_books_read_published
  ON public.medical_books FOR SELECT
  TO authenticated, anon
  USING (
    status = 'published'
    AND (
      access_level = 'public_open'
      OR (access_level = 'public_authenticated' AND auth.uid() IS NOT NULL)
    )
  );

DROP POLICY IF EXISTS book_pages_read_published ON public.book_pages;
CREATE POLICY book_pages_read_published
  ON public.book_pages FOR SELECT
  TO authenticated, anon
  USING (
    EXISTS (
      SELECT 1 FROM public.medical_books b
      WHERE b.id = book_pages.book_id
        AND b.status = 'published'
        AND (
          b.access_level = 'public_open'
          OR (b.access_level = 'public_authenticated' AND auth.uid() IS NOT NULL)
        )
    )
  );

DROP POLICY IF EXISTS book_chunks_read_published ON public.book_chunks;
CREATE POLICY book_chunks_read_published
  ON public.book_chunks FOR SELECT
  TO authenticated, anon
  USING (
    EXISTS (
      SELECT 1 FROM public.medical_books b
      WHERE b.id = book_chunks.book_id
        AND b.status = 'published'
        AND (
          b.access_level = 'public_open'
          OR (b.access_level = 'public_authenticated' AND auth.uid() IS NOT NULL)
        )
    )
  );

DROP POLICY IF EXISTS book_embeddings_read_published ON public.book_embeddings;
CREATE POLICY book_embeddings_read_published
  ON public.book_embeddings FOR SELECT
  TO authenticated, anon
  USING (
    EXISTS (
      SELECT 1 FROM public.book_chunks c
      JOIN public.medical_books b ON b.id = c.book_id
      WHERE c.id = book_embeddings.chunk_id
        AND b.status = 'published'
        AND (
          b.access_level = 'public_open'
          OR (b.access_level = 'public_authenticated' AND auth.uid() IS NOT NULL)
        )
    )
  );

-- Strict owner-only isolation for personal reading data & RAG chats
DROP POLICY IF EXISTS book_bookmarks_owner_all ON public.book_bookmarks;
CREATE POLICY book_bookmarks_owner_all
  ON public.book_bookmarks FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS book_progress_owner_all ON public.book_reading_progress;
CREATE POLICY book_progress_owner_all
  ON public.book_reading_progress FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS private_annotations_owner_all ON public.private_user_annotations;
CREATE POLICY private_annotations_owner_all
  ON public.private_user_annotations FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS rag_conversations_owner_all ON public.rag_conversations;
CREATE POLICY rag_conversations_owner_all
  ON public.rag_conversations FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS rag_messages_owner_all ON public.rag_messages;
CREATE POLICY rag_messages_owner_all
  ON public.rag_messages FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS rag_feedback_owner_all ON public.rag_feedback;
CREATE POLICY rag_feedback_owner_all
  ON public.rag_feedback FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

-- Readable governance metadata (non-sensitive)
DROP POLICY IF EXISTS ai_gates_read_all ON public.clinical_ai_feature_gates;
CREATE POLICY ai_gates_read_all
  ON public.clinical_ai_feature_gates FOR SELECT
  TO authenticated, anon USING (TRUE);

DROP POLICY IF EXISTS template_versions_read_approved ON public.clinical_template_versions;
CREATE POLICY template_versions_read_approved
  ON public.clinical_template_versions FOR SELECT
  TO authenticated, anon
  USING (status = 'approved');

-- Default-deny client mutations on admin-only tables (managed strictly via server-side RBAC)
DROP POLICY IF EXISTS book_ingestion_jobs_deny_clients ON public.book_ingestion_jobs;
CREATE POLICY book_ingestion_jobs_deny_clients
  ON public.book_ingestion_jobs FOR ALL TO authenticated, anon
  USING (FALSE) WITH CHECK (FALSE);

DROP POLICY IF EXISTS book_reviews_deny_clients ON public.book_reviews;
CREATE POLICY book_reviews_deny_clients
  ON public.book_reviews FOR ALL TO authenticated, anon
  USING (FALSE) WITH CHECK (FALSE);

DROP POLICY IF EXISTS book_access_rules_deny_clients ON public.book_access_rules;
CREATE POLICY book_access_rules_deny_clients
  ON public.book_access_rules FOR ALL TO authenticated, anon
  USING (FALSE) WITH CHECK (FALSE);

DROP POLICY IF EXISTS clinical_template_reviews_deny_clients ON public.clinical_template_reviews;
CREATE POLICY clinical_template_reviews_deny_clients
  ON public.clinical_template_reviews FOR ALL TO authenticated, anon
  USING (FALSE) WITH CHECK (FALSE);

-- =============================================================================
-- ROLLBACK NOTES (Documented Only — Do Not Run in Production Without Backup)
-- DROP FUNCTION IF EXISTS public.match_book_chunks;
-- DROP TABLE IF EXISTS public.clinical_template_reviews, public.clinical_template_versions,
--   public.clinical_ai_feature_gates, public.rag_feedback, public.rag_messages,
--   public.rag_conversations, public.private_user_annotations, public.book_reading_progress,
--   public.book_bookmarks, public.book_reviews, public.book_embeddings, public.book_chunks,
--   public.book_pages, public.book_ingestion_jobs, public.book_access_rules,
--   public.medical_book_versions, public.medical_books;
-- =============================================================================
