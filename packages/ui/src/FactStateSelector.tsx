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
}

/**
 * Explicit clinical fact-state selector supporting all 9 PRD states.
 * Touch targets >= 44x44px, WCAG 2.2 AA contrast, status never conveyed by color alone.
 */
export const FactStateSelector: React.FC<FactStateSelectorProps> = ({
  fieldLabel,
  value,
  applicableStates,
  primaryStates,
  onChange,
  disabled = false,
}) => {
  const [showAllStates, setShowAllStates] = useState(false);

  const visiblePrimary =
    primaryStates && primaryStates.length > 0
      ? primaryStates.filter((s) => applicableStates.includes(s))
      : applicableStates.slice(0, 4);

  const extraStates = applicableStates.filter((s) => !visiblePrimary.includes(s));
  const activeInExtra = extraStates.includes(value);
  const expanded = showAllStates || activeInExtra;

  const getButtonStyle = (state: FactState, isActive: boolean): string => {
    if (!isActive) {
      return 'bg-[#EEF3F4]/85 dark:bg-[#182A33]/85 backdrop-blur-xs text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0] dark:hover:border-[#2DD4BF] hover:shadow-[0_2px_10px_-3px_rgba(14,165,160,0.25)]';
    }
    const tone = FACT_STATE_META[state].tone;
    switch (tone) {
      case 'primary':
        return 'bg-gradient-to-r from-[#0F6B66] to-[#0E8D87] dark:from-[#5EEAD4] dark:to-[#38BDF8] text-white dark:text-[#032220] border-[#0EA5A0] dark:border-[#5EEAD4] font-semibold shadow-[0_3px_12px_-3px_rgba(14,165,160,0.45)]';
      case 'negative':
        return 'bg-gradient-to-r from-[#23856D] to-[#10B981] dark:from-[#6EE7B7] dark:to-[#34D399] text-white dark:text-[#022C22] border-[#10B981] dark:border-[#6EE7B7] font-semibold shadow-[0_3px_12px_-3px_rgba(16,185,129,0.42)]';
      case 'warning':
        return 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] border-[#C98A2B] dark:border-[#F0B865] font-semibold shadow-[0_2px_10px_-3px_rgba(201,138,43,0.35)]';
      case 'danger':
        return 'bg-[#FCEDEA] dark:bg-[#7A2822] text-[#7A2822] dark:text-[#FCEDEA] border-[#B64A42] dark:border-[#F29D96] font-semibold shadow-[0_2px_10px_-3px_rgba(182,74,66,0.35)]';
      default:
        return 'bg-[#172B36] dark:bg-[#E2ECEF] text-white dark:text-[#0B171D] border-[#172B36] dark:border-[#E2ECEF] font-semibold shadow-xs';
    }
  };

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
                <span>More states ({extraStates.map((s) => FACT_STATE_META[s].shortLabel).join(', ')})</span>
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
