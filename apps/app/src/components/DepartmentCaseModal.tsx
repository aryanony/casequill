import React, { useMemo, useState } from 'react';
import {
  AVAILABLE_DEPARTMENTS,
  PLANNED_DEPARTMENTS,
  getTemplatesByDepartment,
} from '@casequill/templates';
import type { CaseType, TemplateDefinition } from '@casequill/schemas';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  ChevronRight,
  Clock,
  Ear,
  Eye,
  HeartPulse,
  Lock,
  Scan,
  Scissors,
  Search,
  Stethoscope,
  Wind,
  X,
} from 'lucide-react';

const RECENT_TEMPLATES_KEY = 'casequill:recent_templates_v1';

function loadRecentTemplateIds(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 4)
      : [];
  } catch {
    return [];
  }
}

export function rememberRecentTemplate(templateId: string): void {
  try {
    const prev = loadRecentTemplateIds().filter((id) => id !== templateId);
    window.localStorage.setItem(
      RECENT_TEMPLATES_KEY,
      JSON.stringify([templateId, ...prev].slice(0, 4)),
    );
  } catch {
    // Non-fatal preference storage error
  }
}

function renderDeptIcon(iconKey: string, className = 'w-4 h-4') {
  switch (iconKey) {
    case 'stethoscope':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'scissors':
      return <Scissors className={className} aria-hidden="true" />;
    case 'heart-pulse':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'bone':
      return <Bone className={className} aria-hidden="true" />;
    case 'brain':
      return <Brain className={className} aria-hidden="true" />;
    case 'ear':
      return <Ear className={className} aria-hidden="true" />;
    case 'eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'scan':
      return <Scan className={className} aria-hidden="true" />;
    case 'wind':
      return <Wind className={className} aria-hidden="true" />;
    default:
      return <Activity className={className} aria-hidden="true" />;
  }
}

function summarizeTemplateControls(tpl: TemplateDefinition): string[] {
  const tags = new Set<string>();
  for (const f of tpl.fields) {
    if (f.inputType === 'range_slider' || f.id.includes('vital_pulse') || f.id.includes('vital_spo2'))
      tags.add('Sliders');
    if (f.inputType === 'bp_pair' || f.id.includes('vital_bp')) tags.add('BP');
    if (f.inputType === 'checkbox_group' || f.inputType === 'multi_chips') tags.add('Checkboxes');
    if (f.inputType === 'radio_inline' || f.inputType === 'radio_cards') tags.add('Radios');
    if (f.inputType === 'segmented') tags.add('Segmented');
    if (f.inputType === 'select') tags.add('Dropdown');
    if (f.inputType === 'number') tags.add('Number');
    if (f.inputType === 'laterality') tags.add('Laterality');
    if (f.inputType === 'date' || f.inputType === 'duration') tags.add('Date/Dur');
    if (f.inputType === 'fact_sign') tags.add('9-State');
  }
  return Array.from(tags).slice(0, 5);
}

export interface DepartmentCaseModalProps {
  open: boolean;
  defaultDepartmentSlug?: string;
  onClose: () => void;
  onSelectTemplate: (caseType: CaseType, templateId: string) => void;
}

export const DepartmentCaseModal: React.FC<DepartmentCaseModalProps> = ({
  open,
  defaultDepartmentSlug,
  onClose,
  onSelectTemplate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedDeptSlug, setSelectedDeptSlug] = useState<string>(
    defaultDepartmentSlug ?? 'general-medicine',
  );
  React.useEffect(() => {
    if (open && defaultDepartmentSlug) {
      setSelectedDeptSlug(defaultDepartmentSlug);
    }
  }, [open, defaultDepartmentSlug]);
  const recentIds = useMemo(() => (open ? loadRecentTemplateIds() : []), [open]);

  const filteredAvailable = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AVAILABLE_DEPARTMENTS;
    return AVAILABLE_DEPARTMENTS.filter((dept) => {
      if (
        dept.name.toLowerCase().includes(q) ||
        dept.description.toLowerCase().includes(q) ||
        dept.shortLabel.toLowerCase().includes(q)
      ) {
        return true;
      }
      return getTemplatesByDepartment(dept.slug).some((t) =>
        t.name.toLowerCase().includes(q),
      );
    });
  }, [query]);

  const activeDept =
    filteredAvailable.find((d) => d.slug === selectedDeptSlug) ?? filteredAvailable[0] ?? null;
  const activeTemplates: TemplateDefinition[] = useMemo(
    () => (activeDept ? getTemplatesByDepartment(activeDept.slug) : []),
    [activeDept],
  );

  const recentTemplates = useMemo(() => {
    if (recentIds.length === 0) return [];
    const all = AVAILABLE_DEPARTMENTS.flatMap((d) => getTemplatesByDepartment(d.slug));
    return recentIds
      .map((id) => all.find((t) => t.templateId === id))
      .filter((t): t is TemplateDefinition => Boolean(t));
  }, [recentIds]);

  if (!open) return null;

  const handleChoose = (tpl: TemplateDefinition) => {
    rememberRecentTemplate(tpl.templateId);
    onSelectTemplate(tpl.caseType, tpl.templateId);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose department and case template"
      data-testid="department-picker-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B171D]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cq-glass-surface cq-pop-enter w-full sm:max-w-3xl max-h-[88dvh] rounded-t-3xl sm:rounded-2xl bg-[#FCFAF5] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-2xl flex flex-col overflow-hidden">
        {/* Compact Header + Inline Search */}
        <div className="px-4 py-3 border-b border-[#DFE7E7] dark:border-[#263B46] flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                New Case · Pick Department
              </h2>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                De-identified study drafts · Typed sliders, checkboxes, radios &amp; dropdowns
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close department picker"
              className="w-8 h-8 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] inline-flex items-center justify-center text-[#526571] hover:text-[#172B36] dark:text-[#A3B4BE] dark:hover:text-[#E2ECEF] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-3.5 h-3.5 text-[#526571] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                data-testid="department-search-input"
                placeholder="Search department or template…"
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66]"
              />
            </div>

            {recentTemplates.length > 0 && !query.trim() && (
              <div className="flex items-center gap-1 flex-wrap">
                <Clock className="w-3 h-3 text-[#526571] dark:text-[#A3B4BE]" aria-hidden="true" />
                {recentTemplates.slice(0, 2).map((tpl) => (
                  <button
                    key={tpl.templateId}
                    type="button"
                    onClick={() => handleChoose(tpl)}
                    className="h-7 px-2 rounded-md bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/25 text-[11px] font-semibold text-[#084E4A] dark:text-[#D2F2EE] hover:border-[#0F6B66] cursor-pointer"
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Body: Compact Icon Tile Grid + Template List */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] divide-y md:divide-y-0 md:divide-x divide-[#DFE7E7] dark:divide-[#263B46]">
          <div className="p-3 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-1.5">
              {filteredAvailable.map((dept) => {
                const isSelected = activeDept?.slug === dept.slug;
                return (
                  <button
                    key={dept.slug}
                    type="button"
                    data-testid={`dept-card-${dept.slug}`}
                    onClick={() => setSelectedDeptSlug(dept.slug)}
                    className={`cq-press text-left p-2 rounded-xl border transition-all flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] dark:border-[#72C8C0]'
                        : 'bg-white dark:bg-[#16262F] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/55'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: dept.accentHex }}
                    >
                      {renderDeptIcon(dept.iconKey, 'w-3.5 h-3.5')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-headline text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                        {dept.shortLabel}
                      </div>
                      <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE] font-mono-code">
                        {dept.templateIds.length} tpl
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {!query.trim() && (
              <div className="pt-2 border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70">
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#7B8D98] mr-1">
                    Planned:
                  </span>
                  {PLANNED_DEPARTMENTS.slice(0, 6).map((dept) => (
                    <span
                      key={dept.slug}
                      title={dept.description}
                      className="px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[10px] text-[#526571] dark:text-[#A3B4BE] inline-flex items-center gap-0.5"
                    >
                      <Lock className="w-2.5 h-2.5 opacity-60" aria-hidden="true" />
                      {dept.shortLabel}
                    </span>
                  ))}
                  {PLANNED_DEPARTMENTS.length > 6 && (
                    <span className="text-[10px] text-[#7B8D98]">
                      +{PLANNED_DEPARTMENTS.length - 6} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 flex flex-col gap-2">
            {activeDept ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {activeDept.name}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-[9px] font-semibold uppercase shrink-0">
                    Draft
                  </span>
                </div>
                {activeDept.sensitivityNote && (
                  <p className="rounded-lg bg-[#FFF4DF]/70 dark:bg-[#5C3804]/40 border border-[#A86B16]/30 px-2.5 py-1.5 text-[11px] text-[#6B4208] dark:text-[#FFF4DF]">
                    {activeDept.sensitivityNote}
                  </p>
                )}

                <div className="flex flex-col gap-2 mt-0.5">
                  {activeTemplates.map((tpl) => {
                    const controls = summarizeTemplateControls(tpl);
                    return (
                      <button
                        key={tpl.templateId}
                        type="button"
                        data-testid={`template-create-${tpl.templateId}`}
                        onClick={() => handleChoose(tpl)}
                        className="cq-card-interactive cq-press w-full text-left p-3 rounded-xl bg-white dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] dark:hover:border-[#72C8C0] flex flex-col gap-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                            {tpl.name}
                          </span>
                          <span className="text-[10px] font-mono-code font-semibold text-[#0F6B66] dark:text-[#72C8C0] shrink-0">
                            {tpl.sections.length} {tpl.sections.length === 1 ? 'step' : 'steps'} · {tpl.fields.length} {tpl.fields.length === 1 ? 'field' : 'fields'}
                          </span>
                        </div>
                        {controls.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {controls.map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#0B171D] text-[10px] font-medium text-[#526571] dark:text-[#A3B4BE]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] pt-0.5">
                          <span>Start case</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] py-6 text-center">
                No department matches “{query}”.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
