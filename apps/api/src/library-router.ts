/**
 * CaseQuill Medical Book Library, Selective OCR & Hybrid RAG API Router.
 *
 * Mounted on:
 * - /api/v1/library/*       (public open catalogue & page reader; auth-gated personal bookmarks/progress/annotations)
 * - /api/v1/rag/*           (permission-aware hybrid RAG Q&A; Mode C hard-locked OFF)
 * - /api/v1/admin/library/* (fail-closed admin RBAC + MFA + uploader!=reviewer separation of duties)
 *
 * Security & clinical-safety guarantees:
 * - Strict Zod .strict() request validation on every mutation.
 * - Cross-user annotation/bookmark/conversation isolation (ownerId always from verified JWT).
 * - Unpublished/draft books never leak to non-admin users or RAG retrieval.
 * - PDF validation blocks active script payloads (/JavaScript, /Launch).
 * - Prompt-injection neutralization on both queries and retrieved chunks.
 * - Mode C (real-patient CDS) permanently returns 403 MODE_C_LOCKED regardless of flags or API keys.
 */

import crypto from 'node:crypto';
import express, { type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import {
  SEEDED_OPEN_MEDICAL_LIBRARY,
  buildGroundedRagAnswer,
  chunkBookPages,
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
  type BookPublicationStatus,
  type BookReadingProgress,
  type MedicalBookMetadata,
  type PrivateBookAnnotation,
} from '@casequill/domain';
import type { AuthPrincipal, TokenVerifier } from './router.ts';
import type { AdminPrincipal, AdminTokenVerifier } from './admin-router.ts';

const CreateBookBodySchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    author: z.string().trim().min(2).max(160),
    publisher: z.string().trim().min(1).max(160).default('Authorized Upload'),
    edition: z.string().trim().min(1).max(60),
    publicationYear: z.number().int().min(1800).max(2100),
    isbn: z.string().trim().min(2).max(60).default('N/A'),
    language: z.string().trim().min(2).max(40).default('English'),
    specialty: z.string().trim().min(2).max(80),
    departmentSlug: z.string().trim().min(2).max(80),
    category: z.string().trim().min(2).max(80).default('Clinical Reference'),
    description: z.string().max(1200).default(''),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    sourceInfo: z.string().trim().min(2).max(300),
    licenseStatus: z.enum([
      'open_cc_by_4',
      'public_domain',
      'institutional_permission',
      'casequill_authored_open',
      'restricted_internal',
    ]),
    permissionDetails: z.string().trim().min(4).max(400),
    accessLevel: z
      .enum(['public_open', 'public_authenticated', 'restricted_role', 'admin_only'])
      .default('public_authenticated'),
    rawText: z.string().max(200_000).optional(),
    pdfBase64: z.string().max(1_000_000).optional(),
  })
  .strict();

const UpdatePageOcrBodySchema = z
  .object({
    text: z.string().trim().min(1).max(20_000),
    chapter: z.string().trim().min(1).max(120).optional(),
    section: z.string().trim().min(1).max(120).optional(),
    markVerified: z.boolean().default(false),
  })
  .strict();

const ReviewBookBodySchema = z
  .object({
    decision: z.enum(['approved', 'rejected']),
    notes: z.string().trim().min(4).max(500),
  })
  .strict();

const BookmarkBodySchema = z
  .object({
    bookId: z.string().trim().min(2).max(120),
    pageNumber: z.number().int().min(1).max(5000),
    label: z.string().trim().max(120).default(''),
  })
  .strict();

const ProgressBodySchema = z
  .object({
    bookId: z.string().trim().min(2).max(120),
    lastPage: z.number().int().min(1).max(5000),
    totalPages: z.number().int().min(1).max(5000),
  })
  .strict();

const AnnotationBodySchema = z
  .object({
    bookId: z.string().trim().min(2).max(120),
    pageNumber: z.number().int().min(1).max(5000),
    highlightText: z.string().trim().min(1).max(600),
    note: z.string().trim().max(1000).default(''),
    color: z.enum(['teal', 'amber', 'rose']).default('teal'),
  })
  .strict();

const RagAskBodySchema = z
  .object({
    query: z.string().trim().min(2).max(1500),
    scope: z.enum(['book', 'selected_books', 'specialty', 'library']).default('library'),
    targetBookIds: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
    specialty: z.string().trim().max(80).optional(),
    mode: z
      .enum(['mode_a_learning', 'mode_b_synthetic_case', 'mode_c_cds_locked'])
      .default('mode_a_learning'),
    topK: z.number().int().min(1).max(10).default(5),
  })
  .strict();

export class InMemoryLibraryStore {
  readonly books = new Map<string, MedicalBookMetadata>();
  readonly pages = new Map<string, BookPageRecord[]>();
  readonly chunks = new Map<string, BookChunkRecord[]>();
  readonly jobs = new Map<string, BookIngestionJob>();
  readonly bookmarks: BookBookmark[] = [];
  readonly progress = new Map<string, BookReadingProgress>(); // `${ownerId}::${bookId}`
  readonly annotations: PrivateBookAnnotation[] = [];
  readonly auditLogs: Array<{
    id: string;
    actorId: string;
    action: string;
    bookId: string;
    notes: string;
    createdAt: string;
  }> = [];

  constructor() {
    for (const bundle of SEEDED_OPEN_MEDICAL_LIBRARY) {
      this.books.set(bundle.book.id, { ...bundle.book });
      this.pages.set(
        bundle.book.id,
        bundle.pages.map((p) => ({ ...p })),
      );
      this.chunks.set(bundle.book.id, chunkBookPages(bundle.book, bundle.pages));
    }
  }

  getAllChunks(): BookChunkRecord[] {
    const out: BookChunkRecord[] = [];
    for (const list of this.chunks.values()) out.push(...list);
    return out;
  }

  reindexBook(bookId: string): number {
    const book = this.books.get(bookId);
    const pages = this.pages.get(bookId) ?? [];
    if (!book) return 0;
    const nextChunks = chunkBookPages(book, pages);
    this.chunks.set(bookId, nextChunks);
    return nextChunks.length;
  }

  deleteBookCascade(bookId: string): boolean {
    if (!this.books.has(bookId)) return false;
    this.books.delete(bookId);
    this.pages.delete(bookId);
    this.chunks.delete(bookId);
    for (const [jobId, job] of this.jobs.entries()) {
      if (job.bookId === bookId) this.jobs.delete(jobId);
    }
    return true;
  }
}

function extractBearer(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  const tok = auth.slice(7).trim();
  return tok.length > 0 ? tok : null;
}

function setNoStore(res: Response) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export interface LibraryRoutersResult {
  libraryStore: InMemoryLibraryStore;
  libraryRouter: Router;
  ragRouter: Router;
  adminLibraryRouter: Router;
}

export function createLibraryRouters(options: {
  verifyToken: TokenVerifier;
  verifyAdminToken?: AdminTokenVerifier;
}): LibraryRoutersResult {
  const libraryStore = new InMemoryLibraryStore();
  const libraryRouter = express.Router();
  const ragRouter = express.Router();
  const adminLibraryRouter = express.Router();

  const resolveOptionalUser = async (req: Request): Promise<AuthPrincipal | null> => {
    const tok = extractBearer(req);
    if (!tok) return null;
    try {
      return await options.verifyToken(tok);
    } catch {
      return null;
    }
  };

  const requireUser = async (req: Request, res: Response): Promise<AuthPrincipal | null> => {
    const user = await resolveOptionalUser(req);
    if (!user) {
      res.status(401).json({
        error: { code: 'AUTH_REQUIRED', message: 'Sign in required to access private reading data.' },
      });
      return null;
    }
    return user;
  };

  const requireAdmin = async (
    req: Request,
    res: Response,
    allowedRoles: Array<AdminPrincipal['adminRole']>,
    requireMfa = false,
  ): Promise<AdminPrincipal | null> => {
    setNoStore(res);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Frame-Options', 'DENY');
    const tok = extractBearer(req);
    if (!tok || !options.verifyAdminToken) {
      res.status(401).json({
        error: { code: 'ADMIN_AUTH_REQUIRED', message: 'Privileged administrator authentication required.' },
      });
      return null;
    }
    const admin = await options.verifyAdminToken(tok);
    if (!admin) {
      res.status(403).json({
        error: { code: 'ADMIN_FORBIDDEN', message: 'Insufficient privileges for library administration.' },
      });
      return null;
    }
    if (!allowedRoles.includes(admin.adminRole)) {
      res.status(403).json({
        error: { code: 'ADMIN_FORBIDDEN', message: `Role '${admin.adminRole}' is not permitted for this action.` },
      });
      return null;
    }
    if (requireMfa && !admin.mfaVerified) {
      res.status(403).json({
        error: { code: 'ADMIN_MFA_REQUIRED', message: 'Verified MFA session is required for library mutations.' },
      });
      return null;
    }
    return admin;
  };

  // =========================================================================
  // PUBLIC / AUTH-AWARE LIBRARY ROUTES (/api/v1/library/*)
  // =========================================================================

  libraryRouter.get('/books', async (req: Request, res: Response) => {
    const user = await resolveOptionalUser(req);
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const specialty = String(req.query.specialty ?? '').trim().toLowerCase();

    const allowedLevels = new Set<BookAccessLevel>(
      user ? ['public_open', 'public_authenticated'] : ['public_open'],
    );

    const books = Array.from(libraryStore.books.values()).filter((b) => {
      if (b.status !== 'published') return false;
      if (!allowedLevels.has(b.accessLevel)) return false;
      if (
        specialty &&
        b.specialty.toLowerCase() !== specialty &&
        b.departmentSlug.toLowerCase() !== specialty
      ) {
        return false;
      }
      if (q) {
        const hay = `${b.title} ${b.author} ${b.specialty} ${b.category} ${b.description} ${b.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    res.json({ books, total: books.length });
  });

  libraryRouter.get('/books/:bookId', async (req: Request, res: Response) => {
    const user = await resolveOptionalUser(req);
    const book = libraryStore.books.get(req.params.bookId);
    if (!book || book.status !== 'published') {
      res.status(404).json({ error: { code: 'BOOK_NOT_FOUND', message: 'Book not found or not published.' } });
      return;
    }
    if (book.accessLevel !== 'public_open' && !user) {
      res.status(401).json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in required to read this book.' } });
      return;
    }
    if (book.accessLevel === 'admin_only' || book.accessLevel === 'restricted_role') {
      res.status(403).json({ error: { code: 'BOOK_ACCESS_DENIED', message: 'You do not have access to this restricted book.' } });
      return;
    }
    const pages = libraryStore.pages.get(book.id) ?? [];
    res.json({ book, pages });
  });

  // Owner-scoped bookmarks
  libraryRouter.get('/bookmarks', async (req: Request, res: Response) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const bookId = String(req.query.bookId ?? '').trim();
    const items = libraryStore.bookmarks.filter(
      (b) => b.ownerId === user.userId && (!bookId || b.bookId === bookId),
    );
    res.json({ bookmarks: items });
  });

  libraryRouter.post('/bookmarks', async (req: Request, res: Response) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = BookmarkBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'INVALID_BOOKMARK', message: 'Invalid bookmark payload.' } });
      return;
    }
    const bookmark: BookBookmark = {
      id: `bm_${crypto.randomUUID().slice(0, 12)}`,
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      pageNumber: parsed.data.pageNumber,
      label: parsed.data.label || `Page ${parsed.data.pageNumber}`,
      createdAt: new Date().toISOString(),
    };
    libraryStore.bookmarks.unshift(bookmark);
    res.status(201).json({ bookmark });
  });

  libraryRouter.put('/progress', async (req: Request, res: Response) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = ProgressBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'INVALID_PROGRESS', message: 'Invalid reading progress payload.' } });
      return;
    }
    const clampedPage = Math.min(parsed.data.lastPage, parsed.data.totalPages);
    const record: BookReadingProgress = {
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      lastPage: clampedPage,
      totalPages: parsed.data.totalPages,
      percentComplete: Math.round((clampedPage / parsed.data.totalPages) * 100),
      updatedAt: new Date().toISOString(),
    };
    libraryStore.progress.set(`${user.userId}::${parsed.data.bookId}`, record);
    res.json({ progress: record });
  });

  libraryRouter.get('/annotations', async (req: Request, res: Response) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const bookId = String(req.query.bookId ?? '').trim();
    const items = libraryStore.annotations.filter(
      (a) => a.ownerId === user.userId && (!bookId || a.bookId === bookId),
    );
    res.json({ annotations: items });
  });

  libraryRouter.post('/annotations', async (req: Request, res: Response) => {
    setNoStore(res);
    const user = await requireUser(req, res);
    if (!user) return;
    const parsed = AnnotationBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'INVALID_ANNOTATION', message: 'Invalid annotation payload.' } });
      return;
    }
    const annotation: PrivateBookAnnotation = {
      id: `ann_${crypto.randomUUID().slice(0, 12)}`,
      ownerId: user.userId,
      bookId: parsed.data.bookId,
      pageNumber: parsed.data.pageNumber,
      highlightText: parsed.data.highlightText,
      note: parsed.data.note,
      color: parsed.data.color,
      createdAt: new Date().toISOString(),
    };
    libraryStore.annotations.unshift(annotation);
    res.status(201).json({ annotation });
  });

  // =========================================================================
  // PERMISSION-AWARE HYBRID RAG ROUTES (/api/v1/rag/*)
  // =========================================================================

  ragRouter.get('/gates', (_req: Request, res: Response) => {
    res.json({
      gates: {
        mode_a_learning: { enabled: true, label: 'Medical Learning Assistant' },
        mode_b_synthetic_case: { enabled: true, label: 'Synthetic Case Analysis' },
        mode_c_cds_locked: {
          enabled: false,
          label: 'Real-Patient Clinician Decision Support',
          reason: 'Disabled pending regulatory, legal, security, and independent clinical validation.',
        },
      },
    });
  });

  ragRouter.post('/ask', async (req: Request, res: Response) => {
    setNoStore(res);
    const parsed = RagAskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: 'RAG_VALIDATION_FAILED', message: 'Please enter a clear medical question.' },
      });
      return;
    }

    const mode: AiGovernanceMode = parsed.data.mode;
    if (mode === 'mode_c_cds_locked') {
      res.status(403).json({
        error: {
          code: 'MODE_C_LOCKED',
          message:
            'Real-patient clinician decision support (Mode C) is permanently disabled pending regulatory and clinical approvals.',
        },
        answer: buildGroundedRagAnswer({ query: parsed.data.query, mode, results: [] }),
      });
      return;
    }

    const user = await resolveOptionalUser(req);
    const allowedAccessLevels: BookAccessLevel[] = user
      ? ['public_open', 'public_authenticated']
      : ['public_open'];

    const results = retrieveBookChunks({
      query: parsed.data.query,
      chunks: libraryStore.getAllChunks(),
      scope: parsed.data.scope,
      targetBookIds: parsed.data.targetBookIds,
      activeSpecialty: parsed.data.specialty,
      allowedAccessLevels,
      allowUnpublishedForAdmin: false,
      topK: parsed.data.topK,
    });

    const answer = buildGroundedRagAnswer({
      query: parsed.data.query,
      mode,
      results,
      providerUsed: 'deterministic_extractive',
    });

    res.json({ answer });
  });

  // =========================================================================
  // ADMIN LIBRARY, SELECTIVE OCR & APPROVAL ROUTES (/api/v1/admin/library/*)
  // =========================================================================

  adminLibraryRouter.get('/books', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, [
      'owner',
      'platform_admin',
      'operations_admin',
      'clinical_reviewer',
      'support_readonly',
      'security_admin',
    ]);
    if (!admin) return;
    res.json({
      books: Array.from(libraryStore.books.values()),
      jobs: Array.from(libraryStore.jobs.values()),
      auditLogs: libraryStore.auditLogs.slice(0, 50),
    });
  });

  adminLibraryRouter.post('/books', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, ['owner', 'platform_admin', 'operations_admin'], true);
    if (!admin) return;

    const parsed = CreateBookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: 'INVALID_BOOK_METADATA', message: 'Complete all required book & licence fields.' },
      });
      return;
    }

    const data = parsed.data;
    const bookId = `book_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();

    let pages: BookPageRecord[] = [];
    let sha256 = '';
    let securityFlags: string[] = [];

    if (data.pdfBase64) {
      const bytes = Uint8Array.from(Buffer.from(data.pdfBase64, 'base64'));
      const inspected = validateAndInspectPdfBytes(bytes);
      securityFlags = inspected.securityFlags;
      if (!inspected.valid) {
        res.status(400).json({
          error: {
            code: 'UNSAFE_OR_INVALID_PDF',
            message: inspected.reason ?? 'Uploaded PDF failed safety validation.',
            securityFlags,
          },
        });
        return;
      }
      sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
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
    } else if (data.rawText?.trim()) {
      sha256 = crypto.createHash('sha256').update(data.rawText).digest('hex');
      pages = parseTextDocumentToPages(bookId, 1, data.rawText, 'markdown');
    } else {
      res.status(400).json({
        error: { code: 'MISSING_CONTENT', message: 'Provide either an authorized PDF or text/Markdown content.' },
      });
      return;
    }

    // Duplicate upload prevention
    const duplicate = Array.from(libraryStore.books.values()).find((b) => b.sha256 === sha256);
    if (duplicate) {
      res.status(409).json({
        error: {
          code: 'DUPLICATE_BOOK',
          message: `This file matches existing book "${duplicate.title}" (${duplicate.id}).`,
        },
      });
      return;
    }

    const job = createIngestionJob(bookId, pages, 3);
    const status: BookPublicationStatus = job.ocrQueuedPages.length > 0 ? 'processing' : 'ocr_review_pending';

    const book: MedicalBookMetadata = {
      id: bookId,
      title: data.title,
      author: data.author,
      publisher: data.publisher,
      edition: data.edition,
      publicationYear: data.publicationYear,
      isbn: data.isbn,
      language: data.language,
      specialty: data.specialty,
      departmentSlug: data.departmentSlug,
      category: data.category,
      description: data.description,
      tags: data.tags,
      sourceInfo: data.sourceInfo,
      licenseStatus: data.licenseStatus as BookLicenseStatus,
      permissionDetails: data.permissionDetails,
      accessLevel: data.accessLevel,
      status,
      version: 1,
      pageCount: pages.length,
      sha256,
      uploadedBy: admin.userId,
      hasOriginalPdfBlob: Boolean(data.pdfBase64),
      createdAt: now,
      updatedAt: now,
    };

    libraryStore.books.set(bookId, book);
    libraryStore.pages.set(bookId, pages);
    libraryStore.jobs.set(job.jobId, job);
    libraryStore.reindexBook(bookId);
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: 'library.book_uploaded',
      bookId,
      notes: `Uploaded "${book.title}" (${pages.length} page(s), ${job.ocrQueuedPages.length} queued for OCR).`,
      createdAt: now,
    });

    res.status(201).json({ book, job, securityFlags });
  });

  adminLibraryRouter.post('/books/:bookId/process-ocr', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, ['owner', 'platform_admin', 'operations_admin'], true);
    if (!admin) return;
    const book = libraryStore.books.get(req.params.bookId);
    if (!book) {
      res.status(404).json({ error: { code: 'BOOK_NOT_FOUND', message: 'Book not found.' } });
      return;
    }
    const job = Array.from(libraryStore.jobs.values()).find((j) => j.bookId === book.id);
    const pages = libraryStore.pages.get(book.id) ?? [];
    if (!job) {
      res.status(404).json({ error: { code: 'JOB_NOT_FOUND', message: 'No ingestion job for this book.' } });
      return;
    }
    const next = await processNextIngestionBatch(job, pages);
    libraryStore.jobs.set(next.job.jobId, next.job);
    libraryStore.pages.set(book.id, next.pages);
    book.status = next.job.status === 'completed' ? 'ocr_review_pending' : 'processing';
    book.updatedAt = new Date().toISOString();
    libraryStore.reindexBook(book.id);
    res.json({ book, job: next.job, pages: next.pages });
  });

  adminLibraryRouter.patch('/books/:bookId/pages/:pageNumber', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, ['owner', 'platform_admin', 'operations_admin', 'clinical_reviewer'], true);
    if (!admin) return;
    const parsed = UpdatePageOcrBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'INVALID_PAGE_EDIT', message: 'Invalid page update payload.' } });
      return;
    }
    const pages = libraryStore.pages.get(req.params.bookId);
    const pageNum = Number(req.params.pageNumber);
    const page = pages?.find((p) => p.pageNumber === pageNum);
    if (!page) {
      res.status(404).json({ error: { code: 'PAGE_NOT_FOUND', message: 'Book page not found.' } });
      return;
    }
    const { sanitized } = sanitizeUntrustedDocumentText(parsed.data.text);
    page.text = sanitized;
    if (parsed.data.chapter) page.chapter = parsed.data.chapter;
    if (parsed.data.section) page.section = parsed.data.section;
    page.ocrVerified = parsed.data.markVerified;
    page.needsAdminReview = !parsed.data.markVerified;
    if (parsed.data.markVerified) page.ocrConfidence = Math.max(page.ocrConfidence, 95);
    const chunkCount = libraryStore.reindexBook(req.params.bookId);
    res.json({ page, chunkCount });
  });

  // Separation of duties: uploader CANNOT approve/publish their own uploaded book!
  adminLibraryRouter.post('/books/:bookId/review', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, ['clinical_reviewer', 'owner'], true);
    if (!admin) return;
    const book = libraryStore.books.get(req.params.bookId);
    if (!book) {
      res.status(404).json({ error: { code: 'BOOK_NOT_FOUND', message: 'Book not found.' } });
      return;
    }
    if (book.uploadedBy === admin.userId) {
      res.status(403).json({
        error: {
          code: 'SEPARATION_OF_DUTIES',
          message: 'An uploader cannot approve their own uploaded book. Independent review is required.',
        },
      });
      return;
    }
    const parsed = ReviewBookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'INVALID_REVIEW', message: 'Review decision and notes required.' } });
      return;
    }
    book.status = parsed.data.decision === 'approved' ? 'published' : 'rejected';
    book.reviewedBy = admin.userId;
    book.reviewedAt = new Date().toISOString();
    book.updatedAt = book.reviewedAt;
    libraryStore.reindexBook(book.id);
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: `library.book_${parsed.data.decision}`,
      bookId: book.id,
      notes: parsed.data.notes,
      createdAt: book.reviewedAt,
    });
    res.json({ book });
  });

  adminLibraryRouter.delete('/books/:bookId', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res, ['owner', 'platform_admin'], true);
    if (!admin) return;
    const deleted = libraryStore.deleteBookCascade(req.params.bookId);
    if (!deleted) {
      res.status(404).json({ error: { code: 'BOOK_NOT_FOUND', message: 'Book not found.' } });
      return;
    }
    libraryStore.auditLogs.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: admin.userId,
      action: 'library.book_deleted',
      bookId: req.params.bookId,
      notes: 'Removed book, pages, chunks, and ingestion jobs.',
      createdAt: new Date().toISOString(),
    });
    res.json({ deleted: true, bookId: req.params.bookId });
  });

  return { libraryStore, libraryRouter, ragRouter, adminLibraryRouter };
}
