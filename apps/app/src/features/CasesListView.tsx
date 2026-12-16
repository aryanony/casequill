import React, { useMemo, useRef, useState } from 'react';
import { evaluateCompleteness } from '@casequill/domain';
import type { CaseType, LocalCaseRecord } from '@casequill/schemas';
import { getTemplateById, PRIMARY_SYNTHETIC_CASE, SYNTHETIC_CASES } from '@casequill/templates';
import { Button, EmptyState, SaveStateIndicator } from '@casequill/ui';
import {
  Archive,
  ArchiveRestore,
  Copy,
  CopyPlus,
  FilePlus2,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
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
  onOpenCase: (caseId: string) => void;
  onOpenSyntheticSample: (sampleId?: string) => void;
  onCloneSyntheticSample: (sampleId?: string) => void;
  onDuplicateCase: (caseId: string) => void;
  onArchiveCase: (caseId: string) => void;
  onRestoreCase: (caseId: string) => void;
  onDeleteCase: (caseId: string) => void;
  onRefreshList?: () => Promise<void> | void;
  onOpenShortcutsGuide?: () => void;
}

type FilterKey = 'all' | 'long' | 'short' | 'quick' | 'ready' | 'in_progress' | 'archived';
type SortKey = 'updated_desc' | 'updated_asc' | 'ref_asc';

export const CasesListView: React.FC<CasesListViewProps> = ({
  localCases,
  onCreateCase,
  onOpenCase,
  onOpenSyntheticSample,
  onCloneSyntheticSample,
  onDuplicateCase,
  onArchiveCase,
  onRestoreCase,
  onDeleteCase,
  onRefreshList,
  onOpenShortcutsGuide,
}) => {
  const { caps, prefs, dismissHint } = useInteractionPreferences();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated_desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [swipedCaseId, setSwipedCaseId] = useState<string | null>(null);
  const [pullProgress, setPullProgress] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    item: LocalCaseRecord;
  } | null>(null);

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

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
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
  }, [localCases, query, filter, sortBy]);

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

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Your Cases
          </h1>
          <p className="text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5">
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

          <label className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE]">Sort by</span>
            <select
              aria-label="Sort saved cases"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
            >
              <option value="updated_desc">Newest first</option>
              <option value="updated_asc">Oldest first</option>
              <option value="ref_asc">Case code (A–Z)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist">
          {filters.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`cq-press min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734]'
                    : 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#DFE7E7] dark:hover:bg-[#223742]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Split-Pane on Desktop (lg+): Left List / Right Live Case Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-start">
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
                  const tpl = getTemplateById(item.templateId);
                  const report = evaluateCompleteness(tpl, item.facts);
                  const isDeleting = confirmDeleteId === item.id;
                  const isArchived = item.status === 'archived';
                  const isSelected = previewCase?.id === item.id;

                  const isSwiped = swipedCaseId === item.id;

                  return (
                    <article
                      key={item.id}
                      data-testid={`case-card-${item.caseRef}`}
                      onMouseEnter={() => setSelectedCaseId(item.id)}
                      onDoubleClick={() => onOpenCase(item.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setSelectedCaseId(item.id);
                        setContextMenu({ x: e.clientX, y: e.clientY, item });
                      }}
                      onTouchStart={(e) => {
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
                      }}
                      onTouchMove={(e) => {
                        const s = cardTouchRef.current;
                        const t = e.touches[0];
                        if (!s || !t) return;
                        if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10 && longPressTimerRef.current) {
                          window.clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                      }}
                      onTouchEnd={(e) => {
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
                      }}
                      className={`rounded-2xl bg-white dark:bg-[#112028] border p-4 flex flex-col gap-3 transition-colors ${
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
                                onDuplicateCase(item.id);
                                setSwipedCaseId(null);
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] font-semibold"
                            >
                              Make Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isArchived) onRestoreCase(item.id);
                                else onArchiveCase(item.id);
                                setSwipedCaseId(null);
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg bg-[#0F6B66] text-white font-semibold"
                            >
                              {isArchived ? 'Restore' : 'Archive'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSwipedCaseId(null)}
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
                          onFocus={() => setSelectedCaseId(item.id)}
                          onClick={() => onOpenCase(item.id)}
                          className="text-left flex-1 min-w-[180px] group"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                              {item.caseRef}
                            </span>
                            <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                              ·{' '}
                              {item.caseType === 'quick'
                                ? 'Quick Note'
                                : item.caseType === 'short'
                                  ? 'Medicine Short Case'
                                  : 'Medicine Long Case'}
                            </span>
                            <span className="text-xs text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                              · {report.resolvedFields}/{report.totalFields} items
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
                          onClick={() => onOpenCase(item.id)}
                          className="cq-press min-h-[38px] px-3 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold"
                        >
                          Open Draft
                        </button>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onDuplicateCase(item.id)}
                            aria-label={`Duplicate draft ${item.caseRef}`}
                            className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Copy</span>
                          </button>
                          {isArchived ? (
                            <button
                              type="button"
                              onClick={() => onRestoreCase(item.id)}
                              aria-label={`Restore draft ${item.caseRef}`}
                              className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#182A33] transition-colors"
                            >
                              <ArchiveRestore className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Restore</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onArchiveCase(item.id)}
                              aria-label={`Archive draft ${item.caseRef}`}
                              className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#7A4B06] hover:bg-[#FFF4DF] dark:hover:bg-[#4D2E04]/50 transition-colors"
                            >
                              <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Archive</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(isDeleting ? null : item.id)}
                            aria-label={`Delete draft ${item.caseRef}`}
                            className="cq-press min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#5C1C18]/50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {isDeleting && (
                        <div className="rounded-xl bg-[#FCEDEA] dark:bg-[#5C1C18]/60 border border-[#B64A42]/35 p-3 flex items-center justify-between gap-3 flex-wrap">
                          <span className="text-xs font-medium text-[#8C261F] dark:text-[#FECACA]">
                            Delete {item.caseRef} permanently from this device? This cannot be
                            undone.
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Keep Draft
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                onDeleteCase(item.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              Yes, Delete
                            </Button>
                          </div>
                        </div>
                      )}
                    </article>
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
                  className={`rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    previewCase?.id === sample.id
                      ? 'border-[#0F6B66] dark:border-[#72C8C0]'
                      : 'border-[#DFE7E7] dark:border-[#263B46]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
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
                  <div className="flex items-center gap-2 shrink-0">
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
              const report = evaluateCompleteness(tpl, previewCase.facts);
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
    </div>
  );
};
