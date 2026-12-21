import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FACT_STATE_META, getFactStateLabel } from '@casequill/domain';
import type { FactState } from '@casequill/schemas';
import { Check, ChevronDown, ChevronUp, MoreHorizontal } from 'lucide-react';
import { computeDropdownPlacement, type DropdownPlacement } from './haptics.ts';

export interface FactStateSelectorProps {
  fieldLabel: string;
  value: FactState;
  applicableStates: readonly FactState[];
  primaryStates?: readonly FactState[];
  onChange: (nextState: FactState) => void;
  disabled?: boolean;
  /** Compact single-line segmented pill row + portaled overflow menu (cuts card height ~60%). */
  compact?: boolean;
}

/**
 * Explicit clinical fact-state selector supporting all 9 PRD states.
 * Status is NEVER conveyed by color alone; supports compact single-row mode for high-density capture.
 */
export const FactStateSelector: React.FC<FactStateSelectorProps> = ({
  fieldLabel,
  value,
  applicableStates,
  primaryStates,
  onChange,
  disabled = false,
  compact = false,
}) => {
  const [showAllStates, setShowAllStates] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [placement, setPlacement] = useState<DropdownPlacement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visiblePrimary =
    primaryStates && primaryStates.length > 0
      ? primaryStates.filter((s) => applicableStates.includes(s))
      : applicableStates.slice(0, 4);

  const extraStates = applicableStates.filter((s) => !visiblePrimary.includes(s));
  const activeInExtra = extraStates.includes(value);
  const expanded = showAllStates || activeInExtra;

  const recalcMenu = () => {
    const btn = moreBtnRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    setPlacement(
      computeDropdownPlacement({
        triggerRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        desiredMenuHeight: Math.min(extraStates.length * 36 + 14, 240),
        desiredMenuWidth: 184,
        marginPx: 10,
      }),
    );
  };

  useLayoutEffect(() => {
    if (!compact || !menuOpen) return;
    recalcMenu();
  }, [compact, menuOpen, extraStates.length]);

  useEffect(() => {
    if (!compact || !menuOpen) return;
    const onResize = () => recalcMenu();
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        moreBtnRef.current &&
        !moreBtnRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [compact, menuOpen]);

  const getDotColor = (state: FactState): string => {
    const tone = FACT_STATE_META[state].tone;
    switch (tone) {
      case 'primary':
        return 'bg-[#0F6B66] dark:bg-[#5EEAD4]';
      case 'negative':
        return 'bg-[#23856D] dark:bg-[#6EE7B7]';
      case 'warning':
        return 'bg-[#C98A2B] dark:bg-[#F0B865]';
      case 'danger':
        return 'bg-[#B64A42] dark:bg-[#F29D96]';
      default:
        return 'bg-[#8EA1AC] dark:bg-[#6E8591]';
    }
  };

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

  if (compact) {
    return (
      <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60">
        <div
          role="group"
          aria-label={`${fieldLabel} fact state`}
          className="inline-flex items-center flex-wrap gap-0.5 p-0.5 rounded-lg bg-[#EEF3F4]/80 dark:bg-[#0B171D]/80 border border-[#DFE7E7]/80 dark:border-[#263B46]/80"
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
                className={`min-h-[28px] px-2 py-0.5 rounded-md border text-[11px] leading-tight inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${getButtonStyle(state, isActive)}`}
              >
                {!isActive && (
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${getDotColor(state)}`}
                  />
                )}
                <span>{FACT_STATE_META[state].shortLabel}</span>
              </button>
            );
          })}
        </div>

        {extraStates.length > 0 && (
          <>
            <button
              ref={moreBtnRef}
              type="button"
              disabled={disabled}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`More fact states for ${fieldLabel}`}
              onClick={() => setMenuOpen((prev) => !prev)}
              className={`min-h-[28px] px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-55 ${
                activeInExtra
                  ? getButtonStyle(value, true)
                  : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#526571] dark:text-[#A3B4BE] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
              }`}
            >
              {activeInExtra ? (
                <span>{getFactStateLabel(value)}</span>
              ) : (
                <MoreHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <ChevronDown
                className={`w-3 h-3 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {menuOpen &&
              placement &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  ref={menuRef}
                  role="menu"
                  aria-label={`${fieldLabel} extra states`}
                  style={{
                    position: 'fixed',
                    top: `${placement.top}px`,
                    left: `${placement.left}px`,
                    width: `${placement.width}px`,
                  }}
                  className="cq-pop-enter cq-glass-surface z-[90] rounded-xl p-1 flex flex-col gap-0.5 shadow-xl"
                >
                  {extraStates.map((state) => {
                    const isActive = value === state;
                    return (
                      <button
                        key={state}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => {
                          onChange(state);
                          setMenuOpen(false);
                          moreBtnRef.current?.focus();
                        }}
                        className={`w-full min-h-[32px] px-2.5 py-1 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/65 text-[#084E4A] dark:text-[#D2F2EE] font-semibold'
                            : 'text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-full shrink-0 ${getDotColor(state)}`}
                          />
                          <span className="truncate">{getFactStateLabel(state)}</span>
                        </span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>,
                document.body,
              )}
          </>
        )}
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
