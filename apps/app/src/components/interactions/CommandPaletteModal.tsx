import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import {
  formatShortcutForPlatform,
  getActiveComboForAction,
  triggerHapticFeedback,
  type InteractionPreferences,
  type PlatformCapabilities,
  type ShortcutActionId,
} from '../../lib/interaction-manager.ts';
import { GestureBottomSheet } from './GestureBottomSheet.tsx';

export interface CommandPaletteItem {
  id: string;
  label: string;
  subtitle?: string;
  group: 'Quick Actions' | 'Your Cases & Samples' | 'Navigate' | 'Help & Preferences';
  keywords?: string[];
  shortcutActionId?: ShortcutActionId;
  onSelect: () => void;
}

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  items: CommandPaletteItem[];
  caps: PlatformCapabilities;
  prefs: InteractionPreferences;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  items,
  caps,
  prefs,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
  }, [open]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = [item.label, item.subtitle ?? '', item.group, ...(item.keywords ?? [])]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const runItem = (item: CommandPaletteItem) => {
    triggerHapticFeedback('light', prefs);
    onClose();
    item.onSelect();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length,
      );
    } else if (e.key === 'Enter') {
      const selected = filteredItems[activeIndex];
      if (selected) {
        e.preventDefault();
        runItem(selected);
      }
    }
  };

  const grouped = useMemo(() => {
    const order: CommandPaletteItem['group'][] = [
      'Quick Actions',
      'Your Cases & Samples',
      'Navigate',
      'Help & Preferences',
    ];
    return order
      .map((group) => ({
        group,
        items: filteredItems.filter((item) => item.group === group),
      }))
      .filter((section) => section.items.length > 0);
  }, [filteredItems]);

  let flatCounter = -1;

  return (
    <GestureBottomSheet
      open={open}
      onClose={onClose}
      title="Command Palette & Quick Search"
      subtitle={
        caps.hasTouch && caps.isCoarsePointer
          ? 'Jump to any case, screen, or safe workspace action. Swipe down to dismiss.'
          : `Use ↑ ↓ arrows and Enter to run any action · ${formatShortcutForPlatform('Escape', caps)} to close`
      }
      testId="command-palette-modal"
      maxWidthClass="max-w-xl"
    >
      <div className="p-4 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="command-palette-search" className="sr-only">
            Search commands, cases, and screens
          </label>
          <input
            ref={inputRef}
            id="command-palette-search"
            data-testid="command-palette-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search cases (CQ-...), create a draft, or jump anywhere..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571] focus:outline-none"
          />
        </div>

        <div
          role="listbox"
          aria-label="Available commands"
          className="cq-scroller-glass space-y-4 max-h-[54dvh] overflow-y-auto pr-1"
        >
          {grouped.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#526571] dark:text-[#A3B4BE]">
              No matching cases or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="space-y-1">
                <div className="px-2 text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                  {section.group}
                </div>
                {section.items.map((item) => {
                  flatCounter += 1;
                  const idx = flatCounter;
                  const isActive = idx === activeIndex;
                  const shortcutText = item.shortcutActionId
                    ? formatShortcutForPlatform(
                        getActiveComboForAction(item.shortcutActionId, prefs),
                        caps,
                      )
                    : null;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      data-testid={`command-item-${item.id}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => runItem(item)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-3 transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#E6F3F1] to-[#E4F6FA] dark:from-[#0C4646]/80 dark:to-[#0E3A4F]/75 text-[#084E4A] dark:text-[#D2F2EE] border border-[#0EA5A0]/35 dark:border-[#2DD4BF]/35 shadow-[0_2px_12px_-4px_rgba(14,165,160,0.35)]'
                          : 'border border-transparent text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{item.label}</div>
                        {item.subtitle && (
                          <div className="text-xs text-[#526571] dark:text-[#A3B4BE] truncate">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {shortcutText && !caps.isCoarsePointer && (
                          <kbd className="cq-keycap px-2 py-0.5 rounded-md font-mono-code text-[11px] font-semibold text-[#172B36] dark:text-[#D2F2EE]">
                            {shortcutText}
                          </kbd>
                        )}
                        {isActive && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#0EA5A0] dark:text-[#5EEAD4]" aria-hidden="true" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </GestureBottomSheet>
  );
};
