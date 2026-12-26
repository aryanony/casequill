/**
 * Offline-First Medical Book Library, OCR Job & RAG Store (Client Persistence).
 *
 * Persists user-added authorized study references, resumable OCR job state,
 * bookmarks, reading progress, private highlights/notes, and RAG chat history
 * cleanly offline without breaking Dexie v2 case storage.
 *
 * Privacy & copyright note:
 * - Seeded books are exclusively CaseQuill-authored open educational summaries.
 * - Private highlights, notes, and reading progress stay local to this browser
 *   (and sync via /api/v1/library/* when authenticated to Supabase).
 */

import {
  SEEDED_OPEN_MEDICAL_LIBRARY,
  buildGroundedRagAnswer,
  chunkBookPages,
  computeBytesSha256,
  createIngestionJob,
  parseTextDocumentToPages,
  processNextIngestionBatch,
  retrieveBookChunks,
  sanitizeUntrustedDocumentText,
  validateAndInspectPdfBytes,
  type AiGovernanceMode,
  type BookAccessLevel,
  type BookBookmark,
  type BookChunkRecord,
  type BookIngestionJob,
  type BookLicenseStatus,
  type BookPageRecord,
  type BookReadingProgress,
  type MedicalBookMetadata,
  type PrivateBookAnnotation,
  type RagAnswerPayload,
  type RagConversationRecord,
} from '@casequill/domain';

const STORAGE_KEY = 'casequill.medical_library.v1';

export interface LibraryLocalState {
  customBooks: MedicalBookMetadata[];
  customPages: Record<string, BookPageRecord[]>;
  jobs: BookIngestionJob[];
  bookmarks: BookBookmark[];
  progress: Record<string, BookReadingProgress>;
  annotations: PrivateBookAnnotation[];
  conversations: RagConversationRecord[];
  pageOverrides: Record<string, BookPageRecord[]>;
  bookStatusOverrides: Record<string, MedicalBookMetadata['status']>;
  deletedSeedIds: string[];
  adminAuditLogs: Array<{
    id: string;
    actorLabel: string;
    action: string;
    bookId: string;
    notes: string;
    createdAt: string;
  }>;
}

const DEFAULT_STATE: LibraryLocalState = {
  customBooks: [],
  customPages: {},
  jobs: [],
  bookmarks: [],
  progress: {},
  annotations: [],
  conversations: [],
  pageOverrides: {},
  bookStatusOverrides: {},
  deletedSeedIds: [],
  adminAuditLogs: [],
};

// In-memory Blob URLs for uploaded PDFs during the active browser session
const sessionPdfUrls = new Map<string, string>();

export function getSessionPdfUrl(bookId: string): string | null {
  return sessionPdfUrls.get(bookId) ?? null;
}

export function loadLibraryState(): LibraryLocalState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<LibraryLocalState>;
    return {
      customBooks: Array.isArray(parsed.customBooks) ? parsed.customBooks : [],
      customPages: parsed.customPages ?? {},
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      progress: parsed.progress ?? {},
      annotations: Array.isArray(parsed.annotations) ? parsed.annotations : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      pageOverrides: parsed.pageOverrides ?? {},
      bookStatusOverrides: parsed.bookStatusOverrides ?? {},
      deletedSeedIds: Array.isArray(parsed.deletedSeedIds) ? parsed.deletedSeedIds : [],
      adminAuditLogs: Array.isArray(parsed.adminAuditLogs) ? parsed.adminAuditLogs : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveLibraryState(state: LibraryLocalState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful quota handling — never crash reading experience
  }
}

export function getAllBooks(state: LibraryLocalState, includeUnpublished = false): MedicalBookMetadata[] {
  const deleted = new Set(state.deletedSeedIds);
  const seeded = SEEDED_OPEN_MEDICAL_LIBRARY.filter((s) => !deleted.has(s.book.id)).map((s) => ({
    ...s.book,
    status: state.bookStatusOverrides[s.book.id] ?? s.book.status,
  }));
  const all = [...state.customBooks, ...seeded];
  return includeUnpublished ? all : all.filter((b) => b.status === 'published');
}

export function getBookPages(state: LibraryLocalState, bookId: string): BookPageRecord[] {
  if (state.pageOverrides[bookId]) return state.pageOverrides[bookId];
  if (state.customPages[bookId]) return state.customPages[bookId];
  const seed = SEEDED_OPEN_MEDICAL_LIBRARY.find((s) => s.book.id === bookId);
  return seed ? seed.pages : [];
}

export function getAllChunks(state: LibraryLocalState, includeUnpublished = false): BookChunkRecord[] {
  const books = getAllBooks(state, includeUnpublished);
  const out: BookChunkRecord[] = [];
  for (const book of books) {
    const pages = getBookPages(state, book.id);
    out.push(...chunkBookPages(book, pages));
  }
  return out;
}

export interface IngestUploadedBookInput {
  file?: File;
  rawText?: string;
  title: string;
  author: string;
  publisher: string;
  edition: string;
  publicationYear: number;
  isbn: string;
  language: string;
  specialty: string;
  departmentSlug: string;
  category: string;
  description: string;
  tags: string[];
  sourceInfo: string;
  licenseStatus: BookLicenseStatus;
  permissionDetails: string;
  accessLevel: BookAccessLevel;
  uploadedBy: string;
  publishImmediatelyForPersonalStudy?: boolean;
}

export async function ingestAuthorizedBook(
  state: LibraryLocalState,
  input: IngestUploadedBookInput,
): Promise<
  | { ok: true; nextState: LibraryLocalState; book: MedicalBookMetadata; job: BookIngestionJob; securityFlags: string[] }
  | { ok: false; error: string; securityFlags?: string[] }
> {
  const bookId = `book_local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  let pages: BookPageRecord[] = [];
  let sha256 = '';
  let securityFlags: string[] = [];
  let hasOriginalPdfBlob = false;

  if (input.file) {
    const lowerName = input.file.name.toLowerCase();
    const buffer = await input.file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    sha256 = await computeBytesSha256(bytes);

    if (lowerName.endsWith('.pdf') || input.file.type === 'application/pdf') {
      const inspected = validateAndInspectPdfBytes(bytes);
      securityFlags = inspected.securityFlags;
      if (!inspected.valid) {
        return { ok: false, error: inspected.reason ?? 'PDF failed validation.', securityFlags };
      }
      hasOriginalPdfBlob = true;
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        sessionPdfUrls.set(bookId, blobUrl);
      }
      pages = inspected.extractedPages.map((ep) => ({
        id: `${bookId}_v1_p${ep.pageNumber}`,
        bookId,
        version: 1,
        pageNumber: ep.pageNumber,
        chapter: 'Uploaded PDF Content',
        section: `Page ${ep.pageNumber}`,
        text: sanitizeUntrustedDocumentText(ep.text).sanitized,
        extractionMethod: 'native_pdf_text',
        extractionQuality: ep.extractionQuality,
        ocrRequired: ep.ocrRequired,
        ocrConfidence: ep.ocrConfidence,
        ocrVerified: false,
        needsAdminReview: ep.ocrRequired,
      }));
    } else {
      const text = new TextDecoder('utf-8').decode(bytes);
      pages = parseTextDocumentToPages(
        bookId,
        1,
        text,
        lowerName.endsWith('.md') ? 'markdown' : 'plain_text',
      );
    }
  } else if (input.rawText?.trim()) {
    const bytes = new TextEncoder().encode(input.rawText);
    sha256 = await computeBytesSha256(bytes);
    pages = parseTextDocumentToPages(bookId, 1, input.rawText, 'markdown');
  } else {
    return { ok: false, error: 'Please select a PDF/TXT/MD file or paste authorized study text.' };
  }

  // Prevent duplicate ingestion by SHA-256
  const existing = getAllBooks(state, true).find((b) => b.sha256 === sha256);
  if (existing) {
    return {
      ok: false,
      error: `Duplicate document detected — this file matches "${existing.title}".`,
    };
  }

  const job = createIngestionJob(bookId, pages, 3);
  const status: MedicalBookMetadata['status'] = input.publishImmediatelyForPersonalStudy
    ? 'published'
    : job.ocrQueuedPages.length > 0
      ? 'processing'
      : 'ocr_review_pending';

  const book: MedicalBookMetadata = {
    id: bookId,
    title: input.title.trim(),
    author: input.author.trim(),
    publisher: input.publisher.trim() || 'Authorized Personal Study Reference',
    edition: input.edition.trim() || '1st Ed.',
    publicationYear: input.publicationYear || new Date().getFullYear(),
    isbn: input.isbn.trim() || 'USER-REF',
    language: input.language.trim() || 'English',
    specialty: input.specialty,
    departmentSlug: input.departmentSlug,
    category: input.category.trim() || 'Study Reference',
    description: input.description.trim(),
    tags: input.tags,
    sourceInfo: input.sourceInfo.trim() || 'Authorized uploaded study material',
    licenseStatus: input.licenseStatus,
    permissionDetails: input.permissionDetails.trim(),
    accessLevel: input.accessLevel,
    status,
    version: 1,
    pageCount: pages.length,
    sha256,
    uploadedBy: input.uploadedBy,
    hasOriginalPdfBlob,
    createdAt: now,
    updatedAt: now,
  };

  const nextState: LibraryLocalState = {
    ...state,
    customBooks: [book, ...state.customBooks],
    customPages: { ...state.customPages, [bookId]: pages },
    jobs: [job, ...state.jobs],
    adminAuditLogs: [
      {
        id: `aud_${Date.now()}`,
        actorLabel: input.uploadedBy,
        action: 'library.book_uploaded',
        bookId,
        notes: `Added "${book.title}" (${pages.length} page(s), ${job.ocrQueuedPages.length} OCR-queued).`,
        createdAt: now,
      },
      ...state.adminAuditLogs.slice(0, 49),
    ],
  };
  saveLibraryState(nextState);
  return { ok: true, nextState, book, job, securityFlags };
}

export async function advanceLocalOcrJob(
  state: LibraryLocalState,
  bookId: string,
): Promise<LibraryLocalState> {
  const job = state.jobs.find((j) => j.bookId === bookId);
  if (!job) return state;
  const pages = getBookPages(state, bookId);
  const { job: nextJob, pages: nextPages } = await processNextIngestionBatch(job, pages);
  const nextState: LibraryLocalState = {
    ...state,
    jobs: state.jobs.map((j) => (j.jobId === job.jobId ? nextJob : j)),
    pageOverrides: { ...state.pageOverrides, [bookId]: nextPages },
    bookStatusOverrides: {
      ...state.bookStatusOverrides,
      [bookId]: nextJob.status === 'completed' ? 'ocr_review_pending' : 'processing',
    },
    customBooks: state.customBooks.map((b) =>
      b.id === bookId
        ? {
            ...b,
            status: nextJob.status === 'completed' ? 'ocr_review_pending' : 'processing',
            updatedAt: new Date().toISOString(),
          }
        : b,
    ),
  };
  saveLibraryState(nextState);
  return nextState;
}

export function askLibraryRag(
  state: LibraryLocalState,
  params: {
    query: string;
    scope: 'book' | 'selected_books' | 'specialty' | 'library';
    targetBookIds?: string[];
    activeSpecialty?: string;
    mode: AiGovernanceMode;
  },
): RagAnswerPayload {
  const chunks = getAllChunks(state, false);
  const results = retrieveBookChunks({
    query: params.query,
    chunks,
    scope: params.scope,
    targetBookIds: params.targetBookIds,
    activeSpecialty: params.activeSpecialty,
    allowedAccessLevels: ['public_open', 'public_authenticated'],
    allowUnpublishedForAdmin: false,
    topK: 5,
  });
  return buildGroundedRagAnswer({
    query: params.query,
    mode: params.mode,
    results,
    providerUsed: 'deterministic_extractive',
  });
}
