import React, { useState } from 'react';
import type { ClinicalDepartmentPathway, ClinicalIntake } from '@casequill/config';
import {
  ArrowLeft,
  ArrowRight,
  Info,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';

export interface ComplaintIntakeCardProps {
  department: ClinicalDepartmentPathway;
  initialIntake: ClinicalIntake;
  loading: boolean;
  errorMessage: string | null;
  onBackToDepartments: () => void;
  onStartHistory: (intake: ClinicalIntake) => void;
}

export const ComplaintIntakeCard: React.FC<ComplaintIntakeCardProps> = ({
  department,
  initialIntake,
  loading,
  errorMessage,
  onBackToDepartments,
  onStartHistory,
}) => {
  const [complaintDraft, setComplaintDraft] = useState('');
  const [complaints, setComplaints] = useState<string[]>(initialIntake.complaints);
  const [duration, setDuration] = useState(initialIntake.duration ?? '');
  const [associatedSymptoms, setAssociatedSymptoms] = useState(
    initialIntake.associatedSymptoms ?? '',
  );
  const [ageSex, setAgeSex] = useState(initialIntake.ageSex ?? '');
  const [additionalInfo, setAdditionalInfo] = useState(initialIntake.additionalInfo ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const addComplaint = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    if (complaints.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setComplaintDraft('');
      return;
    }
    setComplaints((prev) => [...prev, cleaned].slice(0, 10));
    setComplaintDraft('');
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalComplaints = complaintDraft.trim()
      ? [...complaints, complaintDraft.trim()]
      : complaints;
    if (finalComplaints.length === 0) {
      setValidationError('Enter at least one presenting complaint to start guided history.');
      return;
    }
    setValidationError(null);
    onStartHistory({
      departmentId: department.id,
      complaints: Array.from(new Set(finalComplaints)).slice(0, 10),
      duration: duration.trim() || undefined,
      associatedSymptoms: associatedSymptoms.trim() || undefined,
      ageSex: ageSex.trim() || undefined,
      additionalInfo: additionalInfo.trim() || undefined,
    });
  };

  const applyScenario = (sc: ClinicalDepartmentPathway['exampleScenarios'][number]) => {
    setComplaints(sc.complaints);
    setDuration(sc.duration ?? '');
    setAssociatedSymptoms(sc.associatedSymptoms ?? '');
    setAgeSex(sc.ageSex ?? '');
    setAdditionalInfo(sc.additionalInfo ?? '');
    setValidationError(null);
  };

  return (
    <div data-testid="clinical-complaint-intake" className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onBackToDepartments}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Change Department</span>
        </button>

        <span
          className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
          style={{ backgroundColor: department.accentHex }}
        >
          {department.name}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-7 space-y-5"
      >
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            Step 2 of 3 · Presenting Complaints
          </div>
          <h1 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            What brings the patient to {department.shortName}?
          </h1>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {department.reasoningFocus}
          </p>
        </div>

        {/* Example Starters */}
        {department.exampleScenarios.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#526571] dark:text-[#A3B4BE] font-medium">Quick example:</span>
            {department.exampleScenarios.map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => applyScenario(sc)}
                className="px-2.5 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/50 border border-[#0F6B66]/25 text-[#084E4A] dark:text-[#D2F2EE] font-semibold hover:bg-[#D4ECE8] cursor-pointer"
              >
                {sc.label}
              </button>
            ))}
          </div>
        )}

        {/* Multiple Presenting Complaints Chips Input */}
        <div className="space-y-2">
          <label
            htmlFor="mentor-complaint-input"
            className="block text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]"
          >
            Presenting complaint(s) <span className="text-[#B64A42]">*</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id="mentor-complaint-input"
              type="text"
              value={complaintDraft}
              onChange={(e) => setComplaintDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addComplaint(complaintDraft);
                }
              }}
              placeholder="e.g. Right-sided abdominal pain (press Enter to add multiple)"
              data-testid="mentor-complaint-input"
              className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
            />
            <button
              type="button"
              onClick={() => addComplaint(complaintDraft)}
              data-testid="mentor-add-complaint-btn"
              className="h-10 px-3 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>

          {complaints.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {complaints.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold"
                >
                  <span>{c}</span>
                  <button
                    type="button"
                    onClick={() => setComplaints((prev) => prev.filter((item) => item !== c))}
                    aria-label={`Remove ${c}`}
                    className="hover:text-[#B64A42] cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Compact Optional Context Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label
              htmlFor="mentor-duration-input"
              className="block text-xs font-semibold text-[#364954] dark:text-[#CBD7DD]"
            >
              Duration (if known)
            </label>
            <input
              id="mentor-duration-input"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 4 days, 3 months"
              className="w-full h-10 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mentor-agesex-input"
              className="block text-xs font-semibold text-[#364954] dark:text-[#CBD7DD]"
            >
              Age / Sex (optional, no names)
            </label>
            <input
              id="mentor-agesex-input"
              type="text"
              value={ageSex}
              onChange={(e) => setAgeSex(e.target.value)}
              placeholder="e.g. 48-year-old female"
              className="w-full h-10 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="mentor-assoc-input"
            className="block text-xs font-semibold text-[#364954] dark:text-[#CBD7DD]"
          >
            Associated symptoms (optional)
          </label>
          <input
            id="mentor-assoc-input"
            type="text"
            value={associatedSymptoms}
            onChange={(e) => setAssociatedSymptoms(e.target.value)}
            placeholder="e.g. Fever a few days ago, dysuria, mild nausea"
            className="w-full h-10 px-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="mentor-notes-input"
            className="block text-xs font-semibold text-[#364954] dark:text-[#CBD7DD]"
          >
            Additional information already known (optional)
          </label>
          <textarea
            id="mentor-notes-input"
            rows={2}
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            placeholder="e.g. Known diabetic for 10 years, no recent hospitalisation. Never enter patient names, phones, or UHID."
            className="w-full px-3 py-2 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
          />
        </div>

        {/* History-Only Guarantee */}
        <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>History-Only Workflow:</strong> You will NOT be asked for BP, pulse, RR, SpO₂,
            blood reports, or imaging values. Subjective symptoms (fever, chills, rigors,
            breathlessness, oliguria) are guided step by step.
          </span>
        </div>

        {(validationError || errorMessage) && (
          <p role="alert" className="text-xs font-semibold text-[#8C261F] dark:text-[#FECACA]">
            {validationError ?? errorMessage}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            data-testid="mentor-start-history-btn"
            className="cq-press h-11 px-5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analysing Complaints…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Start Guided History</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
