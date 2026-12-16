import React, { useEffect, useRef } from 'react';
import {
  IOS_INSTALL_STEPS,
  type PwaPlatform,
} from '../lib/pwa-capabilities.ts';
import {
  Download,
  Info,
  Laptop,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';

export interface PwaInstallGuideModalProps {
  isOpen: boolean;
  platform: PwaPlatform;
  canPromptInstall: boolean;
  onPromptInstall: () => void;
  onClose: () => void;
}

export const PwaInstallGuideModal: React.FC<PwaInstallGuideModalProps> = ({
  isOpen,
  platform,
  canPromptInstall,
  onPromptInstall,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isIosMode = platform === 'ios_safari' || platform === 'ios_standalone';
  const isDesktopSafari = platform === 'desktop_safari';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      data-testid="pwa-install-guide-modal"
      className="fixed inset-0 z-50 bg-[#0B171D]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] shadow-xl max-h-[88dvh] overflow-y-auto p-5 sm:p-6 safe-pb flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/50 text-[#0F6B66] dark:text-[#72C8C0] flex items-center justify-center shrink-0">
              {isIosMode ? (
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Laptop className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="pwa-guide-title"
                className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]"
              >
                {isIosMode
                  ? 'Install CaseQuill on iPhone / iPad'
                  : isDesktopSafari
                    ? 'Add CaseQuill to macOS Dock'
                    : 'Install CaseQuill App'}
              </h2>
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Launch full-screen with reliable offline note drafting right from your device.
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close installation guide"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {isIosMode ? (
          <>
            <ol className="flex flex-col gap-3">
              {IOS_INSTALL_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex items-start gap-3"
                >
                  <span className="w-6 h-6 rounded-full bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {item.step}
                  </span>
                  <div className="space-y-0.5 text-xs sm:text-sm">
                    <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-1.5">
                      <span>{item.title}</span>
                      {item.step === 2 && (
                        <Share className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                      )}
                      {item.step === 3 && (
                        <PlusSquare className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rounded-xl bg-[#EAF2F9] dark:bg-[#1E4768]/35 border border-[#356F9D]/25 p-3.5 flex items-start gap-2.5 text-xs text-[#1E4768] dark:text-[#D6EBFA]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong>Important iOS storage note:</strong> Apple isolates Home Screen web app
                storage from Safari tabs. Export any Safari-tab drafts (JSON) or sign in again once
                staging sync is active. iOS does not support arbitrary background sync when the app
                is closed—CaseQuill syncs automatically when you open or return to the app.
              </p>
            </div>
          </>
        ) : isDesktopSafari ? (
          <ol className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]">
            <li className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
              <strong>1. Open Safari File menu</strong> (macOS Sonoma or newer) and select{' '}
              <strong>Add to Dock…</strong>
            </li>
            <li className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5">
              <strong>2. Confirm “CaseQuill”</strong> and click <strong>Add</strong> for a
              dedicated distraction-free desktop window.
            </li>
          </ol>
        ) : (
          <div className="flex flex-col gap-3">
            {canPromptInstall ? (
              <button
                type="button"
                onClick={() => {
                  onPromptInstall();
                  onClose();
                }}
                data-testid="modal-trigger-install-btn"
                className="min-h-[48px] w-full px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#084E4A]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Install CaseQuill now</span>
              </button>
            ) : (
              <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] space-y-2">
                <p className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                  Install from your browser menu
                </p>
                <p className="leading-relaxed">
                  In Chrome or Edge (Android or Desktop), open the browser menu (⋮) or address bar
                  install icon and choose <strong>Install app</strong> or{' '}
                  <strong>Add to Home screen</strong>. Note: some embedded preview frames and
                  browsers (such as Firefox Desktop) hide the automatic install prompt, while
                  offline drafting in IndexedDB continues to work normally.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#0B171D] text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
