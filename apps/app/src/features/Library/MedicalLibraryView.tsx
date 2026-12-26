import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AiGovernanceMode,
  BookBookmark,
  BookLicenseStatus,
  MedicalBookMetadata,
  PrivateBookAnnotation,
  RagAnswerPayload,
} from '@casequill/domain';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  FileText,
  Highlighter,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  askLibraryRag,
  getAllBooks,
  getBookPages,
  getSessionPdfUrl,
  ingestAuthorizedBook,
  loadLibraryState,
  saveLibraryState,
  type LibraryLocalState,
} from '../../lib/library-store.ts';
import { StudyLensRenderer } from './StudyLensRenderer.tsx';
import {
  DEFAULT_STUDY_LENS,
  STUDY_GOAL_OPTIONS,
  STUDY_LENGTH_OPTIONS,
  STUDY_TONE_OPTIONS,
  getLensBadgeLabel,
  loadStudyLensPrefs,
  saveStudyLensPrefs,
  type StudyGoalId,
  type StudyLensPrefs,
} from './study-lens.ts';

export interface MedicalLibraryViewProps {
  activeSpecialty?: string;
  onNotify?: (message: string) => void;
}

const LICENSE_LABELS: Record<BookLicenseStatus, string> = {
  casequill_authored_open: 'Open Study Ref (CC-BY-4.0)',
  open_cc_by_4: 'Open Licence (CC-BY-4.0)',
  public_domain: 'Public Domain',
  institutional_permission: 'Institutional Permission',
  restricted_internal: 'Restricted Internal',
};

const QUICK_PROMPTS = [
  'What is the difference between acute and chronic inflammation?',
  'Explain exertional dyspnoea bedside discriminators for MBBS rounds.',
  'How do I describe a groin swelling or hernia systematically?',
  'What should I document in paediatric history instead of adult vitals?',
];

export const MedicalLibraryView: React.FC<MedicalLibraryViewProps> = ({
  activeSpecialty,
  onNotify,
}) => {
  const [state, setState] = useState<LibraryLocalState>(() => loadLibraryState());
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [activePageNum, setActivePageNum] = useState<number>(1);
  const [inBookSearch, setInBookSearch] = useState('');
  const [distractionFree, setDistractionFree] = useState(false);
  const [readingTheme, setReadingTheme] = useState<'light' | 'paper' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem('casequill.reader_theme.v1');
      return saved === 'paper' || saved === 'dark' ? saved : 'light';
    } catch {
      return 'light';
    }
  });
  const [fontScale, setFontScale] = useState<number>(1);
  const [lineSpacing, setLineSpacing] = useState<'normal' | 'relaxed'>('relaxed');
  const [studyLens, setStudyLens] = useState<StudyLensPrefs>(() => loadStudyLensPrefs());
  const [tuneOpen, setTuneOpen] = useState(false);
  const tuneRef = useRef<HTMLDivElement | null>(null);
  const [showOriginalPdf, setShowOriginalPdf] = useState(false);
  const [showToc, setShowToc] = useState(true);
  const [noteDraft, setNoteDraft] = useState('');
  const [highlightDraft, setHighlightDraft] = useState('');
  const [showNoteComposer, setShowNoteComposer] = useState(false);

  const updateStudyLens = (patch: Partial<StudyLensPrefs>) => {
    setStudyLens((prev) => {
      const next = { ...prev, ...patch };
      saveStudyLensPrefs(next);
      return next;
    });
  };

  const changeReadingTheme = (theme: 'light' | 'paper' | 'dark') => {
    setReadingTheme(theme);
    try {
      window.localStorage.setItem('casequill.reader_theme.v1', theme);
    } catch {
      // Safe noop in restricted storage
    }
  };

  useEffect(() => {
    if (!tuneOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (tuneRef.current && !tuneRef.current.contains(event.target as Node)) {
        setTuneOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTuneOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [tuneOpen]);

  // Upload authorized personal study reference modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadEdition, setUploadEdition] = useState('1st Ed.');
  const [uploadSpecialty, setUploadSpecialty] = useState(activeSpecialty || 'General Medicine');
  const [uploadLicense, setUploadLicense] = useState<BookLicenseStatus>('institutional_permission');
  const [uploadPermission, setUploadPermission] = useState('');
  const [uploadText, setUploadText] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // RAG Assistant state
  const [ragOpen, setRagOpen] = useState(false);
  const [ragScope, setRagScope] = useState<'book' | 'specialty' | 'library'>('library');
  const [ragMode, setRagMode] = useState<AiGovernanceMode>('mode_a_learning');
  const [ragQuery, setRagQuery] = useState('');
  const [ragHistory, setRagHistory] = useState<
    Array<{ id: string; query: string; payload: RagAnswerPayload }>
  >(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('casequill.rag_history.v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
    } catch {
      return [];
    }
  });

  const publishedBooks = useMemo(() => getAllBooks(state, false), [state]);
  const specialties = useMemo(
    () => Array.from(new Set(publishedBooks.map((b) => b.specialty))).sort(),
    [publishedBooks],
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedBooks.filter((b) => {
      if (specialtyFilter !== 'all' && b.specialty.toLowerCase() !== specialtyFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const hay = `${b.title} ${b.author} ${b.specialty} ${b.category} ${b.description} ${b.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [publishedBooks, specialtyFilter, searchQuery]);

  const activeBook = useMemo<MedicalBookMetadata | null>(
    () => (selectedBookId ? publishedBooks.find((b) => b.id === selectedBookId) ?? null : null),
    [publishedBooks, selectedBookId],
  );
  const activePages = useMemo(
    () => (activeBook ? getBookPages(state, activeBook.id) : []),
    [state, activeBook],
  );
  const currentPage = useMemo(
    () => activePages.find((p) => p.pageNumber === activePageNum) ?? activePages[0] ?? null,
    [activePages, activePageNum],
  );
  const currentPdfUrl = activeBook ? getSessionPdfUrl(activeBook.id) : null;

  const bookBookmarks = useMemo(
    () => (activeBook ? state.bookmarks.filter((b) => b.bookId === activeBook.id) : []),
    [state.bookmarks, activeBook],
  );
  const pageAnnotations = useMemo(
    () =>
      activeBook && currentPage
        ? state.annotations.filter(
            (a) => a.bookId === activeBook.id && a.pageNumber === currentPage.pageNumber,
          )
        : [],
    [state.annotations, activeBook, currentPage],
  );

  const inBookMatches = useMemo(() => {
    const q = inBookSearch.trim().toLowerCase();
    if (!q || !activePages.length) return [];
    return activePages.filter(
      (p) =>
        p.text.toLowerCase().includes(q) ||
        p.chapter.toLowerCase().includes(q) ||
        p.section.toLowerCase().includes(q),
    );
  }, [inBookSearch, activePages]);

  const persist = (next: LibraryLocalState) => {
    setState(next);
    saveLibraryState(next);
  };

  const openBook = (book: MedicalBookMetadata, page = 1) => {
    setSelectedBookId(book.id);
    const saved = state.progress[book.id]?.lastPage ?? 1;
    const target = Math.max(1, Math.min(page > 1 ? page : saved, Math.max(1, book.pageCount)));
    setActivePageNum(target);
    setShowOriginalPdf(false);
    setRagScope('book');
  };

  const goToPage = (pageNum: number) => {
    if (!activeBook || !activePages.length) return;
    const clamped = Math.max(1, Math.min(pageNum, activePages.length));
    setActivePageNum(clamped);
    const next: LibraryLocalState = {
      ...state,
      progress: {
        ...state.progress,
        [activeBook.id]: {
          ownerId: 'local_user',
          bookId: activeBook.id,
          lastPage: clamped,
          totalPages: activePages.length,
          percentComplete: Math.round((clamped / activePages.length) * 100),
          updatedAt: new Date().toISOString(),
        },
      },
    };
    persist(next);
  };

  const toggleBookmark = () => {
    if (!activeBook || !currentPage) return;
    const existing = state.bookmarks.find(
      (b) => b.bookId === activeBook.id && b.pageNumber === currentPage.pageNumber,
    );
    if (existing) {
      persist({ ...state, bookmarks: state.bookmarks.filter((b) => b.id !== existing.id) });
      onNotify?.(`Removed bookmark for page ${currentPage.pageNumber}`);
    } else {
      const bm: BookBookmark = {
        id: `bm_${Date.now()}`,
        ownerId: 'local_user',
        bookId: activeBook.id,
        pageNumber: currentPage.pageNumber,
        label: currentPage.section || `Page ${currentPage.pageNumber}`,
        createdAt: new Date().toISOString(),
      };
      persist({ ...state, bookmarks: [bm, ...state.bookmarks] });
      onNotify?.(`Bookmarked page ${currentPage.pageNumber}`);
    }
  };

  const addPrivateAnnotation = () => {
    if (!activeBook || !currentPage || (!highlightDraft.trim() && !noteDraft.trim())) return;
    const ann: PrivateBookAnnotation = {
      id: `ann_${Date.now()}`,
      ownerId: 'local_user',
      bookId: activeBook.id,
      pageNumber: currentPage.pageNumber,
      highlightText: highlightDraft.trim() || currentPage.text.slice(0, 140),
      note: noteDraft.trim(),
      color: 'teal',
      createdAt: new Date().toISOString(),
    };
    persist({ ...state, annotations: [ann, ...state.annotations] });
    setHighlightDraft('');
    setNoteDraft('');
    setShowNoteComposer(false);
    onNotify?.('Private note saved on this device');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!uploadTitle.trim() || !uploadAuthor.trim() || !uploadPermission.trim()) {
      setUploadError('Please fill title, author, and permission/licence confirmation.');
      return;
    }
    if (!uploadFile && !uploadText.trim()) {
      setUploadError('Choose a PDF/TXT/MD file or paste authorized study text.');
      return;
    }
    setUploading(true);
    try {
      const deptSlug = uploadSpecialty.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const res = await ingestAuthorizedBook(state, {
        file: uploadFile ?? undefined,
        rawText: uploadFile ? undefined : uploadText,
        title: uploadTitle,
        author: uploadAuthor,
        publisher: 'Authorized Upload',
        edition: uploadEdition,
        publicationYear: new Date().getFullYear(),
        isbn: 'USER-AUTHORIZED',
        language: 'English',
        specialty: uploadSpecialty,
        departmentSlug: deptSlug,
        category: 'Uploaded Study Reference',
        description: `Authorized ${LICENSE_LABELS[uploadLicense]} reference added locally.`,
        tags: [uploadSpecialty.toLowerCase(), 'uploaded'],
        sourceInfo: uploadPermission,
        licenseStatus: uploadLicense,
        permissionDetails: uploadPermission,
        accessLevel: 'public_open',
        uploadedBy: 'local_user',
        publishImmediatelyForPersonalStudy: true,
      });
      if (!res.ok) {
        setUploadError(res.error);
      } else {
        setState(res.nextState);
        setShowUpload(false);
        setUploadTitle('');
        setUploadAuthor('');
        setUploadPermission('');
        setUploadText('');
        setUploadFile(null);
        openBook(res.book, 1);
        onNotify?.(
          res.job.ocrQueuedPages.length > 0
            ? `Added "${res.book.title}" — ${res.job.ocrQueuedPages.length} scanned page(s) flagged for OCR review`
            : `Added & indexed "${res.book.title}" (${res.book.pageCount} pages)`,
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const submitRagQuestion = (questionOverride?: string) => {
    const q = (questionOverride ?? ragQuery).trim();
    if (!q) return;
    const effectiveSpecialty =
      ragScope === 'specialty'
        ? activeBook?.specialty ?? (specialtyFilter !== 'all' ? specialtyFilter : activeSpecialty)
        : activeSpecialty;
    const payload = askLibraryRag(state, {
      query: q,
      scope: ragScope,
      targetBookIds: ragScope === 'book' && activeBook ? [activeBook.id] : undefined,
      activeSpecialty: effectiveSpecialty,
      mode: ragMode,
    });
    setRagHistory((prev) => {
      const next = [{ id: `rag_${Date.now()}`, query: q, payload }, ...prev].slice(0, 30);
      try {
        window.localStorage.setItem('casequill.rag_history.v1', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors gracefully
      }
      return next;
    });
    setRagQuery('');
    setRagOpen(true);
  };

  const handleDeleteLocalBook = (book: MedicalBookMetadata) => {
    const { [book.id]: _cp, ...restPages } = state.customPages;
    const { [book.id]: _po, ...restOverrides } = state.pageOverrides;
    const { [book.id]: _pr, ...restProgress } = state.progress;
    const next: LibraryLocalState = {
      ...state,
      customBooks: state.customBooks.filter((b) => b.id !== book.id),
      customPages: restPages,
      pageOverrides: restOverrides,
      progress: restProgress,
      bookmarks: state.bookmarks.filter((b) => b.bookId !== book.id),
      annotations: state.annotations.filter((a) => a.bookId !== book.id),
      jobs: state.jobs.filter((j) => j.bookId !== book.id),
    };
    saveLibraryState(next);
    setState(next);
    if (selectedBookId === book.id) setSelectedBookId(null);
    onNotify?.(`Removed "${book.title}" from your local library.`);
  };

  const jumpToCitation = (bookId: string, pageNumber: number) => {
    const target = publishedBooks.find((b) => b.id === bookId);
    if (!target) return;
    setSelectedBookId(target.id);
    setActivePageNum(pageNumber);
    setShowOriginalPdf(false);
    setRagOpen(false);
  };

  const isPaperSurface = readingTheme === 'paper';
  const hasCustomLens =
    studyLens.goal !== 'full_book' ||
    studyLens.tone !== 'standard' ||
    studyLens.format !== 'reading' ||
    studyLens.length !== 'balanced';
  const activeLensLabel = getLensBadgeLabel(studyLens);

  const readerSurfaceClass =
    readingTheme === 'paper'
      ? `cq-paper-sheet border-[#D6C5A3] ${studyLens.inkLines ? 'cq-paper-sheet-ruled' : ''}`
      : readingTheme === 'dark'
        ? 'bg-[#0F1E26] text-[#E6EFF2] border-[#263B46]'
        : 'bg-white text-[#172B36] border-[#DFE7E7]';

  // ==================== BOOK READER MODE ====================
  if (activeBook && currentPage) {
    const isBookmarked = bookBookmarks.some((b) => b.pageNumber === currentPage.pageNumber);
    const pct = Math.round((currentPage.pageNumber / Math.max(1, activePages.length)) * 100);

    return (
      <div
        data-testid="medical-book-reader"
        className={`min-h-[calc(100dvh-64px)] ${distractionFree ? 'fixed inset-0 z-50 overflow-y-auto p-3 sm:p-6 bg-[#F7F9F8] dark:bg-[#0B171D]' : 'p-4 sm:p-6 max-w-6xl mx-auto space-y-4'}`}
      >
        {/* Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DFE7E7] dark:border-[#263B46]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedBookId(null);
                setDistractionFree(false);
              }}
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Library</span>
            </button>
            <div className="min-w-0">
              <h2 className="font-headline text-sm sm:text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                {activeBook.title}
              </h2>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                {activeBook.specialty} · {activeBook.edition} · {LICENSE_LABELS[activeBook.licenseStatus]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {currentPdfUrl && (
              <button
                type="button"
                onClick={() => setShowOriginalPdf((v) => !v)}
                className="h-8 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold cursor-pointer"
              >
                {showOriginalPdf ? 'Text view' : 'PDF view'}
              </button>
            )}
            <button
              type="button"
              onClick={toggleBookmark}
              data-testid="reader-bookmark-btn"
              aria-pressed={isBookmarked}
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                isBookmarked
                  ? 'border-[#0F6B66] bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                  : 'border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRagScope('book');
                setRagOpen((v) => !v);
              }}
              data-testid="reader-ask-ai-btn"
              className="h-8 px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ask this book</span>
            </button>
            <button
              type="button"
              onClick={() => setDistractionFree((v) => !v)}
              aria-label={distractionFree ? 'Exit distraction-free mode' : 'Distraction-free reading mode'}
              className="h-8 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              {distractionFree ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{distractionFree ? 'Exit focus' : 'Focus'}</span>
            </button>
          </div>
        </div>

        {/* Reading progress */}
        <div className="h-1.5 w-full rounded-full bg-[#E6ECEC] dark:bg-[#1E323D] overflow-hidden" aria-label={`Reading progress ${pct}%`}>
          <div className="h-full bg-[#0F6B66] transition-all" style={{ width: `${pct}%` }} />
        </div>

        <div className={`grid gap-4 ${ragOpen ? 'lg:grid-cols-[220px_1fr_340px]' : showToc && !distractionFree ? 'lg:grid-cols-[220px_1fr]' : 'grid-cols-1'}`}>
          {/* Compact TOC & Search */}
          {showToc && !distractionFree && (
            <aside className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-3 space-y-3 h-fit">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#526571] absolute left-2.5 top-2.5" aria-hidden="true" />
                <input
                  type="search"
                  value={inBookSearch}
                  onChange={(e) => setInBookSearch(e.target.value)}
                  placeholder="Find in book…"
                  aria-label="Search inside book"
                  className="w-full h-8 pl-8 pr-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
                />
              </div>
              <div className="space-y-1 max-h-[380px] overflow-y-auto">
                {(inBookSearch.trim() ? inBookMatches : activePages).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goToPage(p.pageNumber)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      p.pageNumber === currentPage.pageNumber
                        ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] font-semibold'
                        : 'hover:bg-[#F1F5F5] dark:hover:bg-[#1A2D37] text-[#364B57] dark:text-[#B8C7CF]'
                    }`}
                  >
                    <div className="truncate">{p.section || p.chapter}</div>
                    <div className="text-[10px] opacity-75">Page {p.pageNumber}</div>
                  </button>
                ))}
                {inBookSearch.trim() && inBookMatches.length === 0 && (
                  <p className="text-[11px] text-[#526571] px-2 py-1">No matching pages.</p>
                )}
              </div>
              {bookBookmarks.length > 0 && (
                <div className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#526571]">Bookmarks</div>
                  {bookBookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => goToPage(bm.pageNumber)}
                      className="w-full text-left text-xs text-[#0F6B66] dark:text-[#72C8C0] hover:underline truncate cursor-pointer"
                    >
                      p.{bm.pageNumber} · {bm.label}
                    </button>
                  ))}
                </div>
              )}
            </aside>
          )}

          {/* Main Reader Pane */}
          <article
            className={`rounded-2xl border p-5 sm:p-7 ${isPaperSurface ? 'pl-6 pr-4 sm:pl-11 sm:pr-8' : ''} space-y-5 shadow-xs ${readerSurfaceClass}`}
          >
            {/* Reader Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/10 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {!distractionFree && (
                  <button
                    type="button"
                    onClick={() => setShowToc((v) => !v)}
                    className="h-7 px-2 rounded-md border border-current/20 cursor-pointer"
                  >
                    {showToc ? 'Hide TOC' : 'Contents'}
                  </button>
                )}

                {/* Minimal Study Goal Picker */}
                <label className="sr-only" htmlFor="reader-study-goal">
                  Study purpose
                </label>
                <select
                  id="reader-study-goal"
                  data-testid="reader-study-goal"
                  value={studyLens.goal}
                  onChange={(e) => updateStudyLens({ goal: e.target.value as StudyGoalId })}
                  title="Choose how you want to study this page"
                  className={`h-8 sm:h-7 pl-2 pr-7 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    isPaperSurface
                      ? 'bg-[#FBF5E8] border-[#CBB896] text-[#231A11]'
                      : 'border-current/20 bg-transparent'
                  }`}
                >
                  {STUDY_GOAL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {/* Compact Tune Popover (Format, Style, Length, Ruled Ink Lines) */}
                <div className="relative" ref={tuneRef}>
                  <button
                    type="button"
                    data-testid="reader-study-tune-btn"
                    aria-expanded={tuneOpen}
                    onClick={() => setTuneOpen((v) => !v)}
                    className={`h-7 px-2 rounded-md border inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                      tuneOpen || studyLens.format === 'visual' || studyLens.tone !== 'standard' || studyLens.inkLines
                        ? isPaperSurface
                          ? 'border-[#19594D] bg-[#E9EFE4] text-[#154F44]'
                          : 'border-[#0F6B66] bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                        : 'border-current/20'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                    <span>Tune</span>
                  </button>

                  {tuneOpen && (
                    <div
                      data-testid="reader-study-tune-popover"
                      role="dialog"
                      aria-label="Study reading options"
                      className={`absolute left-0 top-9 z-30 w-64 rounded-xl border p-3 space-y-3 shadow-lg ${
                        isPaperSurface
                          ? 'bg-[#FBF5E8] border-[#C5B290] text-[#231A11]'
                          : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                          Reading Lens
                        </span>
                        {hasCustomLens || studyLens.inkLines ? (
                          <button
                            type="button"
                            onClick={() => {
                              setStudyLens(DEFAULT_STUDY_LENS);
                              saveStudyLensPrefs(DEFAULT_STUDY_LENS);
                            }}
                            className="text-[10px] font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
                          >
                            Reset
                          </button>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold opacity-70">Format</div>
                        <div className="grid grid-cols-2 gap-1">
                          {(
                            [
                              { id: 'reading', label: 'Reading' },
                              { id: 'visual', label: 'Visual Map' },
                            ] as const
                          ).map((fmt) => (
                            <button
                              key={fmt.id}
                              type="button"
                              data-testid={`tune-format-${fmt.id}`}
                              onClick={() => updateStudyLens({ format: fmt.id })}
                              className={`h-7 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                studyLens.format === fmt.id
                                  ? isPaperSurface
                                    ? 'border-[#19594D] bg-[#19594D] text-[#FBF6EA]'
                                    : 'border-[#0F6B66] bg-[#0F6B66] text-white'
                                  : 'border-current/15 opacity-80 hover:opacity-100'
                              }`}
                            >
                              {fmt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold opacity-70">Style</div>
                        <div className="flex flex-col gap-1">
                          {STUDY_TONE_OPTIONS.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              data-testid={`tune-tone-${t.id}`}
                              onClick={() => updateStudyLens({ tone: t.id })}
                              className={`h-7 px-2.5 rounded-md border text-left text-[11px] font-semibold cursor-pointer ${
                                studyLens.tone === t.id
                                  ? isPaperSurface
                                    ? 'border-[#19594D] bg-[#19594D] text-[#FBF6EA]'
                                    : 'border-[#0F6B66] bg-[#0F6B66] text-white'
                                  : 'border-current/15 opacity-80 hover:opacity-100'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold opacity-70">Length</div>
                        <div className="grid grid-cols-3 gap-1">
                          {STUDY_LENGTH_OPTIONS.map((len) => (
                            <button
                              key={len.id}
                              type="button"
                              data-testid={`tune-length-${len.id}`}
                              onClick={() => updateStudyLens({ length: len.id })}
                              className={`h-7 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                studyLens.length === len.id
                                  ? isPaperSurface
                                    ? 'border-[#19594D] bg-[#19594D] text-[#FBF6EA]'
                                    : 'border-[#0F6B66] bg-[#0F6B66] text-white'
                                  : 'border-current/15 opacity-80 hover:opacity-100'
                              }`}
                            >
                              {len.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {isPaperSurface && (
                        <label className="flex items-center justify-between pt-2 border-t border-current/10 text-[11px] font-semibold cursor-pointer">
                          <span>Ruled ink lines</span>
                          <input
                            type="checkbox"
                            data-testid="tune-ink-lines"
                            checked={studyLens.inkLines}
                            onChange={(e) => updateStudyLens({ inkLines: e.target.checked })}
                            className="accent-[#19594D] w-3.5 h-3.5 cursor-pointer"
                          />
                        </label>
                      )}

                      <p className="text-[10px] opacity-60 leading-snug pt-1 border-t border-current/10">
                        Saved privately on this device. Instant, offline-ready.
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
                  aria-label="Decrease text size"
                  className="h-7 px-2 rounded-md border border-current/20 font-semibold cursor-pointer"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
                  aria-label="Increase text size"
                  className="h-7 px-2 rounded-md border border-current/20 font-semibold cursor-pointer"
                >
                  A+
                </button>
                <button
                  type="button"
                  onClick={() => setLineSpacing((s) => (s === 'relaxed' ? 'normal' : 'relaxed'))}
                  className="h-7 px-2 rounded-md border border-current/20 cursor-pointer"
                >
                  {lineSpacing === 'relaxed' ? 'Relaxed' : 'Compact'}
                </button>
              </div>
              <div className="flex items-center gap-1">
                {(['light', 'paper', 'dark'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    data-testid={`reader-theme-${t}`}
                    onClick={() => changeReadingTheme(t)}
                    aria-pressed={readingTheme === t}
                    className={`h-7 px-2.5 rounded-md border capitalize cursor-pointer ${
                      readingTheme === t
                        ? t === 'paper'
                          ? 'border-[#19594D] bg-[#EFE4CC] text-[#154F44] font-bold'
                          : 'border-[#0F6B66] font-bold'
                        : 'border-current/20 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {t === 'paper' ? 'Paper & Ink' : t}
                  </button>
                ))}
              </div>
            </div>

            {showOriginalPdf && currentPdfUrl ? (
              <iframe
                src={currentPdfUrl}
                title={`${activeBook.title} PDF`}
                className="w-full h-[65vh] rounded-xl border border-current/15"
              />
            ) : (
              <>
                <header className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        isPaperSurface ? 'text-[#19594D]' : 'text-[#0F6B66] dark:text-[#72C8C0]'
                      }`}
                    >
                      {currentPage.chapter}
                    </div>
                    {hasCustomLens && (
                      <span
                        data-testid="reader-active-lens-label"
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          isPaperSurface
                            ? 'border-[#19594D]/30 bg-[#E9EFE4]/75 text-[#154F44]'
                            : 'border-[#0F6B66]/30 bg-[#E6F3F1]/70 dark:bg-[#084E4A]/45 text-[#084E4A] dark:text-[#CCF5EF]'
                        }`}
                      >
                        {activeLensLabel}
                      </span>
                    )}
                  </div>
                  <h3 className={`text-xl font-bold ${isPaperSurface ? 'font-serif text-[#231A11]' : 'font-headline'}`}>
                    {currentPage.section}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] opacity-75">
                    <span>Page {currentPage.pageNumber} of {activePages.length}</span>
                    {currentPage.ocrRequired && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                        Needs OCR review
                      </span>
                    )}
                    {!currentPage.ocrVerified && !currentPage.ocrRequired && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                        OCR {currentPage.ocrConfidence}% — unverified
                      </span>
                    )}
                  </div>
                </header>

                <StudyLensRenderer
                  sectionTitle={currentPage.section}
                  chapterTitle={currentPage.chapter}
                  text={currentPage.text}
                  prefs={studyLens}
                  fontScale={fontScale}
                  lineSpacing={lineSpacing}
                  isPaper={isPaperSurface}
                />
              </>
            )}

            {/* Private Highlights & Notes */}
            <div className="pt-4 border-t border-current/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold inline-flex items-center gap-1.5">
                  <Highlighter className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
                  <span>Private notes on page {currentPage.pageNumber}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowNoteComposer((v) => !v)}
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] cursor-pointer"
                >
                  {showNoteComposer ? 'Cancel' : '+ Add note'}
                </button>
              </div>
              {showNoteComposer && (
                <div className="rounded-xl border border-current/15 p-3 space-y-2">
                  <input
                    type="text"
                    value={highlightDraft}
                    onChange={(e) => setHighlightDraft(e.target.value)}
                    placeholder="Short highlighted quote (optional)"
                    className="w-full h-8 px-2.5 rounded-lg border border-current/20 bg-transparent text-xs"
                  />
                  <textarea
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Your private revision note (visible only to you)"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-current/20 bg-transparent text-xs"
                  />
                  <button
                    type="button"
                    onClick={addPrivateAnnotation}
                    className="h-8 px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save private note
                  </button>
                </div>
              )}
              {pageAnnotations.map((ann) => (
                <div key={ann.id} className="rounded-lg border border-[#0F6B66]/25 bg-[#E6F3F1]/40 dark:bg-[#084E4A]/25 p-2.5 text-xs flex justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="italic opacity-80 truncate">“{ann.highlightText}”</div>
                    {ann.note && <div className="font-medium">{ann.note}</div>}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={() => persist({ ...state, annotations: state.annotations.filter((a) => a.id !== ann.id) })}
                    className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Page Navigation */}
            <div className="flex items-center justify-between pt-3 border-t border-current/10">
              <button
                type="button"
                disabled={currentPage.pageNumber <= 1}
                onClick={() => goToPage(currentPage.pageNumber - 1)}
                className="h-9 px-3 rounded-lg border border-current/20 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Prev page
              </button>
              <span className="text-xs font-semibold">
                {currentPage.pageNumber} / {activePages.length}
              </span>
              <button
                type="button"
                disabled={currentPage.pageNumber >= activePages.length}
                onClick={() => goToPage(currentPage.pageNumber + 1)}
                className="h-9 px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                Next page <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* Side RAG Chat Drawer */}
          {ragOpen && (
            <RagChatPanel
              ragScope={ragScope}
              setRagScope={setRagScope}
              ragMode={ragMode}
              setRagMode={setRagMode}
              ragQuery={ragQuery}
              setRagQuery={setRagQuery}
              ragHistory={ragHistory}
              onSubmit={submitRagQuestion}
              onJumpToCitation={jumpToCitation}
              onClose={() => setRagOpen(false)}
              activeBookTitle={activeBook.title}
              activeLensLabel={hasCustomLens ? activeLensLabel : undefined}
            />
          )}
        </div>
      </div>
    );
  }

  // ==================== CATALOGUE & GLOBAL RAG VIEW ====================
  return (
    <div data-testid="medical-library-view" className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Medical Knowledge Library</span>
          </div>
          <h1 className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5">
            Read, search &amp; ask authorized references
          </h1>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-1">
            Open-licence study notes across all 9 clinical departments. Every answer cites the exact book and page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRagOpen((v) => !v)}
            data-testid="library-toggle-rag-btn"
            className="h-9 px-3.5 rounded-xl bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ragOpen ? 'Hide Ask Library' : 'Ask Library'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowUpload((v) => !v)}
            data-testid="library-upload-btn"
            className="h-9 px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add book</span>
          </button>
        </div>
      </header>

      <div
        role="note"
        data-testid="library-local-mode-note"
        className="rounded-xl border border-[#DCE7E6] dark:border-[#263B46] bg-[#F2F7F6] dark:bg-[#112028] px-3.5 py-2 text-xs text-[#354B57] dark:text-[#C5D5DE] flex items-center gap-2"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
        <span>
          Local mode active — uploaded books, bookmarks, notes, and chat history stay on this device until cloud sync is configured.
        </span>
      </div>

      {/* Inline Upload Form (Authorized PDF / TXT / MD only) */}
      {showUpload && (
        <form
          onSubmit={handleUploadSubmit}
          data-testid="library-upload-form"
          className="rounded-2xl border border-[#0F6B66]/30 bg-white dark:bg-[#112028] p-4 sm:p-5 space-y-3 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Add authorized PDF, Markdown, or text study reference
            </h2>
            <button type="button" onClick={() => setShowUpload(false)} aria-label="Close upload form" className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Upload only open-licence, public-domain, or personally permitted study materials. Uploaded PDFs are scanned locally for active scripts and checked for duplicates.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Book / Note title *"
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            />
            <input
              type="text"
              required
              value={uploadAuthor}
              onChange={(e) => setUploadAuthor(e.target.value)}
              placeholder="Author / Source *"
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            />
            <input
              type="text"
              value={uploadEdition}
              onChange={(e) => setUploadEdition(e.target.value)}
              placeholder="Edition"
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            />
            <select
              value={uploadSpecialty}
              onChange={(e) => setUploadSpecialty(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            >
              {specialties.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <select
              value={uploadLicense}
              onChange={(e) => setUploadLicense(e.target.value as BookLicenseStatus)}
              className="h-9 px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            >
              {Object.entries(LICENSE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={uploadPermission}
              onChange={(e) => setUploadPermission(e.target.value)}
              placeholder="Licence / permission note (e.g. Personal class notes) *"
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 px-3 h-9 rounded-lg border border-dashed border-[#0F6B66] text-[#0F6B66] font-semibold cursor-pointer">
              <FileText className="w-3.5 h-3.5" />
              <span>{uploadFile ? uploadFile.name : 'Choose PDF / TXT / MD'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                className="sr-only"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <span className="text-[#526571]">or paste study text below:</span>
          </div>
          {!uploadFile && (
            <textarea
              rows={3}
              value={uploadText}
              onChange={(e) => setUploadText(e.target.value)}
              placeholder="# Chapter 1&#10;Paste your authorized Markdown or plain text notes here…"
              className="w-full p-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
            />
          )}
          {uploadError && (
            <div className="text-xs font-semibold text-[#B64A42] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{uploadError}</span>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="h-9 px-3 rounded-lg border border-[#DFE7E7] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="h-9 px-4 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{uploading ? 'Indexing…' : 'Validate & index'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Search + Department Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#526571] absolute left-3 top-2.5" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books by title, specialty, author, or topic…"
            aria-label="Search medical library"
            data-testid="library-search-input"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm"
          />
        </div>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          aria-label="Filter books by specialty"
          className="h-10 px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm cursor-pointer"
        >
          <option value="all">All specialties ({publishedBooks.length})</option>
          {specialties.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className={`grid gap-4 ${ragOpen ? 'lg:grid-cols-[1fr_360px]' : 'grid-cols-1'}`}>
        {/* Books Grid */}
        <section className="grid sm:grid-cols-2 gap-3.5 content-start">
          {filteredBooks.map((book) => {
            const prog = state.progress[book.id];
            return (
              <article
                key={book.id}
                data-testid={`library-book-card-${book.id}`}
                className="rounded-2xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-4 flex flex-col justify-between gap-3 hover:border-[#0F6B66]/55 transition-colors shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                      {book.specialty}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#F1F5F5] dark:bg-[#1A2D37] text-[#364B57] dark:text-[#C5D8DE] font-medium">
                      {book.edition}
                    </span>
                  </div>
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    {book.title}
                  </h2>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] line-clamp-2">
                    {book.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#526571] dark:text-[#90A8B2]">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#0F6B66]" aria-hidden="true" />
                      {LICENSE_LABELS[book.licenseStatus]}
                    </span>
                    <span>· {book.pageCount} page(s)</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#EDF2F2] dark:border-[#1E323D]">
                  {prog && (
                    <div className="flex items-center gap-2 text-[11px] text-[#526571]">
                      <div className="flex-1 h-1 rounded-full bg-[#E6ECEC] dark:bg-[#1E323D] overflow-hidden">
                        <div className="h-full bg-[#0F6B66]" style={{ width: `${prog.percentComplete}%` }} />
                      </div>
                      <span>{prog.percentComplete}%</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openBook(book, prog?.lastPage ?? 1)}
                      data-testid={`open-book-${book.id}`}
                      className="flex-1 h-9 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold cursor-pointer"
                    >
                      {prog && prog.lastPage > 1 ? `Resume p.${prog.lastPage}` : 'Read book'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBookId(book.id);
                        setRagScope('book');
                        setRagOpen(true);
                      }}
                      className="h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
                      <span>Ask</span>
                    </button>
                    {book.id.startsWith('book_local_') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLocalBook(book)}
                        aria-label={`Remove ${book.title}`}
                        data-testid={`delete-local-book-${book.id}`}
                        className="h-9 px-2.5 rounded-lg border border-[#B64A42]/35 text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#5C1C18]/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {filteredBooks.length === 0 && (
            <div className="sm:col-span-2 rounded-2xl border border-dashed border-[#CBD6D8] dark:border-[#263B46] p-8 text-center text-sm text-[#526571]">
              No matching books found. Try clearing your search or switching specialty filter.
            </div>
          )}
        </section>

        {/* Global Ask Library RAG Panel */}
        {ragOpen && (
          <RagChatPanel
            ragScope={ragScope}
            setRagScope={setRagScope}
            ragMode={ragMode}
            setRagMode={setRagMode}
            ragQuery={ragQuery}
            setRagQuery={setRagQuery}
            ragHistory={ragHistory}
            onSubmit={submitRagQuestion}
            onJumpToCitation={jumpToCitation}
            onClose={() => setRagOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

interface RagChatPanelProps {
  ragScope: 'book' | 'specialty' | 'library';
  setRagScope: (scope: 'book' | 'specialty' | 'library') => void;
  ragMode: AiGovernanceMode;
  setRagMode: (mode: AiGovernanceMode) => void;
  ragQuery: string;
  setRagQuery: (q: string) => void;
  ragHistory: Array<{ id: string; query: string; payload: RagAnswerPayload }>;
  onSubmit: (override?: string) => void;
  onJumpToCitation: (bookId: string, pageNumber: number) => void;
  onClose: () => void;
  activeBookTitle?: string;
  activeLensLabel?: string;
}

const RagChatPanel: React.FC<RagChatPanelProps> = ({
  ragScope,
  setRagScope,
  ragMode,
  setRagMode,
  ragQuery,
  setRagQuery,
  ragHistory,
  onSubmit,
  onJumpToCitation,
  onClose,
  activeBookTitle,
  activeLensLabel,
}) => (
  <aside
    data-testid="rag-chat-panel"
    aria-label="Ask indexed medical books"
    className="rounded-2xl border border-[#0F6B66]/30 bg-white dark:bg-[#112028] flex flex-col max-h-[78vh] shadow-sm overflow-hidden h-fit"
  >
    <div className="p-3.5 border-b border-[#DFE7E7] dark:border-[#263B46] space-y-2.5 bg-[#F4FAF9] dark:bg-[#0E2428]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] leading-tight">Ask Library</h3>
            {activeLensLabel && (
              <p className="text-[10px] text-[#0F6B66] dark:text-[#72C8C0] truncate">
                Study view: {activeLensLabel}
              </p>
            )}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Ask Library" className="cursor-pointer p-1">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Governance Selector — Mode C Locked OFF */}
      <div className="flex items-center gap-1 text-[10px]">
        <button
          type="button"
          onClick={() => setRagMode('mode_a_learning')}
          className={`flex-1 py-1 px-2 rounded-md border font-semibold cursor-pointer ${
            ragMode === 'mode_a_learning'
              ? 'border-[#0F6B66] bg-[#0F6B66] text-white'
              : 'border-[#CBD6D8] dark:border-[#2E4654]'
          }`}
        >
          Mode A · Study Q&amp;A
        </button>
        <button
          type="button"
          onClick={() => setRagMode('mode_b_synthetic_case')}
          className={`flex-1 py-1 px-2 rounded-md border font-semibold cursor-pointer ${
            ragMode === 'mode_b_synthetic_case'
              ? 'border-[#0F6B66] bg-[#0F6B66] text-white'
              : 'border-[#CBD6D8] dark:border-[#2E4654]'
          }`}
        >
          Mode B · Synthetic
        </button>
        <button
          type="button"
          onClick={() => setRagMode('mode_c_cds_locked')}
          title="Disabled pending regulatory, legal, and clinical validation"
          className={`py-1 px-2 rounded-md border font-semibold inline-flex items-center gap-0.5 cursor-pointer ${
            ragMode === 'mode_c_cds_locked'
              ? 'border-[#B64A42] bg-[#FCEDEA] text-[#7A2822]'
              : 'border-[#CBD6D8] dark:border-[#2E4654] opacity-70'
          }`}
        >
          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
          <span>CDS</span>
        </button>
      </div>

      {/* Scope Picker */}
      <div className="flex items-center gap-1.5 text-[11px]">
        {activeBookTitle && (
          <button
            type="button"
            onClick={() => setRagScope('book')}
            className={`px-2 py-0.5 rounded-md border cursor-pointer ${
              ragScope === 'book' ? 'border-[#0F6B66] bg-[#E6F3F1] text-[#084E4A] font-semibold' : 'border-[#CBD6D8]'
            }`}
          >
            This book
          </button>
        )}
        <button
          type="button"
          onClick={() => setRagScope('specialty')}
          className={`px-2 py-0.5 rounded-md border cursor-pointer ${
            ragScope === 'specialty' ? 'border-[#0F6B66] bg-[#E6F3F1] text-[#084E4A] font-semibold' : 'border-[#CBD6D8]'
          }`}
        >
          Specialty
        </button>
        <button
          type="button"
          onClick={() => setRagScope('library')}
          className={`px-2 py-0.5 rounded-md border cursor-pointer ${
            ragScope === 'library' ? 'border-[#0F6B66] bg-[#E6F3F1] text-[#084E4A] font-semibold' : 'border-[#CBD6D8]'
          }`}
        >
          All library
        </button>
      </div>
    </div>

    <div className="p-3 space-y-3 overflow-y-auto flex-1 min-h-[200px] max-h-[420px]">
      {ragHistory.length === 0 && (
        <div className="space-y-2">
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Answers are retrieved strictly from indexed books with clickable page citations.
          </p>
          <div className="space-y-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => onSubmit(qp)}
                className="w-full text-left text-[11px] px-2.5 py-2 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>
        </div>
      )}

      {ragHistory.map((item) => (
        <div key={item.id} className="space-y-2 text-xs">
          <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] p-2.5 font-semibold">
            {item.query}
          </div>
          <div
            data-testid="rag-answer-card"
            className={`rounded-xl border p-3 space-y-2 ${
              item.payload.refused
                ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/30'
                : 'border-[#DFE7E7] dark:border-[#263B46] bg-[#FAFCFC] dark:bg-[#0D1A21]'
            }`}
          >
            {item.payload.injectionWarnings.length > 0 && (
              <div className="text-[11px] font-semibold text-[#B64A42] flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Untrusted instruction pattern neutralized.</span>
              </div>
            )}
            {item.payload.refused ? (
              <p className="text-amber-900 dark:text-amber-200 font-medium">
                {item.payload.refusalReason}
              </p>
            ) : (
              <>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F6B66] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Retrieved source excerpts</span>
                </div>
                <p className="whitespace-pre-line text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
                  {item.payload.retrievedFactsSummary}
                </p>
                <div className="pt-1.5 border-t border-[#DFE7E7] dark:border-[#263B46] space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#526571]">
                    Educational note
                  </div>
                  <p className="text-[#364B57] dark:text-[#B8C7CF] leading-relaxed">
                    {item.payload.educationalExplanation}
                  </p>
                </div>
              </>
            )}

            {item.payload.conflicts.length > 0 && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-2 text-[11px] text-amber-900 dark:text-amber-200">
                <strong>Source comparison note:</strong> {item.payload.conflicts[0].note}
              </div>
            )}

            {item.payload.citations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.payload.citations.map((c) => (
                  <button
                    key={c.chunkId}
                    type="button"
                    onClick={() => onJumpToCitation(c.bookId, c.pageNumber)}
                    className="px-2 py-1 rounded-md border border-[#0F6B66]/35 bg-white dark:bg-[#112028] text-[10px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] cursor-pointer"
                  >
                    {c.bookTitle} ({c.edition}) · p.{c.pageNumber}
                  </button>
                ))}
              </div>
            )}
            <p className="text-[10px] text-[#526571] dark:text-[#90A8B2]">{item.payload.disclaimer}</p>
          </div>
        </div>
      ))}
    </div>

    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="p-2.5 border-t border-[#DFE7E7] dark:border-[#263B46] flex items-center gap-2"
    >
      <input
        type="text"
        value={ragQuery}
        onChange={(e) => setRagQuery(e.target.value)}
        placeholder="Ask about a topic or chapter…"
        aria-label="Ask a question about indexed medical books"
        data-testid="rag-question-input"
        className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs"
      />
      <button
        type="submit"
        aria-label="Send question"
        data-testid="rag-send-btn"
        className="h-9 px-3 rounded-lg bg-[#0F6B66] text-white inline-flex items-center justify-center cursor-pointer"
      >
        <Send className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </form>
  </aside>
);
