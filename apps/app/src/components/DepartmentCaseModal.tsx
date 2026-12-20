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
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 4) : [];
  } catch {
    return [];
  }
}

export function rememberRecentTemplate(templateId: string): void {
  try {
    const prev = loadRecentTemplateIds().filter((id) => id !== templateId);
    window.localStorage.setItem(RECENT_TEMPLATES_KEY, JSON.stringify([templateId, ...prev].slice(0, 4)));
  } catch {
    // Non-fatal preference storage error
  }
}

function renderDeptIcon(iconKey: string, className = 'w-5 h-5') {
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

export interface DepartmentCaseModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTemplate: (caseType: CaseType, templateId: string) => void;
}

export const DepartmentCaseModal: React.FC<DepartmentCaseModalProps> = ({
  open,
  onClose,
  onSelectTemplate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedDeptSlug, setSelectedDeptSlug] = useState<string>('general-medicine');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0B171D]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#FCFAF5] dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DFE7E7] dark:border-[#263B46] flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              Create Case · Step 1 of 2
            </p>
            <h2 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Choose Department &amp; Case Type
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Templates are structured draft guides pending formal clinician review. Synthetic or de-identified study cases only.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close department picker"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] inline-flex items-center justify-center text-[#526571] hover:text-[#172B36] dark:text-[#A3B4BE] dark:hover:text-[#E2ECEF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Recent */}
        <div className="px-5 pt-4 pb-3 border-b border-[#DFE7E7]/70 dark:border-[#263B46]/70 flex flex-col gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#526571] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="department-search-input"
              placeholder="Search departments or case types (e.g., Surgery, OBGYN, Trauma, MSE)..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF]"
            />
          </div>

          {recentTemplates.length > 0 && !query.trim() && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Recent:
              </span>
              {recentTemplates.map((tpl) => (
                <button
                  key={tpl.templateId}
                  type="button"
                  onClick={() => handleChoose(tpl)}
                  className="px-2.5 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A]/40 border border-[#0F6B66]/25 text-xs font-medium text-[#084E4A] dark:text-[#D2F2EE] hover:border-[#0F6B66]"
                >
                  {tpl.departmentName}: {tpl.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body: Department list + Templates */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] divide-y md:divide-y-0 md:divide-x divide-[#DFE7E7] dark:divide-[#263B46]">
          <div className="p-4 flex flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE] px-1">
              Available Departments ({filteredAvailable.length})
            </p>
            <div className="flex flex-col gap-1.5">
              {filteredAvailable.map((dept) => {
                const isSelected = activeDept?.slug === dept.slug;
                return (
                  <button
                    key={dept.slug}
                    type="button"
                    data-testid={`dept-card-${dept.slug}`}
                    onClick={() => setSelectedDeptSlug(dept.slug)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                      isSelected
                        ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/45 border-[#0F6B66] dark:border-[#72C8C0]'
                        : 'bg-white dark:bg-[#16262F] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]/50'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: dept.accentHex }}
                    >
                      {renderDeptIcon(dept.iconKey, 'w-4 h-4')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-headline text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                        {dept.name}
                      </div>
                      <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] line-clamp-1">
                        {dept.templateIds.length} template{dept.templateIds.length === 1 ? '' : 's'} · Draft
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#526571] shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            {!query.trim() && (
              <div className="pt-4 mt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE] px-1 mb-2">
                  Planned Specialties (Not Yet Published)
                </p>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {PLANNED_DEPARTMENTS.map((dept) => (
                    <span
                      key={dept.slug}
                      title={dept.description}
                      className="px-2 py-0.5 rounded bg-[#EEF3F4] dark:bg-[#182A33] text-[11px] text-[#526571] dark:text-[#A3B4BE] inline-flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3 opacity-70" aria-hidden="true" />
                      {dept.shortLabel}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 flex flex-col gap-3">
            {activeDept ? (
              <>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {activeDept.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-[10px] font-semibold uppercase">
                      Review pending
                    </span>
                  </div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{activeDept.description}</p>
                  {activeDept.sensitivityNote && (
                    <div className="rounded-lg bg-[#FFF4DF]/70 dark:bg-[#5C3804]/40 border border-[#A86B16]/30 px-3 py-2 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
                      {activeDept.sensitivityNote}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 mt-1">
                  {activeTemplates.map((tpl) => (
                    <button
                      key={tpl.templateId}
                      type="button"
                      data-testid={`template-create-${tpl.templateId}`}
                      onClick={() => handleChoose(tpl)}
                      className="cq-card-interactive cq-press w-full text-left p-4 rounded-xl bg-white dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] dark:hover:border-[#72C8C0] flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                          {tpl.name}
                        </span>
                        <span className="text-[11px] font-mono-code text-[#0F6B66] dark:text-[#72C8C0] shrink-0">
                          {tpl.sections.length} section{tpl.sections.length === 1 ? '' : 's'} · {tpl.fields.length} field{tpl.fields.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      {tpl.description && (
                        <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                          {tpl.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-1 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                        <span>Start with this template</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#526571] dark:text-[#A3B4BE] py-8 text-center">
                No published department matches “{query}”.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
