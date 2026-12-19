import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Compass,
  Cpu,
  Gauge,
  Globe,
  Layers,
  Lock,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { SelectDropdown } from '@casequill/ui';
import {
  ANALYTICS_EVENT_REGISTRY,
  computeAggregatedAnalyticsSummary,
  getGoogleIntegrationsConfigStatus,
  readAnalyticsConsentPreferences,
  readLocalTelemetryStore,
  type AnalyticsSurface,
} from '../../app/src/lib/analytics-engine.ts';
import {
  CROSS_PLATFORM_SUPPORT_MATRIX,
  detectLiveDeviceIntelligence,
  type DeviceIntelligenceSnapshot,
} from '../../app/src/lib/device-intelligence.ts';
import type { AdminRole } from './admin-store.ts';
import {
  CompatibilityGaugeSvg,
  FunnelStageChart,
  HorizontalBarChart,
} from './components/AnalyticsCharts.tsx';

export type AnalyticsSubViewId =
  | 'analytics_overview'
  | 'live_activity'
  | 'device_intelligence'
  | 'geo_insights'
  | 'traffic_acquisition'
  | 'user_funnel'
  | 'feature_usage'
  | 'pwa_stats'
  | 'errors_compat'
  | 'performance'
  | 'consent_privacy'
  | 'google_health';

const ANALYTICS_SUB_VIEWS: Array<{
  id: AnalyticsSubViewId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'analytics_overview', label: '1. Overview', Icon: BarChart3 },
  { id: 'live_activity', label: '2. Live Activity', Icon: Radio },
  { id: 'device_intelligence', label: '3. Browser & Device', Icon: Cpu },
  { id: 'geo_insights', label: '4. Geographic', Icon: Globe },
  { id: 'traffic_acquisition', label: '5. Acquisition', Icon: Compass },
  { id: 'user_funnel', label: '6. User Funnel', Icon: Layers },
  { id: 'feature_usage', label: '7. Feature Usage', Icon: Activity },
  { id: 'pwa_stats', label: '8. PWA Installs', Icon: Smartphone },
  { id: 'errors_compat', label: '9. Errors & Compat', Icon: Wrench },
  { id: 'performance', label: '10. Performance', Icon: Gauge },
  { id: 'consent_privacy', label: '11. Consent & Privacy', Icon: ShieldCheck },
  { id: 'google_health', label: '12. GA4 / GTM / GSC', Icon: CheckCircle2 },
];

const ANALYTICS_ALLOWED_ROLES: AdminRole[] = [
  'owner',
  'platform_admin',
  'operations_admin',
  'security_admin',
  'support_readonly',
];

function recordToBarData(map: Record<string, number>) {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([label, value]) => ({ label, value }));
}

export interface AdminAnalyticsViewsProps {
  previewRole: AdminRole;
  initialView?: AnalyticsSubViewId;
}

export const AdminAnalyticsViews: React.FC<AdminAnalyticsViewsProps> = ({
  previewRole,
  initialView = 'analytics_overview',
}) => {
  const [subView, setSubView] = useState<AnalyticsSubViewId>(initialView);
  const [surfaceFilter, setSurfaceFilter] = useState<'all' | AnalyticsSurface>('all');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'mobile' | 'tablet' | 'desktop'>('all');
  const [refreshTick, setRefreshTick] = useState(0);
  const [liveProbe, setLiveProbe] = useState<DeviceIntelligenceSnapshot | null>(null);

  useEffect(() => {
    setSubView(initialView);
  }, [initialView]);

  useEffect(() => {
    let active = true;
    void detectLiveDeviceIntelligence().then((snap) => {
      if (active) setLiveProbe(snap);
    });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const roleAllowed = ANALYTICS_ALLOWED_ROLES.includes(previewRole);

  const storeSnapshot = useMemo(() => {
    void refreshTick;
    return readLocalTelemetryStore();
  }, [refreshTick]);

  const summary = useMemo(
    () => computeAggregatedAnalyticsSummary(storeSnapshot, surfaceFilter, deviceFilter),
    [storeSnapshot, surfaceFilter, deviceFilter],
  );

  const consentPrefs = useMemo(() => {
    void refreshTick;
    return readAnalyticsConsentPreferences();
  }, [refreshTick]);

  const googleConfig = useMemo(() => {
    void refreshTick;
    return getGoogleIntegrationsConfigStatus();
  }, [refreshTick]);

  if (!roleAllowed) {
    return (
      <section
        data-testid="admin-analytics-rbac-blocked"
        className="rounded-xl bg-[#FCEDEA] dark:bg-[#7A2822]/30 border border-[#B64A42]/40 p-5 flex items-start gap-3"
      >
        <Lock className="w-5 h-5 text-[#7A2822] dark:text-[#F29D96] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0 space-y-1 text-xs">
          <h2 className="font-headline text-sm font-bold text-[#7A2822] dark:text-[#FCEDEA]">
            Restricted by Least-Privilege RBAC
          </h2>
          <p className="text-[#7A2822] dark:text-[#FCEDEA]">
            Role <span className="font-mono-code font-semibold">{previewRole}</span> is scoped strictly to clinical template review and does not access platform analytics dashboards. Switch to Platform Admin, Operations Admin, Security Admin, Owner, or Support Read-Only.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div data-testid="admin-analytics-hub" className="flex flex-col gap-4">
      {/* Privacy & Honest Provenance Banner */}
      <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/40 border border-[#0F6B66]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-0 text-xs text-[#084E4A] dark:text-[#D2F2EE]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0 max-w-prose space-y-0.5">
            <div className="font-bold">
              Aggregated Analytics &amp; Browser Intelligence Only — Zero Private Clinical Data
            </div>
            <p>
              Displays live captured, scrubbed, consent-gated events from this workspace session alongside honest Google integration credential status. External GA4/GTM/GSC metrics stay clearly marked unconfigured until real credentials are supplied.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRefreshTick((t) => t + 1)}
          data-testid="analytics-refresh-btn"
          className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#112028] border border-[#0F6B66]/30 text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Live Probe</span>
        </button>
      </div>

      {/* 12-View Navigation Grid + Global Filters */}
      <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            12 Intelligence &amp; Compatibility Views
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[#526571] dark:text-[#A3B4BE]">Surface:</span>
              <SelectDropdown<'all' | AnalyticsSurface>
                testId="analytics-surface-filter"
                ariaLabel="Filter analytics by surface"
                size="sm"
                minWidthClass="min-w-[165px]"
                value={surfaceFilter}
                onChange={setSurfaceFilter}
                options={[
                  { value: 'all', label: 'All Surfaces' },
                  { value: 'site', label: 'Public Website' },
                  { value: 'docs', label: 'Knowledge Hub' },
                  { value: 'clinical', label: 'Clinical App (First-Party Only)' },
                  { value: 'states', label: 'System States' },
                ]}
              />
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[#526571] dark:text-[#A3B4BE]">Device:</span>
              <SelectDropdown<'all' | 'mobile' | 'tablet' | 'desktop'>
                testId="analytics-device-filter"
                ariaLabel="Filter analytics by device category"
                size="sm"
                minWidthClass="min-w-[140px]"
                value={deviceFilter}
                onChange={setDeviceFilter}
                options={[
                  { value: 'all', label: 'All Devices' },
                  { value: 'mobile', label: 'Mobile' },
                  { value: 'tablet', label: 'Tablet' },
                  { value: 'desktop', label: 'Desktop' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Analytics dashboards">
          {ANALYTICS_SUB_VIEWS.map(({ id, label, Icon }) => {
            const active = subView === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubView(id)}
                data-testid={`admin-analytics-tab-${id}`}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: ANALYTICS OVERVIEW */}
      {subView === 'analytics_overview' && (
        <section
          data-testid="analytics-view-overview"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-5"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Analytics Overview (Real Session Telemetry + Integration Status)
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Honest live counts captured only after explicit user consent. Zero synthetic traffic inflation.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4">
              <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                Consented Events Captured
              </div>
              <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
                {summary.totalCapturedEvents}
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Sessions recorded: {summary.sessionCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4">
              <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                Active Browser Compat Score
              </div>
              <div className="font-headline text-2xl font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-1 tabular-nums">
                {liveProbe ? `${liveProbe.compatibilityScore}/100` : '—'}
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                {liveProbe ? `${liveProbe.identity.browserName} on ${liveProbe.identity.osName}` : 'Probing…'}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4">
              <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                PII / Clinical Leaks Blocked
              </div>
              <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
                {summary.blockedLeakageCount}
              </div>
              <div className="text-[11px] text-[#23856D] dark:text-[#7DD7BB] mt-0.5">
                Hard scrubber active on all surfaces
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4">
              <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                External GA4 / GTM / GSC
              </div>
              <div className="font-headline text-lg font-bold text-[#6B4208] dark:text-[#F0B865] mt-1">
                {googleConfig.ga4Configured || googleConfig.gtmConfigured
                  ? 'Configured'
                  : 'Not Connected'}
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                {googleConfig.missingEnvVars.length} env var(s) missing
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <HorizontalBarChart
              title="Events by Surface"
              data={recordToBarData(summary.bySurface)}
              emptyMessage="No events recorded yet. Grant optional analytics consent on Public Site or Account & Privacy to observe live event aggregation."
            />
            <HorizontalBarChart
              title="Detected Browsers (Aggregated)"
              data={recordToBarData(summary.byBrowser)}
            />
          </div>
        </section>
      )}

      {/* VIEW 2: LIVE / NEAR-REAL-TIME ACTIVITY */}
      {subView === 'live_activity' && (
        <section
          data-testid="analytics-view-live"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex-1 min-w-0">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live / Near-Real-Time Activity Stream (Scrubbed Only)
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Shows the latest 40 consented, allowlisted events from the live session ring buffer. Case IDs, notes, and user identities are strictly excluded.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-bold text-[#084E4A] dark:text-[#72C8C0] shrink-0">
              {summary.recentEvents.length} recent event(s)
            </span>
          </div>

          {summary.recentEvents.length === 0 ? (
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-5 text-xs text-[#526571] dark:text-[#A3B4BE]">
              No live analytics events recorded yet because optional tracking defaults strictly to <span className="font-mono-code font-semibold">denied</span> until user opt-in.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {summary.recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {ev.event}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[10px] font-bold text-[#084E4A] dark:text-[#72C8C0] uppercase">
                        {ev.surface}
                      </span>
                      <span className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                        {ev.browserName} • {ev.osName} ({ev.deviceCategory})
                      </span>
                    </div>
                    <div className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                      {JSON.stringify(ev.props)}
                    </div>
                  </div>
                  <div className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE] shrink-0">
                    {new Date(ev.timestamp).toLocaleTimeString()} • GA4: {ev.forwardedToGa4 ? 'Sent' : 'Local Only'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* VIEW 3: BROWSER & DEVICE INTELLIGENCE (CENTRAL COMPATIBILITY DASHBOARD) */}
      {subView === 'device_intelligence' && (
        <section
          data-testid="analytics-view-device"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="flex-1 min-w-0 max-w-prose">
              <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Central Device &amp; Browser Compatibility Dashboard
              </h2>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Cross-platform capability intelligence powered by standard feature detection and compatible Client Hints (zero covert fingerprinting).
              </p>
            </div>
            {liveProbe && (
              <CompatibilityGaugeSvg
                score={liveProbe.compatibilityScore}
                label="Current Browser Readiness"
              />
            )}
          </div>

          {liveProbe && (
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
              <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Current Browser Diagnostic Probe
              </div>
              <dl className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                <div>
                  <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Browser &amp; Version</dt>
                  <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {liveProbe.identity.browserName} {liveProbe.identity.browserVersion}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">OS &amp; Category</dt>
                  <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {liveProbe.identity.osName} ({liveProbe.identity.deviceCategory})
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">Viewport / Screen / DPR</dt>
                  <dd className="font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {liveProbe.display.viewportWidth}×{liveProbe.display.viewportHeight} ({liveProbe.display.pixelDensity}x)
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">PWA / Client Hints</dt>
                  <dd className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {liveProbe.pwa.displayMode} • Hints: {liveProbe.identity.usedClientHints ? 'Yes' : 'UA Fallback'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {Object.entries(liveProbe.capabilities).map(([key, val]) => {
                  const ok = val === true || val === 'granted';
                  return (
                    <span
                      key={key}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono-code font-semibold ${
                        ok
                          ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/60 text-[#084E4A] dark:text-[#72C8C0]'
                          : 'bg-[#EEF3F4] dark:bg-[#182A33] text-[#526571] dark:text-[#A3B4BE]'
                      }`}
                    >
                      {key}: {String(val)}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <HorizontalBarChart title="Operating Systems" data={recordToBarData(summary.byOs)} />
            <HorizontalBarChart title="Device Categories" data={recordToBarData(summary.byDeviceCategory)} />
            <HorizontalBarChart title="Resolution Buckets" data={recordToBarData(summary.byResolutionBucket)} />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Cross-Platform Browser &amp; OS Compatibility Reference Matrix
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-semibold">Platform &amp; Browsers</th>
                    <th className="py-2 pr-3 font-semibold">Engine</th>
                    <th className="py-2 pr-3 font-semibold">Offline / SW</th>
                    <th className="py-2 pr-3 font-semibold">PWA Install Flow</th>
                    <th className="py-2 pr-3 font-semibold">Background Sync</th>
                    <th className="py-2 font-semibold">Push &amp; Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                  {CROSS_PLATFORM_SUPPORT_MATRIX.map((row) => (
                    <tr key={row.platform}>
                      <td className="py-2.5 pr-3 font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                        {row.platform}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code">{row.engine}</td>
                      <td className="py-2.5 pr-3 text-[#23856D] dark:text-[#7DD7BB] font-semibold">
                        {row.offlineDexie} / {row.serviceWorker}
                      </td>
                      <td className="py-2.5 pr-3 text-[#526571] dark:text-[#A3B4BE]">{row.installFlow}</td>
                      <td className="py-2.5 pr-3">{row.backgroundSync}</td>
                      <td className="py-2.5 text-[#526571] dark:text-[#A3B4BE]">{row.webPush}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* VIEW 4: GEOGRAPHIC INSIGHTS */}
      {subView === 'geo_insights' && (
        <section
          data-testid="analytics-view-geo"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Geographic Insights (Approximate Region Only — Zero GPS Tracking)
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              CaseQuill never collects automatic, continuous, or background GPS coordinates. Country/region distribution comes strictly from anonymized GA4 public-site analytics once configured, supplemented locally by browser IANA timezone buckets.
            </p>
          </div>

          {!googleConfig.ga4Configured && (
            <div className="rounded-xl bg-[#FFF4DF] dark:bg-[#5C3804]/40 border border-[#C98A2B]/40 p-4 flex items-start gap-2.5 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 min-w-0 max-w-prose">
                <strong>External GA4 Geographic Reporting Not Connected:</strong> Configure{' '}
                <span className="font-mono-code">VITE_GA4_MEASUREMENT_ID</span> and{' '}
                <span className="font-mono-code">GA4_PROPERTY_ID</span> in staging/production to view anonymized country/state aggregates for the public website.
              </div>
            </div>
          )}

          <HorizontalBarChart
            title="Captured Local Browser Timezones (Coarse Locality Bucket Only)"
            data={recordToBarData(summary.byTimezone)}
          />
        </section>
      )}

      {/* VIEW 5: TRAFFIC ACQUISITION */}
      {subView === 'traffic_acquisition' && (
        <section
          data-testid="analytics-view-acquisition"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Traffic Acquisition (Public Website &amp; Knowledge Hub Only)
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Allowlisted UTM sources, referrers, and public landing paths captured strictly after public-site analytics consent. Private clinical routes are never recorded here.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <HorizontalBarChart title="UTM Sources" data={recordToBarData(summary.byUtmSource)} />
            <HorizontalBarChart title="Referrer Hosts" data={recordToBarData(summary.byReferrerHost)} />
            <HorizontalBarChart title="Landing Paths" data={recordToBarData(summary.byLandingPath)} />
          </div>
        </section>
      )}

      {/* VIEW 6: USER JOURNEY & FUNNEL */}
      {subView === 'user_funnel' && (
        <section
          data-testid="analytics-view-funnel"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              User Journey &amp; Onboarding Funnel (Aggregated)
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Tracks anonymous aggregate progression from initial visit to synthetic sample/tour exploration, first local case draft, export/print, and PWA installation.
            </p>
          </div>
          <FunnelStageChart steps={summary.funnel} />
        </section>
      )}

      {/* VIEW 7: FEATURE USAGE */}
      {subView === 'feature_usage' && (
        <section
          data-testid="analytics-view-features"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-5"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Feature Adoption &amp; Allowlisted Event Taxonomy
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Only explicitly registered non-PII events can be emitted across CaseQuill. Any unregistered event or clinical field key is automatically dropped.
            </p>
          </div>
          <HorizontalBarChart
            title="Aggregated Feature & Onboarding Events"
            data={recordToBarData(summary.byFeatureEvent)}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                  <th className="py-2 pr-3 font-semibold">Registered Event</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Allowed Surfaces</th>
                  <th className="py-2 font-semibold">GA4 Allowed (Public Only)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                {Object.values(ANALYTICS_EVENT_REGISTRY).map((spec) => (
                  <tr key={spec.name}>
                    <td className="py-2 pr-3 font-mono-code font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                      {spec.name}
                    </td>
                    <td className="py-2 pr-3">{spec.category}</td>
                    <td className="py-2 pr-3 font-mono-code text-[11px]">{spec.allowedSurfaces.join(', ')}</td>
                    <td className="py-2 font-semibold">
                      {spec.allowThirdPartyGa4OnPublicSite ? 'Public Site Only' : 'First-Party Only'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* VIEW 8: PWA INSTALLATION STATISTICS */}
      {subView === 'pwa_stats' && (
        <section
          data-testid="analytics-view-pwa"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              PWA Installation, Standalone &amp; Offline Storage Telemetry
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Monitors native Android/Desktop install prompts, iOS 5-step Home Screen guide usage, standalone launches, and browser storage persistence.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Prompts Shown', val: summary.pwaStats.promptsShown },
              { label: 'Installs Accepted', val: summary.pwaStats.accepted },
              { label: 'Prompts Dismissed', val: summary.pwaStats.dismissed },
              { label: 'Standalone Launches', val: summary.pwaStats.standaloneLaunches },
              { label: 'iOS Guide Opens', val: summary.pwaStats.iosGuideOpens },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5"
              >
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">{item.label}</div>
                <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
                  {item.val}
                </div>
              </div>
            ))}
          </div>
          {liveProbe && (
            <div className="rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 text-xs space-y-1">
              <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Browser Storage &amp; Display Mode Snapshot
              </div>
              <p className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                Display Mode: {liveProbe.pwa.displayMode} • Install Flow: {liveProbe.pwa.installSupport} • Usage: {liveProbe.storage.formattedUsage} / {liveProbe.storage.formattedQuota} • Persisted: {String(liveProbe.storage.persisted ?? 'unknown')}
              </p>
            </div>
          )}
        </section>
      )}

      {/* VIEW 9: ERRORS & COMPATIBILITY */}
      {subView === 'errors_compat' && (
        <section
          data-testid="analytics-view-errors"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Scrubbed Client Errors &amp; Unsupported Feature Fallbacks
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Tracks error categories and browser fallback activations without ever capturing clinical notes, patient fields, or form inputs.
            </p>
          </div>
          <HorizontalBarChart
            title="Active Browser Compatibility Fallbacks Detected"
            data={recordToBarData(summary.compatibilityFallbacks)}
            accentColor="#C98A2B"
            emptyMessage="All core browser APIs detected as natively supported on the current session."
          />
          <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2">
            <div className="text-xs font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Scrubbed Runtime Errors ({summary.errorEvents.length})
            </div>
            {summary.errorEvents.length === 0 ? (
              <p className="text-xs text-[#23856D] dark:text-[#7DD7BB] font-medium">
                0 runtime errors captured in the current session window.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs font-mono-code">
                {summary.errorEvents.map((err) => (
                  <li key={err.id}>
                    {new Date(err.timestamp).toLocaleTimeString()} • {String(err.props.errorKind ?? 'Error')} • {err.browserName}/{err.osName} ({err.surface})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* VIEW 10: PERFORMANCE (WEB VITALS) */}
      {subView === 'performance' && (
        <section
          data-testid="analytics-view-performance"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Real Browser Web Vitals (PerformanceObserver &amp; Navigation Timing)
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Measured directly from the live browser engine with standard Core Web Vitals thresholds.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                { key: 'FCP' as const, label: 'First Contentful Paint', unit: 'ms', target: '≤ 1800 ms' },
                { key: 'LCP' as const, label: 'Largest Contentful Paint', unit: 'ms', target: '≤ 2500 ms' },
                { key: 'CLS' as const, label: 'Cumulative Layout Shift', unit: '', target: '≤ 0.10' },
                { key: 'TTFB' as const, label: 'Time to First Byte', unit: 'ms', target: '≤ 800 ms' },
              ] as const
            ).map(({ key, label, unit, target }) => {
              const reading = summary.webVitals[key];
              return (
                <div
                  key={key}
                  className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1"
                >
                  <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    {key} — {label}
                  </div>
                  <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF] tabular-nums">
                    {reading ? `${reading.value}${unit ? ` ${unit}` : ''}` : 'Pending'}
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#526571] dark:text-[#A3B4BE]">Target: {target}</span>
                    {reading && (
                      <span
                        className={`font-bold uppercase ${
                          reading.rating === 'good'
                            ? 'text-[#23856D] dark:text-[#7DD7BB]'
                            : reading.rating === 'needs-improvement'
                              ? 'text-[#9A6208] dark:text-[#F0B865]'
                              : 'text-[#B64A42] dark:text-[#F29D96]'
                        }`}
                      >
                        {reading.rating}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW 11: CONSENT & PRIVACY */}
      {subView === 'consent_privacy' && (
        <section
          data-testid="analytics-view-consent"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Consent Governance, Google Consent Mode v2 &amp; Privacy Safeguards
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Verifies that zero non-essential tracking executes prior to opt-in, ad signals stay permanently denied, and analytics consent never unlocks AI (Gate 0).
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2 text-xs">
              <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Google Consent Mode v2 Signals
              </div>
              <dl className="space-y-1.5 font-mono-code">
                <div className="flex justify-between">
                  <dt>analytics_storage</dt>
                  <dd className="font-bold">{googleConfig.consentModeState.analytics_storage}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>ad_storage</dt>
                  <dd className="font-bold text-[#7A2822] dark:text-[#F29D96]">denied (locked)</dd>
                </div>
                <div className="flex justify-between">
                  <dt>ad_user_data</dt>
                  <dd className="font-bold text-[#7A2822] dark:text-[#F29D96]">denied (locked)</dd>
                </div>
                <div className="flex justify-between">
                  <dt>ad_personalization</dt>
                  <dd className="font-bold text-[#7A2822] dark:text-[#F29D96]">denied (locked)</dd>
                </div>
                <div className="flex justify-between">
                  <dt>ai_gate0_consent</dt>
                  <dd className="font-bold text-[#7A2822] dark:text-[#F29D96]">{consentPrefs.ai_gate0}</dd>
                </div>
              </dl>
            </div>
            <HorizontalBarChart
              title="Consent Action Counters (Aggregated)"
              data={[
                { label: 'Public Analytics Granted', value: summary.consentAuditCounts.publicGranted },
                { label: 'Public Analytics Denied', value: summary.consentAuditCounts.publicDenied },
                { label: 'Public Analytics Withdrawn', value: summary.consentAuditCounts.publicWithdrawn },
                { label: 'Product Telemetry Granted', value: summary.consentAuditCounts.telemetryGranted },
                { label: 'Product Telemetry Withdrawn', value: summary.consentAuditCounts.telemetryWithdrawn },
              ]}
            />
          </div>
        </section>
      )}

      {/* VIEW 12: GA4 / GTM / SEARCH CONSOLE INTEGRATION HEALTH */}
      {subView === 'google_health' && (
        <section
          data-testid="analytics-view-google-health"
          className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              GA4, Google Tag Manager &amp; Google Search Console Integration Health
            </h2>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
              Honest live verification of environment credentials, strict ID format validation, script load state, and SEO sitemap readiness. Never simulates a connected external property.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                name: 'Google Analytics 4 (GA4)',
                envVar: 'VITE_GA4_MEASUREMENT_ID',
                configured: googleConfig.ga4Configured,
                loaded: googleConfig.ga4ScriptLoaded,
                scope: 'Public Website & Docs ONLY (after opt-in)',
              },
              {
                name: 'Google Tag Manager (GTM)',
                envVar: 'VITE_GTM_CONTAINER_ID',
                configured: googleConfig.gtmConfigured,
                loaded: googleConfig.gtmScriptLoaded,
                scope: 'Public Website & Docs ONLY (Consent Mode v2 gated)',
              },
              {
                name: 'Google Search Console (GSC)',
                envVar: 'VITE_GSC_VERIFICATION_TOKEN',
                configured: googleConfig.gscConfigured,
                loaded: googleConfig.gscConfigured,
                scope: 'Meta verification tag + /sitemap.xml + robots.txt',
              },
            ].map((item) => (
              <div
                key={item.envVar}
                className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#172B36] dark:text-[#E2ECEF]">{item.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.configured
                        ? 'bg-[#E6F3F1] text-[#084E4A]'
                        : 'bg-[#FFF4DF] text-[#6B4208]'
                    }`}
                  >
                    {item.configured ? 'Configured' : 'Missing Env'}
                  </span>
                </div>
                <div className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  Env var: {item.envVar}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  Runtime tag loaded: <strong>{item.loaded ? 'Yes' : 'No (Blocked / Unconfigured)'}</strong>
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">{item.scope}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 text-xs space-y-1.5">
            <div className="font-bold text-[#172B36] dark:text-[#E2ECEF]">
              SEO &amp; Indexing Surface Isolation Checklist
            </div>
            <ul className="space-y-1 text-[#526571] dark:text-[#A3B4BE]">
              <li>• Public Sitemap generated at <span className="font-mono-code">/sitemap.xml</span> (Public Marketing &amp; Knowledge Hub routes only).</li>
              <li>• Private Clinical Workspace &amp; Admin Control Centre enforce <span className="font-mono-code">noindex, nofollow</span> dynamically and are excluded from <span className="font-mono-code">/sitemap.xml</span>.</li>
              <li>• GA4/GTM scripts are hard-blocked from loading on Private Clinical Workspace and Admin surfaces even if env vars are present.</li>
              <li>• Missing External Credentials: <span className="font-mono-code font-semibold">{googleConfig.missingEnvVars.join(', ') || 'None'}</span>.</li>
            </ul>
          </div>
        </section>
      )}
    </div>
  );
};
