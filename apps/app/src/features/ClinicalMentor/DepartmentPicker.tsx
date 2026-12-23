import React, { useMemo, useState } from 'react';
import {
  CLINICAL_DEPARTMENTS,
  getDepartmentPostingSchema,
  type ClinicalDepartmentId,
  type ClinicalDepartmentPathway,
  type PostingCategory,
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
  Siren,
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
  siren: Siren,
};

type PostingFilter = 'all' | PostingCategory;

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
  const [filter, setFilter] = useState<PostingFilter>('all');

  const counts = useMemo(() => {
    let core = 0;
    let specialty = 0;
    for (const d of CLINICAL_DEPARTMENTS) {
      const meta = getDepartmentPostingSchema(d.id);
      if (meta.postingCategory === 'core') core += 1;
      else specialty += 1;
    }
    return { all: CLINICAL_DEPARTMENTS.length, core, specialty };
  }, []);

  const visibleDepartments = useMemo(() => {
    if (filter === 'all') return CLINICAL_DEPARTMENTS;
    return CLINICAL_DEPARTMENTS.filter(
      (d) => getDepartmentPostingSchema(d.id).postingCategory === filter,
    );
  }, [filter]);

  const filterTabs: Array<{ id: PostingFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Postings', count: counts.all },
    { id: 'core', label: 'Core Rotations', count: counts.core },
    { id: 'specialty_acute', label: 'Specialty & Acute Care', count: counts.specialty },
  ];

  return (
    <div data-testid="clinical-department-picker" className="space-y-5">
      {/* Crisp Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Step 1 of 3 · Select Clinical Posting Department</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-[#172B36] dark:text-[#E2ECEF]">
            14 MBBS Clinical Posting Pathways
          </h1>
          <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            Pick your ward, OPD, or casualty posting first. Each department collects its own{' '}
            <strong>specialized bedside inputs</strong> with clear{' '}
            <span className="font-semibold text-[#9B2C2C] dark:text-[#FECACA]">* Required</span>,{' '}
            <span className="font-semibold text-[#8A4B08] dark:text-[#FDE68A]">Recommended</span>,
            and{' '}
            <span className="font-semibold text-[#526571] dark:text-[#CBD7DD]">Optional</span>{' '}
            markers — strictly <strong>history-only</strong> (no vitals or lab values required).
          </p>
        </div>

        {/* Balanced Posting Filter Switcher */}
        <div
          role="tablist"
          aria-label="Filter clinical posting categories"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3F3] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] self-start lg:self-end shrink-0 flex-wrap"
        >
          {filterTabs.map((tab) => {
            const active = tab.id === filter;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                data-testid={`mentor-dept-filter-${tab.id}`}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-[#162A34] text-[#0F6B66] dark:text-[#72C8C0] shadow-xs border border-[#DFE7E7]/80 dark:border-[#2E4654]'
                    : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono-code font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                    active
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'bg-[#DFE7E7]/70 dark:bg-[#1B2E38] text-[#526571] dark:text-[#A3B4BE]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 14 Independent Clinical Posting Pathways */}
      <section aria-label="Clinical posting departments">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
          {visibleDepartments.map((dept) => {
            const Icon = DEPT_ICON_MAP[dept.iconKey] ?? Stethoscope;
            const isSelected = dept.id === selectedDepartmentId;
            const meta = getDepartmentPostingSchema(dept.id);
            const requiredCount = meta.fields.filter((f) => f.importance === 'required').length;
            const recommendedCount = meta.fields.filter((f) => f.importance === 'recommended').length;
            const isCore = meta.postingCategory === 'core';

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
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                        style={{ backgroundColor: dept.accentHex }}
                      >
                        <Icon className="w-4.5 h-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-headline text-sm sm:text-[15px] font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                          {dept.name}
                        </h2>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md border"
                            style={{
                              backgroundColor: meta.wardColorBg,
                              color: meta.wardColorText,
                              borderColor: meta.wardColorBorder,
                            }}
                          >
                            {isCore ? 'Core' : 'Specialty'}
                          </span>
                          <span className="text-[10px] font-medium text-[#526571] dark:text-[#A3B4BE]">
                            {meta.mbbsPhase}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {dept.tagline}
                  </p>

                  {/* Posting Wards + Specialized Input Summary */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap gap-1">
                      {meta.postingUnits.slice(0, 3).map((unit) => (
                        <span
                          key={unit}
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F4F7F7] dark:bg-[#0B171D] text-[#3E535F] dark:text-[#B4C4CD] border border-[#E4EBEB] dark:border-[#243944]"
                        >
                          {unit}
                        </span>
                      ))}
                      {meta.postingUnits.length > 3 && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 text-[#526571] dark:text-[#A3B4BE]">
                          +{meta.postingUnits.length - 3} more
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-semibold flex-wrap">
                      <span className="text-[#9B2C2C] dark:text-[#FECACA]">
                        * {requiredCount} required
                      </span>
                      <span aria-hidden="true" className="text-[#CBD6D8] dark:text-[#354E5B]">
                        ·
                      </span>
                      <span className="text-[#8A4B08] dark:text-[#FDE68A]">
                        {recommendedCount} recommended
                      </span>
                      <span aria-hidden="true" className="text-[#CBD6D8] dark:text-[#354E5B]">
                        ·
                      </span>
                      <span className="text-[#526571] dark:text-[#A3B4BE] font-mono-code">
                        {meta.fields.length} custom inputs
                      </span>
                    </div>
                  </div>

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
                    <span>Open {dept.shortName} Posting</span>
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
                      {dept?.shortName ?? s.departmentId}
                      {s.intake.postingUnit ? ` · ${s.intake.postingUnit}` : ''} ·{' '}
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
