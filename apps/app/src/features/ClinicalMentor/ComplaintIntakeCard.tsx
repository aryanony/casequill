import React, { useMemo, useState } from 'react';
import {
  FIELD_IMPORTANCE_META,
  getDepartmentPostingSchema,
  isIntakeFieldVisible,
  serializeSpecializedDetails,
  validateRequiredDepartmentFields,
  type ClinicalDepartmentPathway,
  type ClinicalIntake,
  type DepartmentIntakeField,
  type FieldImportance,
  type SpecializedFieldValues,
} from '@casequill/config';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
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
  instantLoading?: boolean;
  isDefaultPosting?: boolean;
  onPinAsDefaultPosting?: (postingUnit: string) => void;
  onOpenSwitchPosting?: () => void;
  errorMessage: string | null;
  onBackToDepartments: () => void;
  onStartHistory: (intake: ClinicalIntake) => void;
  onInstantDiagnosis?: (intake: ClinicalIntake) => void;
}

const ImportanceBadge: React.FC<{ importance: FieldImportance }> = ({ importance }) => {
  const meta = FIELD_IMPORTANCE_META[importance];
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold leading-none shrink-0 ${meta.badgeClass}`}
    >
      {importance === 'required' && (
        <span aria-hidden="true" className="text-[#C53030] dark:text-[#FCA5A5] font-black">
          *
        </span>
      )}
      <span>{meta.shortLabel}</span>
    </span>
  );
};

function buildInitialFieldValues(
  schema: ReturnType<typeof getDepartmentPostingSchema>,
  intake: ClinicalIntake,
): SpecializedFieldValues {
  const values: SpecializedFieldValues = {};
  const existing = intake.specializedDetails ?? {};
  for (const field of schema.fields) {
    const saved = existing[field.label];
    if (saved !== undefined) {
      if (field.type === 'multi_select') {
        values[field.key] = saved
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (field.type === 'toggle') {
        values[field.key] = saved.toLowerCase() === 'yes';
      } else if (field.type === 'range' || field.type === 'number') {
        const parsed = Number.parseFloat(saved);
        if (!Number.isNaN(parsed)) values[field.key] = parsed;
      } else {
        values[field.key] = saved;
      }
    } else if (field.type === 'toggle') {
      values[field.key] = false;
    }
  }
  return values;
}

function parseAgeSexFields(raw?: string): { initials: string; age: string; sex: string } {
  const text = (raw ?? '').trim();
  if (!text) return { initials: '', age: '', sex: '' };
  const ageMatch = text.match(/(\d{1,3})\s*(?:-?\s*(?:year|yr|y)[-\s]*(?:old)?|\/)/i);
  const age = ageMatch ? ageMatch[1] : '';
  const sexMatch = text.match(/\b(female|male|other|woman|man|boy|girl|f|m)\b/i);
  let sex = '';
  if (sexMatch) {
    const token = sexMatch[1].toLowerCase();
    if (token === 'female' || token === 'woman' || token === 'girl' || token === 'f') sex = 'Female';
    else if (token === 'male' || token === 'man' || token === 'boy' || token === 'm') sex = 'Male';
    else sex = 'Other';
  }
  const parenMatch = text.match(/^([^(]+?)\s*\(/);
  const initials = parenMatch ? parenMatch[1].trim() : '';
  return { initials, age, sex };
}

export const ComplaintIntakeCard: React.FC<ComplaintIntakeCardProps> = ({
  department,
  initialIntake,
  loading,
  instantLoading = false,
  isDefaultPosting = false,
  onPinAsDefaultPosting,
  onOpenSwitchPosting,
  errorMessage,
  onBackToDepartments,
  onStartHistory,
  onInstantDiagnosis,
}) => {
  const schema = useMemo(() => getDepartmentPostingSchema(department.id), [department.id]);

  const [postingUnit, setPostingUnit] = useState<string>(
    initialIntake.postingUnit && schema.postingUnits.includes(initialIntake.postingUnit)
      ? initialIntake.postingUnit
      : schema.defaultUnit,
  );
  const [complaintDraft, setComplaintDraft] = useState('');
  const [complaints, setComplaints] = useState<string[]>(initialIntake.complaints);
  const [duration, setDuration] = useState(initialIntake.duration ?? '');
  const [ageSex, setAgeSex] = useState(initialIntake.ageSex ?? '');
  const initialPatient = useMemo(() => parseAgeSexFields(initialIntake.ageSex), [initialIntake.ageSex]);
  const [patientInitials, setPatientInitials] = useState(initialPatient.initials);
  const [patientAge, setPatientAge] = useState(initialPatient.age);
  const [patientSex, setPatientSex] = useState(initialPatient.sex);
  const [patientOccupation, setPatientOccupation] = useState('');
  const [patientInformant, setPatientInformant] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState(initialIntake.additionalInfo ?? '');
  const [fieldValues, setFieldValues] = useState<SpecializedFieldValues>(() =>
    buildInitialFieldValues(schema, initialIntake),
  );
  const [showMissingHighlights, setShowMissingHighlights] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  React.useEffect(() => {
    setPostingUnit(
      initialIntake.postingUnit && schema.postingUnits.includes(initialIntake.postingUnit)
        ? initialIntake.postingUnit
        : schema.defaultUnit,
    );
    setComplaints(initialIntake.complaints);
    setDuration(initialIntake.duration ?? '');
    setAgeSex(initialIntake.ageSex ?? '');
    const parsed = parseAgeSexFields(initialIntake.ageSex);
    setPatientInitials(parsed.initials);
    setPatientAge(parsed.age);
    setPatientSex(parsed.sex);
    setPatientOccupation('');
    setPatientInformant('');
    setAdditionalInfo(initialIntake.additionalInfo ?? '');
    setFieldValues(buildInitialFieldValues(schema, initialIntake));
    setShowMissingHighlights(false);
    setValidationError(null);
  }, [department.id]);

  const visibleFields = useMemo(
    () => schema.fields.filter((f) => isIntakeFieldVisible(f, fieldValues)),
    [schema.fields, fieldValues],
  );
  const hiddenFieldCount = schema.fields.length - visibleFields.length;

  const reqCheck = useMemo(
    () => validateRequiredDepartmentFields(schema, fieldValues),
    [schema, fieldValues],
  );

  // Universal required fields = Posting Unit + Presenting Complaint(s)
  const universalReqFilled = (postingUnit.trim() ? 1 : 0) + (complaints.length > 0 || complaintDraft.trim() ? 1 : 0);
  const totalReqCount = 2 + reqCheck.requiredCount;
  const totalReqFilled = universalReqFilled + reqCheck.filledCount;

  const updateField = (key: string, value: string | string[] | number | boolean) => {
    setFieldValues((prev) => ({ ...prev, [key]: value }));
    if (validationError) setValidationError(null);
  };

  const toggleMultiOption = (key: string, optionValue: string) => {
    setFieldValues((prev) => {
      const current = Array.isArray(prev[key]) ? (prev[key] as string[]) : [];
      const next = current.includes(optionValue)
        ? current.filter((v) => v !== optionValue)
        : [...current, optionValue];
      return { ...prev, [key]: next };
    });
    if (validationError) setValidationError(null);
  };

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

  const validateAndBuildIntake = (): ClinicalIntake | null => {
    const finalComplaints = complaintDraft.trim()
      ? [...complaints, complaintDraft.trim()]
      : complaints;

    const missing: string[] = [];
    if (!postingUnit.trim()) missing.push('Posting Ward / Unit');
    if (finalComplaints.length === 0) missing.push('Presenting complaint(s)');
    missing.push(...reqCheck.missingLabels);

    if (missing.length > 0) {
      setShowMissingHighlights(true);
      setValidationError(
        `Please fill required (*) fields: ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` (+${missing.length - 4} more)` : ''}.`,
      );
      return null;
    }

    setValidationError(null);
    setShowMissingHighlights(false);
    const specializedDetails = serializeSpecializedDetails(schema, fieldValues);

    const ageSexCore = [
      patientAge.trim() ? `${patientAge.trim()}-year-old` : '',
      patientSex.trim() ? patientSex.trim().toLowerCase() : '',
    ]
      .filter(Boolean)
      .join(' ');
    const composedAgeSex = patientInitials.trim()
      ? ageSexCore
        ? `${patientInitials.trim()} (${ageSexCore})`
        : patientInitials.trim()
      : ageSexCore || ageSex.trim();
    const extraPatientMeta = [
      patientOccupation.trim() ? `Occupation: ${patientOccupation.trim()}` : '',
      patientInformant.trim() ? `Informant: ${patientInformant.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const composedAdditionalInfo = [extraPatientMeta, additionalInfo.trim()]
      .filter(Boolean)
      .join('\n');

    return {
      departmentId: department.id,
      postingUnit: postingUnit.trim(),
      complaints: Array.from(new Set(finalComplaints)).slice(0, 10),
      duration: duration.trim() || undefined,
      associatedSymptoms: initialIntake.associatedSymptoms?.trim() || undefined,
      ageSex: composedAgeSex || undefined,
      additionalInfo: composedAdditionalInfo || undefined,
      specializedDetails: Object.keys(specializedDetails).length ? specializedDetails : undefined,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const built = validateAndBuildIntake();
    if (built) onStartHistory(built);
  };

  const handleInstantClick = () => {
    if (!onInstantDiagnosis) return;
    const built = validateAndBuildIntake();
    if (built) onInstantDiagnosis(built);
  };

  const applyScenario = (sc: ClinicalDepartmentPathway['exampleScenarios'][number]) => {
    setComplaints(sc.complaints);
    setDuration(sc.duration ?? '');
    setAgeSex(sc.ageSex ?? '');
    const parsed = parseAgeSexFields(sc.ageSex);
    setPatientInitials(parsed.initials);
    setPatientAge(parsed.age);
    setPatientSex(parsed.sex);
    setAdditionalInfo(sc.additionalInfo ?? sc.associatedSymptoms ?? '');
    setValidationError(null);
    setShowMissingHighlights(false);
  };

  const isFieldMissing = (field: DepartmentIntakeField) => {
    if (!showMissingHighlights || field.importance !== 'required') return false;
    const val = fieldValues[field.key];
    return (
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '') ||
      (Array.isArray(val) && val.length === 0)
    );
  };

  const renderSpecializedField = (field: DepartmentIntakeField) => {
    const val = fieldValues[field.key];
    const missing = isFieldMissing(field);
    const spanClass = field.width === 'full' ? 'sm:col-span-2' : 'sm:col-span-1';

    const activeNegativeHint =
      typeof val === 'string' && field.negativeHints ? field.negativeHints[val] : undefined;

    return (
      <div
        key={field.key}
        data-testid={`intake-field-${field.key}`}
        className={`${spanClass} rounded-xl border p-3 space-y-2 transition-all ${
          missing
            ? 'border-[#DC2626] bg-[#FFF5F5] dark:bg-[#4A1C19]/35 ring-1 ring-[#DC2626]/25'
            : field.isGateField
              ? 'border-[#0F6B66]/45 dark:border-[#72C8C0]/40 bg-[#F4FAF9] dark:bg-[#0D2124]'
              : field.importance === 'required'
                ? 'border-[#E6C5C1] dark:border-[#6A3531] bg-[#FFFCFC] dark:bg-[#131F26]'
                : 'border-[#DFE7E7] dark:border-[#263B46] bg-[#FAFCFC] dark:bg-[#0D1A21]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <label
              htmlFor={`mentor-field-${field.key}`}
              className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug inline-flex items-center gap-1 flex-wrap"
            >
              <span>{field.label}</span>
              {field.importance === 'required' && (
                <span className="text-[#C53030] dark:text-[#FCA5A5] font-black" aria-label="required">
                  *
                </span>
              )}
              {field.isGateField && (
                <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]">
                  Ask first
                </span>
              )}
            </label>
            {field.hint && (
              <p className="text-[11px] text-[#5B707C] dark:text-[#96AAB5] leading-snug mt-0.5">
                {field.hint}
              </p>
            )}
          </div>
          <ImportanceBadge importance={field.importance} />
        </div>

        {/* Dynamic Input Control */}
        {field.type === 'select' && (
          <select
            id={`mentor-field-${field.key}`}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => updateField(field.key, e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-medium text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35 cursor-pointer"
          >
            <option value="">Select an option…</option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {field.type === 'radio' && (
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={field.label}>
            {field.options?.map((opt) => {
              const active = val === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateField(field.key, active ? '' : opt.value)}
                  className={`cq-press h-8 px-2.5 rounded-lg border text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734] shadow-xs'
                      : 'bg-white dark:bg-[#0B171D] border-[#CBD6D8] dark:border-[#2E4654] text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66]/60'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full border flex items-center justify-center ${
                      active ? 'border-white dark:border-[#003734] bg-white/25' : 'border-[#96AAB5]'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {field.type === 'multi_select' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={field.label}>
            {field.options?.map((opt) => {
              const selectedList = Array.isArray(val) ? val : [];
              const active = selectedList.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMultiOption(field.key, opt.value)}
                  className={`cq-press h-8 px-2.5 rounded-lg border text-xs font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A] border-[#0F6B66] dark:border-[#72C8C0] text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'bg-white dark:bg-[#0B171D] border-[#CBD6D8] dark:border-[#2E4654] text-[#364954] dark:text-[#CBD7DD] hover:border-[#0F6B66]/60'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] font-bold ${
                      active
                        ? 'bg-[#0F6B66] dark:bg-[#72C8C0] border-[#0F6B66] dark:border-[#72C8C0] text-white dark:text-[#003734]'
                        : 'border-[#96AAB5]'
                    }`}
                  >
                    {active && <Check className="w-2.5 h-2.5" aria-hidden="true" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {field.type === 'range' && (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center gap-3">
              <input
                id={`mentor-field-${field.key}`}
                type="range"
                min={field.min ?? 0}
                max={field.max ?? 10}
                step={field.step ?? 1}
                value={typeof val === 'number' ? val : (field.min ?? 0)}
                onChange={(e) => updateField(field.key, Number(e.target.value))}
                className="flex-1 cq-slider accent-[#0F6B66] cursor-pointer"
              />
              <span className="min-w-[58px] text-center font-mono-code text-xs font-bold px-2 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] tabular-nums">
                {typeof val === 'number' ? val : '—'}
                {typeof val === 'number' && field.unit ? field.unit : ''}
              </span>
            </div>
            {field.rangeLabels && (
              <div className="flex items-center justify-between text-[10px] font-medium text-[#5B707C] dark:text-[#96AAB5]">
                <span>{field.rangeLabels[0]}</span>
                <span>{field.rangeLabels[1]}</span>
              </div>
            )}
          </div>
        )}

        {field.type === 'number' && (
          <div className="flex items-center gap-2">
            <input
              id={`mentor-field-${field.key}`}
              type="number"
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
              value={typeof val === 'number' ? val : ''}
              onChange={(e) =>
                updateField(field.key, e.target.value === '' ? '' : Number(e.target.value))
              }
              placeholder={field.placeholder ?? 'Enter number'}
              className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-mono-code text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
            />
            {field.unit && (
              <span className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] shrink-0">
                {field.unit}
              </span>
            )}
          </div>
        )}

        {field.type === 'date' && (
          <input
            id={`mentor-field-${field.key}`}
            type="date"
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => updateField(field.key, e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-medium text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
          />
        )}

        {field.type === 'toggle' && (
          <div className="flex items-center gap-2">
            <button
              id={`mentor-field-${field.key}`}
              type="button"
              role="switch"
              aria-checked={Boolean(val)}
              onClick={() => updateField(field.key, !val)}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                val ? 'bg-[#0F6B66] dark:bg-[#72C8C0]' : 'bg-[#CBD6D8] dark:bg-[#2E4654]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  val ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
              {val ? 'Yes' : 'No'}
            </span>
          </div>
        )}

        {field.type === 'text' && (
          <input
            id={`mentor-field-${field.key}`}
            type="text"
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => updateField(field.key, e.target.value)}
            placeholder={field.placeholder ?? ''}
            className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
          />
        )}

        {field.type === 'textarea' && (
          <textarea
            id={`mentor-field-${field.key}`}
            rows={2}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => updateField(field.key, e.target.value)}
            placeholder={field.placeholder ?? ''}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
          />
        )}

        {activeNegativeHint && (
          <p
            data-testid={`negative-hint-${field.key}`}
            className="rounded-lg bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/20 px-2.5 py-1.5 text-[11px] font-medium text-[#1E4768] dark:text-[#D6EBFA]"
          >
            {activeNegativeHint}
          </p>
        )}
      </div>
    );
  };

  return (
    <div data-testid="clinical-complaint-intake" className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onBackToDepartments}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Change Department</span>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {isDefaultPosting ? (
            <span
              data-testid="intake-default-posting-badge"
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border border-[#0F6B66]/30 inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              <span>Active Posting</span>
            </span>
          ) : (
            onPinAsDefaultPosting && (
              <button
                type="button"
                onClick={() => onPinAsDefaultPosting(postingUnit)}
                data-testid="intake-pin-default-posting-btn"
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-[#112028] text-[#0F6B66] dark:text-[#72C8C0] border border-[#0F6B66]/45 hover:bg-[#E6F3F1] cursor-pointer"
              >
                Set as Default Posting
              </button>
            )
          )}

          {onOpenSwitchPosting && (
            <button
              type="button"
              onClick={onOpenSwitchPosting}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#112028] text-[#526571] dark:text-[#A3B4BE] border border-[#CBD6D8] dark:border-[#2E4654] hover:border-[#0F6B66] cursor-pointer"
            >
              Switch Rotation
            </button>
          )}

          <span
            data-testid="intake-required-progress"
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 tabular-nums ${
              totalReqFilled >= totalReqCount
                ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] border-[#0F6B66]/35'
                : 'bg-[#FCEDEA] dark:bg-[#4A1C19]/75 text-[#9B2C2C] dark:text-[#FECACA] border-[#E5A39D]'
            }`}
          >
            {totalReqFilled >= totalReqCount ? (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {totalReqFilled}/{totalReqCount} Required ready
            </span>
          </span>

          <span
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
            style={{ backgroundColor: department.accentHex }}
          >
            {department.name}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-6 space-y-5"
      >
        {/* Header */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              Step 2 of 3 · {department.shortName} Bedside Intake
            </span>
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded-md border"
              style={{
                backgroundColor: schema.wardColorBg,
                color: schema.wardColorText,
                borderColor: schema.wardColorBorder,
              }}
            >
              {schema.mbbsPhase}
            </span>
          </div>
          <h1 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Record {department.shortName} posting case details
          </h1>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            {department.reasoningFocus}
          </p>
        </div>

        {/* 3-Color Clinical Field Legend */}
        <div
          data-testid="intake-importance-legend"
          className="rounded-xl bg-[#F4F7F7] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3.5 py-2.5 flex items-center gap-3 flex-wrap text-[11px]"
        >
          <span className="font-bold text-[#172B36] dark:text-[#E2ECEF]">Field guide:</span>
          <span className="inline-flex items-center gap-1.5">
            <ImportanceBadge importance="required" />
            <span className="text-[#526571] dark:text-[#A3B4BE]">Must fill</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ImportanceBadge importance="recommended" />
            <span className="text-[#526571] dark:text-[#A3B4BE]">Good to have (high-yield)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ImportanceBadge importance="optional" />
            <span className="text-[#526571] dark:text-[#A3B4BE]">Extra context</span>
          </span>
        </div>

        {/* Quick Examples */}
        {department.exampleScenarios.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#526571] dark:text-[#A3B4BE] font-medium">Quick scenario:</span>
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

        {/* Section A — Posting Unit + Presenting Complaints */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Posting Ward / Unit */}
          <div className="rounded-xl border border-[#E6C5C1] dark:border-[#6A3531] bg-[#FFFCFC] dark:bg-[#131F26] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mentor-posting-unit"
                className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                <span>Posting Ward / Unit</span>
                <span className="text-[#C53030] dark:text-[#FCA5A5] font-black">*</span>
              </label>
              <ImportanceBadge importance="required" />
            </div>
            <select
              id="mentor-posting-unit"
              value={postingUnit}
              onChange={(e) => setPostingUnit(e.target.value)}
              data-testid="mentor-posting-unit-select"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35 cursor-pointer"
            >
              {schema.postingUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          {/* Compact Patient Basics */}
          <div className="sm:col-span-2 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FAFCFC] dark:bg-[#0D1A21] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Patient details
              </span>
              <span className="text-[11px] text-[#5B7078] dark:text-[#90A8B2]">
                Use initials for privacy
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              <label className="space-y-1">
                <span className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#2E4852] dark:text-[#C5D8DE]">
                  <span>Name / Initials</span>
                  <ImportanceBadge importance="optional" />
                </span>
                <input
                  id="mentor-patient-initials"
                  type="text"
                  value={patientInitials}
                  onChange={(e) => setPatientInitials(e.target.value)}
                  placeholder="e.g. R.K."
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                />
              </label>

              <label className="space-y-1">
                <span className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#2E4852] dark:text-[#C5D8DE]">
                  <span>Age</span>
                  <ImportanceBadge importance="recommended" />
                </span>
                <input
                  id="mentor-patient-age"
                  type="number"
                  min={0}
                  max={120}
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="e.g. 48"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                />
              </label>

              <label className="space-y-1">
                <span className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#2E4852] dark:text-[#C5D8DE]">
                  <span>Sex</span>
                  <ImportanceBadge importance="recommended" />
                </span>
                <select
                  id="mentor-patient-sex"
                  value={patientSex}
                  onChange={(e) => setPatientSex(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35 cursor-pointer"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#2E4852] dark:text-[#C5D8DE]">
                  <span>Occupation</span>
                  <ImportanceBadge importance="optional" />
                </span>
                <input
                  id="mentor-patient-occupation"
                  type="text"
                  value={patientOccupation}
                  onChange={(e) => setPatientOccupation(e.target.value)}
                  placeholder="e.g. Teacher"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                />
              </label>

              <label className="space-y-1">
                <span className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#2E4852] dark:text-[#C5D8DE]">
                  <span>Informant</span>
                  <ImportanceBadge importance="optional" />
                </span>
                <input
                  id="mentor-patient-informant"
                  type="text"
                  value={patientInformant}
                  onChange={(e) => setPatientInformant(e.target.value)}
                  placeholder="Self (reliable)"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
                />
              </label>
            </div>
          </div>

          {/* Multiple Presenting Complaints Chips Input */}
          <div
            className={`sm:col-span-2 rounded-xl border p-3 space-y-2 ${
              showMissingHighlights && complaints.length === 0 && !complaintDraft.trim()
                ? 'border-[#DC2626] bg-[#FFF5F5] dark:bg-[#4A1C19]/35 ring-1 ring-[#DC2626]/25'
                : 'border-[#E6C5C1] dark:border-[#6A3531] bg-[#FFFCFC] dark:bg-[#131F26]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mentor-complaint-input"
                className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1"
              >
                <span>Presenting complaint(s)</span>
                <span className="text-[#C53030] dark:text-[#FCA5A5] font-black">*</span>
              </label>
              <ImportanceBadge importance="required" />
            </div>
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
                placeholder="Type symptom & press Enter to add multiple complaints"
                data-testid="mentor-complaint-input"
                className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
              />
              <button
                type="button"
                onClick={() => addComplaint(complaintDraft)}
                data-testid="mentor-add-complaint-btn"
                className="h-9 px-3 rounded-lg border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {complaints.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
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

          {/* Duration */}
          <div className="sm:col-span-2 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FAFCFC] dark:bg-[#0D1A21] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mentor-duration-input"
                className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]"
              >
                Duration of primary complaint
              </label>
              <ImportanceBadge importance="recommended" />
            </div>
            <input
              id="mentor-duration-input"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 4 days, 2 hours, 3 months"
              className="w-full h-9 px-3 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
            />
          </div>
        </div>

        {/* Section B — Department-Specific Specialized Typed Fields */}
        <section aria-label={`${department.shortName} specific clinical inputs`} className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 border-b border-[#DFE7E7] dark:border-[#263B46] pb-2">
            <h2 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: department.accentHex }}
                aria-hidden="true"
              />
              <span>{department.shortName}-Specific Bedside Inputs</span>
            </h2>
            <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] whitespace-nowrap shrink-0 tabular-nums">
              {visibleFields.length} shown
              {hiddenFieldCount > 0 ? ` · ${hiddenFieldCount} smart-hidden` : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleFields.map(renderSpecializedField)}
          </div>
        </section>

        {/* Optional Free Notes */}
        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#FAFCFC] dark:bg-[#0D1A21] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="mentor-notes-input"
              className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]"
            >
              Additional bedside history already known
            </label>
            <ImportanceBadge importance="optional" />
          </div>
          <textarea
            id="mentor-notes-input"
            rows={2}
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            placeholder="Never enter patient names, phones, addresses, or UHID/ABHA numbers."
            className="w-full px-3 py-2 rounded-lg border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/35"
          />
        </div>

        {/* History-Only Guarantee */}
        <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#16324A]/65 border border-[#356F9D]/25 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Smart History-Only Intake:</strong> Follow-up boxes only appear after you confirm
            a finding is present. You&apos;ll choose your export format (PDF default, DOC, or advanced
            formats) at the end after generating your report.
          </span>
        </div>

        {(validationError || errorMessage) && (
          <div
            role="alert"
            data-testid="intake-validation-error"
            className="rounded-xl bg-[#FCEDEA] dark:bg-[#4A1C19]/80 border border-[#DC2626]/45 px-3.5 py-2.5 text-xs font-semibold text-[#8C261F] dark:text-[#FECACA] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{validationError ?? errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-1">
          {onInstantDiagnosis && (
            <button
              type="button"
              disabled={loading || instantLoading}
              onClick={handleInstantClick}
              data-testid="mentor-instant-diagnosis-btn"
              className="cq-press h-11 px-4 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] bg-white dark:bg-[#0D1A21] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/50 text-[#084E4A] dark:text-[#D2F2EE] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {instantLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Diagnosis &amp; Summaries…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Instant AI Diagnosis (1 Step)</span>
                </>
              )}
            </button>
          )}
          <button
            type="submit"
            disabled={loading || instantLoading}
            data-testid="mentor-start-history-btn"
            className="cq-press h-11 px-5 rounded-xl bg-[#0F6B66] hover:bg-[#0B534F] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analysing {department.shortName} Case…</span>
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
