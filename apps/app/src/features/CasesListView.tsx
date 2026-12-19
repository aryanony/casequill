import React, { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { evaluateCompleteness } from '@casequill/domain';
import type {
  CaseType,
  ConflictResolutionChoice,
  LocalCaseRecord,
} from '@casequill/schemas';
import { getTemplateById, PRIMARY_SYNTHETIC_CASE, SYNTHETIC_CASES } from '@casequill/templates';
import { Button, EmptyState, SaveStateIndicator, SelectDropdown } from '@casequill/ui';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Copy,
  CopyPlus,
  FilePlus2,
  GitMerge,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { ConflictResolverModal } from '../components/ConflictResolverModal.tsx';
import { ContextActionMenu } from '../components/interactions/ContextActionMenu.tsx';
import { InteractionHintBanner } from '../components/interactions/InteractionHintBanner.tsx';
import { useInteractionPreferences } from '../hooks/useInteractionPreferences.ts';
import {
  evaluateHorizontalSwipe,
  evaluatePullToRefresh,
  triggerHapticFeedback,
} from '../lib/interaction-manager.ts';

export interface CasesListViewProps {
  localCases: LocalCaseRecord[];
  onCreateCase: (type: CaseType) => void;
  onOpenDepartmentPicker?: () => void;
  onOpenCase: (caseId: string) => void;
  onOpenSyntheticSample: (sampleId?: string) => void;
  onCloneSyntheticSample: (sampleId?: string) => void;
  onDuplicateCase: (caseId: string) => void;
  onArchiveCase: (caseId: string) => void;
  onRestoreCase: (caseId: string) => void;
  onDeleteCase: (caseId: string) => void;
  onConflictResolved?: (result: {
    primaryCase: LocalCaseRecord;
    choice: ConflictResolutionChoice;
  }) => Promise<void> | void;
  onRefreshList?: () => Promise<void> | void;
  onOpenShortcutsGuide?: () => void;
}

type FilterKey = 'all' | 'long' | 'short' | 'quick' | 'ready' | 'in_progress' | 'archived';
type SortKey = 'updated_desc' | 'updated_asc' | 'ref_asc';

type CompletenessReport = ReturnType<typeof evaluateCompleteness>;

interface CaseListCardProps {
  item: LocalCaseRecord;
  resolvedFields: number;
  totalFields: number;
  isDeleting: boolean;
  isSelected: boolean;
  isSwiped: boolean;
  onSelect: (caseId: string) => void;
  onOpen: (caseId: string) => void;
  onDuplicate: (caseId: string) => void;
  onArchive: (caseId: string) => void;
  onRestore: (caseId: string) => void;
  onDelete: (caseId: string) => void;
  onToggleConfirmDelete: (caseId: string | null) => void;
  onSetSwiped: (caseId: string | null) => void;
  onOpenContextMenu: (x: number, y: number, item: LocalCaseRecord) => void;
  onOpenConflictResolver: (item: LocalCaseRecord) => void;
  onTouchStartCard: (item: LocalCaseRecord, e: React.TouchEvent<HTMLElement>) => void;
  onTouchMoveCard: (e: React.TouchEvent<HTMLElement>) => void;
  onTouchEndCard: (item: LocalCaseRecord, isSwiped: boolean, e: React.TouchEvent<HTMLElement>) => void;
}

const CaseListCard = React.memo<CaseListCardProps>(
  ({
    item,
    resolvedFields,
    totalFields,
    isDeleting,
    isSelected,
    isSwiped,
    onSelect,
    onOpen,
    onDuplicate,
    onArchive,
    onRestore,
    onDelete,
    onToggleConfirmDelete,
    onSetSwiped,
    onOpenContextMenu,
    onOpenConflictResolver,
    onTouchStartCard,
    onTouchMoveCard,
    onTouchEndCard,
  }) => {
    const isArchived = item.status === 'archived';
    return (
      <article
        data-testid={`case-card-${item.caseRef}`}
        onMouseEnter={() => onSelect(item.id)}
        onDoubleClick={() => onOpen(item.id)}
        onContextMenu={(e) => {
          e.preventDefault();
          onSelect(item.id);
          onOpenContextMenu(e.clientX, e.clientY, item);
        }}
        onTouchStart={(e) => onTouchStartCard(item, e)}
        onTouchMove={onTouchMoveCard}
        onTouchEnd={(e) => onTouchEndCard(item, isSwiped, e)}
        className={`cq-list-item-virtual rounded-2xl bg-white dark:bg-[#112028] border p-4 flex flex-col gap-3 transition-colors ${
          isSelected
            ? 'border-[#0F6B66] dark:border-[#72C8C0]'
            : 'border-[#DFE7E7] dark:border-[#263B46]'
        }`}
      >
        {isSwiped && (
          <div
            data-testid={`swipe-actions-${item.caseRef}`}
            className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <span className="font-semibold text-[#084E4A] dark:text-[#D2F2EE]">
              Quick non-destructive actions
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onDuplicate(item.id);
                  onSetSwiped(null);
                }}
                className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] font-semibold"
              >
                Make Copy
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isArchived) onRestore(item.id);
                  else onArchive(item.id);
                  onSetSwiped(null);
                }}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#0F6B66] text-white font-semibold"
              >
                {isArchived ? 'Restore' : 'Archive'}
              </button>
              <button
                type="button"
                onClick={() => onSetSwiped(null)}
                className="min-h-[34px] px-2 rounded-lg text-[#526571] dark:text-[#CBD7DD] font-semibold"
              >
                Hide
              </button>
            </div>
          </div>
        )}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <button
            type="button"
            onFocus={() => onSelect(item.id)}
            onClick={() => onOpen(item.id)}
            className="text-left flex-1 min-w-[180px] group"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                {item.caseRef}
              </span>
              <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                · {getTemplateById(item.templateId).departmentName} · {getTemplateById(item.templateId).name}
              </span>
              <span className="text-xs text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                · {resolvedFields}/{totalFields} items
              </span>
            </div>
            <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] group-hover:text-[#0F6B66] dark:group-hover:text-[#72C8C0] mt-1">
              {item.title.trim() || 'Untitled draft on this phone'}
            </h3>
          </button>

          <SaveStateIndicator state={item.saveState} />
        </div>

        {/* Clearly Labeled Action Buttons (No Mystery Icon-Only Controls) */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60">
          <button
            type="button"
            onClick={() => onOpen(item.id)}
            className="cq-press min-h-[38px] px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold"
          >
            Open Draft
          </button>

          <div className="flex items-center gap-1.5 flex-wrap">
            {item.saveState === 'conflict_saved_as_copy' && (
              <button
                type="button"
                onClick={() => onOpenConflictResolver(item)}
                data-testid={`resolve-conflict-btn-${item.caseRef}`}
                className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#FFF4DF] dark:bg-[#4D2E04] border border-[#C98A2B]/45 text-xs font-semibold text-[#6B4208] dark:text-[#FFF4DF] cursor-pointer"
              >
                <GitMerge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Resolve Conflict</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onDuplicate(item.id)}
              aria-label={`Duplicate draft ${item.caseRef}`}
              className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] transition-colors"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Copy</span>
            </button>
            {isArchived ? (
              <button
                type="button"
                onClick={() => onRestore(item.id)}
                aria-label={`Restore draft ${item.caseRef}`}
                className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] transition-colors"
              >
                <ArchiveRestore className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Restore</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onArchive(item.id)}
                aria-label={`Archive draft ${item.caseRef}`}
                className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#7A4B06] hover:bg-[#FFF4DF] dark:hover:bg-[#4D2E04]/50 transition-colors"
              >
                <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Archive</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleConfirmDelete(isDeleting ? null : item.id)}
              aria-label={`Delete draft ${item.caseRef}`}
              className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#5C1C18]/50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {isDeleting && (
          <div className="rounded-xl bg-[#FCEDEA] dark:bg-[#5C1C18]/60 border border-[#B64A42]/35 p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <span className="flex-1 min-w-[200px] text-xs font-medium text-[#8C261F] dark:text-[#FECACA] inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Move {item.caseRef} to Recently Deleted Trash? Recoverable for 30 days in Account →
                Storage Centre.
              </span>
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onToggleConfirmDelete(null)}
              >
                Keep Draft
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onDelete(item.id);
                  onToggleConfirmDelete(null);
                }}
              >
                Yes, Delete
              </Button>
            </div>
          </div>
        )}
      </article>
    );
  },
);
CaseListCard.displayName = 'CaseListCard';

export const CasesListView: React.FC<CasesListViewProps> = ({
  localCases,
  onCreateCase,
  onOpenDepartmentPicker,
  onOpenCase,
  onOpenSyntheticSample,
  onCloneSyntheticSample,
  onDuplicateCase,
  onArchiveCase,
  onRestoreCase,
  onDeleteCase,
  onConflictResolved,
  onRefreshList,
  onOpenShortcutsGuide,
}) => {
  const { caps, prefs, dismissHint } = useInteractionPreferences();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated_desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [swipedCaseId, setSwipedCaseId] = useState<string | null>(null);
  const [pullProgress, setPullProgress] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [conflictModalPair, setConflictModalPair] = useState<{
    originalCase: LocalCaseRecord;
    conflictCopy: LocalCaseRecord;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    item: LocalCaseRecord;
  } | null>(null);

  const findConflictOriginal = (conflictCopy: LocalCaseRecord): LocalCaseRecord => {
    const cleanTitle = conflictCopy.title.replace(/\s*\[Conflict copy\]$/i, '').trim().toLowerCase();
    const cleanRef = conflictCopy.caseRef.replace(/-CONFLICT.*$/i, '').toLowerCase();
    return (
      localCases.find(
        (c) =>
          c.id !== conflictCopy.id &&
          c.saveState !== 'conflict_saved_as_copy' &&
          ((cleanTitle && c.title.trim().toLowerCase() === cleanTitle) ||
            (cleanRef && c.caseRef.toLowerCase() === cleanRef)),
      ) ??
      localCases.find((c) => c.id !== conflictCopy.id && c.saveState !== 'conflict_saved_as_copy') ??
      conflictCopy
    );
  };

  const pullStartRef = useRef<{ x: number; y: number } | null>(null);
  const cardTouchRef = useRef<{ id: string; x: number; y: number; ts: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const triggerListRefresh = async () => {
    if (!onRefreshList || isRefreshing) return;
    setIsRefreshing(true);
    triggerHapticFeedback('light', prefs);
    try {
      await onRefreshList();
    } finally {
      window.setTimeout(() => setIsRefreshing(false), 320);
    }
  };

  const handleOpenConflictResolver = useCallback(
    (conflictCopy: LocalCaseRecord) => {
      setConflictModalPair({
        originalCase: findConflictOriginal(conflictCopy),
        conflictCopy,
      });
    },
    [localCases],
  );

  const handleOpenContextMenu = useCallback((x: number, y: number, item: LocalCaseRecord) => {
    setContextMenu({ x, y, item });
  }, []);

  const handleTouchStartCard = useCallback(
    (item: LocalCaseRecord, e: React.TouchEvent<HTMLElement>) => {
      const t = e.touches[0];
      if (!t) return;
      cardTouchRef.current = {
        id: item.id,
        x: t.clientX,
        y: t.clientY,
        ts: Date.now(),
      };
      longPressTimerRef.current = window.setTimeout(() => {
        triggerHapticFeedback('medium', prefs);
        setSelectedCaseId(item.id);
        setContextMenu({ x: t.clientX, y: t.clientY, item });
        cardTouchRef.current = null;
      }, 520);
    },
    [prefs],
  );

  const handleTouchMoveCard = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const s = cardTouchRef.current;
    const t = e.touches[0];
    if (!s || !t) return;
    if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10 && longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleTouchEndCard = useCallback(
    (item: LocalCaseRecord, isSwiped: boolean, e: React.TouchEvent<HTMLElement>) => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      const s = cardTouchRef.current;
      const t = e.changedTouches[0];
      cardTouchRef.current = null;
      if (!s || !t) return;
      const dir = evaluateHorizontalSwipe({
        startX: s.x,
        startY: s.y,
        endX: t.clientX,
        endY: t.clientY,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        elapsedMs: Date.now() - s.ts,
      });
      if (dir === 'left') {
        triggerHapticFeedback('light', prefs);
        setSwipedCaseId(item.id);
      } else if (dir === 'right' && isSwiped) {
        setSwipedCaseId(null);
      }
    },
    [prefs],
  );

  const completenessByCaseId = useMemo(() => {
    const map = new Map<string, CompletenessReport>();
    for (const item of localCases) {
      map.set(item.id, evaluateCompleteness(getTemplateById(item.templateId), item.facts));
    }
    for (const sample of SYNTHETIC_CASES) {
      map.set(sample.id, evaluateCompleteness(getTemplateById(sample.templateId), sample.facts));
    }
    return map;
  }, [localCases]);

  const filteredCases = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const matched = localCases.filter((item) => {
      if (filter === 'archived') {
        if (item.status !== 'archived') return false;
      } else {
        if (item.status === 'archived') return false;
        if (filter === 'long' && item.caseType !== 'long') return false;
        if (filter === 'short' && item.caseType !== 'short') return false;
        if (filter === 'quick' && item.caseType !== 'quick') return false;
        if (filter === 'ready' && item.status !== 'ready') return false;
        if (filter === 'in_progress' && item.status === 'ready') return false;
      }

      if (!q) return true;
      return (
        item.caseRef.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.caseType.toLowerCase().includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'updated_asc') return a.updatedAt.localeCompare(b.updatedAt);
      if (sortBy === 'ref_asc') return a.caseRef.localeCompare(b.caseRef);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [localCases, deferredQuery, filter, sortBy]);

  const previewCase = useMemo<LocalCaseRecord | null>(() => {
    if (selectedCaseId) {
      const localMatch = filteredCases.find((c) => c.id === selectedCaseId);
      if (localMatch) return localMatch;
      const synMatch = SYNTHETIC_CASES.find((s) => s.id === selectedCaseId);
      if (synMatch) return synMatch;
    }
    return filteredCases[0] ?? SYNTHETIC_CASES[0] ?? null;
  }, [selectedCaseId, filteredCases]);

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: 'Active' },
    { key: 'long', label: 'Long case' },
    { key: 'short', label: 'Short case' },
    { key: 'quick', label: 'Quick note' },
    { key: 'ready', label: 'Ready' },
    { key: 'in_progress', label: 'In progress' },
    { key: 'archived', label: 'Archived' },
  ];

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 flex flex-col gap-5"
      onTouchStart={(e) => {
        if (window.scrollY > 2) return;
        const t = e.touches[0];
        if (!t) return;
        pullStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchMove={(e) => {
        const start = pullStartRef.current;
        const t = e.touches[0];
        if (!start || !t) return;
        const res = evaluatePullToRefresh(t.clientX - start.x, t.clientY - start.y, window.scrollY);
        setPullProgress(res.progress);
      }}
      onTouchEnd={() => {
        const shouldRefresh = pullProgress >= 1;
        pullStartRef.current = null;
        setPullProgress(0);
        if (shouldRefresh) {
          void triggerListRefresh();
        }
      }}
    >
      {/* Pull-to-Refresh Indicator (Touch + Accessible Status) */}
      {(pullProgress > 0.2 || isRefreshing) && (
        <div
          role="status"
          data-testid="cases-pull-refresh-indicator"
          className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE] px-3.5 py-2 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isRefreshing
              ? 'Refreshing local drafts...'
              : pullProgress >= 1
                ? 'Release to refresh drafts'
                : 'Pull down to refresh drafts'}
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <h1 className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Your Cases
          </h1>
          <p className="text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-relaxed">
            Saved on this phone. Use study codes only — never enter real patient names or phone
            numbers.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {onRefreshList && (
            <button
              type="button"
              onClick={() => void triggerListRefresh()}
              aria-label="Refresh saved cases list"
              data-testid="cases-refresh-btn"
              className="cq-press min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] inline-flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          )}
          {onOpenDepartmentPicker && (
            <Button
              variant="secondary"
              size="md"
              onClick={onOpenDepartmentPicker}
              data-testid="cases-open-departments-btn"
            >
              Departments (9)
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={() => onCreateCase('quick')}>
            + Quick Note
          </Button>
          <Button variant="secondary" size="md" onClick={() => onCreateCase('short')}>
            + Short Case
          </Button>
          <Button variant="primary" size="md" onClick={() => onCreateCase('long')}>
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Long Case</span>
          </Button>
        </div>
      </div>

      {onOpenShortcutsGuide && (
        <InteractionHintBanner
          hintId="cases-gestures"
          caps={caps}
          prefs={prefs}
          onDismiss={dismissHint}
          onOpenGuide={onOpenShortcutsGuide}
          touchText="Tip: Swipe left on a case card for quick Copy/Archive, press & hold for a quick menu, or pull down to refresh."
          desktopText="Tip: Right-click any case card for quick actions, double-click to open, or press ? for all shortcuts."
        />
      )}

      {/* Search, Sort & Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by case code (e.g. CQ-...) or title"
              aria-label="Search saved cases"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE]">Sort by</span>
            <SelectDropdown<SortKey>
              value={sortBy}
              onChange={(val) => setSortBy(val)}
              ariaLabel="Sort saved cases"
              testId="cases-sort-select"
              minWidthClass="min-w-[155px]"
              options={[
                { value: 'updated_desc', label: 'Newest first' },
                { value: 'updated_asc', label: 'Oldest first' },
                { value: 'ref_asc', label: 'Case code (A–Z)' },
              ]}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto cq-scroller-x pb-2" role="tablist">
          {filters.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`cq-press min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'cq-tab-active'
                    : 'bg-white/80 dark:bg-[#112028]/80 border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0EA5A0]/60 dark:hover:border-[#2DD4BF]/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Split-Pane on Desktop (lg+) with Golden Ratio 1.618:1 Proportions */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.618fr)_minmax(330px,1fr)] xl:grid-cols-[minmax(0,1.618fr)_minmax(360px,1fr)] gap-7 items-start">
        <div className="flex flex-col gap-5 min-w-0">
          {/* Local User Drafts */}
          <section aria-label="Your saved drafts" className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              {filter === 'archived' ? 'Archived drafts' : 'Drafts saved on this phone'} (
              {filteredCases.length})
            </h2>

            {filteredCases.length === 0 ? (
              <EmptyState
                illustration="empty-cases"
                title={
                  query.trim()
                    ? 'No drafts match your search'
                    : filter === 'archived'
                      ? 'No archived drafts yet'
                      : 'No saved drafts on this phone yet'
                }
                description={
                  query.trim()
                    ? 'Try clearing your search box or switching the filter above.'
                    : 'Start a fresh Medicine Long Case, Short Case, or Quick Note — or explore a ready practice sample below.'
                }
                primaryAction={
                  query.trim()
                    ? { label: 'Clear Search', onClick: () => setQuery('') }
                    : { label: 'Start a New Long Case', onClick: () => onCreateCase('long') }
                }
                secondaryAction={{
                  label: 'Explore Practice Sample',
                  onClick: () => onOpenSyntheticSample(PRIMARY_SYNTHETIC_CASE.id),
                }}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {filteredCases.map((item) => {
                  const report = completenessByCaseId.get(item.id);
                  return (
                    <CaseListCard
                      key={item.id}
                      item={item}
                      resolvedFields={report?.resolvedFields ?? 0}
                      totalFields={report?.totalFields ?? 0}
                      isDeleting={confirmDeleteId === item.id}
                      isSelected={previewCase?.id === item.id}
                      isSwiped={swipedCaseId === item.id}
                      onSelect={setSelectedCaseId}
                      onOpen={onOpenCase}
                      onDuplicate={onDuplicateCase}
                      onArchive={onArchiveCase}
                      onRestore={onRestoreCase}
                      onDelete={onDeleteCase}
                      onToggleConfirmDelete={setConfirmDeleteId}
                      onSetSwiped={setSwipedCaseId}
                      onOpenContextMenu={handleOpenContextMenu}
                      onOpenConflictResolver={handleOpenConflictResolver}
                      onTouchStartCard={handleTouchStartCard}
                      onTouchMoveCard={handleTouchMoveCard}
                      onTouchEndCard={handleTouchEndCard}
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* Bundled Immutable Synthetic Samples (Long + Short) */}
          <section aria-label="Bundled synthetic samples" className="flex flex-col gap-2.5 pt-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              Ready Practice Samples (Read-Only)
            </h2>
            <div className="flex flex-col gap-2.5">
              {SYNTHETIC_CASES.map((sample) => (
                <article
                  key={sample.id}
                  onMouseEnter={() => setSelectedCaseId(sample.id)}
                  className={`rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    previewCase?.id === sample.id
                      ? 'border-[#0F6B66] dark:border-[#72C8C0]'
                      : 'border-[#DFE7E7] dark:border-[#263B46]'
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] text-[11px] font-semibold">
                        SYNTHETIC — NOT A REAL PATIENT
                      </span>
                      <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                        {sample.caseRef}
                      </span>
                    </div>
                    <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {sample.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onOpenSyntheticSample(sample.id)}
                    >
                      Explore
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onCloneSyntheticSample(sample.id)}
                    >
                      <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Make Copy</span>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* Desktop Right Split-Pane Live Case Preview */}
        {previewCase && (
          <aside
            aria-label="Selected case summary"
            data-testid="cases-split-preview"
            className="hidden lg:flex flex-col gap-4 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sticky top-20"
          >
            {(() => {
              const tpl = getTemplateById(previewCase.templateId);
              const report =
                completenessByCaseId.get(previewCase.id) ??
                evaluateCompleteness(tpl, previewCase.facts);
              return (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                        {previewCase.caseRef}
                      </span>
                      <SaveStateIndicator state={previewCase.saveState} />
                    </div>
                    <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {previewCase.title.trim() || 'Untitled draft on this phone'}
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                      {tpl.departmentName} · {tpl.name} (Draft v{tpl.version})
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
                      <div className="text-[#526571] dark:text-[#A3B4BE]">Items Recorded</div>
                      <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5 tabular-nums">
                        {report.resolvedFields}/{report.totalFields}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-2.5">
                      <div className="text-[#526571] dark:text-[#A3B4BE]">Left to Check</div>
                      <div className="font-mono-code text-base font-bold text-[#172B36] dark:text-[#E2ECEF] mt-0.5 tabular-nums">
                        {report.unresolvedItems.length}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                      Sections Overview
                    </div>
                    <div className="divide-y divide-[#DFE7E7] dark:divide-[#263B46] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs">
                      {report.sections.slice(0, 6).map((sec) => (
                        <div
                          key={sec.section.id}
                          className="px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-[#172B36] dark:text-[#E2ECEF] truncate">
                            {sec.section.shortTitle}
                          </span>
                          <span className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE] tabular-nums shrink-0">
                            {sec.resolvedFields}/{sec.totalFields}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      variant="primary"
                      className="w-full"
                      onClick={() =>
                        previewCase.isSyntheticSample
                          ? onOpenSyntheticSample(previewCase.id)
                          : onOpenCase(previewCase.id)
                      }
                    >
                      {previewCase.isSyntheticSample ? 'Explore Practice Case' : 'Open Case Workspace'}
                    </Button>
                    {previewCase.isSyntheticSample ? (
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => onCloneSyntheticSample(previewCase.id)}
                      >
                        Make My Own Editable Copy
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => onDuplicateCase(previewCase.id)}
                      >
                        Make a Copy
                      </Button>
                    )}
                  </div>
                </>
              );
            })()}
          </aside>
        )}
      </div>

      {/* Accessible Desktop Right-Click & Mobile Long-Press Contextual Menu */}
      <ContextActionMenu
        open={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        title={contextMenu ? `${contextMenu.item.caseRef} Quick Actions` : ''}
        onClose={() => setContextMenu(null)}
        items={
          contextMenu
            ? [
                {
                  id: 'open',
                  label: 'Open Draft',
                  hint: 'Enter',
                  onSelect: () => onOpenCase(contextMenu.item.id),
                },
                {
                  id: 'duplicate',
                  label: 'Make Editable Copy',
                  onSelect: () => onDuplicateCase(contextMenu.item.id),
                },
                contextMenu.item.status === 'archived'
                  ? {
                      id: 'restore',
                      label: 'Restore to Active Drafts',
                      onSelect: () => onRestoreCase(contextMenu.item.id),
                    }
                  : {
                      id: 'archive',
                      label: 'Archive Draft (Undoable)',
                      onSelect: () => onArchiveCase(contextMenu.item.id),
                    },
                ...(onOpenShortcutsGuide
                  ? [
                      {
                        id: 'shortcuts',
                        label: 'Shortcuts & Gestures Guide',
                        hint: '?',
                        onSelect: onOpenShortcutsGuide,
                      },
                    ]
                  : []),
              ]
            : []
        }
      />

      {conflictModalPair && (
        <ConflictResolverModal
          open={Boolean(conflictModalPair)}
          originalCase={conflictModalPair.originalCase}
          conflictCopy={conflictModalPair.conflictCopy}
          onClose={() => setConflictModalPair(null)}
          onResolved={async (res) => {
            setConflictModalPair(null);
            await onConflictResolved?.(res);
          }}
        />
      )}
    </div>
  );
};
