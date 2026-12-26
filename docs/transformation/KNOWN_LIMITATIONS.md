# CaseQuill — Known Limitations

1. **OCR Engine:** Pure-TS PDF extraction parses native text streams (`Tj`/`TJ`) and queues low-text pages for selective OCR, with an injectable `ocrRunner` hook. Heavy `pdfjs-dist` / `tesseract.js` WASM workers are intentionally not bundled yet; scanned image-only PDFs need a connected OCR worker or manual verification in Admin.
2. **Offline Embeddings:** Local RAG retrieval uses deterministic 64-dim hashing-trick embeddings paired with keyword scoring so it works offline with zero external API dependencies. For semantic paraphrase retrieval at scale, swap in a server-side embedding model synced to `book_embeddings VECTOR(64)`.
3. **Browser-Local Library Persistence:** Offline additions, notes, bookmarks, and Admin preview review actions persist in `localStorage` (`casequill.medical_library.v1`) until remote Supabase credentials are provisioned for `/api/v1/library/*`.
4. **PDF Blob Preview Lifetime:** Original uploaded PDF iframe previews live in session memory (`URL.createObjectURL`) and clear on page reload; extracted pages remain persisted.
5. **Mode C Locked:** Real-patient clinical decision support is intentionally disabled and cannot be turned on without regulatory, legal, security, and independent clinical validation.
