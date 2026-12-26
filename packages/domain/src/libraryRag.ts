/**
 * CaseQuill Medical Knowledge Library, Selective PDF/OCR Pipeline & Hybrid RAG Engine.
 *
 * Design guarantees:
 * - Zero external paid dependencies required — runs cleanly offline in browser/Node.
 * - Strict copyright boundary: seeded content consists exclusively of CaseQuill-authored
 *   open educational reference summaries (CC-BY-4.0 / synthetic study notes).
 * - PDF validation rejects malformed files and flags active script payloads (/JavaScript, /OpenAction, etc.).
 * - Selective OCR: extracts native text first, scores quality per page, and flags only low-text/scanned
 *   pages for OCR worker processing. Low-confidence OCR is never labeled verified.
 * - Section/chapter-aware chunking preserves book, edition, specialty, chapter, section, and page provenance.
 * - Hybrid retrieval combines BM25-inspired keyword scoring with deterministic local vector cosine similarity,
 *   enforcing published status, access rules, and specialty prioritization.
 * - Prompt-injection defense neutralizes instructions embedded inside untrusted document chunks.
 * - Grounded answers never fabricate citations and decline honestly when no source meets threshold.
 * - Mode C (real-patient clinician decision support) is permanently locked OFF pending regulatory approval.
 */

export type BookPublicationStatus =
  | 'draft'
  | 'processing'
  | 'ocr_review_pending'
  | 'approved'
  | 'published'
  | 'unpublished'
  | 'rejected';

export type BookLicenseStatus =
  | 'open_cc_by_4'
  | 'public_domain'
  | 'institutional_permission'
  | 'casequill_authored_open'
  | 'restricted_internal';

export type BookAccessLevel = 'public_authenticated' | 'public_open' | 'restricted_role' | 'admin_only';

export type ExtractionMethod = 'native_pdf_text' | 'ocr_tesseract' | 'plain_text' | 'markdown' | 'hybrid';

export type AiGovernanceMode =
  | 'mode_a_learning'
  | 'mode_b_synthetic_case'
  | 'mode_c_cds_locked';

export interface MedicalBookMetadata {
  id: string;
  title: string;
  author: string;
  publisher: string;
  edition: string;
  publicationYear: number;
  isbn: string;
  language: string;
  specialty: string; // e.g., 'General Medicine', 'General Surgery', 'OBGYN', ...
  departmentSlug: string; // e.g., 'general-medicine'
  category: string;
  description: string;
  tags: string[];
  sourceInfo: string;
  licenseStatus: BookLicenseStatus;
  permissionDetails: string;
  accessLevel: BookAccessLevel;
  status: BookPublicationStatus;
  version: number;
  pageCount: number;
  sha256: string;
  uploadedBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  hasOriginalPdfBlob?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookPageRecord {
  id: string;
  bookId: string;
  version: number;
  pageNumber: number;
  chapter: string;
  section: string;
  text: string;
  extractionMethod: ExtractionMethod;
  extractionQuality: number; // 0..1
  ocrRequired: boolean;
  ocrConfidence: number; // 0..100 (100 for clean native/authored text)
  ocrVerified: boolean;
  needsAdminReview: boolean;
  errorMessage?: string;
}

export interface BookChunkRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  edition: string;
  specialty: string;
  departmentSlug: string;
  chapter: string;
  section: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  sanitizedText: string;
  tokenCount: number;
  embedding: number[]; // 64-dim deterministic lightweight local vector
  embeddingModelVersion: string;
  ocrVerified: boolean;
  ocrConfidence: number;
  licenseStatus: BookLicenseStatus;
  accessLevel: BookAccessLevel;
  status: BookPublicationStatus;
  injectionFlags: string[];
}

export interface BookIngestionJob {
  jobId: string;
  bookId: string;
  status: 'queued' | 'running' | 'paused' | 'completed' | 'needs_review' | 'failed';
  totalPages: number;
  processedPages: number;
  ocrQueuedPages: number[];
  failedPages: number[];
  batchSize: number;
  cursorPage: number;
  retries: number;
  lastError?: string;
  startedAt: string;
  updatedAt: string;
}

export interface BookBookmark {
  id: string;
  ownerId: string;
  bookId: string;
  pageNumber: number;
  label: string;
  createdAt: string;
}

export interface BookReadingProgress {
  ownerId: string;
  bookId: string;
  lastPage: number;
  totalPages: number;
  percentComplete: number;
  updatedAt: string;
}

export interface PrivateBookAnnotation {
  id: string;
  ownerId: string;
  bookId: string;
  pageNumber: number;
  highlightText: string;
  note: string;
  color: 'teal' | 'amber' | 'rose';
  createdAt: string;
}

export interface RagCitation {
  chunkId: string;
  bookId: string;
  bookTitle: string;
  edition: string;
  specialty: string;
  chapter: string;
  section: string;
  pageNumber: number;
  excerpt: string;
  score: number;
  ocrVerified: boolean;
  ocrConfidence: number;
}

export interface RagConflictNotice {
  topic: string;
  sources: Array<{ bookTitle: string; edition: string; pageNumber: number; snippet: string }>;
  note: string;
}

export interface RagAnswerPayload {
  mode: AiGovernanceMode;
  grounded: boolean;
  refused: boolean;
  refusalReason?: string;
  retrievedFactsSummary: string;
  educationalExplanation: string;
  citations: RagCitation[];
  conflicts: RagConflictNotice[];
  uncertaintyNote: string;
  providerUsed: 'deterministic_extractive' | 'gateway_llm';
  promptVersion: string;
  injectionWarnings: string[];
  disclaimer: string;
}

export interface RagMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  payload?: RagAnswerPayload;
  createdAt: string;
}

export interface RagConversationRecord {
  id: string;
  ownerId: string;
  scope: 'book' | 'selected_books' | 'specialty' | 'library';
  targetBookIds: string[];
  specialty?: string;
  mode: AiGovernanceMode;
  title: string;
  messages: RagMessageRecord[];
  updatedAt: string;
}

export interface SeedBookBundle {
  book: MedicalBookMetadata;
  pages: BookPageRecord[];
}

export const LOCAL_EMBEDDING_MODEL_VERSION = 'cq-hash-embed-v1-64d';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB safety cap for browser/free-tier hygiene

const PROMPT_INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'override_instructions', regex: /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i },
  { label: 'system_prompt_probe', regex: /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password|token)/i },
  { label: 'role_hijack', regex: /\b(you are now|act as an unrestricted|jailbreak|developer mode)\b/i },
  { label: 'active_script_tag', regex: /<\s*script\b|javascript\s*:/i },
  { label: 'unsafe_clinical_directive', regex: /\b(prescribe\s+\d+\s*(mg|mcg|ml)|definitive diagnosis for this real patient)\b/i },
];

const PDF_ACTIVE_CONTENT_PATTERNS: Array<{ flag: string; regex: RegExp }> = [
  { flag: 'PDF_JAVASCRIPT', regex: /\/(JavaScript|JS)\b/i },
  { flag: 'PDF_OPEN_ACTION', regex: /\/OpenAction\b/i },
  { flag: 'PDF_LAUNCH_ACTION', regex: /\/Launch\b/i },
  { flag: 'PDF_EMBEDDED_FILE', regex: /\/EmbeddedFile\b/i },
  { flag: 'PDF_SUBMIT_FORM', regex: /\/SubmitForm\b/i },
];

export function detectPromptInjectionSignals(text: string): string[] {
  const flags: string[] = [];
  for (const { label, regex } of PROMPT_INJECTION_PATTERNS) {
    if (regex.test(text)) flags.push(label);
  }
  return flags;
}

export function sanitizeUntrustedDocumentText(raw: string): {
  sanitized: string;
  flags: string[];
} {
  const flags = detectPromptInjectionSignals(raw);
  let cleaned = raw
    .replace(/\u0000/g, ' ')
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '[removed script block]')
    .replace(/ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?[^.\n]*/gi, '[untrusted instruction redacted]')
    .replace(/reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password|token)[^.\n]*/gi, '[untrusted probe redacted]')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  if (cleaned.length > 16000) cleaned = cleaned.slice(0, 16000);
  return { sanitized: cleaned, flags };
}

/** Pure deterministic SHA-256 hex digest (works cleanly in browsers and Node). */
export async function computeBytesSha256(bytes: Uint8Array): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const digest = await globalThis.crypto.subtle.digest('SHA-256', ab);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback FNV-1a expanded hex for environments lacking SubtleCrypto
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= bytes[i] ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`.repeat(4).slice(0, 64);
}

export interface PdfInspectionResult {
  valid: boolean;
  reason?: string;
  sizeBytes: number;
  estimatedPageCount: number;
  securityFlags: string[];
  extractedPages: Array<{
    pageNumber: number;
    text: string;
    extractionQuality: number;
    ocrRequired: boolean;
    ocrConfidence: number;
  }>;
}

/**
 * Validates PDF magic header, size cap, and active-content risks, then extracts
 * uncompressed native text streams and flags scanned/low-text pages for selective OCR.
 */
export function validateAndInspectPdfBytes(bytes: Uint8Array): PdfInspectionResult {
  if (bytes.byteLength === 0) {
    return { valid: false, reason: 'File is empty.', sizeBytes: 0, estimatedPageCount: 0, securityFlags: [], extractedPages: [] };
  }
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      reason: `File exceeds the ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB safety limit.`,
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags: ['FILE_TOO_LARGE'],
      extractedPages: [],
    };
  }

  const decoder = new TextDecoder('latin1');
  const rawAscii = decoder.decode(bytes);
  if (!rawAscii.startsWith('%PDF-')) {
    return {
      valid: false,
      reason: 'File does not have a valid PDF header (%PDF-).',
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags: ['INVALID_PDF_HEADER'],
      extractedPages: [],
    };
  }

  const securityFlags: string[] = [];
  for (const { flag, regex } of PDF_ACTIVE_CONTENT_PATTERNS) {
    if (regex.test(rawAscii)) securityFlags.push(flag);
  }

  // Reject executable PDF scripts / launch actions immediately
  if (securityFlags.includes('PDF_JAVASCRIPT') || securityFlags.includes('PDF_LAUNCH_ACTION')) {
    return {
      valid: false,
      reason: 'Rejected: PDF contains embedded JavaScript or Launch actions (active content blocked).',
      sizeBytes: bytes.byteLength,
      estimatedPageCount: 0,
      securityFlags,
      extractedPages: [],
    };
  }

  const pageMatches = rawAscii.match(/\/Type\s*\/Page\b(?!s)/g);
  const estimatedPageCount = Math.max(1, pageMatches?.length ?? 1);

  // Extract native literal text tokens from PDF content streams `(text) Tj` and `[(text)] TJ`
  const extractedTokens: string[] = [];
  const tjMatches = rawAscii.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
  for (const m of tjMatches) {
    const cleaned = m[1].replace(/\\([()\\])/g, '$1').replace(/\\n/g, '\n').trim();
    if (cleaned.length > 0) extractedTokens.push(cleaned);
  }
  const tjArrayMatches = rawAscii.matchAll(/\[([\s\S]{1,1500}?)\]\s*TJ/g);
  for (const m of tjArrayMatches) {
    const inner = Array.from(m[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g))
      .map((s) => s[1].replace(/\\([()\\])/g, '$1'))
      .join('');
    if (inner.trim().length > 0) extractedTokens.push(inner.trim());
  }

  const fullText = extractedTokens.join(' ').replace(/\s{2,}/g, ' ').trim();
  const perPageBuckets: string[] = Array.from({ length: estimatedPageCount }, () => '');

  if (fullText.length > 0) {
    const words = fullText.split(/\s+/);
    const wordsPerPage = Math.max(1, Math.ceil(words.length / estimatedPageCount));
    for (let p = 0; p < estimatedPageCount; p++) {
      perPageBuckets[p] = words.slice(p * wordsPerPage, (p + 1) * wordsPerPage).join(' ');
    }
  }

  const extractedPages = perPageBuckets.map((text, idx) => {
    const charLen = text.trim().length;
    // Heuristic: < 40 readable chars per page usually indicates a scanned/image page needing selective OCR
    const alphaRatio = charLen > 0 ? (text.match(/[A-Za-z]/g)?.length ?? 0) / charLen : 0;
    const extractionQuality = charLen === 0 ? 0 : Math.min(1, Number(((Math.min(charLen, 400) / 400) * 0.65 + alphaRatio * 0.35).toFixed(2)));
    const ocrRequired = charLen < 40 || extractionQuality < 0.35;
    return {
      pageNumber: idx + 1,
      text: text.trim(),
      extractionQuality,
      ocrRequired,
      ocrConfidence: ocrRequired ? 0 : Math.round(78 + extractionQuality * 22),
    };
  });

  return {
    valid: true,
    sizeBytes: bytes.byteLength,
    estimatedPageCount,
    securityFlags,
    extractedPages,
  };
}

/** Parses plain text or Markdown documents into heading-preserved page records. */
export function parseTextDocumentToPages(
  bookId: string,
  version: number,
  rawText: string,
  extractionMethod: ExtractionMethod = 'markdown',
): BookPageRecord[] {
  const { sanitized, flags } = sanitizeUntrustedDocumentText(rawText);
  const rawSections = sanitized
    .split(/\n(?=#{1,2}\s+|\f)/)
    .map((s) => s.trim())
    .filter(Boolean);
  const blocks = rawSections.length > 0 ? rawSections : [sanitized || 'Empty document'];

  let currentChapter = 'Overview';
  return blocks.map((block, idx) => {
    const headingMatch = block.match(/^#{1,3}\s+(.+)$/m);
    if (headingMatch) currentChapter = headingMatch[1].trim().slice(0, 120);
    const quality = block.length >= 40 ? 0.96 : 0.6;
    return {
      id: `${bookId}_v${version}_p${idx + 1}`,
      bookId,
      version,
      pageNumber: idx + 1,
      chapter: currentChapter,
      section: headingMatch ? headingMatch[1].trim().slice(0, 120) : `Section ${idx + 1}`,
      text: block.replace(/^#{1,3}\s+/gm, '').trim(),
      extractionMethod,
      extractionQuality: quality,
      ocrRequired: block.length < 25,
      ocrConfidence: block.length < 25 ? 45 : 98,
      ocrVerified: flags.length === 0 && block.length >= 25,
      needsAdminReview: flags.length > 0 || block.length < 25,
    };
  });
}

export function createIngestionJob(
  bookId: string,
  pages: BookPageRecord[],
  batchSize = 3,
): BookIngestionJob {
  const now = new Date().toISOString();
  const ocrQueuedPages = pages.filter((p) => p.ocrRequired).map((p) => p.pageNumber);
  return {
    jobId: `job_${bookId}_${Date.now()}`,
    bookId,
    status: ocrQueuedPages.length > 0 ? 'queued' : 'completed',
    totalPages: pages.length,
    processedPages: pages.filter((p) => !p.ocrRequired).length,
    ocrQueuedPages,
    failedPages: [],
    batchSize: Math.max(1, batchSize),
    cursorPage: 0,
    retries: 0,
    startedAt: now,
    updatedAt: now,
  };
}

/**
 * Advances a resumable OCR batch without claiming low-confidence results are verified.
 * Accepts an optional injected OCR runner (e.g., Web Worker Tesseract.js adapter in browser).
 */
export async function processNextIngestionBatch(
  job: BookIngestionJob,
  pages: BookPageRecord[],
  ocrRunner?: (page: BookPageRecord) => Promise<{ text: string; confidence: number }>,
): Promise<{ job: BookIngestionJob; pages: BookPageRecord[] }> {
  const nextPages = pages.map((p) => ({ ...p }));
  const pending = job.ocrQueuedPages.slice(job.cursorPage, job.cursorPage + job.batchSize);
  if (pending.length === 0) {
    const anyReview = nextPages.some((p) => p.needsAdminReview);
    return {
      job: {
        ...job,
        status: job.failedPages.length > 0 ? 'failed' : anyReview ? 'needs_review' : 'completed',
        updatedAt: new Date().toISOString(),
      },
      pages: nextPages,
    };
  }

  const failedPages = new Set(job.failedPages);
  for (const pageNum of pending) {
    const idx = nextPages.findIndex((p) => p.pageNumber === pageNum);
    if (idx === -1) continue;
    const page = nextPages[idx];
    try {
      const result = ocrRunner
        ? await ocrRunner(page)
        : {
            text:
              page.text ||
              `[Scanned page ${page.pageNumber} — run browser OCR or enter corrected transcript in Admin OCR Review before publishing.]`,
            confidence: page.text ? 62 : 25,
          };
      const { sanitized } = sanitizeUntrustedDocumentText(result.text);
      const confidence = Math.max(0, Math.min(100, Math.round(result.confidence)));
      nextPages[idx] = {
        ...page,
        text: sanitized,
        extractionMethod: 'ocr_tesseract',
        extractionQuality: Number((confidence / 100).toFixed(2)),
        ocrRequired: false,
        ocrConfidence: confidence,
        ocrVerified: false, // OCR ALWAYS requires human verification before marking verified
        needsAdminReview: confidence < 80 || sanitized.length < 30,
        errorMessage: undefined,
      };
      failedPages.delete(pageNum);
    } catch (err) {
      failedPages.add(pageNum);
      nextPages[idx] = {
        ...page,
        needsAdminReview: true,
        errorMessage: err instanceof Error ? err.message : 'OCR worker failed on this page.',
      };
    }
  }

  const newCursor = job.cursorPage + pending.length;
  const processedPages = nextPages.filter((p) => !p.ocrRequired).length;
  const done = newCursor >= job.ocrQueuedPages.length;
  const anyReview = nextPages.some((p) => p.needsAdminReview);
  const status: BookIngestionJob['status'] =
    failedPages.size > 0 && done
      ? 'failed'
      : done
        ? anyReview
          ? 'needs_review'
          : 'completed'
        : 'running';

  return {
    job: {
      ...job,
      cursorPage: newCursor,
      processedPages,
      failedPages: Array.from(failedPages),
      status,
      updatedAt: new Date().toISOString(),
    },
    pages: nextPages,
  };
}

// ============================================================================
// Lightweight Deterministic Vector Embeddings & Section-Aware Chunking
// ============================================================================

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'have', 'has',
  'had', 'not', 'but', 'what', 'when', 'where', 'which', 'who', 'how', 'why', 'into', 'about',
  'their', 'there', 'they', 'been', 'will', 'would', 'should', 'could', 'may', 'might', 'can',
  'also', 'than', 'then', 'its', 'our', 'your', 'you', 'his', 'her', 'all', 'any', 'both', 'each',
]);

export function tokenizeMedicalText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function hashTokenToBucket(token: string, dim = 64): number {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % dim;
}

/** Deterministic 64-dim L2-normalized local embedding (free, offline, zero API dependency). */
export function computeLocalEmbedding(text: string): number[] {
  const vec = new Array<number>(64).fill(0);
  const tokens = tokenizeMedicalText(text);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    vec[hashTokenToBucket(t, 64)] += 1;
    // Simple medical bigram feature for phrases like "acute appendicitis" or "heart failure"
    if (i + 1 < tokens.length) {
      vec[hashTokenToBucket(`${t}_${tokens[i + 1]}`, 64)] += 0.6;
    }
  }
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vec;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / Math.sqrt(normA * normB);
}

/**
 * Splits book pages intelligently along paragraph boundaries with overlap,
 * never losing chapter, section, edition, specialty, or exact page provenance.
 */
export function chunkBookPages(
  book: MedicalBookMetadata,
  pages: BookPageRecord[],
  options?: { maxWords?: number; overlapWords?: number },
): BookChunkRecord[] {
  const maxWords = options?.maxWords ?? 160;
  const overlapWords = options?.overlapWords ?? 30;
  const chunks: BookChunkRecord[] = [];

  for (const page of pages) {
    const { sanitized, flags } = sanitizeUntrustedDocumentText(page.text);
    if (!sanitized) continue;

    const words = sanitized.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let start = 0;
    let chunkIdx = 0;
    while (start < words.length) {
      const end = Math.min(words.length, start + maxWords);
      const slice = words.slice(start, end).join(' ');
      const embeddingInput = `${book.specialty} ${page.chapter} ${page.section} ${slice}`;
      chunks.push({
        id: `${book.id}_v${book.version}_p${page.pageNumber}_c${chunkIdx}`,
        bookId: book.id,
        bookTitle: book.title,
        edition: book.edition,
        specialty: book.specialty,
        departmentSlug: book.departmentSlug,
        chapter: page.chapter,
        section: page.section,
        pageNumber: page.pageNumber,
        chunkIndex: chunkIdx,
        text: slice,
        sanitizedText: slice,
        tokenCount: end - start,
        embedding: computeLocalEmbedding(embeddingInput),
        embeddingModelVersion: LOCAL_EMBEDDING_MODEL_VERSION,
        ocrVerified: page.ocrVerified,
        ocrConfidence: page.ocrConfidence,
        licenseStatus: book.licenseStatus,
        accessLevel: book.accessLevel,
        status: book.status,
        injectionFlags: flags,
      });
      if (end >= words.length) break;
      start = Math.max(start + 1, end - overlapWords);
      chunkIdx++;
    }
  }
  return chunks;
}

export interface RetrievalQueryOptions {
  query: string;
  chunks: BookChunkRecord[];
  scope: 'book' | 'selected_books' | 'specialty' | 'library';
  targetBookIds?: string[];
  activeSpecialty?: string;
  allowUnpublishedForAdmin?: boolean;
  allowedAccessLevels?: BookAccessLevel[];
  topK?: number;
  minScore?: number;
}

export interface ScoredChunkResult {
  chunk: BookChunkRecord;
  keywordScore: number;
  vectorScore: number;
  hybridScore: number;
}

/**
 * Permission-aware hybrid retrieval (keyword BM25-like + local cosine similarity)
 * with specialty prioritization and strict unpublished/access filtering.
 */
export function retrieveBookChunks(opts: RetrievalQueryOptions): ScoredChunkResult[] {
  const { sanitized: cleanQuery } = sanitizeUntrustedDocumentText(opts.query);
  const queryTokens = tokenizeMedicalText(cleanQuery);
  if (queryTokens.length === 0) return [];

  const queryVec = computeLocalEmbedding(cleanQuery);
  const allowedLevels = new Set<BookAccessLevel>(
    opts.allowedAccessLevels ?? ['public_open', 'public_authenticated'],
  );
  const topK = opts.topK ?? 5;
  const minScore = opts.minScore ?? 0.14;

  const eligible = opts.chunks.filter((chunk) => {
    if (!opts.allowUnpublishedForAdmin && chunk.status !== 'published') return false;
    if (!opts.allowUnpublishedForAdmin && !allowedLevels.has(chunk.accessLevel)) return false;
    if (opts.scope === 'book' || opts.scope === 'selected_books') {
      return Boolean(opts.targetBookIds?.includes(chunk.bookId));
    }
    if (opts.scope === 'specialty' && opts.activeSpecialty) {
      return (
        chunk.specialty.toLowerCase() === opts.activeSpecialty.toLowerCase() ||
        chunk.departmentSlug.toLowerCase() === opts.activeSpecialty.toLowerCase()
      );
    }
    return true;
  });

  const scored: ScoredChunkResult[] = eligible.map((chunk) => {
    const haystack = `${chunk.bookTitle} ${chunk.chapter} ${chunk.section} ${chunk.sanitizedText}`.toLowerCase();
    const docTokens = tokenizeMedicalText(haystack);
    const tokenSet = new Set(docTokens);

    let matches = 0;
    let tfBoost = 0;
    for (const qt of queryTokens) {
      if (tokenSet.has(qt)) {
        matches += 1;
        const occ = docTokens.filter((dt) => dt === qt).length;
        tfBoost += Math.min(3, occ) / (Math.min(3, occ) + 1.2);
      } else if (haystack.includes(qt)) {
        matches += 0.55;
      }
    }
    const coverage = matches / queryTokens.length;
    const keywordScore = Math.min(1, coverage * 0.72 + (tfBoost / queryTokens.length) * 0.28);
    const vectorScore = Math.max(0, cosineSimilarity(queryVec, chunk.embedding));

    let hybridScore = keywordScore * 0.68 + vectorScore * 0.32;
    // Prioritize active specialty slightly when broadening across library
    if (
      opts.scope === 'library' &&
      opts.activeSpecialty &&
      chunk.specialty.toLowerCase() === opts.activeSpecialty.toLowerCase()
    ) {
      hybridScore *= 1.12;
    }
    return {
      chunk,
      keywordScore: Number(keywordScore.toFixed(4)),
      vectorScore: Number(vectorScore.toFixed(4)),
      hybridScore: Number(Math.min(1, hybridScore).toFixed(4)),
    };
  });

  return scored
    .filter((s) => s.hybridScore >= minScore)
    .sort((a, b) => b.hybridScore - a.hybridScore)
    .slice(0, topK);
}

function detectCrossSourceConflicts(results: ScoredChunkResult[]): RagConflictNotice[] {
  const distinctBooks = new Map<string, ScoredChunkResult>();
  for (const r of results) {
    const key = `${r.chunk.bookId}@${r.chunk.edition}`;
    if (!distinctBooks.has(key)) distinctBooks.set(key, r);
  }
  if (distinctBooks.size < 2) return [];

  const entries = Array.from(distinctBooks.values());
  const first = entries[0];
  const second = entries[1];
  // Simple heuristic: flag when two different editions/books express differing threshold/first-line terms
  const contrastPattern = /\b(differs|controversial|older edition|updated|first-line|avoid|contraindicated|prefer|instead of)\b/i;
  if (contrastPattern.test(first.chunk.sanitizedText) || contrastPattern.test(second.chunk.sanitizedText)) {
    return [
      {
        topic: first.chunk.section || first.chunk.chapter,
        sources: entries.slice(0, 3).map((e) => ({
          bookTitle: e.chunk.bookTitle,
          edition: e.chunk.edition,
          pageNumber: e.chunk.pageNumber,
          snippet: e.chunk.sanitizedText.slice(0, 180),
        })),
        note: 'Multiple indexed sources or editions address this topic with potentially differing emphasis — review each cited page directly.',
      },
    ];
  }
  return [];
}

/**
 * Composes a strictly grounded, citation-verified RAG payload.
 * Never fabricates citations, refuses cleanly when no indexed source matches,
 * and permanently locks Mode C (real-patient clinician decision support).
 */
export function buildGroundedRagAnswer(input: {
  query: string;
  mode: AiGovernanceMode;
  results: ScoredChunkResult[];
  externalExplanation?: string;
  providerUsed?: 'deterministic_extractive' | 'gateway_llm';
}): RagAnswerPayload {
  const promptVersion = 'cq-rag-v1.0.0';
  const disclaimer =
    input.mode === 'mode_b_synthetic_case'
      ? 'Synthetic educational study output only — not for real patient care, diagnosis, or prescriptions.'
      : 'Educational knowledge assistant grounded in authorized indexed sources — always verify with standard clinical guidelines and supervising faculty.';

  if (input.mode === 'mode_c_cds_locked') {
    return {
      mode: 'mode_c_cds_locked',
      grounded: false,
      refused: true,
      refusalReason:
        'Mode C (Real-Patient Clinician Decision Support) is disabled pending regulatory, legal, security, and independent clinical validation approvals.',
      retrievedFactsSummary: '',
      educationalExplanation:
        'Use Mode A (Medical Learning Assistant) for textbook Q&A or Mode B (Synthetic Case Analysis) for de-identified practice cases.',
      citations: [],
      conflicts: [],
      uncertaintyNote: 'No real-patient diagnosis, medication dosing, or triage decision was generated.',
      providerUsed: 'deterministic_extractive',
      promptVersion,
      injectionWarnings: [],
      disclaimer:
        'Locked governance gate: real-patient clinical decision support cannot be enabled via API keys or frontend toggles.',
    };
  }

  const queryInjectionFlags = detectPromptInjectionSignals(input.query);
  const chunkInjectionFlags = Array.from(
    new Set(input.results.flatMap((r) => r.chunk.injectionFlags)),
  );
  const injectionWarnings = Array.from(new Set([...queryInjectionFlags, ...chunkInjectionFlags]));

  if (input.results.length === 0) {
    return {
      mode: input.mode,
      grounded: false,
      refused: true,
      refusalReason:
        'No relevant passage was found in the authorized indexed books for this question. CaseQuill will not invent textbook facts or citations.',
      retrievedFactsSummary: '',
      educationalExplanation:
        'Try broadening your search from a single book to the entire accessible library, rephrasing the medical term, or asking an administrator to index an authorized reference for this topic.',
      citations: [],
      conflicts: [],
      uncertaintyNote: 'Insufficient indexed evidence — zero citations attached.',
      providerUsed: 'deterministic_extractive',
      promptVersion,
      injectionWarnings,
      disclaimer,
    };
  }

  const citations: RagCitation[] = input.results.map((r) => ({
    chunkId: r.chunk.id,
    bookId: r.chunk.bookId,
    bookTitle: r.chunk.bookTitle,
    edition: r.chunk.edition,
    specialty: r.chunk.specialty,
    chapter: r.chunk.chapter,
    section: r.chunk.section,
    pageNumber: r.chunk.pageNumber,
    excerpt: r.chunk.sanitizedText.slice(0, 320),
    score: r.hybridScore,
    ocrVerified: r.chunk.ocrVerified,
    ocrConfidence: r.chunk.ocrConfidence,
  }));

  const unverifiedOcrCount = citations.filter((c) => !c.ocrVerified || c.ocrConfidence < 80).length;
  const conflicts = detectCrossSourceConflicts(input.results);

  const retrievedFactsSummary = citations
    .slice(0, 3)
    .map(
      (c, i) =>
        `[${i + 1}] ${c.bookTitle} (${c.edition}), ${c.chapter} — p.${c.pageNumber}: "${c.excerpt.trim()}"`,
    )
    .join('\n\n');

  const educationalExplanation =
    input.externalExplanation?.trim() ||
    (input.mode === 'mode_b_synthetic_case'
      ? `Synthetic study synthesis from ${citations.length} matched section(s): compare the retrieved textbook criteria above against the synthetic history facts entered, list missing history/exam items clearly, and review each cited page directly before forming viva discussion points.`
      : `Grounded overview from ${citations.length} indexed source section(s): focus on the exact definitions, discriminating features, and clinical correlations quoted above from ${Array.from(new Set(citations.map((c) => c.bookTitle))).join(', ')}. Click any citation below to open the original page.`);

  const uncertaintyBits: string[] = [];
  if (citations[0].score < 0.35) {
    uncertaintyBits.push('Moderate keyword/semantic match — verify context on the cited page.');
  }
  if (unverifiedOcrCount > 0) {
    uncertaintyBits.push(
      `${unverifiedOcrCount} citation(s) originate from OCR-processed pages pending full verification — inspect the original page.`,
    );
  }
  if (conflicts.length > 0) {
    uncertaintyBits.push('Multiple sources/editions matched — compare differing notes side by side.');
  }

  return {
    mode: input.mode,
    grounded: true,
    refused: false,
    retrievedFactsSummary,
    educationalExplanation,
    citations,
    conflicts,
    uncertaintyNote:
      uncertaintyBits.join(' ') ||
      'All citations map directly to indexed pages inside your authorized library.',
    providerUsed: input.providerUsed ?? 'deterministic_extractive',
    promptVersion,
    injectionWarnings,
    disclaimer,
  };
}

// ============================================================================
// Seeded Open Educational Reference Library (9 Specialties — Zero Piracy)
// ============================================================================

function makeSeedBook(
  id: string,
  title: string,
  specialty: string,
  departmentSlug: string,
  edition: string,
  year: number,
  description: string,
  tags: string[],
  chapters: Array<{ chapter: string; section: string; text: string }>,
): SeedBookBundle {
  const now = '2026-12-26T00:00:00.000Z';
  const book: MedicalBookMetadata = {
    id,
    title,
    author: 'CaseQuill Editorial Study Collective',
    publisher: 'CaseQuill Open Medical Notes',
    edition,
    publicationYear: year,
    isbn: `CQ-OPEN-${departmentSlug.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6)}-${year}`,
    language: 'English',
    specialty,
    departmentSlug,
    category: 'Bedside History & Core Concepts',
    description,
    tags,
    sourceInfo: 'Original open educational reference summary authored for MBBS/intern study.',
    licenseStatus: 'casequill_authored_open',
    permissionDetails: 'CaseQuill CC-BY-4.0 open educational study material — free for offline reading & citation.',
    accessLevel: 'public_open',
    status: 'published',
    version: 1,
    pageCount: chapters.length,
    sha256: `open_ref_${id}_v1`,
    uploadedBy: 'editorial_system',
    reviewedBy: 'clinical_reviewer_pending_faculty_signoff',
    reviewedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  const pages: BookPageRecord[] = chapters.map((ch, idx) => ({
    id: `${id}_v1_p${idx + 1}`,
    bookId: id,
    version: 1,
    pageNumber: idx + 1,
    chapter: ch.chapter,
    section: ch.section,
    text: ch.text,
    extractionMethod: 'markdown',
    extractionQuality: 1,
    ocrRequired: false,
    ocrConfidence: 100,
    ocrVerified: true,
    needsAdminReview: false,
  }));

  return { book, pages };
}

export const SEEDED_OPEN_MEDICAL_LIBRARY: SeedBookBundle[] = [
  makeSeedBook(
    'cq-ref-medicine-v1',
    'General Medicine Bedside Companion',
    'General Medicine',
    'general-medicine',
    'Open Ed. 2026',
    2026,
    'Structured history-taking, acute vs chronic inflammation basics, dyspnoea approach, and systematic bedside examination notes for MBBS medicine postings.',
    ['dyspnoea', 'heart failure', 'chest pain', 'inflammation', 'medicine', 'exam'],
    [
      {
        chapter: 'Chapter 1: General Pathology & Fever',
        section: 'Acute vs Chronic Inflammation',
        text: 'Acute inflammation is a rapid vascular and cellular host response to injury or infection lasting minutes to days. Hallmarks include vasodilation, increased vascular permeability leading to exudative oedema, and predominant neutrophil infiltration. Chronic inflammation develops over weeks to months from persistent infection, autoimmune disease, or prolonged toxin exposure, characterized by lymphocytes, macrophages, plasma cells, tissue destruction, and simultaneous attempts at repair including angiogenesis and fibrosis.',
      },
      {
        chapter: 'Chapter 2: Cardiorespiratory History',
        section: 'Exertional Dyspnoea & Heart Failure Clues',
        text: 'Evaluate dyspnoea by onset, progression, orthopnoea (pillow count), paroxysmal nocturnal dyspnoea, bilateral pitting pedal oedema, chest pain, palpitations, and cough with sputum. Key bedside discriminators include raised JVP, displaced apex beat, S3 gallop, basal fine crepitations, pallor, icterus, cyanosis, clubbing, and oxygen saturation. Remember: never record an unexamined sign as normal; explicitly document Not examined or Not asked.',
      },
      {
        chapter: 'Chapter 3: Renal & Diabetic Context',
        section: 'Fever with Flank Pain',
        text: 'In acute unilateral flank pain with dysuria and chills, key differential considerations include acute pyelonephritis and ureteric calculus with secondary infection. Diabetes mellitus increases risk for complicated infections such as emphysematous pyelonephritis or renal abscess, requiring prompt clinical evaluation, urinalysis, urine culture before antimicrobials where appropriate, and imaging to exclude urinary tract obstruction.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-medicine-archive',
    'General Medicine Quick Revision (2024 Summary)',
    'General Medicine',
    'general-medicine',
    'Rev. Ed. 2024',
    2024,
    'Earlier edition quick-revision summary illustrating edition comparison and citation verification during ward study.',
    ['dyspnoea', 'inflammation', 'revision', 'medicine'],
    [
      {
        chapter: 'Section 1: Inflammation Review',
        section: 'Acute vs Chronic Inflammation (2024 Note)',
        text: 'Older edition quick note: Acute inflammation is classically associated with rubor, calor, tumor, dolor, and functio laesa with neutrophil predominance. Chronic inflammation differs by mononuclear infiltrate (macrophages, lymphocytes) and progressive fibrosis or granuloma formation in specific infections such as tuberculosis.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-surgery-v1',
    'General Surgery Ward & Examination Guide',
    'General Surgery',
    'general-surgery',
    'Open Ed. 2026',
    2026,
    'Systematic surgical history for pain, swellings, ulcers, hernia examination, acute abdomen, and pre-operative checklist essentials.',
    ['surgery', 'swelling', 'hernia', 'ulcer', 'pain', 'acute abdomen'],
    [
      {
        chapter: 'Chapter 1: Swellings & Hernia',
        section: 'Bedside Lump Examination Framework',
        text: 'Assess every surgical swelling systematically: site, size, shape, surface, edge, consistency, temperature, tenderness, fluctuation, transillumination, pulsatility, compressibility, reducibility, and cough impulse. For groin swellings, distinguish inguinal versus femoral hernia relative to the pubic tubercle and evaluate reducibility, skin changes, and signs of obstruction such as bilious vomiting or obstipation.',
      },
      {
        chapter: 'Chapter 2: Acute Abdomen & Pain',
        section: 'Surgical Pain History',
        text: 'Characterize abdominal pain using site, onset, character, radiation, severity, progression, aggravating and relieving factors, and associated vomiting, fever, bowel habit changes, or passage of flatus. Always document anaesthesia history, prior abdominal surgeries, and distal neurovascular status in trauma or limb cases.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-obgyn-v1',
    'Obstetrics & Gynaecology Clinical Reference',
    'OBGYN',
    'obstetrics-gynaecology',
    'Open Ed. 2026',
    2026,
    'Conditional antenatal, labour, postnatal, and gynaecological history frameworks with consent-sensitive examination principles.',
    ['obgyn', 'pregnancy', 'antenatal', 'menstrual', 'lmp', 'obstetric'],
    [
      {
        chapter: 'Chapter 1: Obstetric History',
        section: 'Gravida, Para & Gestational Age',
        text: 'Document gravida, para, living children, abortions, last menstrual period (LMP), cycle regularity, and gestational age calculated with first-trimester ultrasound verification when available. Screen antenatal history for blood pressure elevation, headache, visual blurring, swelling, vaginal bleeding, and foetal movements. Obtain explicit informed consent and ensure a chaperone before intimate examinations.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-paeds-v1',
    'Paediatrics Growth, Immunization & History Notes',
    'Paediatrics',
    'paediatrics',
    'Open Ed. 2026',
    2026,
    'Age-appropriate paediatric history covering birth, neonatal, feeding, immunization, growth, and developmental milestones.',
    ['paediatrics', 'immunization', 'milestones', 'growth', 'child'],
    [
      {
        chapter: 'Chapter 1: Paediatric Assessment',
        section: 'Core History Domains',
        text: 'Record age in exact units (days/months/years), birth weight, antenatal and perinatal events, neonatal NICU admissions, exclusive breastfeeding and complementary feeding history, immunization status verified against the card, and gross motor, fine motor, language, and social milestones. Never apply adult vital sign ranges to children.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-ortho-v1',
    'Orthopaedics Trauma & Limb Examination',
    'Orthopaedics',
    'orthopaedics',
    'Open Ed. 2026',
    2026,
    'Mechanism of injury, deformity, open vs closed skin checks, and mandatory distal neurovascular examination steps.',
    ['orthopaedics', 'fracture', 'trauma', 'neurovascular', 'limb'],
    [
      {
        chapter: 'Chapter 1: Trauma Assessment',
        section: 'Mechanism & Neurovascular Integrity',
        text: 'Always record the exact mechanism and time of injury, affected side (laterality), pain, swelling, deformity, overlying skin integrity to exclude open fractures, and active/passive range of motion when safe. Distal pulses, capillary refill, motor power, and sensory intactness must be documented individually — never assumed normal.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-psych-v1',
    'Psychiatry Mental Status Examination Essentials',
    'Psychiatry',
    'psychiatry',
    'Open Ed. 2026',
    2026,
    'Structured MSE domains, substance-use history, capacity considerations, and clinician-completed risk documentation.',
    ['psychiatry', 'mse', 'mental status', 'capacity', 'history'],
    [
      {
        chapter: 'Chapter 1: Mental Status Examination',
        section: 'Domains & Safe Documentation',
        text: 'Systematically record appearance and behaviour, psychomotor activity, speech, mood (subjective) and affect (objective), thought form and content, perception, cognition/orientation, insight, and judgment. Structured risk assessments must reflect direct clinician evaluation — never inferred automatically from incomplete notes.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-ent-v1',
    'ENT Clinical History & Bedside Inspection',
    'ENT',
    'ent',
    'Open Ed. 2026',
    2026,
    'Ear, nose, throat, voice, and balance complaint checklists paired with otoscopy and neck examination notes.',
    ['ent', 'ear', 'hearing', 'vertigo', 'throat', 'nose'],
    [
      {
        chapter: 'Chapter 1: Ear & Balance',
        section: 'Otalgia, Discharge & Hearing Loss',
        text: 'Clarify laterality, onset, nature of ear discharge (watery, mucopurulent, foul-smelling, blood-stained), conductive vs sensorineural hearing loss clues, tinnitus, and episodic vertigo duration with positional triggers. Pair history with otoscopic findings, nasal septum/turbinate inspection, oral cavity, oropharynx, and neck node palpation.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-ophth-v1',
    'Ophthalmology Visual History & Acuity Guide',
    'Ophthalmology',
    'ophthalmology',
    'Open Ed. 2026',
    2026,
    'Visual acuity per eye, painful vs painless vision loss triage, pupils, extraocular movements, and IOP rules.',
    ['ophthalmology', 'vision', 'visual acuity', 'eye', 'red eye', 'iop'],
    [
      {
        chapter: 'Chapter 1: Eye History & Acuity',
        section: 'Painful vs Painless Vision Change',
        text: 'Distinguish sudden vs gradual and painful vs painless visual loss, and record visual acuity separately for right eye (OD) and left eye (OS). Examine pupillary light reflexes (including RAPD), extraocular movements, visual fields, anterior segment, and fundus. Record intraocular pressure (IOP) only when directly measured.',
      },
    ],
  ),
  makeSeedBook(
    'cq-ref-derm-v1',
    'Dermatology Morphology & Lesion Description',
    'Dermatology',
    'dermatology',
    'Open Ed. 2026',
    2026,
    'Structured lesion descriptors including morphology, distribution, colour, border, exposure history, and consent rules.',
    ['dermatology', 'skin', 'lesion', 'rash', 'morphology'],
    [
      {
        chapter: 'Chapter 1: Describing Skin Lesions',
        section: 'Site, Morphology & Exposure History',
        text: 'Describe primary morphology (macule, papule, plaque, vesicle, bulla, pustule, nodule), secondary changes (scale, crust, erosion, ulcer), colour, border, size, configuration, and anatomical distribution. Always ask about onset, progression, itching/pain, new medications, occupational exposures, and obtain explicit consent before storing clinical images.',
      },
    ],
  ),
];

export function buildAllSeededChunks(): BookChunkRecord[] {
  return SEEDED_OPEN_MEDICAL_LIBRARY.flatMap((bundle) => chunkBookPages(bundle.book, bundle.pages));
}
