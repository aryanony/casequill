import React, { useId, useMemo, useState } from 'react';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { clampSliderValue, computeSliderPercent, triggerPlatformHaptic } from './haptics.ts';

/* -------------------------------------------------------------------------- */
/* 1. CompactRangeInput — Starts BLANK (never assumes normal vital value!)    */
/* -------------------------------------------------------------------------- */

export interface CompactRangeInputProps {
  id?: string;
  label: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  milestones?: ReadonlyArray<number>;
  placeholder?: string;
  disabled?: boolean;
  onChange: (nextValue: number | null) => void;
  testId?: string;
}

export const CompactRangeInput: React.FC<CompactRangeInputProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  milestones = [],
  placeholder = '—',
  disabled = false,
  onChange,
  testId,
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [isDragging, setIsDragging] = useState(false);

  const hasValue = typeof value === 'number' && Number.isFinite(value);
  const displayValue = hasValue ? clampSliderValue(value, min, max, step) : null;
  const sliderVisualVal = displayValue ?? min;
  const pct = hasValue ? computeSliderPercent(sliderVisualVal, min, max) : 0;
  const rangeSpan = Math.max(1, max - min);

  const commit = (raw: number) => {
    if (disabled) return;
    const clamped = clampSliderValue(raw, min, max, step);
    if (milestones.includes(clamped) && clamped !== displayValue) {
      triggerPlatformHaptic('slider_milestone');
    }
    onChange(clamped);
  };

  return (
    <div className="space-y-1.5" data-testid={testId}>
      {/* Top row: Exact numeric input + steppers + optional clear */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            disabled={disabled || (hasValue && displayValue! <= min)}
            aria-label={`Decrease ${label}`}
            onClick={() => commit(hasValue ? displayValue! - step : milestones[0] ?? min)}
            className="cq-press w-7 h-7 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0F6B66] dark:hover:border-[#5EEAD4] disabled:opacity-35 shrink-0 cursor-pointer"
          >
            <Minus className="w-3 h-3" aria-hidden="true" />
          </button>

          <div className="relative flex items-center">
            <input
              id={inputId}
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={step}
              disabled={disabled}
              value={hasValue ? String(displayValue) : ''}
              placeholder={placeholder}
              aria-label={`${label}${unit ? ` (${unit})` : ''}`}
              onChange={(e) => {
                if (disabled) return;
                const raw = e.target.value.trim();
                if (!raw) {
                  onChange(null);
                  return;
                }
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) {
                  onChange(parsed);
                }
              }}
              className={`h-7 w-[68px] px-2 rounded-lg border font-mono-code tabular-nums text-xs font-bold text-center transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F6B66]/20 dark:focus:ring-[#5EEAD4]/25 ${
                hasValue
                  ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66]/45 dark:border-[#5EEAD4]/45 text-[#084E4A] dark:text-[#D2F2EE]'
                  : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF]'
              } disabled:opacity-60`}
            />
          </div>

          <button
            type="button"
            disabled={disabled || (hasValue && displayValue! >= max)}
            aria-label={`Increase ${label}`}
            onClick={() =>
              commit(hasValue ? displayValue! + step : milestones[0] ?? Math.round((min + max) / 2))
            }
            className="cq-press w-7 h-7 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0F6B66] dark:hover:border-[#5EEAD4] disabled:opacity-35 shrink-0 cursor-pointer"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
          </button>

          {unit && (
            <span className="text-[11px] font-mono-code font-medium text-[#526571] dark:text-[#A3B4BE] pl-0.5 shrink-0">
              {unit}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!hasValue ? (
            <span className="text-[10px] font-medium text-[#526571]/80 dark:text-[#A3B4BE]/80 whitespace-nowrap">
              {min}–{max}
            </span>
          ) : (
            !disabled && (
              <button
                type="button"
                onClick={() => onChange(null)}
                aria-label={`Clear ${label}`}
                title="Clear value (back to Not entered)"
                className="w-6 h-6 rounded-md text-[#526571] dark:text-[#A3B4BE] hover:text-[#B64A42] hover:bg-[#FCEDEA] dark:hover:bg-[#7A2822]/40 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Compact tactile range track */}
      <div className="relative h-6 flex items-center select-none">
        <div className="w-full h-2 rounded-full bg-[#DCE7E9] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] overflow-hidden pointer-events-none relative">
          {hasValue && (
            <div
              className="h-full rounded-full cq-neon-bar transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>

        {/* Milestone ticks */}
        {milestones.map((m) => {
          const mPct = Math.min(100, Math.max(0, ((m - min) / rangeSpan) * 100));
          return (
            <span
              key={`tick-${m}`}
              aria-hidden="true"
              style={{ left: `calc(${mPct}% - 1px)` }}
              className="pointer-events-none absolute w-0.5 h-3 rounded-full bg-[#526571]/25 dark:bg-[#A3B4BE]/25"
            />
          );
        })}

        {/* Thumb (muted hollow when blank, vivid filled when set!) */}
        <div
          aria-hidden="true"
          style={{ left: hasValue ? `calc(${pct}% - 9px)` : '0px' }}
          className={`pointer-events-none absolute w-[18px] h-[18px] rounded-full border-2 flex items-center justify-center transition-all duration-100 ${
            hasValue
              ? `bg-white dark:bg-[#0B171D] border-[#0F6B66] dark:border-[#5EEAD4] shadow-[0_1px_8px_rgba(15,107,102,0.4)] ${isDragging ? 'scale-120' : ''}`
              : 'bg-[#F7F9F8]/90 dark:bg-[#182A33]/90 border-dashed border-[#8EA1AC] dark:border-[#4F6875] opacity-75'
          }`}
        >
          {hasValue && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B66] dark:bg-[#5EEAD4]" />
          )}
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={sliderVisualVal}
          aria-label={`${label} slider`}
          aria-valuetext={hasValue ? `${displayValue} ${unit}`.trim() : 'Not entered'}
          onPointerDown={() => setIsDragging(true)}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          onChange={(e) => commit(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
      </div>

      {/* Tiny clickable milestone chips */}
      {milestones.length > 0 && (
        <div className="flex items-center gap-1 flex-wrap">
          {milestones.map((m) => {
            const active = hasValue && Math.abs(displayValue! - m) < step / 2;
            return (
              <button
                key={m}
                type="button"
                disabled={disabled}
                onClick={() => commit(m)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-code tabular-nums border transition-colors cursor-pointer disabled:opacity-45 ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#5EEAD4] text-white dark:text-[#032220] border-[#0F6B66] dark:border-[#5EEAD4] font-bold'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] hover:text-[#0F6B66]'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. BloodPressureInput — Dual Systolic / Diastolic storing "120/80"         */
/* -------------------------------------------------------------------------- */

export interface BloodPressureInputProps {
  id?: string;
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (nextCombined: string | null) => void;
  testId?: string;
}

export const BloodPressureInput: React.FC<BloodPressureInputProps> = ({
  id,
  label,
  value,
  disabled = false,
  onChange,
  testId,
}) => {
  const parts = value.split('/');
  const sysVal = (parts[0] ?? '').replace(/[^\d]/g, '').slice(0, 3);
  const diaVal = (parts[1] ?? '').replace(/[^\d]/g, '').slice(0, 3);

  const emit = (nextSys: string, nextDia: string) => {
    const s = nextSys.replace(/[^\d]/g, '').slice(0, 3);
    const d = nextDia.replace(/[^\d]/g, '').slice(0, 3);
    if (!s && !d) {
      onChange(null);
      return;
    }
    onChange(`${s}/${d}`);
  };

  return (
    <div className="flex items-center gap-1.5" data-testid={testId}>
      <div className="flex-1 min-w-0">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={sysVal}
          placeholder="Sys"
          aria-label={`${label} systolic`}
          onChange={(e) => emit(e.target.value, diaVal)}
          className="h-9 w-full px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code font-semibold text-center text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66] dark:focus:border-[#5EEAD4] disabled:opacity-60"
        />
      </div>
      <span className="font-mono-code font-bold text-sm text-[#526571] dark:text-[#A3B4BE] select-none">
        /
      </span>
      <div className="flex-1 min-w-0">
        <input
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={diaVal}
          placeholder="Dia"
          aria-label={`${label} diastolic`}
          onChange={(e) => emit(sysVal, e.target.value)}
          className="h-9 w-full px-2.5 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-xs font-mono-code font-semibold text-center text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66] dark:focus:border-[#5EEAD4] disabled:opacity-60"
        />
      </div>
      <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] shrink-0">
        mmHg
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. CheckboxGroup — Accessible visual checkboxes for multi-area checklists  */
/* -------------------------------------------------------------------------- */

export interface ChoiceItem {
  value: string;
  label: string;
  helpText?: string;
}

export interface CheckboxGroupProps {
  label: string;
  selectedTokens: ReadonlyArray<string>;
  options: ReadonlyArray<ChoiceItem>;
  disabled?: boolean;
  columns?: 2 | 3;
  onChange: (nextLabels: string[]) => void;
  testId?: string;
}

export const CheckboxGroup: React.FC<CheckboxGroupProps> = ({
  label,
  selectedTokens,
  options,
  disabled = false,
  columns = 2,
  onChange,
  testId,
}) => {
  const tokenSet = useMemo(() => new Set(selectedTokens), [selectedTokens]);

  const toggle = (opt: ChoiceItem) => {
    if (disabled) return;
    triggerPlatformHaptic('selection');
    const isChecked = tokenSet.has(opt.value) || tokenSet.has(opt.label);
    const next = isChecked
      ? selectedTokens.filter((t) => t !== opt.value && t !== opt.label)
      : [...selectedTokens, opt.label];
    onChange(next);
  };

  return (
    <div
      role="group"
      aria-label={label}
      data-testid={testId}
      className={`grid grid-cols-1 gap-1.5 ${
        columns === 3 ? 'sm:grid-cols-2 md:grid-cols-3' : 'sm:grid-cols-2'
      }`}
    >
      {options.map((opt) => {
        const checked = tokenSet.has(opt.value) || tokenSet.has(opt.label);
        return (
          <button
            key={opt.value}
            type="button"
            role="checkbox"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => toggle(opt)}
            className={`cq-press min-h-[34px] px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2 text-xs transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
              checked
                ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#5EEAD4] text-[#084E4A] dark:text-[#D2F2EE] font-semibold'
                : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]/60'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                checked
                  ? 'bg-[#0F6B66] dark:bg-[#5EEAD4] border-[#0F6B66] dark:border-[#5EEAD4] text-white dark:text-[#032220]'
                  : 'bg-white dark:bg-[#112028] border-[#9FB0BA] dark:border-[#4F6875]'
              }`}
            >
              {checked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
            </span>
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. RadioInlineGroup — Compact visual radio buttons with dot indicator      */
/* -------------------------------------------------------------------------- */

export interface RadioInlineGroupProps {
  label: string;
  value: string;
  options: ReadonlyArray<ChoiceItem>;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
  testId?: string;
}

export const RadioInlineGroup: React.FC<RadioInlineGroupProps> = ({
  label,
  value,
  options,
  disabled = false,
  onChange,
  testId,
}) => {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      className="flex flex-wrap gap-1.5"
    >
      {options.map((opt) => {
        const selected = value === opt.value || value === opt.label;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => {
              if (disabled) return;
              triggerPlatformHaptic('selection');
              onChange(opt.value);
            }}
            className={`cq-press min-h-[34px] px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
              selected
                ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/55 border-[#0F6B66] dark:border-[#5EEAD4] text-[#084E4A] dark:text-[#D2F2EE] font-semibold'
                : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]/60'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                selected
                  ? 'border-[#0F6B66] dark:border-[#5EEAD4]'
                  : 'border-[#9FB0BA] dark:border-[#4F6875]'
              }`}
            >
              {selected && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B66] dark:bg-[#5EEAD4]" />
              )}
            </span>
            <span className="whitespace-nowrap">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
