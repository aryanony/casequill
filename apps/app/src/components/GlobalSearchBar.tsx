import React, { useDeferredValue, useMemo, useState } from 'react';
import type { LocalCaseRecord } from '@casequill/schemas';
import { SYNTHETIC_CASES } from '@casequill/templates';
import { Search } from 'lucide-react';
import {
  formatShortcutForPlatform,
  getActiveComboForAction,
  type InteractionPreferences,
  type PlatformCapabilities,
} from '../lib/interaction-manager.ts';

export interface GlobalSearchBarProps {
  localCases: LocalCaseRecord[];
  interactionCaps: PlatformCapabilities;
  interactionPrefs: InteractionPreferences;
  onSelectCase: (caseId: string) => void;
  onOpenCommandPalette: () => void;
}

/**
 * Memoized desktop top-bar global search isolated from App.tsx root renders.
 * Uses `useDeferredValue` so typing stays responsive even with hundreds of local cases.
 */
export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = React.memo(
  ({
    localCases,
    interactionCaps,
    interactionPrefs,
    onSelectCase,
    onOpenCommandPalette,
  }) => {
    const [globalSearch, setGlobalSearch] = useState('');
    const [searchFocused, setSearchFocused] = useState(false);
    const deferredQuery = useDeferredValue(globalSearch);

    const globalSearchResults = useMemo(() => {
      const q = deferredQuery.trim().toLowerCase();
      if (!q) return [];
      const pool = [...localCases, ...SYNTHETIC_CASES];
      return pool
        .filter(
          (c) =>
            c.caseRef.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            c.caseType.toLowerCase().includes(q),
        )
        .slice(0, 6);
    }, [deferredQuery, localCases]);

    return (
      <div className="relative flex-1 min-w-[130px] max-w-md">
        <Search
          className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor="desktop-global-search" className="sr-only">
          Search local drafts and synthetic sample cases
        </label>
        <input
          id="desktop-global-search"
          type="search"
          value={globalSearch}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Jump to case ref or title (e.g. CQ-...)..."
          data-testid="desktop-global-search"
          className="w-full min-h-[38px] pl-9 pr-3 lg:pr-20 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white/88 dark:bg-[#112028]/88 backdrop-blur-sm text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] placeholder:text-[#526571] focus:outline-none focus:border-[#0EA5A0] dark:focus:border-[#2DD4BF] focus:ring-2 focus:ring-[#0EA5A0]/20"
        />
        <button
          type="button"
          onClick={onOpenCommandPalette}
          data-testid="desktop-command-palette-btn"
          title="Open Command Palette"
          className="cq-keycap hidden lg:inline-flex absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[26px] min-w-[44px] px-2 rounded-md font-mono-code text-[11px] font-semibold text-[#172B36] dark:text-[#D2F2EE] hover:border-[#0EA5A0] hover:text-[#0F6B66] dark:hover:text-[#5EEAD4] items-center justify-center"
        >
          <span className="sr-only">Open Command Palette (</span>
          {formatShortcutForPlatform(
            getActiveComboForAction('command_palette', interactionPrefs),
            interactionCaps,
          )}
          <span className="sr-only">)</span>
        </button>

        {searchFocused && globalSearch.trim().length > 0 && (
          <div
            role="listbox"
            aria-label="Case search results"
            className="cq-pop-enter cq-glass-surface cq-scroller-glass absolute left-0 right-0 mt-1.5 rounded-xl overflow-hidden z-40"
          >
            {globalSearchResults.length === 0 ? (
              <div className="px-3.5 py-3 text-xs text-[#526571] dark:text-[#A3B4BE]">
                No matching drafts or synthetic samples.
              </div>
            ) : (
              globalSearchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectCase(item.id);
                    setGlobalSearch('');
                    setSearchFocused(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] flex items-center justify-between gap-2 border-b last:border-b-0 border-[#DFE7E7] dark:border-[#263B46]"
                >
                  <div className="min-w-0">
                    <div className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                      {item.caseRef}
                    </div>
                    <div className="text-xs text-[#172B36] dark:text-[#E2ECEF] truncate">
                      {item.title || 'Untitled draft'}
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase text-[#526571] dark:text-[#A3B4BE] shrink-0">
                    {item.isSyntheticSample ? 'Synthetic' : item.caseType}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    );
  },
);

GlobalSearchBar.displayName = 'GlobalSearchBar';
