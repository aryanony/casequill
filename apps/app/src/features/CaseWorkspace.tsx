import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type {
  CaseFact,
  LocalCaseRecord,
  SectionFeedback,
  TemplateDefinition,
} from '@casequill/schemas';
import { HelpTooltip, SaveStateIndicator, SkeletonBlock } from '@casequill/ui';
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  FileCheck2,
  FileText,
  History,
  Presentation,
  Share2,
  Stethoscope,
} from 'lucide-react';
import {
  evaluateHorizontalSwipe,
  isEditableEventTarget,
  triggerHapticFeedback,
} from '../lib/interaction-manager.ts';
import { dispatchFlushPendingDrafts } from '../hooks/useDebouncedFieldBuffer.ts';
import { scheduleWorkspaceTabPrefetch } from '../lib/prefetch.ts';
import { CaptureSectionView } from './CaptureSectionView.tsx';

const CaseHistoryDrawer = lazy(() =>
  import('../components/CaseHistoryDrawer.tsx').then((m) => ({ default: m.CaseHistoryDrawer })),
);
const ConflictResolverModal = lazy(() =>
  import('../components/ConflictResolverModal.tsx').then((m) => ({
    default: m.ConflictResolverModal,
  })),
);
const CaseSheetView = lazy(() =>
  import('./CaseSheetView.tsx').then((m) => ({ default: m.CaseSheetView })),
);
const CompletenessView = lazy(() =>
  import('./CompletenessView.tsx').then((m) => ({ default: m.CompletenessView })),
);
const ExportView = lazy(() =>
  import('./ExportView.tsx').then((m) => ({ default: m.ExportView })),
);
const IsbarView = lazy(() =>
  import('./IsbarView.tsx').then((m) => ({ default: m.IsbarView })),
);
const PresentationView = lazy(() =>
  import('./PresentationView.tsx').then((m) => ({ default: m.PresentationView })),
);

const TabLoadingFallback: React.FC = () => (
  <div className="py-2" aria-busy="true">
    <SkeletonBlock rows={4} label="Loading workspace view" />
  </div>
);

export type WorkspaceTab =
  | 'capture'
  | 'completeness'
  | 'case_sheet'
  | 'isbar'
  | 'presentation'
  | 'export';

export interface CaseWorkspaceProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onBack: () => void;
  onUpdateFact: (
    fieldId: string,
    nextFact: Omit<CaseFact, 'fieldId' | 'source' | 'updatedAt'>,
  ) => void;
  onUpdateTitle: (title: string) => void;
  onMarkOpenedCaseSheet: () => void;
  onToggleAcknowledgedMissingInfo: () => void;
  onToggleReadyStatus: () => void;
  onCloneSyntheticSample: () => void;
  onConvertQuickToLong: () => void;
  onSubmitSectionFeedback: (input: Omit<SectionFeedback, 'id' | 'createdAt'>) => void;
  onRequestDeIdCopy: (actionTitle: string, text: string) => void;
  onPrintCaseSheet: () => void;
  onPrintCueCard: () => void;
  onCaseUpdated?: (updatedCase: LocalCaseRecord) => Promise<void> | void;
  conflictPairCase?: LocalCaseRecord | null;
  onConflictResolved?: (result: { primaryCase: LocalCaseRecord; choice: string }) => Promise<void> | void;
}

export const CaseWorkspace: React.FC<CaseWorkspaceProps> = ({
  record,
  template,
  onBack,
  onUpdateFact,
  onUpdateTitle,
  onMarkOpenedCaseSheet,
  onToggleAcknowledgedMissingInfo,
  onToggleReadyStatus,
  onCloneSyntheticSample,
  onConvertQuickToLong,
  onSubmitSectionFeedback,
  onRequestDeIdCopy,
  onPrintCaseSheet,
  onPrintCueCard,
  onCaseUpdated,
  conflictPairCase,
  onConflictResolved,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('capture');
  const [activeSectionId, setActiveSectionId] = useState<string>(template.sections[0]?.id ?? '');
  const [showLiveSheetSplit, setShowLiveSheetSplit] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [conflictModalOpen, setConflictModalOpen] = useState<boolean>(false);
  const swipeStartRef = useRef<{ x: number; y: number; ts: number } | null>(null);

  useEffect(() => {
    const valid = template.sections.some((s) => s.id === activeSectionId);
    if (!valid && template.sections[0]) {
      setActiveSectionId(template.sections[0].id);
    }
  }, [template, activeSectionId]);

  const handleTabChange = (tab: WorkspaceTab) => {
    dispatchFlushPendingDrafts();
    setActiveTab(tab);
    if (tab === 'case_sheet' && !record.isSyntheticSample && !record.openedCaseSheet) {
      onMarkOpenedCaseSheet();
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab, record.id]);

  useEffect(() => scheduleWorkspaceTabPrefetch(), []);

  // Ctrl+Enter / ⌘+Enter contextual primary action inside Case Workspace
  useEffect(() => {
    const onPrimaryAction = () => {
      if (activeTab === 'capture') {
        const sorted = [...template.sections].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((s) => s.id === activeSectionId);
        if (idx >= 0 && idx < sorted.length - 1) {
          setActiveSectionId(sorted[idx + 1].id);
        } else {
          handleTabChange('export');
        }
      } else if (activeTab === 'completeness') {
        handleTabChange('case_sheet');
      } else if (activeTab === 'case_sheet') {
        handleTabChange('isbar');
      } else if (activeTab === 'isbar') {
        handleTabChange('presentation');
      }
    };
    window.addEventListener('casequill:workspace-primary-action', onPrimaryAction);
    return () => window.removeEventListener('casequill:workspace-primary-action', onPrimaryAction);
  }, [activeTab, activeSectionId, template.sections]);

  const handleJumpToField = (sectionId: string, fieldId: string) => {
    setActiveSectionId(sectionId);
    setActiveTab('capture');
    if (fieldId) {
      window.setTimeout(() => {
        document.getElementById(`field-${fieldId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
    }
  };

  const handleJumpToAssessment = () => {
    const assessmentSection =
      template.sections.find((s) => s.isUserWrittenOnly) ??
      template.sections[template.sections.length - 1];
    if (assessmentSection) {
      setActiveSectionId(assessmentSection.id);
    }
    setActiveTab('capture');
  };

  const tabs: Array<{ id: WorkspaceTab; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'capture', label: 'Capture', Icon: Stethoscope },
    { id: 'completeness', label: 'Readiness', Icon: FileCheck2 },
    { id: 'case_sheet', label: 'Case Sheet', Icon: FileText },
    { id: 'isbar', label: 'ISBAR', Icon: ClipboardList },
    { id: 'presentation', label: 'Present', Icon: Presentation },
    { id: 'export', label: 'Export', Icon: Share2 },
  ];

  return (
    <div className="min-h-app-screen flex flex-col">
      {/* Compact Sticky Workspace Header */}
      <header className="sticky top-0 z-30 safe-pt cq-glass-bar border-b border-[#DFE7E7]/85 dark:border-[#263B46]/85">
        <div className="max-w-[1480px] mx-auto px-3 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                dispatchFlushPendingDrafts();
                onBack();
              }}
              aria-label="Back to Today"
              data-testid="workspace-back-btn"
              className="min-h-[44px] min-w-[44px] -ml-1.5 inline-flex items-center justify-center rounded-lg text-[#172B36] dark:text-[#E2ECEF] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  data-testid="workspace-case-ref"
                  className="font-mono-code text-xs sm:text-sm font-bold text-[#0F6B66] dark:text-[#72C8C0] whitespace-nowrap"
                >
                  {record.caseRef}
                </span>
                {record.isSyntheticSample && (
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-[11px] font-semibold">
                    SYNTHETIC
                  </span>
                )}
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] truncate">
                {template.name} • {template.reviewNotice}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              data-testid="workspace-history-btn"
              aria-label="Open case version history"
              className="cq-press min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
            </button>
            {activeTab === 'capture' && (
              <button
                type="button"
                onClick={() => setShowLiveSheetSplit((v) => !v)}
                aria-pressed={showLiveSheetSplit}
                data-testid="toggle-live-sheet-split"
                className={`hidden xl:inline-flex min-h-[36px] px-3 rounded-lg border text-xs font-semibold items-center gap-1.5 transition-colors ${
                  showLiveSheetSplit
                    ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 border-[#0F6B66] dark:border-[#72C8C0] text-[#084E4A] dark:text-[#D2F2EE]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showLiveSheetSplit ? 'Hide Live Sheet' : 'Live Case Sheet'}</span>
              </button>
            )}
            <SaveStateIndicator state={record.saveState} />
          </div>
        </div>

        {/* Compact Mode Tab Bar */}
        <div className="max-w-[1480px] mx-auto px-3 sm:px-6 lg:px-8 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60 flex items-center justify-between gap-2">
          <nav
            aria-label="Case workspace modes"
            className="flex items-center gap-1 overflow-x-auto cq-scroller-x py-1.5"
          >
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabChange(id)}
                  data-testid={`workspace-tab-${id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`cq-press h-8 px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'cq-tab-active'
                      : 'border-transparent text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF5F5]/90 dark:hover:bg-[#182A33] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
          <div className="hidden sm:block shrink-0">
            <HelpTooltip
              title="How these tabs work"
              buttonLabel="Tab guide"
              align="right"
              explanation="Capture: record findings. Readiness: see what is left to check. Case Sheet & ISBAR: neat summary built only from your notes. Present: timed viva cue cards. Export: copy or print safely."
            />
          </div>
        </div>
        {/* Razor-thin capture section progress strip */}
        {activeTab === 'capture' && template.sections.length > 1 && (
          <div className="w-full h-[3px] bg-[#DCE7E9]/70 dark:bg-[#182A33] overflow-hidden" aria-hidden="true">
            <div
              className="h-full bg-gradient-to-r from-[#0F6B66] to-[#38BDF8] dark:from-[#5EEAD4] dark:to-[#38BDF8] transition-all duration-300"
              style={{
                width: `${Math.round(
                  (Math.max(1, template.sections.findIndex((s) => s.id === activeSectionId) + 1) /
                    Math.max(1, template.sections.length)) *
                    100,
                )}%`,
              }}
            />
          </div>
        )}
      </header>

      {/* Main Workspace Body (Edge-Safe Horizontal Swipe on Non-Input Areas) */}
      <main
        className="flex-1 max-w-[1480px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 safe-pb"
        onTouchStart={(e) => {
          if (activeTab === 'presentation' || isEditableEventTarget(e.target)) return;
          const t = e.touches[0];
          if (!t) return;
          swipeStartRef.current = { x: t.clientX, y: t.clientY, ts: Date.now() };
        }}
        onTouchEnd={(e) => {
          const s = swipeStartRef.current;
          const t = e.changedTouches[0];
          swipeStartRef.current = null;
          if (!s || !t || activeTab === 'presentation') return;
          const dir = evaluateHorizontalSwipe(
            {
              startX: s.x,
              startY: s.y,
              endX: t.clientX,
              endY: t.clientY,
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
              elapsedMs: Date.now() - s.ts,
            },
            72,
          );
          if (!dir) return;
          const tabOrder: WorkspaceTab[] = [
            'capture',
            'completeness',
            'case_sheet',
            'isbar',
            'presentation',
            'export',
          ];
          const curIdx = tabOrder.indexOf(activeTab);
          if (dir === 'left' && curIdx < tabOrder.length - 1) {
            triggerHapticFeedback('light');
            handleTabChange(tabOrder[curIdx + 1]);
          } else if (dir === 'right' && curIdx > 0) {
            triggerHapticFeedback('light');
            handleTabChange(tabOrder[curIdx - 1]);
          }
        }}
      >
        {record.saveState === 'conflict_saved_as_copy' && (
          <div
            role="alert"
            data-testid="workspace-conflict-banner"
            className="mb-4 rounded-xl bg-[#FFF4DF] dark:bg-[#4D2E04]/70 border border-[#C98A2B]/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B4208] dark:text-[#FFF4DF]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                This revision was saved safely as a conflict copy so nothing was overwritten.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConflictModalOpen(true)}
              data-testid="workspace-resolve-conflict-btn"
              className="min-h-[34px] px-3 rounded-lg bg-[#6B4208] text-white font-semibold shrink-0 cursor-pointer"
            >
              Resolve Conflict Safely
            </button>
          </div>
        )}
        {activeTab === 'capture' && (
          <div
            className={
              showLiveSheetSplit
                ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)] gap-6 items-start'
                : 'block'
            }
          >
            <CaptureSectionView
              record={record}
              template={template}
              activeSectionId={activeSectionId}
              onSelectSection={setActiveSectionId}
              onUpdateFact={onUpdateFact}
              onUpdateTitle={onUpdateTitle}
              onCloneSyntheticSample={onCloneSyntheticSample}
              onConvertQuickToLong={onConvertQuickToLong}
              onSubmitSectionFeedback={onSubmitSectionFeedback}
              onProceedToExport={() => handleTabChange('export')}
            />

            {/* Optional XL+ Split-View Live Deterministic Case Sheet Preview */}
            {showLiveSheetSplit && (
              <aside
                aria-label="Live Case Sheet preview"
                className="cq-scroller-glass hidden xl:block sticky top-32 max-h-[calc(100dvh-9rem)] overflow-y-auto pr-1"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                    Live Deterministic Case Sheet
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTabChange('case_sheet')}
                    className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                  >
                    Full view
                  </button>
                </div>
                <Suspense fallback={<TabLoadingFallback />}>
                  <CaseSheetView record={record} template={template} compact />
                </Suspense>
              </aside>
            )}
          </div>
        )}

        {activeTab === 'completeness' && (
          <div className="max-w-5xl mx-auto cq-panel-enter">
            <Suspense fallback={<TabLoadingFallback />}>
              <CompletenessView
                record={record}
                template={template}
                onJumpToField={handleJumpToField}
                onToggleAcknowledged={onToggleAcknowledgedMissingInfo}
                onOpenCaseSheet={() => handleTabChange('case_sheet')}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'case_sheet' && (
          <div className="max-w-5xl mx-auto cq-panel-enter">
            <Suspense fallback={<TabLoadingFallback />}>
              <CaseSheetView
                record={record}
                template={template}
                onMarkReady={onToggleReadyStatus}
                onPrintCaseSheet={onPrintCaseSheet}
                onOpenExport={() => handleTabChange('export')}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'isbar' && (
          <div className="max-w-5xl mx-auto cq-panel-enter">
            <Suspense fallback={<TabLoadingFallback />}>
              <IsbarView
                record={record}
                template={template}
                onJumpToAssessment={handleJumpToAssessment}
                onRequestDeIdCopy={onRequestDeIdCopy}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'presentation' && (
          <div className="max-w-5xl mx-auto cq-panel-enter">
            <Suspense fallback={<TabLoadingFallback />}>
              <PresentationView
                record={record}
                template={template}
                onPrintCueCard={onPrintCueCard}
              />
            </Suspense>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="max-w-5xl mx-auto cq-panel-enter">
            <Suspense fallback={<TabLoadingFallback />}>
              <ExportView
                record={record}
                template={template}
                onRequestDeIdCopy={onRequestDeIdCopy}
                onPrintCaseSheet={onPrintCaseSheet}
                onPrintCueCard={onPrintCueCard}
              />
            </Suspense>
          </div>
        )}
      </main>

      {historyOpen && (
        <Suspense fallback={null}>
          <CaseHistoryDrawer
            open={historyOpen}
            record={record}
            onClose={() => setHistoryOpen(false)}
            onCaseRestored={(restoredCase) => {
              void onCaseUpdated?.(restoredCase);
            }}
          />
        </Suspense>
      )}

      {record.saveState === 'conflict_saved_as_copy' && conflictModalOpen && (
        <Suspense fallback={null}>
          <ConflictResolverModal
            open={conflictModalOpen}
            originalCase={conflictPairCase ?? record}
            conflictCopy={record}
            onClose={() => setConflictModalOpen(false)}
            onResolved={async (res) => {
              setConflictModalOpen(false);
              await onCaseUpdated?.(res.primaryCase);
              await onConflictResolved?.(res);
            }}
          />
        </Suspense>
      )}
    </div>
  );
};
