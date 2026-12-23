import React, { useEffect, useMemo, useState } from 'react';
import {
  CLINICAL_DEPARTMENTS,
  POSTING_QUICK_DAYS_OPTIONS,
  addDaysToIso,
  computeDaysBetweenInclusive,
  computePostingProgress,
  getClinicalDepartment,
  getDepartmentPostingSchema,
  getTodayIsoLocal,
  type ActiveClinicalPosting,
  type ClinicalDepartmentId,
  type PostingCategory,
  type PostingHistoryEntry,
  type PostingTimelineMode,
} from '@casequill/config';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Infinity as InfinityIcon,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

export interface ActivePostingModalProps {
  open: boolean;
  currentPosting: ActiveClinicalPosting | null;
  history: PostingHistoryEntry[];
  onClose: () => void;
  onSave: (input: {
    departmentId: ClinicalDepartmentId;
    postingUnit: string;
    startDateIso: string;
    timelineMode: PostingTimelineMode;
    endDateIso?: string;
    durationDays?: number;
    logbookTargetCases?: number;
    archivePrevious?: boolean;
  }) => void;
  onArchiveAndClear?: () => void;
  onClear?: () => void;
  onRemoveHistoryEntry?: (id: string) => void;
}

export const ActivePostingModal: React.FC<ActivePostingModalProps> = ({
  open,
  currentPosting,
  history,
  onClose,
  onSave,
  onArchiveAndClear,
  onClear,
  onRemoveHistoryEntry,
}) => {
  const [filter, setFilter] = useState<'all' | PostingCategory>('all');
  const [departmentId, setDepartmentId] = useState<ClinicalDepartmentId>(
    currentPosting?.departmentId ?? 'general_medicine',
  );
  const [postingUnit, setPostingUnit] = useState<string>(
    currentPosting?.postingUnit ?? getDepartmentPostingSchema('general_medicine').defaultUnit,
  );
  const [startDateIso, setStartDateIso] = useState<string>(
    currentPosting?.startDateIso ?? getTodayIsoLocal(),
  );
  const [timelineMode, setTimelineMode] = useState<PostingTimelineMode>(
    currentPosting?.timelineMode ?? 'ongoing',
  );
  const [endDateIso, setEndDateIso] = useState<string>(currentPosting?.endDateIso ?? '');
  const [customDaysInput, setCustomDaysInput] = useState<string>(
    currentPosting?.durationDays ? String(currentPosting.durationDays) : '',
  );
  const [archivePrevious, setArchivePrevious] = useState<boolean>(true);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const id = currentPosting?.departmentId ?? 'general_medicine';
    const schema = getDepartmentPostingSchema(id);
    setDepartmentId(id);
    setPostingUnit(
      currentPosting?.postingUnit && schema.postingUnits.includes(currentPosting.postingUnit)
        ? currentPosting.postingUnit
        : schema.defaultUnit,
    );
    setStartDateIso(currentPosting?.startDateIso ?? getTodayIsoLocal());
    setTimelineMode(currentPosting?.timelineMode ?? 'ongoing');
    setEndDateIso(currentPosting?.endDateIso ?? '');
    setCustomDaysInput(currentPosting?.durationDays ? String(currentPosting.durationDays) : '');
    setArchivePrevious(true);
  }, [open, currentPosting]);

  const activeSchema = useMemo(() => getDepartmentPostingSchema(departmentId), [departmentId]);
  const activeDept = useMemo(() => getClinicalDepartment(departmentId), [departmentId]);

  const prevDept = useMemo(
    () => (currentPosting ? getClinicalDepartment(currentPosting.departmentId) : null),
    [currentPosting],
  );
  const prevDays = useMemo(() => {
    if (!currentPosting) return 0;
    return computeDaysBetweenInclusive(currentPosting.startDateIso, getTodayIsoLocal());
  }, [currentPosting]);

  const isSwitchingDept = Boolean(
    currentPosting &&
      (currentPosting.departmentId !== departmentId ||
        currentPosting.postingUnit !== postingUnit),
  );

  const previewProgress = useMemo(
    () =>
      computePostingProgress({
        startDateIso,
        timelineMode,
        endDateIso: timelineMode === 'dated' && endDateIso ? endDateIso : undefined,
      }),
    [startDateIso, timelineMode, endDateIso],
  );

  const visibleDepartments = useMemo(() => {
    if (filter === 'all') return CLINICAL_DEPARTMENTS;
    return CLINICAL_DEPARTMENTS.filter(
      (d) => getDepartmentPostingSchema(d.id).postingCategory === filter,
    );
  }, [filter]);

  if (!open) return null;

  const handleSelectDept = (id: ClinicalDepartmentId) => {
    setDepartmentId(id);
    const nextSchema = getDepartmentPostingSchema(id);
    setPostingUnit(nextSchema.defaultUnit);
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDateIso(nextStart);
    if (timelineMode === 'dated') {
      const parsedDays = Number.parseInt(customDaysInput, 10);
      if (Number.isFinite(parsedDays) && parsedDays >= 1) {
        setEndDateIso(addDaysToIso(nextStart, parsedDays - 1));
      } else if (endDateIso && endDateIso < nextStart) {
        setEndDateIso(nextStart);
        setCustomDaysInput('1');
      }
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    setEndDateIso(nextEnd);
    if (nextEnd && nextEnd >= startDateIso) {
      const days = computeDaysBetweenInclusive(startDateIso, nextEnd);
      setCustomDaysInput(String(days));
    } else if (!nextEnd) {
      setCustomDaysInput('');
    }
  };

  const handleCustomDaysChange = (raw: string) => {
    setCustomDaysInput(raw);
    const days = Number.parseInt(raw, 10);
    if (Number.isFinite(days) && days >= 1 && days <= 3650) {
      setEndDateIso(addDaysToIso(startDateIso, days - 1));
    } else if (!raw.trim()) {
      setEndDateIso('');
    }
  };

  const applyQuickDays = (days: number) => {
    setTimelineMode('dated');
    setCustomDaysInput(String(days));
    setEndDateIso(addDaysToIso(startDateIso, days - 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDays = Number.parseInt(customDaysInput, 10);
    const useDated = timelineMode === 'dated' && (Boolean(endDateIso) || (Number.isFinite(parsedDays) && parsedDays >= 1));
    onSave({
      departmentId,
      postingUnit: postingUnit || activeSchema.defaultUnit,
      startDateIso,
      timelineMode: useDated ? 'dated' : 'ongoing',
      endDateIso: useDated && endDateIso ? endDateIso : undefined,
      durationDays: useDated && Number.isFinite(parsedDays) && parsedDays >= 1 ? parsedDays : undefined,
      archivePrevious: isSwitchingDept && archivePrevious,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Set or switch your active clinical department"
      data-testid="active-posting-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B171D]/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="cq-glass-surface cq-pop-enter w-full sm:max-w-3xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl bg-[#FCFAF5] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
              {currentPosting ? 'Switch Department / Manage Posting' : 'Set Your Department'}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#526571] dark:text-[#A3B4BE]">
              Stay fixed in one department or set any custom start–end dates. Past postings save to history.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close department selector"
            className="w-8 h-8 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] inline-flex items-center justify-center text-[#526571] hover:text-[#172B36] dark:text-[#A3B4BE] dark:hover:text-[#E2ECEF] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Step 1: Pick Department */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                1. Department (14) <span className="text-[#C53030]">*</span>
              </span>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EEF3F3] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46]">
                {(
                  [
                    { id: 'all', label: 'All (14)' },
                    { id: 'core', label: 'Core (7)' },
                    { id: 'specialty_acute', label: 'Specialty (7)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      filter === tab.id
                        ? 'bg-white dark:bg-[#162A34] text-[#0F6B66] dark:text-[#72C8C0] shadow-xs'
                        : 'text-[#526571] dark:text-[#A3B4BE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {visibleDepartments.map((dept) => {
                const selected = dept.id === departmentId;
                const meta = getDepartmentPostingSchema(dept.id);
                return (
                  <button
                    key={dept.id}
                    type="button"
                    data-testid={`posting-option-${dept.id}`}
                    onClick={() => handleSelectDept(dept.id)}
                    className={`cq-press p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                      selected
                        ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A]/55 ring-1 ring-[#0F6B66]/25'
                        : 'border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0D1A21] hover:border-[#0F6B66]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: dept.accentHex }}
                        aria-hidden="true"
                      />
                      {selected && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] leading-tight">
                      {dept.shortName}
                    </div>
                    <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE] truncate">
                      {meta.postingCategory === 'core' ? 'Core' : 'Specialty'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Ward / Unit + Start Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0D1A21] p-3 space-y-2">
              <label
                htmlFor="active-posting-unit"
                className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>2. Ward / Unit</span>
                <span className="text-[#C53030]">*</span>
              </label>
              <select
                id="active-posting-unit"
                value={postingUnit}
                onChange={(e) => setPostingUnit(e.target.value)}
                data-testid="active-posting-unit-select"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35 cursor-pointer"
              >
                {activeSchema.postingUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0D1A21] p-3 space-y-2">
              <label
                htmlFor="active-posting-start-date"
                className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5"
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>3. Start Date</span>
              </label>
              <input
                id="active-posting-start-date"
                type="date"
                value={startDateIso}
                onChange={(e) => handleStartDateChange(e.target.value)}
                data-testid="active-posting-start-date"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-medium text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
              />
            </div>

            {/* Step 3: Flexible User-Controlled Timeline */}
            <div className="sm:col-span-2 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0D1A21] p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  4. Timeline (Your Control)
                </span>
                <span
                  data-testid="active-posting-preview-status"
                  className="text-[11px] font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0] tabular-nums"
                >
                  {previewProgress.statusLabel}
                  {previewProgress.endDateIso ? ` · Ends ${previewProgress.endDateIso}` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Posting timeline mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={timelineMode === 'ongoing'}
                  data-testid="posting-mode-ongoing"
                  onClick={() => setTimelineMode('ongoing')}
                  className={`cq-press p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    timelineMode === 'ongoing'
                      ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A]/50'
                      : 'border-[#CBD6D8] dark:border-[#2E4654] bg-[#F8FAFA] dark:bg-[#0B171D]'
                  }`}
                >
                  <InfinityIcon className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Ongoing / Fixed Department
                    </div>
                    <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE]">
                      No end date — ideal for doctors, residents or flexible rotations.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={timelineMode === 'dated'}
                  data-testid="posting-mode-dated"
                  onClick={() => setTimelineMode('dated')}
                  className={`cq-press p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    timelineMode === 'dated'
                      ? 'border-[#0F6B66] dark:border-[#72C8C0] bg-[#E6F3F1] dark:bg-[#084E4A]/50'
                      : 'border-[#CBD6D8] dark:border-[#2E4654] bg-[#F8FAFA] dark:bg-[#0B171D]'
                  }`}
                >
                  <CalendarDays className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      Custom End Date / Days
                    </div>
                    <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE]">
                      Set your own college or hospital posting schedule.
                    </div>
                  </div>
                </button>
              </div>

              {timelineMode === 'dated' && (
                <div className="space-y-2.5 pt-1 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor="active-posting-end-date"
                        className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]"
                      >
                        End Date (optional)
                      </label>
                      <input
                        id="active-posting-end-date"
                        type="date"
                        min={startDateIso}
                        value={endDateIso}
                        onChange={(e) => handleEndDateChange(e.target.value)}
                        data-testid="active-posting-end-date"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="active-posting-days"
                        className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]"
                      >
                        Or Total Days (any length)
                      </label>
                      <input
                        id="active-posting-days"
                        type="number"
                        min={1}
                        max={3650}
                        placeholder="e.g. 21, 30, 45, 90"
                        value={customDaysInput}
                        onChange={(e) => handleCustomDaysChange(e.target.value)}
                        data-testid="active-posting-days-input"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                      />
                    </div>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="text-[10px] font-semibold text-[#526571] dark:text-[#A3B4BE] mr-1">
                      Quick fill:
                    </span>
                    {POSTING_QUICK_DAYS_OPTIONS.map((days) => {
                      const active = Number.parseInt(customDaysInput, 10) === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          onClick={() => applyQuickDays(days)}
                          className={`h-7 px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                            active
                              ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66]'
                              : 'bg-[#F8FAFA] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#CBD6D8] dark:border-[#2E4654]'
                          }`}
                        >
                          {days}d
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Archive previous posting prompt when switching */}
          {isSwitchingDept && currentPosting && prevDept && (
            <label className="rounded-xl border border-[#0F6B66]/30 bg-[#F2FAF9] dark:bg-[#092927]/55 px-3 py-2.5 flex items-start gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={archivePrevious}
                onChange={(e) => setArchivePrevious(e.target.checked)}
                data-testid="archive-previous-posting-checkbox"
                className="mt-0.5 accent-[#0F6B66]"
              />
              <span className="text-[#172B36] dark:text-[#E2ECEF]">
                Save previous <strong>{prevDept.shortName}</strong> ({currentPosting.postingUnit}) to Posting History{' '}
                <span className="text-[#0F6B66] dark:text-[#72C8C0] font-semibold tabular-nums">
                  ({currentPosting.startDateIso} → {getTodayIsoLocal()} · {prevDays}{' '}
                  {prevDays === 1 ? 'day' : 'days'})
                </span>
              </span>
            </label>
          )}

          {/* Collapsible Posting History */}
          <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0D1A21] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              aria-expanded={showHistory}
              data-testid="toggle-posting-history-btn"
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>Posting History ({history.length})</span>
              </span>
              {showHistory ? (
                <ChevronUp className="w-4 h-4 text-[#526571]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#526571]" aria-hidden="true" />
              )}
            </button>
            {showHistory && (
              <div className="px-3.5 pb-3 pt-1 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                {history.length === 0 ? (
                  <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] py-2">
                    No past postings saved yet. When you switch or end a posting, its start date, end date, and total day count are saved here automatically.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70" data-testid="posting-history-list">
                    {history.map((item) => {
                      const dept = getClinicalDepartment(item.departmentId);
                      return (
                        <li
                          key={item.id}
                          className="py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-bold text-[#172B36] dark:text-[#E2ECEF]">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: dept.accentHex }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{dept.shortName}</span>
                              <span className="font-normal text-[#526571] dark:text-[#A3B4BE] truncate">
                                · {item.postingUnit}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                              {item.startDateIso} → {item.endDateIso} ({item.totalDays}{' '}
                              {item.totalDays === 1 ? 'day' : 'days'})
                            </div>
                          </div>
                          {onRemoveHistoryEntry && (
                            <button
                              type="button"
                              aria-label={`Remove ${dept.shortName} history entry`}
                              onClick={() => onRemoveHistoryEntry(item.id)}
                              className="p-1.5 rounded-lg text-[#7B8D98] hover:text-[#B64A42] cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#DFE7E7] dark:border-[#263B46] bg-white/80 dark:bg-[#0B171D]/80 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {currentPosting && onArchiveAndClear && (
              <button
                type="button"
                data-testid="end-and-save-posting-btn"
                onClick={() => {
                  onArchiveAndClear();
                  onClose();
                }}
                className="h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-xs font-semibold text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <span>End &amp; Log</span>
              </button>
            )}
            {currentPosting && onClear && (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  onClose();
                }}
                className="h-9 px-2.5 rounded-lg text-xs font-semibold text-[#526571] hover:text-[#B64A42] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] text-xs font-semibold text-[#364954] dark:text-[#CBD7DD] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="save-active-posting-btn"
              className="cq-press h-9 px-4 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keep {activeDept.shortName} Active</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
