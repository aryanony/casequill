# CaseQuill — Medical Book Library

## User-Facing Features
- **Catalogue:** Search by title, specialty, author, or tag; filter across all specialties (`All specialties` default so all 10 seeded open titles appear immediately).
- **Seeded Open Library:** 10 CaseQuill-authored CC-BY-4.0 educational study references covering all 9 published clinical departments + an earlier 2024 Medicine revision summary. Zero pirated textbooks are bundled.
- **Authorized Upload:** Supports PDF (validated, max 25 MB), TXT, and MD files or pasted Markdown text with mandatory copyright/licence provenance fields and SHA-256 duplicate prevention.
- **Distraction-Free Reader:** Table of Contents, in-book search, page navigation, reading progress bar, bookmarks, A-/A+ text scaling, line spacing, Light/Paper/Dark themes, Focus mode, private highlights & notes, and session PDF Blob preview when a PDF file is loaded.

## Persistence & Privacy
- Offline-first browser persistence via `localStorage` key `casequill.medical_library.v1` (zero impact on Dexie v2 case drafts).
- Server routes `/api/v1/library/*` enforce owner-only isolation on bookmarks, progress, and annotations (401 without valid Bearer token; unpublished books never returned).
