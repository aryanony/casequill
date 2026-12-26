import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  FileSearch,
  Lock,
  Play,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  BookAccessLevel,
  BookLicenseStatus,
  BookPageRecord,
  MedicalBookMetadata,
} from '@casequill/domain';
import type { AdminEnv, AdminRole } from './admin-store.ts';
import {
  advanceLocalOcrJob,
  getAllBooks,
  getBookPages,
  ingestAuthorizedBook,
  loadLibraryState,
  saveLibraryState,
  type LibraryLocalState,
} from '../../app/src/lib/library-store.ts';

export interface AdminLibraryViewProps {
  activeEnv: AdminEnv;
  previewRole: AdminRole;
  previewMfa: boolean;
  onGuardMutation: (
    allowedRoles: AdminRole[],
    action: string,
    target: string,
    targetEnv: AdminEnv | 'global',
  ) => boolean;
  onAudit: (entry: {
    action: string;
    target: string;
    environment: AdminEnv | 'global';
    reason: string;
    outcome: 'allowed' | 'denied';
  }) => void;
  onNotice: (notice: { kind: 'ok' | 'error'; message: string }) => void;
}

const ADMIN_LIBRARY_ROLES: AdminRole[] = [
  'owner',
  'platform_admin',
  'operations_admin',
  'clinical_reviewer',
];

const SPECIALTY_OPTIONS = [
  { name: 'General Medicine', slug: 'general-medicine' },
  { name: 'General Surgery', slug: 'general-surgery' },
  { name: 'Obstetrics and Gynaecology', slug: 'obgyn' },
  { name: 'Paediatrics', slug: 'paediatrics' },
  { name: 'Orthopaedics', slug: 'orthopaedics' },
  { name: 'ENT', slug: 'ent' },
  { name: 'Ophthalmology', slug: 'ophthalmology' },
  { name: 'Dermatology', slug: 'dermatology' },
  { name: 'Psychiatry', slug: 'psychiatry' },
];

export const AdminLibraryView: React.FC<AdminLibraryViewProps> = ({
  activeEnv,
  previewRole,
  previewMfa,
  onGuardMutation,
  onAudit,
  onNotice,
}) => {
  const [libState, setLibState] = useState<LibraryLocalState>(() => loadLibraryState());
  const [reviewBookId, setReviewBookId] = useState<string | null>(null);
  const [editingPageNum, setEditingPageNum] = useState<number | null>(null);
  const [pageDraftText, setPageDraftText] = useState('');

  // Upload form
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [edition, setEdition] = useState('1st Ed.');
  const [specialty, setSpecialty] = useState('General Medicine');
  const [licenseStatus, setLicenseStatus] = useState<BookLicenseStatus>('institutional_permission');
  const [accessLevel, setAccessLevel] = useState<BookAccessLevel>('public_authenticated');
  const [permissionDetails, setPermissionDetails] = useState('');
  const [rawText, setRawText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  // Separate actor id per previewRole so separation-of-duties can be tested cleanly in preview
  const activeActorId = `admin_${previewRole}`;

  const books = useMemo(() => getAllBooks(libState, true), [libState]);
  const reviewBook = useMemo(
    () => (reviewBookId ? books.find((b) => b.id === reviewBookId) ?? null : null),
    [books, reviewBookId],
  );
  const reviewPages = useMemo<BookPageRecord[]>(
    () => (reviewBook ? getBookPages(libState, reviewBook.id) : []),
    [libState, reviewBook],
  );

  const ocrQueuedTotal = useMemo(
    () =>
      libState.jobs.reduce(
        (acc, job) => acc + Math.max(0, job.totalPages - job.processedPages),
        0,
      ),
    [libState.jobs],
  );

  const pendingReviewCount = books.filter((b) => b.status !== 'published').length;

  const commitLibraryState = (next: LibraryLocalState) => {
    saveLibraryState(next);
    setLibState(next);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onGuardMutation(ADMIN_LIBRARY_ROLES, 'library.book_upload', title || 'new-book', activeEnv)) {
      return;
    }
    if (!rightsConfirmed || permissionDetails.trim().length < 10) {
      onNotice({
        kind: 'error',
        message:
          'Confirm licence/copyright permission and enter provenance details (>= 10 characters) before uploading.',
      });
      return;
    }
    if (!title.trim() || !author.trim()) {
      onNotice({ kind: 'error', message: 'Book title and author are required.' });
      return;
    }

    setBusy(true);
    try {
      const dept = SPECIALTY_OPTIONS.find((s) => s.name === specialty) ?? SPECIALTY_OPTIONS[0];
      const result = await ingestAuthorizedBook(libState, {
        file: selectedFile ?? undefined,
        rawText: selectedFile ? undefined : rawText,
        title,
        author,
        publisher,
        edition,
        publicationYear: new Date().getFullYear(),
        isbn: 'ADMIN-INGEST',
        language: 'English',
        specialty: dept.name,
        departmentSlug: dept.slug,
        category: 'Clinical Reference',
        description: `Authorized reference uploaded by ${activeActorId} for ${dept.name}.`,
        tags: [dept.slug, licenseStatus],
        sourceInfo: publisher || 'Authorized Institutional Source',
        licenseStatus,
        permissionDetails,
        accessLevel,
        uploadedBy: activeActorId,
        publishImmediatelyForPersonalStudy: false,
      });

      if (!result.ok) {
        onAudit({
          action: 'library.book_upload_rejected',
          target: title,
          environment: activeEnv,
          reason: result.error,
          outcome: 'denied',
        });
        onNotice({ kind: 'error', message: result.error });
        return;
      }

      setLibState(result.nextState);
      setTitle('');
      setAuthor('');
      setPublisher('');
      setPermissionDetails('');
      setRawText('');
      setSelectedFile(null);
      setRightsConfirmed(false);
      onAudit({
        action: 'library.book_uploaded',
        target: result.book.id,
        environment: activeEnv,
        reason: `Uploaded "${result.book.title}" (${result.book.pageCount} pages, ${result.job.ocrQueuedPages.length} OCR-queued)`,
        outcome: 'allowed',
      });
      onNotice({
        kind: 'ok',
        message: `Uploaded "${result.book.title}" (${result.book.pageCount} page(s); ${result.job.ocrQueuedPages.length} page(s) queued for OCR). Status set to ${result.book.status} awaiting independent reviewer sign-off.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRunOcrBatch = async (bookId: string) => {
    if (!onGuardMutation(ADMIN_LIBRARY_ROLES, 'library.ocr_process_batch', bookId, activeEnv)) {
      return;
    }
    const next = await advanceLocalOcrJob(libState, bookId);
    setLibState(next);
    const updatedJob = next.jobs.find((j) => j.bookId === bookId);
    onAudit({
      action: 'library.ocr_process_batch',
      target: bookId,
      environment: activeEnv,
      reason: `Processed OCR batch (${updatedJob?.processedPages ?? 0}/${updatedJob?.totalPages ?? 0})`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `OCR batch finished. Job status: ${updatedJob?.status ?? 'updated'}. Automated OCR pages remain unverified until human review.`,
    });
  };

  const handleSavePageEdit = (book: MedicalBookMetadata, pageNumber: number) => {
    if (!onGuardMutation(['owner', 'platform_admin', 'clinical_reviewer'], 'library.ocr_page_verify', `${book.id}:p${pageNumber}`, activeEnv)) {
      return;
    }
    const pages = getBookPages(libState, book.id).map((p) =>
      p.pageNumber === pageNumber
        ? {
            ...p,
            text: pageDraftText.trim(),
            ocrVerified: true,
            needsAdminReview: false,
            ocrConfidence: 1,
          }
        : p,
    );
    const next: LibraryLocalState = {
      ...libState,
      pageOverrides: { ...libState.pageOverrides, [book.id]: pages },
      adminAuditLogs: [
        {
          id: `aud_${Date.now()}`,
          actorLabel: activeActorId,
          action: 'library.ocr_page_verified',
          bookId: book.id,
          notes: `Verified and saved page ${pageNumber} text.`,
          createdAt: new Date().toISOString(),
        },
        ...libState.adminAuditLogs.slice(0, 49),
      ],
    };
    commitLibraryState(next);
    setEditingPageNum(null);
    setPageDraftText('');
    onAudit({
      action: 'library.ocr_page_verified',
      target: `${book.id}:p${pageNumber}`,
      environment: activeEnv,
      reason: `Human reviewer verified extracted text on page ${pageNumber}`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Page ${pageNumber} of "${book.title}" verified and saved.`,
    });
  };

  const handleIndependentReview = (
    book: MedicalBookMetadata,
    decision: 'approve_publish' | 'reject' | 'unpublish',
  ) => {
    if (!onGuardMutation(['owner', 'platform_admin', 'clinical_reviewer'], `library.review_${decision}`, book.id, activeEnv)) {
      return;
    }

    // Strict separation of duties: uploader cannot approve/publish their own book
    if (decision === 'approve_publish' && book.uploadedBy === activeActorId) {
      onAudit({
        action: 'library.self_approval_blocked',
        target: book.id,
        environment: activeEnv,
        reason: `Uploader (${book.uploadedBy}) attempted self-approval`,
        outcome: 'denied',
      });
      onNotice({
        kind: 'error',
        message:
          'Blocked (403 SEPARATION_OF_DUTIES): The uploader cannot approve or publish their own book. Switch Preview Role (e.g. to clinical_reviewer) with MFA to perform independent review.',
      });
      return;
    }

    const nextStatus: MedicalBookMetadata['status'] =
      decision === 'approve_publish'
        ? 'published'
        : decision === 'reject'
          ? 'rejected'
          : 'draft';

    const now = new Date().toISOString();
    const next: LibraryLocalState = {
      ...libState,
      bookStatusOverrides: { ...libState.bookStatusOverrides, [book.id]: nextStatus },
      customBooks: libState.customBooks.map((b) =>
        b.id === book.id ? { ...b, status: nextStatus, updatedAt: now } : b,
      ),
      adminAuditLogs: [
        {
          id: `aud_${Date.now()}`,
          actorLabel: activeActorId,
          action: `library.${decision}`,
          bookId: book.id,
          notes: `Status changed to ${nextStatus} by independent role ${previewRole}.`,
          createdAt: now,
        },
        ...libState.adminAuditLogs.slice(0, 49),
      ],
    };
    commitLibraryState(next);
    onAudit({
      action: `library.${decision}`,
      target: book.id,
      environment: activeEnv,
      reason: `Independent review decision: ${nextStatus}`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `"${book.title}" status updated to "${nextStatus}".`,
    });
  };

  const handleDeleteBook = (book: MedicalBookMetadata) => {
    if (!onGuardMutation(['owner', 'platform_admin'], 'library.book_delete', book.id, activeEnv)) {
      return;
    }
    const isCustom = libState.customBooks.some((b) => b.id === book.id);
    const { [book.id]: _cp, ...restCustomPages } = libState.customPages;
    const { [book.id]: _po, ...restOverrides } = libState.pageOverrides;
    const { [book.id]: _pr, ...restProgress } = libState.progress;

    const next: LibraryLocalState = {
      ...libState,
      customBooks: isCustom
        ? libState.customBooks.filter((b) => b.id !== book.id)
        : libState.customBooks,
      deletedSeedIds: isCustom
        ? libState.deletedSeedIds
        : Array.from(new Set([...libState.deletedSeedIds, book.id])),
      customPages: restCustomPages,
      pageOverrides: restOverrides,
      jobs: libState.jobs.filter((j) => j.bookId !== book.id),
      bookmarks: libState.bookmarks.filter((b) => b.bookId !== book.id),
      annotations: libState.annotations.filter((a) => a.bookId !== book.id),
      progress: restProgress,
      adminAuditLogs: [
        {
          id: `aud_${Date.now()}`,
          actorLabel: activeActorId,
          action: 'library.book_deleted_cascade',
          bookId: book.id,
          notes: `Removed "${book.title}" and cascaded pages, OCR jobs, bookmarks, and notes.`,
          createdAt: new Date().toISOString(),
        },
        ...libState.adminAuditLogs.slice(0, 49),
      ],
    };
    commitLibraryState(next);
    if (reviewBookId === book.id) setReviewBookId(null);
    onAudit({
      action: 'library.book_deleted_cascade',
      target: book.id,
      environment: activeEnv,
      reason: `Deleted "${book.title}" with full chunk/page/job cascade cleanup`,
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: `Deleted "${book.title}" and cleaned up all pages, chunks, OCR jobs, bookmarks, and annotations.`,
    });
  };

  return (
    <div data-testid="admin-library-module" className="flex flex-col gap-5">
      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Catalogue Titles</div>
          <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1">
            {books.length}
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
            {books.filter((b) => b.status === 'published').length} published · {pendingReviewCount} awaiting review
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">OCR Queue</div>
          <div className="font-headline text-2xl font-bold text-[#9A6208] dark:text-[#FCD34D] mt-1">
            {ocrQueuedTotal}
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
            Low-text pages flagged for review
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Separation of Duties</div>
          <div className="font-headline text-sm font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-2 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Uploader ≠ Reviewer</span>
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
            Active actor: <span className="font-mono-code">{activeActorId}</span>
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Mode C Real-Patient CDS</div>
          <div className="font-headline text-sm font-bold text-[#7A2822] dark:text-[#F29D96] mt-2 flex items-center gap-1.5">
            <Lock className="w-4 h-4 shrink-0" />
            <span>PERMANENTLY LOCKED</span>
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
            Only Study Q&amp;A (A) &amp; Synthetic Cases (B) active
          </p>
        </div>
      </div>

      {/* Upload authorized reference */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#0F6B66]" />
              <span>Ingest Authorized Medical Reference</span>
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
              Validates PDF magic header, blocks active JS/Launch actions, prevents SHA-256 duplicates, and flags low-text pages for selective OCR review.
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]">
            MFA Required: {previewMfa ? 'Verified' : 'Missing'}
          </span>
        </div>

        <form onSubmit={(e) => void handleUpload(e)} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label htmlFor="admin-lib-title" className="block font-semibold mb-1">
              Title <span className="text-[#B64A42]">*</span>
            </label>
            <input
              id="admin-lib-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Clinical Ward Rounds Handbook"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            />
          </div>
          <div>
            <label htmlFor="admin-lib-author" className="block font-semibold mb-1">
              Author / Committee <span className="text-[#B64A42]">*</span>
            </label>
            <input
              id="admin-lib-author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g., Dept. of General Medicine"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            />
          </div>
          <div>
            <label htmlFor="admin-lib-edition" className="block font-semibold mb-1">
              Edition &amp; Publisher
            </label>
            <div className="flex gap-2">
              <input
                id="admin-lib-edition"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="1st Ed."
                className="w-24 min-h-[38px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
              />
              <input
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Publisher"
                className="flex-1 min-h-[38px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-lib-spec" className="block font-semibold mb-1">
              Specialty
            </label>
            <select
              id="admin-lib-spec"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            >
              {SPECIALTY_OPTIONS.map((opt) => (
                <option key={opt.slug} value={opt.name}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-lib-license" className="block font-semibold mb-1">
              Licence Status
            </label>
            <select
              id="admin-lib-license"
              value={licenseStatus}
              onChange={(e) => setLicenseStatus(e.target.value as BookLicenseStatus)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            >
              <option value="casequill_authored_open">CaseQuill Authored (CC-BY-4.0)</option>
              <option value="open_cc_by_4">Open Licence (CC-BY-4.0)</option>
              <option value="public_domain">Public Domain</option>
              <option value="institutional_permission">Institutional Permission</option>
              <option value="restricted_internal">Restricted Internal</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-lib-access" className="block font-semibold mb-1">
              Access Scope
            </label>
            <select
              id="admin-lib-access"
              value={accessLevel}
              onChange={(e) => setAccessLevel(e.target.value as BookAccessLevel)}
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            >
              <option value="public_open">Public Open</option>
              <option value="public_authenticated">Signed-in Students</option>
              <option value="institutional_only">Institutional Only</option>
              <option value="admin_only">Admin Draft Only</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="admin-lib-perm" className="block font-semibold mb-1">
              Copyright / Permission Provenance <span className="text-[#B64A42]">*</span>
            </label>
            <input
              id="admin-lib-perm"
              value={permissionDetails}
              onChange={(e) => setPermissionDetails(e.target.value)}
              placeholder="Licence URL, institutional MoU reference, or authorship record"
              className="w-full min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
            />
          </div>
          <div>
            <label htmlFor="admin-lib-file" className="block font-semibold mb-1">
              PDF / TXT / MD File (max 25 MB)
            </label>
            <input
              id="admin-lib-file"
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full min-h-[38px] text-[11px] file:mr-2 file:py-1.5 file:px-2.5 file:rounded file:border-0 file:bg-[#0F6B66] file:text-white"
            />
          </div>
          {!selectedFile && (
            <div className="md:col-span-3">
              <label htmlFor="admin-lib-text" className="block font-semibold mb-1">
                Or Paste Authorized Chapter Text (Markdown / Plain Text)
              </label>
              <textarea
                id="admin-lib-text"
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="# Chapter 1&#10;Paste licensed educational content here…"
                className="w-full px-3 py-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D]"
              />
            </div>
          )}
          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] text-[#526571] dark:text-[#A3B4BE]">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => setRightsConfirmed(e.target.checked)}
                data-testid="admin-lib-rights-checkbox"
              />
              <span>
                I attest CaseQuill holds lawful licence/permission to ingest and index this content (zero pirated textbooks).
              </span>
            </label>
            <button
              type="submit"
              disabled={busy}
              data-testid="admin-lib-upload-btn"
              className="min-h-[38px] px-4 rounded-lg bg-[#0F6B66] text-white font-semibold hover:bg-[#0B5450] disabled:opacity-50"
            >
              {busy ? 'Scanning & Ingesting…' : 'Upload & Queue for Review'}
            </button>
          </div>
        </form>
      </section>

      {/* Books & OCR Review Table */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0F6B66]" />
            <span>Library Catalogue &amp; Ingestion Jobs</span>
          </h2>
          <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Synced locally with user Library reader ({books.length} books)
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {books.map((book) => {
            const job = libState.jobs.find((j) => j.bookId === book.id);
            const isSameUploader = book.uploadedBy === activeActorId;
            return (
              <div
                key={book.id}
                data-testid={`admin-lib-row-${book.id}`}
                className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {book.title}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                      {book.edition} · {book.publicationYear}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]">
                      {book.specialty}
                    </span>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                        book.status === 'published'
                          ? 'bg-[#E6F4EA] text-[#166534]'
                          : book.status === 'rejected'
                            ? 'bg-[#FCEDEA] text-[#7A2822]'
                            : 'bg-[#FFF4DF] text-[#6B4208]'
                      }`}
                    >
                      {book.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                    {book.author} · {book.pageCount} page(s) · Access: <span className="font-mono-code">{book.accessLevel}</span> · Uploader: <span className="font-mono-code">{book.uploadedBy}</span>
                  </p>
                  {job && (
                    <p className="text-[11px] text-[#9A6208] dark:text-[#FCD34D] flex items-center gap-1.5">
                      <FileSearch className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Job {job.status}: {job.processedPages}/{job.totalPages} page(s) ready · {job.ocrQueuedPages.length} OCR-queued
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {job && job.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => void handleRunOcrBatch(book.id)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#C98A2B] text-[#6B4208] dark:text-[#FCD34D] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#FFF4DF]"
                    >
                      <Play className="w-3 h-3" />
                      Run OCR Batch
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReviewBookId(reviewBookId === book.id ? null : book.id)}
                    data-testid={`admin-lib-review-btn-${book.id}`}
                    className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold inline-flex items-center gap-1 hover:border-[#0F6B66]"
                  >
                    <Eye className="w-3 h-3" />
                    Inspect Pages
                  </button>
                  {book.status !== 'published' ? (
                    <button
                      type="button"
                      onClick={() => handleIndependentReview(book, 'approve_publish')}
                      title={
                        isSameUploader
                          ? 'Separation of duties: uploader cannot approve their own book'
                          : 'Approve & publish'
                      }
                      data-testid={`admin-lib-approve-btn-${book.id}`}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                        isSameUploader
                          ? 'bg-[#EEF3F4] text-[#526571] border border-[#DFE7E7]'
                          : 'bg-[#0F6B66] text-white hover:bg-[#0B5450]'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {isSameUploader ? 'Approve (Self Blocked)' : 'Approve & Publish'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleIndependentReview(book, 'unpublish')}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#C98A2B]/60 text-[11px] font-semibold inline-flex items-center gap-1 text-[#6B4208] dark:text-[#FCD34D]"
                    >
                      <XCircle className="w-3 h-3" />
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteBook(book)}
                    aria-label={`Delete ${book.title}`}
                    className="min-h-[34px] px-2.5 rounded-lg border border-[#B64A42]/40 text-[#7A2822] dark:text-[#F29D96] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#FCEDEA]"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inline OCR / Page Verification Drawer */}
      {reviewBook && (
        <section
          data-testid="admin-lib-page-inspector"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#0F6B66]/40 p-5 flex flex-col gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Page &amp; OCR Inspection — {reviewBook.title}
              </h3>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                SHA-256: <span className="font-mono-code">{reviewBook.sha256.slice(0, 18)}…</span> · Automated OCR pages are never marked verified until human approval.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReviewBookId(null)}
              className="text-xs font-semibold text-[#526571] hover:text-[#172B36]"
            >
              Close
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {reviewPages.map((pg) => {
              const editing = editingPageNum === pg.pageNumber;
              return (
                <div
                  key={pg.id}
                  className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-semibold">
                      <span>Page {pg.pageNumber} — {pg.chapter}</span>
                      <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46]">
                        {pg.extractionMethod} · quality {Math.round(pg.extractionQuality * 100)}%
                      </span>
                      {pg.ocrVerified ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E6F4EA] text-[#166534] font-bold">
                          HUMAN VERIFIED
                        </span>
                      ) : pg.needsAdminReview || pg.ocrRequired ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFF4DF] text-[#6B4208] font-bold inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          NEEDS OCR REVIEW
                        </span>
                      ) : null}
                    </div>
                    {!editing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPageNum(pg.pageNumber);
                          setPageDraftText(pg.text);
                        }}
                        className="text-[11px] font-semibold text-[#0F6B66] hover:underline"
                      >
                        Edit &amp; Verify
                      </button>
                    )}
                  </div>

                  {editing ? (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={pageDraftText}
                        onChange={(e) => setPageDraftText(e.target.value)}
                        className="w-full px-2.5 py-2 rounded border border-[#0F6B66] bg-white dark:bg-[#112028] text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSavePageEdit(reviewBook, pg.pageNumber)}
                          className="min-h-[32px] px-3 rounded bg-[#0F6B66] text-white text-[11px] font-semibold"
                        >
                          Save &amp; Mark Verified
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPageNum(null)}
                          className="min-h-[32px] px-3 rounded border border-[#DFE7E7] text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[#526571] dark:text-[#A3B4BE] whitespace-pre-line line-clamp-4">
                      {pg.text || '[Empty / low-text scanned page — OCR required]'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Library audit log */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5">
        <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] mb-2.5">
          Recent Library &amp; OCR Audit Events
        </h3>
        {libState.adminAuditLogs.length === 0 ? (
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            No local library mutations recorded yet. Upload or review a book to generate an audit record.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-xs">
            {libState.adminAuditLogs.slice(0, 12).map((log) => (
              <li
                key={log.id}
                className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  <span className="font-mono-code font-bold">{log.action}</span> · {log.notes}
                </span>
                <span className="text-[10px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
                  {log.actorLabel} · {new Date(log.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
