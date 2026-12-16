import React, { useEffect, useRef, useState } from 'react';
import { scanForLikelyIdentifiers } from '@casequill/domain';
import { ShieldAlert, ShieldCheck, X, Copy } from 'lucide-react';

export interface DeIdConfirmModalProps {
  isOpen: boolean;
  actionTitle: string;
  textToCopy: string;
  onCancel: () => void;
  onConfirmCopy: () => void;
}

/**
 * Mandatory De-Identification Confirmation Modal (PRD Section 4.8).
 * - Runs local identifier pattern scan and displays transparent warnings.
 * - Never silently alters clinical text.
 * - Requires explicit confirmation (plus stronger acknowledgement if a likely identifier matches).
 * - WCAG 2.2 AA dialog: Escape key closes, initial focus placed in dialog, focus restored on close.
 */
export const DeIdConfirmModal: React.FC<DeIdConfirmModalProps> = ({
  isOpen,
  actionTitle,
  textToCopy,
  onCancel,
  onConfirmCopy,
}) => {
  const [checkedDeId, setCheckedDeId] = useState(false);
  const [checkedStrongerWarning, setCheckedStrongerWarning] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCheckedDeId(false);
        setCheckedStrongerWarning(false);
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const scan = scanForLikelyIdentifiers(textToCopy);
  const canConfirm = checkedDeId && (!scan.hasLikelyIdentifiers || checkedStrongerWarning);

  const handleClose = () => {
    setCheckedDeId(false);
    setCheckedStrongerWarning(false);
    onCancel();
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    setCheckedDeId(false);
    setCheckedStrongerWarning(false);
    onConfirmCopy();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deid-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#172B36]/55 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 shadow-lg flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {scan.hasLikelyIdentifiers ? (
              <ShieldAlert className="w-5 h-5 text-[#B64A42] dark:text-[#F29D96] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <h2
                id="deid-modal-title"
                className="font-headline text-lg font-semibold text-[#172B36] dark:text-[#E2ECEF]"
              >
                Confirm before copying — {actionTitle}
              </h2>
              <p className="text-sm text-[#526571] dark:text-[#A3B4BE] mt-1">
                Verify this output contains no patient names, phone numbers, addresses, hospital
                numbers, ABHA IDs, or photos. CaseQuill copies text only and never auto-sends.
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            aria-label="Close confirmation dialog"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {scan.hasLikelyIdentifiers ? (
          <div
            role="alert"
            data-testid="identifier-warning-box"
            className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/40 border border-[#B64A42]/40 p-4 flex flex-col gap-2"
          >
            <p className="text-sm font-semibold text-[#7A2822] dark:text-[#FCEDEA]">
              Stronger warning: possible direct identifier detected
            </p>
            <p className="text-xs text-[#7A2822] dark:text-[#FCEDEA]/90">
              Your text has not been edited automatically. Go back to remove identifying details
              before sharing.
            </p>
            <ul className="list-disc pl-5 text-xs text-[#7A2822] dark:text-[#FCEDEA] space-y-1">
              {scan.warnings.map((w, idx) => (
                <li key={`${w.category}-${idx}`}>
                  <span className="font-semibold">{w.label}</span> ({w.matchedSample}): {w.guidance}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#1E4768]/40 border border-[#356F9D]/25 p-3.5 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
            {scan.limitationNotice}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={checkedDeId}
              onChange={(e) => setCheckedDeId(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-[#7A8C96] text-[#0F6B66] focus:ring-[#0F6B66]"
            />
            <span className="text-sm text-[#172B36] dark:text-[#E2ECEF]">
              I confirm I reviewed this text and removed patient names, phone numbers, hospital
              IDs, addresses, and ABHA numbers.
            </span>
          </label>

          {scan.hasLikelyIdentifiers && (
            <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={checkedStrongerWarning}
                onChange={(e) => setCheckedStrongerWarning(e.target.checked)}
                className="mt-1 h-5 w-5 rounded border-[#B64A42] text-[#B64A42] focus:ring-[#B64A42]"
              />
              <span className="text-sm font-medium text-[#7A2822] dark:text-[#F29D96]">
                I reviewed the flagged pattern above and confirm it is not a real patient
                identifier.
              </span>
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] text-sm font-medium text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33]"
          >
            Cancel &amp; edit
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            data-testid="confirm-copy-btn"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#084E4A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            <span>Confirm &amp; copy</span>
          </button>
        </div>
      </div>
    </div>
  );
};
