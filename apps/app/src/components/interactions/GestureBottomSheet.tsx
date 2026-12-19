import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  evaluateSheetDismissDrag,
  triggerHapticFeedback,
} from '../../lib/interaction-manager.ts';

export interface GestureBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  testId?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Accessible modal on desktop + swipe-down-to-dismiss bottom sheet on mobile.
 * Always includes a visible Close button and Escape key handling.
 */
export const GestureBottomSheet: React.FC<GestureBottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  testId,
  maxWidthClass = 'max-w-2xl',
  children,
}) => {
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setDragOffsetY(0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    startPointRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = startPointRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    const dy = touch.clientY - start.y;
    const dx = touch.clientX - start.x;
    if (dy > 0 && dy > Math.abs(dx) * 1.2) {
      setDragOffsetY(Math.min(180, dy));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = startPointRef.current;
    const touch = e.changedTouches[0];
    startPointRef.current = null;
    if (!start || !touch) {
      setDragOffsetY(0);
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (evaluateSheetDismissDrag(dx, dy)) {
      triggerHapticFeedback('light');
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B171D]/55 backdrop-blur-[2px] sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        style={dragOffsetY > 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined}
        className={`cq-glass-surface cq-pop-enter w-full ${maxWidthClass} max-h-[90dvh] sm:max-h-[85dvh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden transition-transform duration-150`}
      >
        {/* Touch Drag Handle + Header (Swipe Down to Dismiss) */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="px-4 sm:px-5 pt-2.5 pb-3.5 border-b border-[#DFE7E7]/80 dark:border-[#263B46]/80 shrink-0 select-none"
        >
          <div
            aria-hidden="true"
            className="sm:hidden w-12 h-1.5 rounded-full bg-gradient-to-r from-[#0EA5A0]/55 via-[#38BDF8]/70 to-[#0EA5A0]/55 mx-auto mb-2.5 shadow-[0_0_8px_rgba(14,165,160,0.35)]"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              data-testid={testId ? `${testId}-close` : undefined}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] inline-flex items-center justify-center text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="cq-scroller-glass flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
};
