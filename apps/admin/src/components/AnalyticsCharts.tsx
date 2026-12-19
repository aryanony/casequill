import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  data: BarDatum[];
  emptyMessage?: string;
  accentColor?: string;
}> = ({
  title,
  data,
  emptyMessage = 'No consented events captured yet in this filter window.',
  accentColor = '#0F6B66',
}) => {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
      <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">{title}</div>
      {data.length === 0 ? (
        <p className="text-xs text-[#526571] dark:text-[#A3B4BE] py-2">{emptyMessage}</p>
      ) : (
        <div className="space-y-2.5" role="list" aria-label={title}>
          {data.map((item) => {
            const pct = Math.max(4, Math.round((item.value / max) * 100));
            return (
              <div key={item.label} role="listitem" className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#172B36] dark:text-[#E2ECEF] truncate">
                    {item.label}
                    {item.sublabel ? (
                      <span className="text-[#526571] dark:text-[#A3B4BE] ml-1.5 font-normal">
                        ({item.sublabel})
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums shrink-0">
                    {item.value}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#DCE7E9]/80 dark:bg-[#0D1E27]/90 border border-white/75 dark:border-[#38BDF8]/15 shadow-inner overflow-hidden">
                  <div
                    className="h-full rounded-full cq-progress-sheen transition-all duration-300 shadow-[0_0_10px_rgba(14,165,160,0.35)]"
                    style={{
                      width: `${pct}%`,
                      background:
                        accentColor === '#0F6B66'
                          ? 'linear-gradient(90deg, #0F6B66 0%, #0EA5A0 55%, #38BDF8 100%)'
                          : `linear-gradient(90deg, ${accentColor}, #38BDF8)`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const FunnelStageChart: React.FC<{
  steps: Array<{ step: string; label: string; count: number }>;
}> = ({ steps }) => {
  const top = Math.max(1, ...steps.map((s) => s.count));

  return (
    <div className="space-y-3" role="list" aria-label="User journey conversion funnel">
      {steps.map((s, idx) => {
        const pct = Math.round((s.count / top) * 100);
        const barWidth = Math.max(6, pct);
        return (
          <div
            key={s.step}
            role="listitem"
            className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#0F6B66] via-[#0EA5A0] to-[#38BDF8] dark:from-[#2DD4BF] dark:to-[#38BDF8] text-white dark:text-[#032220] shadow-[0_2px_8px_rgba(14,165,160,0.4)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {s.step}
                </span>
                <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  {s.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono-code tabular-nums">
                <span className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{s.count}</span>
                <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  ({idx === 0 ? '100%' : `${pct}%`})
                </span>
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#DCE7E9]/80 dark:bg-[#0D1E27]/90 border border-white/75 dark:border-[#38BDF8]/15 shadow-inner overflow-hidden">
              <div
                className="h-full rounded-full cq-neon-bar cq-progress-sheen transition-all duration-300"
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const CompatibilityGaugeSvg: React.FC<{
  score: number;
  label: string;
  subtitle?: string;
}> = ({ score, label, subtitle }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const resolvedSubtitle =
    subtitle ??
    (clamped >= 85
      ? 'Full clinical PWA & offline support'
      : clamped >= 60
        ? 'Supported with active fallbacks'
        : 'Limited storage/offline capability');

  return (
    <div className="flex items-center gap-3">
      <svg
        width="84"
        height="84"
        viewBox="0 0 84 84"
        role="img"
        aria-label={`${label}: ${clamped} out of 100`}
        className="shrink-0"
      >
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-[#DFE7E7] dark:text-[#1E333E]"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 42 42)"
          className={
            clamped >= 85
              ? 'text-[#0F6B66] dark:text-[#72C8C0]'
              : clamped >= 60
                ? 'text-[#C98A2B] dark:text-[#F0B865]'
                : 'text-[#B64A42] dark:text-[#F29D96]'
          }
        />
        <text
          x="42"
          y="46"
          textAnchor="middle"
          className="fill-[#172B36] dark:fill-[#E2ECEF] text-[16px] font-bold font-mono"
        >
          {clamped}
        </text>
      </svg>
      <div className="space-y-0.5 text-xs text-left">
        <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{label}</div>
        <div className="text-[#526571] dark:text-[#A3B4BE]">{resolvedSubtitle}</div>
      </div>
    </div>
  );
};
