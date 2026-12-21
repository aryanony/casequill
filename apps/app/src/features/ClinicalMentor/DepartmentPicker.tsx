import React from 'react';
import {
  CLINICAL_DEPARTMENTS,
  type ClinicalDepartmentId,
  type ClinicalDepartmentPathway,
} from '@casequill/config';
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Clock,
  Droplets,
  Ear,
  Eye,
  HeartHandshake,
  HeartPulse,
  Layers,
  Scissors,
  Sparkles,
  Stethoscope,
  Trash2,
  Wind,
} from 'lucide-react';
import type { ClinicalMentorSession } from './clinical-mentor-client.ts';

const DEPT_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  stethoscope: Stethoscope,
  scissors: Scissors,
  'heart-handshake': HeartHandshake,
  baby: Baby,
  bone: Bone,
  ear: Ear,
  eye: Eye,
  layers: Layers,
  brain: Brain,
  wind: Wind,
  'heart-pulse': HeartPulse,
  activity: Activity,
  droplets: Droplets,
};

export interface DepartmentPickerProps {
  selectedDepartmentId: ClinicalDepartmentId | null;
  savedSessions: ClinicalMentorSession[];
  onSelectDepartment: (dept: ClinicalDepartmentPathway) => void;
  onQuickLaunchScenario: (
    dept: ClinicalDepartmentPathway,
    scenario: ClinicalDepartmentPathway['exampleScenarios'][number],
  ) => void;
  onResumeSession: (session: ClinicalMentorSession) => void;
  onDeleteSession: (sessionId: string) => void;
}

export const DepartmentPicker: React.FC<DepartmentPickerProps> = ({
  selectedDepartmentId,
  savedSessions,
  onSelectDepartment,
  onQuickLaunchScenario,
  onResumeSession,
  onDeleteSession,
}) => {
  return (
    <div data-testid="clinical-department-picker" className="space-y-6">
      {/* Crisp Header */}
      <div className="space-y-1.5 max-w-3xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Step 1 of 3 · Select Clinical Department</span>
        </div>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-[#172B36] dark:text-[#E2ECEF]">
          AI Clinical History-Taking &amp; Diagnostic Mentor
        </h1>
        <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
          Pick a clinical department first. Each specialty follows its own sequential history-taking
          pathway, risk-factor screening, complication flags, and viva database — reaching a focused
          provisional clinical impression from <strong>history alone</strong> (no vital signs or lab
          reports required).
        </p>
      </div>

      {/* 13 Independent Department Pathways */}
      <section aria-label="Clinical departments">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
          {CLINICAL_DEPARTMENTS.map((dept) => {
            const Icon = DEPT_ICON_MAP[dept.iconKey] ?? Stethoscope;
            const isSelected = dept.id === selectedDepartmentId;
            return (
              <article
                key={dept.id}
                data-testid={`mentor-dept-card-${dept.id}`}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isSelected
                    ? 'bg-[#EFFAF8] dark:bg-[#0B2E2D]/70 border-[#0F6B66] dark:border-[#72C8C0] ring-1 ring-[#0F6B66]/20'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/60'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: dept.accentHex }}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-headline text-sm sm:text-[15px] font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                          {dept.name}
                        </h2>
                        <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
                          {dept.historyPhases.length} reasoning phases
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {dept.tagline}
                  </p>

                  {dept.exampleScenarios.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {dept.exampleScenarios.map((sc) => (
                        <button
                          key={sc.label}
                          type="button"
                          onClick={() => onQuickLaunchScenario(dept, sc)}
                          className="text-[11px] font-medium px-2 py-1 rounded-lg bg-[#F4F7F7] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66]/60 hover:text-[#0F6B66] dark:hover:text-[#72C8C0] transition-colors text-left cursor-pointer"
                        >
                          Try: {sc.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 mt-auto">
                  <button
                    type="button"
                    onClick={() => onSelectDepartment(dept)}
                    data-testid={`mentor-select-dept-${dept.id}`}
                    className="cq-press w-full h-9 px-3 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span>Start {dept.shortName} Case</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Saved Recent Reasoning Sessions */}
      {savedSessions.length > 0 && (
        <section
          aria-label="Recent AI clinical reasoning sessions"
          className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
            <Clock className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
            <span>Resume Saved Clinical Cases ({savedSessions.length})</span>
          </div>
          <div className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
            {savedSessions.slice(0, 6).map((s) => {
              const dept = CLINICAL_DEPARTMENTS.find((d) => d.id === s.departmentId);
              return (
                <div
                  key={s.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onResumeSession(s)}
                    className="flex-1 min-w-0 text-left hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
                  >
                    <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                      {s.intake.complaints.join(', ')}
                    </div>
                    <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] tabular-nums">
                      {dept?.shortName ?? s.departmentId} ·{' '}
                      {s.stage === 'report' ? 'Report Ready' : `${s.turns.length} Qs answered`} ·{' '}
                      {new Date(s.updatedAt).toLocaleDateString()}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label={`Delete session ${s.intake.complaints.join(', ')}`}
                    className="p-2 rounded-lg text-[#526571] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#4A1C19] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
