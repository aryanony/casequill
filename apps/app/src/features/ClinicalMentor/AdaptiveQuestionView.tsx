import React, { useEffect, useState } from 'react';
import type {
  ClinicalDepartmentPathway,
  ClinicalIntake,
  ClinicalState,
  ClinicalTurn,
  NextQuestionPayload,
} from '@casequill/config';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Edit3,
  FileCheck2,
  HelpCircle,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';

export interface AdaptiveQuestionViewProps {
  department: ClinicalDepartmentPathway;
  intake: ClinicalIntake;
  turns: ClinicalTurn[];
  newSymptomsAdded: string[];
  currentQuestion: NextQuestionPayload | null;
  clinicalState: ClinicalState | null;
  readyForReport: boolean;
  stopReason: string | null;
  loading: boolean;
  reportLoading: boolean;
  errorMessage: string | null;
  errorCode: string | null;
  onSubmitAnswer: (payload: { selectedOptions: string[]; freeTextAnswer: string }) => void;
  onAddNewSymptom: (symptom: string) => void;
  onEditTurn: (turnIndex: number, updatedAnswerText: string) => void;
  onGenerateReport: () => void;
  onAskOneMore: () => void;
  onRetryLastAction: () => void;
  onChangeDepartment: () => void;
  onEditIntake: () => void;
}

const DIFF_STATUS_META: Record<
  ClinicalState['workingDifferentials'][number]['status'],
  { label: string; className: string }
> = {
  leading: {
    label: 'Leading',
    className:
      'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/35 dark:border-[#72C8C0]/35',
  },
  considering: {
    label: 'Considering',
    className:
      'bg-[#EAF2F9] dark:bg-[#16324A] text-[#1E4768] dark:text-[#D6EBFA] border-[#356F9D]/30',
  },
  deprioritised: {
    label: 'Less likely',
    className:
      'bg-[#F4F7F7] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46]',
  },
  ruled_out_on_history: {
    label: 'Ruled out',
    className:
      'bg-[#F4F7F7] dark:bg-[#0B171D] text-[#6B7E8A] dark:text-[#8699A5] border-[#DFE7E7] dark:border-[#263B46] line-through',
  },
};

export const AdaptiveQuestionView: React.FC<AdaptiveQuestionViewProps> = ({
  department,
  intake,
  turns,
  newSymptomsAdded,
  currentQuestion,
  clinicalState,
  readyForReport,
  stopReason,
  loading,
  reportLoading,
  errorMessage,
  errorCode,
  onSubmitAnswer,
  onAddNewSymptom,
  onEditTurn,
  onGenerateReport,
  onAskOneMore,
  onRetryLastAction,
  onChangeDepartment,
  onEditIntake,
}) => {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [freeText, setFreeText] = useState('');
  const [showRationale, setShowRationale] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const [symptomDrawerOpen, setSymptomDrawerOpen] = useState(false);
  const [newSymptomDraft, setNewSymptomDraft] = useState('');

  const [editingTurnIdx, setEditingTurnIdx] = useState<number | null>(null);
  const [editingTurnText, setEditingTurnText] = useState('');

  // Reset answer draft whenever a new question arrives
  useEffect(() => {
    setSelectedOptions([]);
    setFreeText('');
    setShowRationale(false);
    setValidationMsg(null);
  }, [currentQuestion?.id]);

  const toggleOption = (opt: string) => {
    if (!currentQuestion) return;
    setValidationMsg(null);
    if (currentQuestion.optionType === 'single') {
      setSelectedOptions((prev) => (prev.includes(opt) ? [] : [opt]));
    } else {
      setSelectedOptions((prev) =>
        prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt],
      );
    }
  };

  const handleAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || loading) return;
    if (selectedOptions.length === 0 && !freeText.trim()) {
      setValidationMsg('Select at least one option or enter a brief answer to continue.');
      return;
    }
    setValidationMsg(null);
    onSubmitAnswer({ selectedOptions, freeTextAnswer: freeText.trim() });
  };

  const handleAddSymptomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSymptomDraft.trim();
    if (!cleaned) return;
    onAddNewSymptom(cleaned);
    setNewSymptomDraft('');
    setSymptomDrawerOpen(false);
  };

  const handleSaveEditedTurn = (idx: number) => {
    const cleaned = editingTurnText.trim();
    if (!cleaned) return;
    setEditingTurnIdx(null);
    setEditingTurnText('');
    onEditTurn(idx, cleaned);
  };

  const redFlag = clinicalState?.redFlagAlert?.active ? clinicalState.redFlagAlert : null;
  const progressPct = clinicalState?.phaseProgress ?? Math.min(90, turns.length * 14);
  const activePhaseLabel = currentQuestion?.phase ?? (readyForReport ? 'History Complete' : 'Analysing');

  return (
    <div data-testid="clinical-interview-view" className="space-y-4">
      {/* Top Context Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          <button
            type="button"
            onClick={onEditIntake}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Complaints</span>
          </button>
          <span className="text-[#CBD6D8] dark:text-[#2E4654]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={onChangeDepartment}
            className="text-xs font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
          >
            Switch Dept
          </button>
          <span
            className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-white"
            style={{ backgroundColor: department.accentHex }}
          >
            {department.shortName}
          </span>
          {intake.postingUnit && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#EEF3F3] dark:bg-[#1B2E38] text-[#364954] dark:text-[#CBD7DD] border border-[#DFE7E7] dark:border-[#2E4654]">
              {intake.postingUnit}
            </span>
          )}
          <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate max-w-[320px]">
            {intake.complaints.join(' · ')}
            {intake.duration ? ` (${intake.duration})` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSymptomDrawerOpen((v) => !v)}
            data-testid="mentor-toggle-add-symptom-btn"
            className="h-8 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs font-semibold text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Symptom</span>
          </button>
          {turns.length >= 2 && (
            <button
              type="button"
              onClick={onGenerateReport}
              disabled={reportLoading || loading}
              data-testid="mentor-generate-report-now-btn"
              className="cq-press h-8 px-3 rounded-lg bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {reportLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Generate Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Add New Symptom Mid-Interview Drawer */}
      {symptomDrawerOpen && (
        <form
          onSubmit={handleAddSymptomSubmit}
          className="rounded-xl bg-[#F4F7F7] dark:bg-[#112028] border border-[#0F6B66]/35 p-3 flex items-center gap-2 flex-wrap"
        >
          <input
            type="text"
            value={newSymptomDraft}
            onChange={(e) => setNewSymptomDraft(e.target.value)}
            placeholder="Add newly recalled symptom (e.g., shivering with rigors, missed period, night sweats)"
            className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF]"
          />
          <button
            type="submit"
            disabled={!newSymptomDraft.trim() || loading}
            className="h-9 px-3 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            Update Reasoning
          </button>
          <button
            type="button"
            onClick={() => setSymptomDrawerOpen(false)}
            aria-label="Close add symptom drawer"
            className="p-2 rounded-lg text-[#526571] hover:text-[#172B36] dark:hover:text-[#E2ECEF] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      )}

      {/* Newly Added Symptoms Strip */}
      {newSymptomsAdded.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
          <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Added mid-case:</span>
          {newSymptomsAdded.map((s) => (
            <span
              key={s}
              className="px-2 py-0.5 rounded-md bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#D2F2EE] font-semibold"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      {/* Red-Flag Safety Banner */}
      {redFlag && (
        <div
          role="alert"
          data-testid="mentor-red-flag-banner"
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            redFlag.urgency === 'emergency'
              ? 'bg-[#FCEDEA] dark:bg-[#4A1C19]/90 border-[#B64A42]/50 text-[#7A1E18] dark:text-[#FECACA]'
              : 'bg-[#FFFBEB] dark:bg-[#3A2807]/85 border-[#D97706]/45 text-[#7A4B06] dark:text-[#FDE68A]'
          }`}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
            <div className="font-bold uppercase tracking-wide text-[11px]">
              {redFlag.urgency === 'emergency' ? 'Emergency Red-Flag Alert' : 'Urgent Clinical Alert'}
            </div>
            <p>{redFlag.message}</p>
          </div>
        </div>
      )}

      {/* Golden Ratio 2-Column Workstation */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.618fr)_minmax(300px,1fr)] gap-5 items-start">
        {/* LEFT COLUMN — Single Focused Adaptive Question */}
        <div className="space-y-4 min-w-0">
          {/* Phase & Progress Bar */}
          <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activePhaseLabel}</span>
              </span>
              <span className="font-mono-code text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                Q{turns.length + (readyForReport ? 0 : 1)} · {progressPct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#E8EEEF] dark:bg-[#1B2E38] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F6B66] to-[#0EA5A0] transition-all duration-300"
                style={{ width: `${Math.max(8, Math.min(100, progressPct))}%` }}
              />
            </div>
          </div>

          {/* Honest Error Banner (Never Silently Faked) */}
          {errorMessage && (
            <div
              role="alert"
              data-testid="mentor-error-banner"
              className="rounded-2xl bg-[#FCEDEA] dark:bg-[#4A1C19]/85 border border-[#B64A42]/45 p-4 flex items-start justify-between gap-3 flex-wrap"
            >
              <div className="flex items-start gap-2.5 flex-1 min-w-[200px] text-xs text-[#7A1E18] dark:text-[#FECACA]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-bold">
                    {errorCode === 'AI_KEY_MISSING'
                      ? 'Server AI Key Not Configured'
                      : 'Unable to Reach Clinical AI'}
                  </div>
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
              </div>
              {errorCode !== 'AI_KEY_MISSING' && (
                <button
                  type="button"
                  onClick={onRetryLastAction}
                  disabled={loading}
                  className="h-8 px-3 rounded-lg bg-[#B64A42] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Loading Card */}
          {loading && !currentQuestion && !readyForReport ? (
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-8 flex flex-col items-center justify-center text-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#0F6B66] dark:text-[#72C8C0]" />
              <div className="space-y-0.5">
                <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  Thinking through {department.shortName} differentials…
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Selecting the single most discriminating history question next.
                </p>
              </div>
            </div>
          ) : readyForReport && !currentQuestion ? (
            /* Stopping Rule Reached Card */
            <div
              data-testid="mentor-ready-for-report-card"
              className="rounded-2xl bg-white dark:bg-[#112028] border-2 border-[#0F6B66]/45 dark:border-[#72C8C0]/45 p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                    Sufficient Focused History Collected
                  </div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Ready to synthesise your 6-section clinical report
                  </h2>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {stopReason ??
                      'All high-yield discriminating questions, targeted risk factors, and complication screening checks have been covered.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap pt-2">
                <button
                  type="button"
                  onClick={onGenerateReport}
                  disabled={reportLoading}
                  data-testid="mentor-final-generate-btn"
                  className="cq-press h-11 px-5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {reportLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Building Report &amp; Viva…</span>
                    </>
                  ) : (
                    <>
                      <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                      <span>Generate Final Clinical Report</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onAskOneMore}
                  disabled={loading || reportLoading}
                  className="h-11 px-4 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] text-xs font-semibold text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66] cursor-pointer"
                >
                  Ask 1 More Clarifying Question
                </button>
              </div>
            </div>
          ) : currentQuestion ? (
            /* Active Single Question Form */
            <form
              onSubmit={handleAnswerSubmit}
              data-testid="mentor-question-card"
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                    {currentQuestion.optionType === 'multi'
                      ? 'Select all that apply'
                      : 'Select one option'}
                  </span>
                  {currentQuestion.targetDifferentials.length > 0 && (
                    <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                      Distinguishing: {currentQuestion.targetDifferentials.slice(0, 2).join(' vs ')}
                    </span>
                  )}
                </div>

                <h2 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                  {currentQuestion.text}
                </h2>

                {/* "Why am I asking this?" Toggle */}
                <button
                  type="button"
                  onClick={() => setShowRationale((v) => !v)}
                  data-testid="mentor-why-btn"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Why am I asking this?</span>
                  {showRationale ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                {showRationale && (
                  <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/20 px-3.5 py-2.5 text-xs text-[#1E4768] dark:text-[#D6EBFA] space-y-1 leading-relaxed">
                    <p>
                      <strong>Clinical Purpose:</strong> {currentQuestion.clinicalPurpose}
                    </p>
                    <p>{currentQuestion.rationale}</p>
                  </div>
                )}
              </div>

              {/* Clickable Context-Tailored Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const active = selectedOptions.includes(opt);
                  return (
                    <button
                      key={`${opt}_${idx}`}
                      type="button"
                      onClick={() => toggleOption(opt)}
                      aria-pressed={active}
                      data-testid={`mentor-option-${idx}`}
                      className={`cq-press text-left rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-all flex items-start gap-2.5 cursor-pointer ${
                        active
                          ? 'bg-[#EFFAF8] dark:bg-[#0B2E2D] border-[#0F6B66] dark:border-[#72C8C0] text-[#084E4A] dark:text-[#D2F2EE] ring-1 ring-[#0F6B66]/25'
                          : 'bg-[#F8FAFA] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]/60'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 shrink-0 flex items-center justify-center border text-[10px] font-bold ${
                          currentQuestion.optionType === 'multi' ? 'rounded' : 'rounded-full'
                        } ${
                          active
                            ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                            : 'border-[#9FB0B8] dark:border-[#49616E]'
                        }`}
                      >
                        {active ? '✓' : ''}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Optional Free-Text Clarification */}
              {currentQuestion.allowFreeText && (
                <div className="space-y-1">
                  <label
                    htmlFor="mentor-freetext-answer"
                    className="block text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]"
                  >
                    Or type patient&apos;s exact words / additional detail (optional)
                  </label>
                  <textarea
                    id="mentor-freetext-answer"
                    rows={2}
                    value={freeText}
                    onChange={(e) => {
                      setFreeText(e.target.value);
                      setValidationMsg(null);
                    }}
                    placeholder="Add brief bedside clarification..."
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                  />
                </div>
              )}

              {validationMsg && (
                <p role="alert" className="text-xs font-semibold text-[#8C261F] dark:text-[#FECACA]">
                  {validationMsg}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setValidationMsg(null);
                    onSubmitAnswer({ selectedOptions: ['Not sure / Not elicited yet'], freeTextAnswer: '' });
                  }}
                  disabled={loading}
                  className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] cursor-pointer"
                >
                  Skip (Mark Not Elicited)
                </button>

                <button
                  type="submit"
                  disabled={loading || reportLoading}
                  data-testid="mentor-submit-answer-btn"
                  className="cq-press h-10 px-5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Updating Differentials…</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Answer</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : null}

          {/* Collected Q&A Timeline with Edit Support */}
          {turns.length > 0 && (
            <section
              aria-label="Collected history timeline"
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  <span>Collected History ({turns.length})</span>
                </span>
                <span className="text-[11px] font-normal text-[#526571] dark:text-[#A3B4BE]">
                  Edit any earlier answer to re-reason
                </span>
              </div>

              <div className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                {turns.map((turn, idx) => (
                  <div key={`${turn.id}_${idx}`} className="py-2.5 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                        <span className="font-mono-code text-[#0F6B66] dark:text-[#72C8C0] mr-1.5">
                          Q{idx + 1}.
                        </span>
                        {turn.question}
                      </div>
                      {editingTurnIdx !== idx && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTurnIdx(idx);
                            setEditingTurnText(turn.combinedAnswer);
                          }}
                          disabled={loading}
                          className="text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>

                    {editingTurnIdx === idx ? (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={2}
                          value={editingTurnText}
                          onChange={(e) => setEditingTurnText(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#0F6B66] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEditedTurn(idx)}
                            className="h-7 px-3 rounded-lg bg-[#0F6B66] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Save &amp; Re-evaluate
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTurnIdx(null)}
                            className="h-7 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[#364954] dark:text-[#CBD7DD] pl-6 leading-relaxed">
                        {turn.combinedAnswer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN — Live Diagnostic Reasoning Panel */}
        <aside className="space-y-3.5 xl:sticky xl:top-20 min-w-0">
          <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                Live Working Impression
              </div>
              <p
                data-testid="mentor-leading-impression"
                className="font-headline text-sm sm:text-[15px] font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug"
              >
                {clinicalState?.leadingImpression ?? 'Analysing initial symptom cluster…'}
              </p>
              <span className="inline-block text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                History-based provisional impression · narrows with each answer
              </span>
            </div>

            {clinicalState && clinicalState.workingDifferentials.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#526571] dark:text-[#A3B4BE]">
                  Narrowing Differentials
                </div>
                <div className="space-y-2">
                  {clinicalState.workingDifferentials.map((diff) => {
                    const meta = DIFF_STATUS_META[diff.status];
                    return (
                      <div
                        key={diff.name}
                        className="rounded-xl bg-[#F8FAFA] dark:bg-[#0B171D] border border-[#DFE7E7]/80 dark:border-[#263B46] p-2.5 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                            {diff.name}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                          {diff.reasoning}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {clinicalState && clinicalState.elicitedRiskFactors.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#526571] dark:text-[#A3B4BE]">
                  Positive Risk Factors
                </div>
                <ul className="space-y-1 text-xs text-[#364954] dark:text-[#CBD7DD]">
                  {clinicalState.elicitedRiskFactors.map((rf) => (
                    <li key={rf} className="flex items-start gap-1.5">
                      <span className="text-[#B45309] font-bold">•</span>
                      <span>{rf}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {clinicalState && clinicalState.complicationsToScreen.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8C261F] dark:text-[#FCA5A5]">
                  Complications Tracked
                </div>
                <ul className="space-y-1 text-xs text-[#364954] dark:text-[#CBD7DD]">
                  {clinicalState.complicationsToScreen.map((c) => (
                    <li key={c} className="flex items-start gap-1.5">
                      <span className="text-[#B64A42] font-bold">•</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {clinicalState && clinicalState.remainingCriticalGaps.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#526571] dark:text-[#A3B4BE]">
                  Still Checking
                </div>
                <ul className="space-y-1 text-xs text-[#526571] dark:text-[#A3B4BE]">
                  {clinicalState.remainingCriticalGaps.slice(0, 4).map((gap) => (
                    <li key={gap} className="flex items-start gap-1.5">
                      <span>○</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
