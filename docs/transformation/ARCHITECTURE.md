# CaseQuill — System Architecture

## Monorepo Surfaces
- **`apps/site`:** Public marketing, trust/legal drafts, visual sitemap, and 3-layer Knowledge Hub (`/?surface=docs`).
- **`apps/app`:** Offline-first React + Vite PWA clinical workspace with 3-tier navigation (Desktop sidebar, Tablet rail, Mobile 5-tab bottom bar), AI Clinical Mentor, and **Medical Knowledge Library** (`Library` tab).
- **`apps/admin`:** Restricted Admin Control Centre (`/?surface=admin`) with 6-role RBAC, MFA gates, and **Medical Library & OCR Review** module.
- **`apps/api`:** Express API mounted identically in both `api/_vercel-entry.ts` (serverless) and `server.ts` (local/Node) at `/api/v1/*`.

## Shared Packages
- `@casequill/config`: Route registry, department posting metadata, pricing config.
- `@casequill/schemas`: Zod v4 contracts (9 fact states, 6 save states, API error codes).
- `@casequill/domain`: Fact evaluator, De-ID scanner, **Medical Library / Selective PDF-OCR / Hybrid RAG engine (`libraryRag.ts`)**.
- `@casequill/templates`: 9 published department history schemas & synthetic fixtures.
- `@casequill/composer`: Deterministic Case Sheet, source-only ISBAR, Viva Cue Card, PDF/Word export.
- `@casequill/ui`: Shared accessible components and theme tokens.

## New Library, OCR & RAG Flow
`Authorized File/Text -> PDF Magic Header & Script Scan -> SHA-256 Dedupe -> Page Text Extraction -> Low-Text OCR Queue -> Resumable Batch OCR (never auto-verified) -> Admin Human Verification -> Independent Reviewer Approval (uploader != reviewer) -> Chapter/Section Chunking + 64-dim Vector + Keyword Index -> Permission-Aware Hybrid Retrieval -> Citation-Verified RAG Answer (Mode A/B; Mode C locked OFF)`.
