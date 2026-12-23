import React, { useState } from 'react';
import { FACT_STATE_META, getFactStateLabel } from '@casequill/domain';
import type { FactState } from '@casequill/schemas';
import { ChevronDown, ChevronUp } from 'lucide-react';

export interface FactStateSelectorProps {
  fieldLabel: string;
  value: FactState;
  applicableStates: readonly FactState[];
  primaryStates?: readonly FactState[];
  onChange: (nextState: FactState) => void;
  disabled?: boolean;
  /** Compact inline row without floating popovers that can overlap options. */
  compact?: boolean;
  /**
   * Smart display mode for compact rows:
   * - `minimal`: for typed inputs (checkboxes, radios, dropdowns, sliders, text) — shows only Clear / Not asked / N/A.
   * - `sign`: for bedside yes/no signs — shows Present / Absent / Not examined (or Not asked) / N/A inline.
   * - `full`: legacy multi-state view.
   */
  mode?: 'minimal' | 'sign' | 'full';
}

/**
 * Clean clinical fact-state selector.
 * Keeps compact capture calm and non-overlapping (zero floating popover menus over options)
 * while preserving all 9 FactState values in the data model and non-compact mode.
 */
export const FactStateSelector: React.FC<FactStateSelectorProps> = ({
  fieldLabel,
  value,
  applicableStates,
  primaryStates,
  onChange,
  disabled = false,
  compact = false,
  mode = 'minimal',
}) => {
  const [showAllStates, setShowAllStates] = useState(false);

  const visiblePrimary =
    primaryStates && primaryStates.length > 0
      ? primaryStates.filter((s) => applicableStates.includes(s))
      : applicableStates.slice(0, 4);

  const extraStates = applicableStates.filter((s) => !visiblePrimary.includes(s));
  const activeInExtra = extraStates.includes(value);
  const expanded = showAllStates || activeInExtra;

  // Pick the clearest single unanswered mark based on the field's domain
  const unansweredState: FactState = applicableStates.includes('not_examined')
    ? 'not_examined'
    : applicableStates.includes('not_asked')
      ? 'not_asked'
      : 'not_available';
  const unansweredLabel =
    unansweredState === 'not_examined'
      ? 'Not examined'
      : unansweredState === 'not_asked'
        ? 'Not asked'
        : 'Not available';
  const supportsNA = applicableStates.includes('not_applicable');

  const getButtonStyle = (state: FactState, isActive: boolean): string => {
    if (!isActive) {
      return compact
        ? 'bg-transparent text-[#526571] dark:text-[#A3B4BE] border-transparent hover:bg-white/90 dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
        : 'bg-[#EEF3F4]/85 dark:bg-[#182A33]/85 backdrop-blur-xs text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0] dark:hover:border-[#2DD4BF] hover:shadow-[0_2px_10px_-3px_rgba(14,165,160,0.25)]';
    }
    const tone = FACT_STATE_META[state].tone;
    switch (tone) {
      case 'primary':
        return 'bg-[#0F6B66] dark:bg-[#5EEAD4] text-white dark:text-[#032220] border-[#0F6B66] dark:border-[#5EEAD4] font-semibold shadow-xs';
      case 'negative':
        return 'bg-[#23856D] dark:bg-[#6EE7B7] text-white dark:text-[#022C22] border-[#23856D] dark:border-[#6EE7B7] font-semibold shadow-xs';
      case 'warning':
        return 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] border-[#C98A2B] dark:border-[#F0B865] font-semibold shadow-xs';
      case 'danger':
        return 'bg-[#FCEDEA] dark:bg-[#7A2822] text-[#7A2822] dark:text-[#FCEDEA] border-[#B64A42] dark:border-[#F29D96] font-semibold shadow-xs';
      default:
        return 'bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D] border-[#172B36] dark:border-[#E2ECEF] font-semibold shadow-xs';
    }
  };

  if (compact && mode === 'minimal') {
    const hasCustomStatus =
      value === 'not_asked' ||
      value === 'not_examined' ||
      value === 'not_available' ||
      value === 'not_applicable' ||
      value === 'needs_review' ||
      value === 'conflicting';
    const hasValue = value === 'present' || value === 'negative';

    return (
      <div
        role="group"
        aria-label={`${fieldLabel} quick status`}
        className="flex items-center justify-end gap-1.5 flex-wrap pt-1 border-t border-[#DFE7E7]/55 dark:border-[#263B46]/55"
      >
        {hasValue ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange('not_entered')}
            className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#B64A42] dark:hover:text-[#F29D96] transition-colors cursor-pointer disabled:opacity-50"
          >
            Clear
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={value === unansweredState}
              onClick={() => onChange(value === unansweredState ? 'not_entered' : unansweredState)}
              className={`min-h-[24px] px-2 rounded-md border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                value === unansweredState
                  ? 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] border-[#C98A2B] dark:border-[#F0B865] font-semibold'
                  : 'bg-transparent text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7]/80 dark:border-[#263B46]/80 hover:border-[#0F6B66] hover:text-[#0F6B66] dark:hover:text-[#72C8C0]'
              }`}
            >
              {unansweredLabel}
            </button>
            {supportsNA && (
              <button
                type="button"
                disabled={disabled}
                aria-pressed={value === 'not_applicable'}
                onClick={() => onChange(value === 'not_applicable' ? 'not_entered' : 'not_applicable')}
                className={`min-h-[24px] px-2 rounded-md border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  value === 'not_applicable'
                    ? 'bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D] border-[#172B36] dark:border-[#E2ECEF] font-semibold'
                    : 'bg-transparent text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7]/80 dark:border-[#263B46]/80 hover:border-[#0F6B66] hover:text-[#0F6B66] dark:hover:text-[#72C8C0]'
                }`}
              >
                N/A
              </button>
            )}
            {hasCustomStatus && value !== unansweredState && value !== 'not_applicable' && (
              <span className="text-[11px] font-semibold text-[#6B4208] dark:text-[#FDE68A]">
                {getFactStateLabel(value)}
              </span>
            )}
          </>
        )}
      </div>
    );
  }

  if (compact && mode === 'sign') {
    const signChoices: Array<{ state: FactState; label: string }> = (
      [
        { state: 'present' as FactState, label: 'Present' },
        { state: 'negative' as FactState, label: 'Absent' },
        { state: unansweredState, label: unansweredLabel },
        ...(supportsNA ? [{ state: 'not_applicable' as FactState, label: 'N/A' }] : []),
      ] as Array<{ state: FactState; label: string }>
    ).filter((c) => applicableStates.includes(c.state));

    return (
      <div
        role="group"
        aria-label={`${fieldLabel} finding`}
        className="flex items-center gap-1 flex-wrap"
      >
        {signChoices.map(({ state, label }) => {
          const isActive = value === state;
          return (
            <button
              key={state}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onChange(isActive ? 'not_entered' : state)}
              className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                isActive
                  ? getButtonStyle(state, true)
                  : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#364B57] dark:text-[#CBD8DF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] hover:text-[#0F6B66] dark:hover:text-[#72C8C0]'
              }`}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (compact) {
    // Full compact fallback without overlapping portal popovers
    return (
      <div
        role="group"
        aria-label={`${fieldLabel} fact state`}
        className="flex items-center gap-1 flex-wrap pt-1 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60"
      >
        {visiblePrimary.map((state) => {
          const isActive = value === state;
          return (
            <button
              key={state}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onChange(state)}
              className={`min-h-[26px] px-2 py-0.5 rounded-md border text-[11px] leading-tight inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${getButtonStyle(state, isActive)}`}
            >
              <span>{getFactStateLabel(state)}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="group"
        aria-label={`${fieldLabel} fact state`}
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
      >
        {visiblePrimary.map((state) => {
          const isActive = value === state;
          return (
            <button
              key={state}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onChange(state)}
              className={`min-h-[44px] px-2.5 py-2 rounded-[10px] border text-xs leading-tight transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6B66] disabled:opacity-60 ${getButtonStyle(state, isActive)}`}
            >
              {getFactStateLabel(state)}
            </button>
          );
        })}
      </div>

      {extraStates.length > 0 && (
        <div>
          <button
            type="button"
            disabled={disabled}
            aria-expanded={expanded}
            onClick={() => setShowAllStates((prev) => !prev)}
            className="inline-flex items-center gap-1 min-h-[36px] text-xs font-medium text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#72C8C0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6B66]"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide additional states</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  More states ({extraStates.map((s) => FACT_STATE_META[s].shortLabel).join(', ')})
                </span>
              </>
            )}
          </button>

          {expanded && (
            <div
              role="group"
              aria-label={`${fieldLabel} additional fact states`}
              className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
            >
              {extraStates.map((state) => {
                const isActive = value === state;
                return (
                  <button
                    key={state}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isActive}
                    onClick={() => onChange(state)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-[10px] border text-xs leading-tight transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6B66] disabled:opacity-60 ${getButtonStyle(state, isActive)}`}
                  >
                    {getFactStateLabel(state)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
