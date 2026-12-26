# CaseQuill — Selective PDF Text Extraction & OCR Pipeline

## Pipeline Design (`packages/domain/src/libraryRag.ts`)
1. **Header & Safety Validation (`validateAndInspectPdfBytes`):** Enforces `%PDF-` magic header, 25 MB cap, and rejects active script payloads (`/JavaScript`, `/JS`, `/Launch`).
2. **SHA-256 Duplicate Prevention:** Computes content hash on bytes/text before ingestion; matching uploads are rejected (`409 DUPLICATE_BOOK` on API).
3. **Selective Native Text Extraction:** Parses embedded `Tj`/`TJ` text streams and scores page quality (`0–1`).
4. **Selective OCR Flagging:** Pages below text/quality thresholds (`<40` chars / `<0.35` quality) are flagged `ocrRequired: true` and `needsAdminReview: true`.
5. **Resumable Batch OCR (`createIngestionJob` / `processNextIngestionBatch`):** Processes queued pages in resumable batches via an injectable `ocrRunner` callback. **Automated OCR is never marked human-verified.**
6. **Human Verification & Approval:** Admins inspect/edit/verify flagged pages inline in `AdminLibraryView`. Publication requires an independent reviewer (`uploadedBy !== reviewedBy`).

## Honest Implementation Limitation
Heavy WASM bundles (`pdfjs-dist` / `tesseract.js` Web Worker packs) were intentionally excluded from the default Vite/Vercel bundle to avoid deployment breakage. For full-fidelity scanned multi-column medical PDFs in production, plug a hosted OCR worker or `tesseract.js` worker into the `ocrRunner` parameter.
