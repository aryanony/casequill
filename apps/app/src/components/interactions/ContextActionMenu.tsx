import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ContextMenuItem {
  id: string;
  label: string;
  hint?: string;
  onSelect: () => void;
}

export interface ContextActionMenuProps {
  open: boolean;
  x: number;
  y: number;
  title: string;
  items: ContextMenuItem[];
  onClose: () => void;
}

/**
 * Accessible contextual menu triggered by right-click on desktop or long-press on touch devices.
 * Strictly exposes safe, non-destructive or confirmation-gated actions.
 */
export const ContextActionMenu: React.FC<ContextActionMenuProps> = ({
  open,
  x,
  y,
  title,
  items,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onPointerDown = () => onClose();
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onPointerDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onPointerDown, true);
    };
  }, [open, onClose]);

  if (!open) return null;

  const menuWidth = typeof window !== 'undefined' ? Math.min(224, window.innerWidth - 24) : 224;
  const safeLeft =
    typeof window !== 'undefined'
      ? Math.min(Math.max(12, x), Math.max(12, window.innerWidth - menuWidth - 12))
      : x;
  const safeTop =
    typeof window !== 'undefined' ? Math.min(Math.max(12, y), Math.max(12, window.innerHeight - 250)) : y;

  return (
    <div
      className="fixed inset-0 z-[80]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="menu"
        aria-label={title}
        data-testid="case-context-menu"
        style={{ left: safeLeft, top: safeTop, width: menuWidth }}
        className="cq-pop-enter fixed rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-xl p-1.5 space-y-0.5"
      >
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-[#DFE7E7]/70 dark:border-[#263B46]/70">
          <span className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] truncate">
            {title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close context menu"
            className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md text-[#526571] hover:text-[#172B36]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            data-testid={`context-menu-${item.id}`}
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl text-left text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/60 flex items-center justify-between gap-2 transition-colors"
          >
            <span>{item.label}</span>
            {item.hint && (
              <span className="text-[11px] font-normal text-[#526571] dark:text-[#A3B4BE]">
                {item.hint}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
