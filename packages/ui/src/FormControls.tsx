import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Minus, Plus, Search } from 'lucide-react';
import {
  clampSliderValue,
  computeDropdownPlacement,
  computeSliderPercent,
  triggerPlatformHaptic,
  type DropdownPlacement,
} from './haptics.ts';

/* -------------------------------------------------------------------------- */
/* 1. Collision-Aware SelectDropdown (Auto Up/Down Flip, Viewport Safe)       */
/* -------------------------------------------------------------------------- */

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

export interface SelectDropdownProps<T extends string = string> {
  id?: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (value: T) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  size?: 'sm' | 'md';
  minWidthClass?: string;
  className?: string;
  testId?: string;
}

export function SelectDropdown<T extends string = string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = 'Select an option',
  disabled = false,
  searchable,
  size = 'md',
  minWidthClass = 'min-w-[160px]',
  className = '',
  testId,
}: SelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [placement, setPlacement] = useState<DropdownPlacement | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();
  const showSearch = searchable ?? options.length >= 8;

  const selectedOption = options.find((o) => o.value === value);

  const visibleOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q)),
    );
  }, [options, search]);

  const recalcPosition = () => {
    const btn = triggerRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    const hasDescriptions = visibleOptions.some((o) => Boolean(o.description));
    const estimatedRowHeight = hasDescriptions ? 64 : 44;
    const estimatedRows = Math.min(visibleOptions.length || 1, 6);
    const desiredHeight = estimatedRows * estimatedRowHeight + (showSearch ? 56 : 18);
    const isMobile = window.innerWidth < 768;
    const usableViewportHeight = isMobile
      ? Math.max(280, window.innerHeight - 72)
      : window.innerHeight;
    setPlacement(
      computeDropdownPlacement({
        triggerRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: usableViewportHeight,
        desiredMenuHeight: desiredHeight,
        desiredMenuWidth: Math.max(rect.width, 220),
        marginPx: isMobile ? 14 : 12,
      }),
    );
  };

  useLayoutEffect(() => {
    if (!open) return;
    recalcPosition();
  }, [open, visibleOptions.length, showSearch]);

  useEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => recalcPosition();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = visibleOptions.findIndex((o) => o.value === value);
      setHighlightedIdx(idx >= 0 ? idx : 0);
      if (showSearch) {
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    } else {
      setSearch('');
    }
  }, [open]);

  const commitOption = (option: SelectOption<T>) => {
    if (option.value !== value) {
      triggerPlatformHaptic('selection');
      onChange(option.value);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        visibleOptions.length > 0 ? (prev + 1) % visibleOptions.length : 0,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        visibleOptions.length > 0
          ? (prev - 1 + visibleOptions.length) % visibleOptions.length
          : 0,
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIdx(Math.max(0, visibleOptions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = visibleOptions[highlightedIdx];
      if (chosen) commitOption(chosen);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const sizeClass =
    size === 'sm'
      ? 'min-h-[38px] px-3 text-xs rounded-[10px]'
      : 'min-h-[44px] px-3.5 text-xs sm:text-sm rounded-xl';

  return (
    <div className={`relative inline-block max-w-full ${minWidthClass} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        data-testid={testId}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={`cq-press w-full ${sizeClass} bg-white/88 dark:bg-[#112028]/88 backdrop-blur-md border ${
          open
            ? 'border-[#0EA5A0] dark:border-[#2DD4BF] ring-2 ring-[#0EA5A0]/20 dark:ring-[#2DD4BF]/25 shadow-[0_0_16px_-4px_rgba(14,165,160,0.4)]'
            : 'border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]/70 dark:hover:border-[#2DD4BF]/70 hover:shadow-[0_4px_14px_-6px_rgba(14,165,160,0.28)]'
        } text-[#172B36] dark:text-[#E2ECEF] font-semibold flex items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed`}
      >
        <span className="sr-only">{ariaLabel}: </span>
        <span className="truncate text-left flex-1 min-w-0">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#526571] dark:text-[#A3B4BE] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0EA5A0] dark:text-[#2DD4BF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && placement && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          data-placement={placement.direction}
          data-testid={testId ? `${testId}-menu` : undefined}
          onKeyDown={handleKeyDown}
          style={{
            position: 'fixed',
            top: `${placement.top}px`,
            left: `${placement.left}px`,
            width: `${placement.width}px`,
            maxHeight: `${placement.maxHeight}px`,
          }}
          className="cq-pop-enter cq-glass-surface z-[90] rounded-2xl flex flex-col overflow-hidden"
        >
          {showSearch && (
            <div className="p-2 border-b border-[#DFE7E7]/75 dark:border-[#263B46]/80 shrink-0 bg-[#F7F9F8]/60 dark:bg-[#0B171D]/60">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#526571] dark:text-[#A3B4BE] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setHighlightedIdx(0);
                  }}
                  placeholder="Filter options..."
                  aria-label={`Filter ${ariaLabel}`}
                  className="w-full min-h-[34px] pl-8 pr-2.5 rounded-lg bg-white/90 dark:bg-[#0B171D]/90 border border-[#DFE7E7] dark:border-[#263B46] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0EA5A0] dark:focus:border-[#2DD4BF]"
                />
              </div>
            </div>
          )}

          <div className="cq-scroller-glass overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
            {visibleOptions.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[#526571] dark:text-[#A3B4BE] text-center">
                No matching options
              </div>
            ) : (
              visibleOptions.map((option, idx) => {
                const selected = option.value === value;
                const active = idx === highlightedIdx;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => commitOption(option)}
                    className={`w-full min-h-[42px] px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2.5 text-xs sm:text-[13px] transition-all cursor-pointer border ${
                      selected
                        ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E3F6FA] dark:from-[#0C4646]/85 dark:to-[#0E3A4F]/80 text-[#084E4A] dark:text-[#D2F2EE] font-semibold border-[#0EA5A0]/40 dark:border-[#2DD4BF]/40 shadow-[0_2px_10px_-4px_rgba(14,165,160,0.35)]'
                        : active
                          ? 'bg-[#EEF5F5]/95 dark:bg-[#182A33]/95 border-[#DFE7E7]/80 dark:border-[#263B46]/80 text-[#172B36] dark:text-[#E2ECEF]'
                          : 'border-transparent text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#EEF5F5]/85 dark:hover:bg-[#182A33]/85'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-1.5 h-3.5 rounded-full shrink-0 transition-all ${
                          selected
                            ? 'bg-gradient-to-b from-[#0F6B66] to-[#38BDF8] dark:from-[#2DD4BF] dark:to-[#818CF8]'
                            : active
                              ? 'bg-[#0EA5A0]/40 dark:bg-[#2DD4BF]/40'
                              : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="leading-snug break-words">{option.label}</div>
                        {option.description && (
                          <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] leading-snug break-words mt-0.5 font-normal">
                            {option.description}
                          </div>
                        )}
                      </div>
                    </div>
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full bg-[#0F6B66] dark:bg-[#2DD4BF] text-white dark:text-[#032220] inline-flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(14,165,160,0.35)]"
                      >
                        <Check className="w-3 h-3" strokeWidth={2.75} />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Tactile Accessible ToggleSwitch (role="switch")                        */
/* -------------------------------------------------------------------------- */

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  testId?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  testId,
}) => {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <label
        htmlFor={id}
        className={`flex-1 min-w-0 select-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
      >
        <div className="text-xs sm:text-sm font-medium text-[#172B36] dark:text-[#E2ECEF]">
          {label}
        </div>
        {description && (
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        data-testid={testId}
        onClick={() => {
          if (disabled) return;
          triggerPlatformHaptic('toggle');
          onChange(!checked);
        }}
        className={`relative inline-flex shrink-0 items-center w-[52px] h-7 rounded-full border p-[3px] transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
          checked
            ? 'bg-gradient-to-r from-[#0F6B66] via-[#0EA5A0] to-[#38BDF8] dark:from-[#2DD4BF] dark:via-[#38BDF8] dark:to-[#818CF8] border-[#0EA5A0]/45 dark:border-[#5EEAD4]/55 shadow-[0_0_16px_rgba(14,165,160,0.42),inset_0_1px_0_rgba(255,255,255,0.35)] dark:shadow-[0_0_18px_rgba(45,212,191,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
            : 'bg-[#E2ECEE]/85 dark:bg-[#13252E]/90 backdrop-blur-sm border-[#C7D4D8] dark:border-[#2C4552] shadow-[inset_0_1px_3px_rgba(15,107,102,0.12)] hover:border-[#0EA5A0]/50 dark:hover:border-[#2DD4BF]/50'
        }`}
      >
        <span className="sr-only">{label}</span>
        <span
          aria-hidden="true"
          className={`w-5 h-5 rounded-full flex items-center justify-center shadow-[0_2px_6px_rgba(11,23,29,0.28)] transition-all duration-200 ${
            checked
              ? 'translate-x-6 bg-gradient-to-b from-white to-[#E6FBF9] dark:from-[#0B171D] dark:to-[#132833] ring-1 ring-white/80 dark:ring-[#5EEAD4]/50'
              : 'translate-x-0 bg-gradient-to-b from-white to-[#F1F6F7] dark:from-[#2A4350] dark:to-[#1B313C]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full transition-colors ${
              checked
                ? 'bg-[#0EA5A0] dark:bg-[#2DD4BF] shadow-[0_0_6px_rgba(45,212,191,0.85)]'
                : 'bg-[#94A3B8] dark:bg-[#64748B]'
            }`}
          />
        </span>
      </button>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Precision Accessible RangeSlider (Neon-Glass Track, Pips & Halo Thumb)  */
/* -------------------------------------------------------------------------- */

export interface RangeSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  label: string;
  milestones?: number[];
  onChange: (value: number) => void;
  testId?: string;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({
  value,
  min,
  max,
  step = 1,
  unit = '',
  label,
  milestones = [],
  onChange,
  testId,
}) => {
  const inputId = useId();
  const [isInteracting, setIsInteracting] = useState(false);
  const clamped = clampSliderValue(value, min, max, step);
  const pct = computeSliderPercent(clamped, min, max);
  const lastMilestoneRef = useRef<number | null>(null);

  const emitChange = (nextRaw: number) => {
    const next = clampSliderValue(nextRaw, min, max, step);
    if (next === clamped) return;
    if (milestones.includes(next) && lastMilestoneRef.current !== next) {
      lastMilestoneRef.current = next;
      triggerPlatformHaptic('slider_milestone');
    }
    onChange(next);
  };

  const rangeSpan = Math.max(1, max - min);

  return (
    <div
      className="space-y-2.5 group/slider rounded-2xl p-3 bg-white/60 dark:bg-[#0D1C24]/65 backdrop-blur-md border border-[#DFE7E7]/85 dark:border-[#263B46]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      data-testid={testId}
    >
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
        >
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => emitChange(clamped - step)}
            disabled={clamped <= min}
            aria-label={`Decrease ${label}`}
            data-testid={testId ? `${testId}-dec` : undefined}
            className="cq-press min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/90 dark:bg-[#112028]/90 backdrop-blur-sm text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0EA5A0] dark:hover:border-[#2DD4BF] hover:shadow-[0_0_10px_rgba(14,165,160,0.28)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span
            data-testid={testId ? `${testId}-value` : undefined}
            className="min-w-[70px] text-center font-mono-code tabular-nums text-xs font-bold px-2.5 py-1.5 rounded-lg border border-[#0EA5A0]/35 dark:border-[#2DD4BF]/35 bg-gradient-to-r from-[#E6F3F1] via-[#E5F7FA] to-[#E6F3F1] dark:from-[#093E3C] dark:via-[#0D384F] dark:to-[#093E3C] text-[#084E4A] dark:text-[#D2F2EE] shadow-[0_0_12px_-3px_rgba(14,165,160,0.38)]"
          >
            {clamped}
            {unit ? ` ${unit}` : ''}
          </span>
          <button
            type="button"
            onClick={() => emitChange(clamped + step)}
            disabled={clamped >= max}
            aria-label={`Increase ${label}`}
            data-testid={testId ? `${testId}-inc` : undefined}
            className="cq-press min-h-[36px] min-w-[36px] rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/90 dark:bg-[#112028]/90 backdrop-blur-sm text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center hover:border-[#0EA5A0] dark:hover:border-[#2DD4BF] hover:shadow-[0_0_10px_rgba(14,165,160,0.28)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative h-11 flex items-center select-none">
        {/* Frosted Glass Track + Luminous Multi-Stop Neon Fill */}
        <div className="w-full h-3 rounded-full bg-[#DCE7E9]/80 dark:bg-[#09161D]/90 border border-white/80 dark:border-[#38BDF8]/20 shadow-[inset_0_1px_3px_rgba(15,107,102,0.16)] dark:shadow-[inset_0_1px_4px_rgba(0,0,0,0.65)] overflow-hidden pointer-events-none relative">
          <div
            className="h-full rounded-full cq-neon-bar cq-progress-sheen relative transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          >
            {pct > 4 && (
              <span className="absolute right-0.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white/95 shadow-[0_0_8px_rgba(255,255,255,0.95)]" />
            )}
          </div>
        </div>

        {/* Aligned Milestone Jewel Pips on Track */}
        {milestones.map((m) => {
          const mPct = Math.min(100, Math.max(0, ((m - min) / rangeSpan) * 100));
          const reached = clamped >= m;
          return (
            <span
              key={`pip-${m}`}
              aria-hidden="true"
              style={{ left: `calc(${mPct}% - 3px)` }}
              className={`pointer-events-none absolute w-1.5 h-1.5 rounded-full transition-colors ${
                reached
                  ? 'bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.9)]'
                  : 'bg-[#94A3B8]/60 dark:bg-[#475569]/80'
              }`}
            />
          );
        })}

        {/* Floating Frosted Glass Value Callout on Active Hover/Drag/Focus */}
        <div
          aria-hidden="true"
          style={{ left: `clamp(28px, ${pct}%, calc(100% - 28px))` }}
          className={`pointer-events-none -translate-x-1/2 absolute -top-2.5 px-2 py-0.5 rounded-md font-mono-code text-[10px] font-bold text-[#084E4A] dark:text-[#D2F2EE] bg-white/95 dark:bg-[#0D1E27]/95 border border-[#0EA5A0]/45 dark:border-[#2DD4BF]/50 shadow-[0_4px_12px_rgba(14,165,160,0.3)] backdrop-blur-md transition-all duration-150 ${
            isInteracting
              ? 'opacity-100 -translate-y-1 scale-100'
              : 'opacity-0 group-hover/slider:opacity-100 group-hover/slider:-translate-y-1 scale-95'
          }`}
        >
          {clamped}
          {unit}
        </div>

        {/* Sculpted Neon-Glass Crystal Thumb + Halo Ring */}
        <div
          aria-hidden="true"
          style={{ left: `calc(${pct}% - 12px)` }}
          className={`pointer-events-none absolute w-6 h-6 rounded-full bg-gradient-to-br from-white via-[#E4FBF9] to-[#BAE6FD] dark:from-[#E0FCF9] dark:via-[#5EEAD4] dark:to-[#38BDF8] border-[2.5px] border-[#0F6B66] dark:border-[#0B171D] flex items-center justify-center transition-transform duration-150 ${
            isInteracting
              ? 'scale-115 shadow-[0_0_0_6px_rgba(14,165,160,0.22),0_0_18px_rgba(14,165,160,0.65)] dark:shadow-[0_0_0_6px_rgba(45,212,191,0.24),0_0_22px_rgba(56,189,248,0.8)]'
              : 'shadow-[0_0_14px_rgba(14,165,160,0.48),0_2px_6px_rgba(15,107,102,0.28)] dark:shadow-[0_0_16px_rgba(45,212,191,0.65),0_2px_8px_rgba(0,0,0,0.5)] group-hover/slider:scale-110'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#0F6B66] dark:bg-[#0B171D] shadow-inner" />
        </div>

        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={clamped}
          aria-valuetext={`${clamped}${unit ? ` ${unit}` : ''}`}
          onPointerDown={() => setIsInteracting(true)}
          onPointerUp={() => setIsInteracting(false)}
          onPointerCancel={() => setIsInteracting(false)}
          onFocus={() => setIsInteracting(true)}
          onBlur={() => setIsInteracting(false)}
          onChange={(e) => emitChange(Number(e.target.value))}
          className="cq-range-native-overlay absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      {milestones.length > 0 && (
        <div className="flex items-center justify-between gap-1 text-[11px] font-mono-code tabular-nums">
          {milestones.map((m) => {
            const active = clamped === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => emitChange(m)}
                className={`min-h-[28px] px-2 rounded-lg border transition-all cursor-pointer ${
                  active
                    ? 'cq-tab-active font-bold border-transparent'
                    : 'border-transparent text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] hover:bg-white/75 dark:hover:bg-[#142933]'
                }`}
              >
                {m}
                {unit}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Accessible Segmented / Card RadioGroup                                  */
/* -------------------------------------------------------------------------- */

export interface RadioGroupOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

export interface RadioGroupProps<T extends string = string> {
  label: string;
  value: T;
  options: ReadonlyArray<RadioGroupOption<T>>;
  onChange: (value: T) => void;
  variant?: 'segmented' | 'cards';
  testId?: string;
}

export function RadioGroup<T extends string = string>({
  label,
  value,
  options,
  onChange,
  variant = 'segmented',
  testId,
}: RadioGroupProps<T>) {
  const handleArrowMove = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = options[(idx + 1) % options.length];
      if (next) {
        triggerPlatformHaptic('selection');
        onChange(next.value);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = options[(idx - 1 + options.length) % options.length];
      if (prev) {
        triggerPlatformHaptic('selection');
        onChange(prev.value);
      }
    }
  };

  if (variant === 'cards') {
    return (
      <div role="radiogroup" aria-label={label} data-testid={testId} className="grid gap-2.5">
        {options.map((opt, idx) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                if (!selected) {
                  triggerPlatformHaptic('selection');
                  onChange(opt.value);
                }
              }}
              onKeyDown={(e) => handleArrowMove(idx, e)}
              className={`cq-press text-left p-3.5 rounded-xl border backdrop-blur-sm transition-all flex items-start justify-between gap-3 cursor-pointer ${
                selected
                  ? 'bg-gradient-to-r from-[#E6F3F1]/90 via-[#E7F7FA]/85 to-[#E6F3F1]/90 dark:from-[#0C4646]/70 dark:via-[#0E3A4F]/65 dark:to-[#0C4646]/70 border-[#0EA5A0] dark:border-[#2DD4BF] shadow-[0_0_16px_-4px_rgba(14,165,160,0.4)]'
                  : 'bg-white/85 dark:bg-[#112028]/85 border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]/65 dark:hover:border-[#2DD4BF]/65'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                  {opt.label}
                </div>
                {opt.description && (
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">
                    {opt.description}
                  </p>
                )}
              </div>
              <span
                aria-hidden="true"
                className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                  selected
                    ? 'border-[#0EA5A0] dark:border-[#2DD4BF] shadow-[0_0_8px_rgba(14,165,160,0.55)]'
                    : 'border-[#9FB0BA] dark:border-[#526571]'
                }`}
              >
                {selected && (
                  <span className="w-2 h-2 rounded-full bg-gradient-to-br from-[#0F6B66] to-[#38BDF8] dark:from-[#2DD4BF] dark:to-[#38BDF8]" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#E6EFF0]/80 dark:bg-[#0B171D]/85 backdrop-blur-md border border-[#DFE7E7] dark:border-[#263B46]/80 shadow-inner"
    >
      {options.map((opt, idx) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              if (!selected) {
                triggerPlatformHaptic('selection');
                onChange(opt.value);
              }
            }}
            onKeyDown={(e) => handleArrowMove(idx, e)}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selected
                ? 'bg-gradient-to-b from-white to-[#EEF9F8] dark:from-[#163441] dark:to-[#0F242E] text-[#084E4A] dark:text-[#5EEAD4] border border-[#0EA5A0]/45 dark:border-[#2DD4BF]/45 shadow-[0_2px_12px_-2px_rgba(14,165,160,0.34)]'
                : 'border border-transparent text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Linear ProgressStepper (Neon-Glass Slide Bar)                           */
/* -------------------------------------------------------------------------- */

export interface ProgressStepperProps {
  completedCount: number;
  totalCount: number;
  label: string;
  currentStepLabel?: string;
}

export const ProgressStepper: React.FC<ProgressStepperProps> = ({
  completedCount,
  totalCount,
  label,
  currentStepLabel,
}) => {
  const safeTotal = Math.max(1, totalCount);
  const pct = Math.min(100, Math.max(0, Math.round((completedCount / safeTotal) * 100)));

  return (
    <div className="space-y-2" aria-label={label}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
          {currentStepLabel ?? label}
        </span>
        <span className="font-mono-code tabular-nums px-2 py-0.5 rounded-md border border-[#0EA5A0]/30 dark:border-[#2DD4BF]/35 bg-[#E6F3F1]/85 dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#5EEAD4] font-bold shrink-0 shadow-[0_0_10px_-3px_rgba(14,165,160,0.32)]">
          {completedCount}/{totalCount} · {pct}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={completedCount}
        className="w-full h-2.5 rounded-full bg-[#DCE7E9]/80 dark:bg-[#0B171D]/90 border border-white/80 dark:border-[#38BDF8]/20 shadow-inner overflow-hidden"
      >
        <div
          className="h-full rounded-full cq-neon-bar cq-progress-sheen relative transition-all duration-300"
          style={{ width: `${pct}%` }}
        >
          {pct > 4 && (
            <span className="absolute right-0.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_#fff]" />
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Collision-Aware MultiSelectDropdown                                     */
/* -------------------------------------------------------------------------- */

export interface MultiSelectDropdownProps<T extends string = string> {
  id?: string;
  values: ReadonlyArray<T>;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (nextValues: T[]) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  size?: 'sm' | 'md';
  minWidthClass?: string;
  className?: string;
  testId?: string;
}

export function MultiSelectDropdown<T extends string = string>({
  id,
  values,
  options,
  onChange,
  ariaLabel,
  placeholder = 'Select options',
  disabled = false,
  searchable = true,
  size = 'md',
  minWidthClass = 'min-w-[180px]',
  className = '',
  testId,
}: MultiSelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [placement, setPlacement] = useState<DropdownPlacement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const visibleOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q)),
    );
  }, [options, search]);

  const recalcPosition = () => {
    const btn = triggerRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    const estimatedRows = Math.min(visibleOptions.length || 1, 6);
    const desiredHeight = estimatedRows * 42 + (searchable ? 52 : 16) + 40;
    setPlacement(
      computeDropdownPlacement({
        triggerRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        desiredMenuHeight: desiredHeight,
        desiredMenuWidth: Math.max(rect.width, 240),
        marginPx: 12,
      }),
    );
  };

  useLayoutEffect(() => {
    if (!open) return;
    recalcPosition();
  }, [open, visibleOptions.length, searchable]);

  useEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => recalcPosition();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const selectedSet = useMemo(() => new Set(values), [values]);
  const summaryLabel = useMemo(() => {
    if (values.length === 0) return placeholder;
    if (values.length === 1) {
      return options.find((o) => o.value === values[0])?.label ?? placeholder;
    }
    return `${values.length} selected`;
  }, [values, options, placeholder]);

  const toggleItem = (val: T) => {
    triggerPlatformHaptic('selection');
    if (selectedSet.has(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  return (
    <div className={`relative inline-block max-w-full ${minWidthClass} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        data-testid={testId}
        onClick={() => {
          triggerPlatformHaptic('light');
          setOpen((prev) => !prev);
        }}
        className={`cq-press w-full inline-flex items-center justify-between gap-2 rounded-xl border bg-white/88 dark:bg-[#112028]/88 backdrop-blur-md text-left font-semibold text-[#172B36] dark:text-[#E2ECEF] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
          open
            ? 'border-[#0EA5A0] dark:border-[#2DD4BF] ring-2 ring-[#0EA5A0]/20 dark:ring-[#2DD4BF]/25 shadow-[0_0_16px_-4px_rgba(14,165,160,0.4)]'
            : 'border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0EA5A0]/70 dark:hover:border-[#2DD4BF]/70 hover:shadow-[0_4px_14px_-6px_rgba(14,165,160,0.28)]'
        } ${size === 'sm' ? 'min-h-[38px] px-3 text-xs' : 'min-h-[42px] px-3.5 text-xs sm:text-sm'}`}
      >
        <span className="truncate">{summaryLabel}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#526571] dark:text-[#A3B4BE] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0EA5A0] dark:text-[#2DD4BF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && placement && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          aria-label={ariaLabel}
          data-testid={testId ? `${testId}-menu` : undefined}
          data-placement={placement.direction}
          style={{
            position: 'fixed',
            top: placement.top,
            left: placement.left,
            width: placement.width,
            maxHeight: placement.maxHeight,
          }}
          className="cq-pop-enter cq-glass-surface z-[90] flex flex-col rounded-2xl overflow-hidden"
        >
          {searchable && (
            <div className="p-2 border-b border-[#DFE7E7]/75 dark:border-[#263B46]/80 bg-[#F7F9F8]/60 dark:bg-[#0B171D]/60">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#526571] dark:text-[#A3B4BE] absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter choices..."
                  aria-label={`Filter ${ariaLabel}`}
                  className="w-full min-h-[36px] pl-8 pr-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white/90 dark:bg-[#0B171D]/90 text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0EA5A0] dark:focus:border-[#2DD4BF]"
                />
              </div>
            </div>
          )}

          <div className="cq-scroller-glass overflow-y-auto overscroll-contain p-1.5 space-y-0.5 flex-1">
            {visibleOptions.map((opt) => {
              const checked = selectedSet.has(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => toggleItem(opt.value)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    checked
                      ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E3F6FA] dark:from-[#0C4646]/80 dark:to-[#0E3A4F]/75 text-[#084E4A] dark:text-[#D2F2EE] font-semibold border border-[#0EA5A0]/35 dark:border-[#2DD4BF]/35'
                      : 'text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#EEF5F5]/80 dark:hover:bg-[#182A33]/80'
                  }`}
                >
                  <span className="leading-snug break-words flex-1 min-w-0">{opt.label}</span>
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${
                      checked
                        ? 'bg-gradient-to-br from-[#0F6B66] via-[#0EA5A0] to-[#38BDF8] dark:from-[#2DD4BF] dark:to-[#38BDF8] border-transparent text-white dark:text-[#032220] shadow-[0_0_8px_rgba(14,165,160,0.45)]'
                        : 'border-[#9FB0BA] dark:border-[#526571]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="px-2.5 py-1.5 border-t border-[#DFE7E7]/80 dark:border-[#263B46]/80 flex items-center justify-between gap-2 bg-[#F7F9F8]/75 dark:bg-[#0B171D]/75 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={values.length === 0}
              className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Clear ({values.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="min-h-[30px] px-3 rounded-lg cq-tab-active text-[11px] font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

