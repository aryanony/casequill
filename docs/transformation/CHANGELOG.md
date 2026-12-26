# CaseQuill — Changelog

## 2026-12-26 — Medical Library, Selective OCR, Hybrid RAG & Parity Fixes
### Added
- Pure-TS **Medical Library, Selective PDF/OCR Pipeline & Grounded Hybrid RAG Engine** (`packages/domain/src/libraryRag.ts`) with 10 open CC-BY-4.0 study references covering all 9 published clinical departments.
- Forward-only Supabase migration **`0007_medical_library_ocr_rag_governance.sql`** (17 tables, `pgvector`, `tsvector` GIN, `match_book_chunks` RPC, `ENABLE + FORCE RLS`, hard `CHECK` locking Mode C OFF).
- Express API routers (`/api/v1/library/*`, `/api/v1/rag/*`, `/api/v1/admin/library/*`) with strict Zod validation, owner-only isolation, separation of duties (`uploader != reviewer`), SHA-256 duplicate prevention, and cascade delete.
- User **Medical Knowledge Library**, distraction-free reader, private highlights/notes, bookmarks, and **Ask Library** RAG chat panel (`apps/app/src/features/Library/MedicalLibraryView.tsx`), wired into the primary `Library` tab.
- Admin **Medical Library & OCR Review** module (`apps/admin/src/AdminLibraryView.tsx`), wired into `AdminApp`.
- Unit & security test suites (`tests/unit/library-ocr-rag.test.ts`, `tests/security/library-rag-api.test.ts`).
- 14 transformation documentation deliverables under `docs/transformation/`.

### Fixed
- Mounted `createCaseQuillApiApp` at `/api/v1` in `server.ts` (restoring `/api/v1` URL prefix) to achieve local/Vercel API parity.
- Updated `tests/integration/stage20-growth-lifecycle.test.ts` to use active `plus` yearly checkouts and registered buyer tokens after removal of the `pro` plan tier.
- Fixed `job.processedPages` numeric display usage in `AdminLibraryView.tsx` and `libraryStore` return typing in `apps/api/src/router.ts`.
- Defaulted Library specialty filter to `all` so users see the entire open catalogue immediately on open.
