import React, { useState } from 'react';
import { composeISBAR, formatISBARPlainText } from '@casequill/composer';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';
import { Copy, Edit3, ShieldAlert } from 'lucide-react';

export interface IsbarViewProps {
  record: LocalCaseRecord;
  template: TemplateDefinition;
  onJumpToAssessment: () => void;
  onRequestDeIdCopy: (actionTitle: string, text: string) => void;
}

export const IsbarView: React.FC<IsbarViewProps> = ({
  record,
  template,
  onJumpToAssessment,
  onRequestDeIdCopy,
}) => {
  const [presenterLabel, setPresenterLabel] = useState('');
  const isbar = composeISBAR(record, template, presenterLabel);

  const blocks = [
    { code: 'I', title: 'Identify', data: isbar.identify },
    { code: 'S', title: 'Situation', data: isbar.situation },
    { code: 'B', title: 'Background', data: isbar.background },
    { code: 'A', title: 'Assessment (User-entered only)', data: isbar.assessment },
    { code: 'R', title: 'Request / Recommendation (User-entered only)', data: isbar.request },
  ];

  return (
    <div
      data-testid="isbar-view"
      className="rounded-2xl bg-[#FCFAF5] dark:bg-[#16262F] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 flex flex-col gap-5"
    >
      {/* Safety Banner */}
      <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/55 border border-[#A86B16]/35 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0 max-w-prose">
          <p className="font-semibold">{isbar.safetyBanner}</p>
          <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
            ISBAR uses only facts you entered. Missing Assessment or Request fields remain strictly{' '}
            <span className="font-semibold">Not entered</span> — never invented.
          </p>
        </div>
      </div>

      {/* Optional Presenter Label */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex-1 max-w-md">
          <label
            htmlFor="isbar-presenter-input"
            className="block text-xs font-semibold text-[#526571] dark:text-[#A3B4BE] mb-1"
          >
            Optional presenter role/label (non-identifying)
          </label>
          <input
            id="isbar-presenter-input"
            type="text"
            value={presenterLabel}
            onChange={(e) => setPresenterLabel(e.target.value)}
            placeholder="e.g., Medicine Intern, Unit 2"
            className="min-h-[44px] w-full px-3.5 rounded-[10px] bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] text-sm text-[#172B36] dark:text-[#E2ECEF]"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onRequestDeIdCopy(
              'ISBAR Handover',
              formatISBARPlainText(record, template, presenterLabel),
            )
          }
          data-testid="copy-isbar-btn"
          className="cq-press min-h-[44px] px-4 rounded-[10px] bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#084E4A] shrink-0"
        >
          <Copy className="w-4 h-4" aria-hidden="true" />
          <span>Copy ISBAR text</span>
        </button>
      </div>

      {/* ISBAR Structured Blocks */}
      <div className="flex flex-col gap-3">
        {blocks.map((block) => {
          const isMissing = block.data.state === 'not_entered';
          return (
            <section
              key={block.code}
              data-testid={`isbar-block-${block.code}`}
              className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex-1 min-w-0 font-headline text-sm font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {block.code} — {block.title}
                </h3>
                {(block.code === 'A' || block.code === 'R') && isMissing && !record.isSyntheticSample && (
                  <button
                    type="button"
                    onClick={onJumpToAssessment}
                    className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enter in Capture</span>
                  </button>
                )}
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isMissing
                    ? 'italic text-[#526571] dark:text-[#8E9FA8]'
                    : 'text-[#172B36] dark:text-[#E2ECEF]'
                }`}
              >
                {block.data.text}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
};
