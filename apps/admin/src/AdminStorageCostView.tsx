import React, { useState } from 'react';
import {
  convertDynamicPlanToLegacyDefinition,
  formatInr,
  formatStorageQuotaLabel,
} from '@casequill/config';
import { ToggleSwitch } from '@casequill/ui';
import {
  AlertTriangle,
  DollarSign,
  HardDrive,
  Lock,
  PauseCircle,
  ShieldCheck,
} from 'lucide-react';
import { usePublishedPricingState } from '../../app/src/lib/pricing-store.ts';
import type { AdminEnv, AdminRole } from './admin-store.ts';

export interface AdminStorageCostViewProps {
  activeEnv: AdminEnv;
  onGuardMutation: (
    allowedRoles: AdminRole[],
    action: string,
    target: string,
    targetEnv: AdminEnv | 'global',
  ) => boolean;
  onAudit: (entry: {
    action: string;
    target: string;
    environment: AdminEnv | 'global';
    reason: string;
    outcome: 'allowed' | 'denied';
  }) => void;
  onNotice: (notice: { kind: 'ok' | 'error'; message: string }) => void;
}

export const AdminStorageCostView: React.FC<AdminStorageCostViewProps> = ({
  activeEnv,
  onGuardMutation,
  onAudit,
  onNotice,
}) => {
  const { catalogue } = usePublishedPricingState();
  const [pauseCloudSync, setPauseCloudSync] = useState(false);
  const [pauseCloudUploads, setPauseCloudUploads] = useState(false);
  const [pauseBanner, setPauseBanner] = useState(
    'Scheduled database maintenance — local phone drafting stays 100% available.',
  );

  const orderedPlans = [...catalogue.plans].sort((a, b) => a.displayOrder - b.displayOrder);
  const freePlan = orderedPlans.find((p) => p.id === 'free');
  const starterPlan = orderedPlans.find((p) => p.id === 'starter');
  const plusPlan = orderedPlans.find((p) => p.id === 'plus');
  const proPlan = orderedPlans.find((p) => p.id === 'pro');

  const handleTogglePauseSync = (nextVal: boolean) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'storage.pause_cloud_sync',
        'global_sync_controls',
        activeEnv,
      )
    ) {
      return;
    }
    setPauseCloudSync(nextVal);
    onAudit({
      action: 'storage.pause_cloud_sync',
      target: 'global_sync_controls',
      environment: activeEnv,
      reason: nextVal ? 'Paused cloud sync globally' : 'Resumed cloud sync globally',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: nextVal
        ? 'Cloud sync paused safely (HTTP 503 guardrail). Local IndexedDB drafts continue working.'
        : 'Cloud sync resumed for eligible Starter/Plus/Pro accounts.',
    });
  };

  const handleTogglePauseUploads = (nextVal: boolean) => {
    if (
      !onGuardMutation(
        ['owner', 'platform_admin', 'operations_admin'],
        'storage.pause_cloud_uploads',
        'global_sync_controls',
        activeEnv,
      )
    ) {
      return;
    }
    setPauseCloudUploads(nextVal);
    onAudit({
      action: 'storage.pause_cloud_uploads',
      target: 'global_sync_controls',
      environment: activeEnv,
      reason: nextVal ? 'Paused new cloud uploads' : 'Resumed cloud uploads',
      outcome: 'allowed',
    });
    onNotice({
      kind: 'ok',
      message: nextVal
        ? 'New cloud uploads paused. Existing cloud reads & exports remain available.'
        : 'Cloud uploads resumed.',
    });
  };

  return (
    <div data-testid="admin-storage-cost-view" className="space-y-6">
      <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#084E4A]/45 border border-[#0F6B66]/30 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs">
          <div className="font-headline font-bold text-sm text-[#084E4A] dark:text-[#D2F2EE]">
            Zero-PHI Storage, Backup &amp; Unit Economics Operations
          </div>
          <p className="text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
            Displays aggregated byte totals, queue reliability, plan entitlements, and cost
            projections only. Private clinical case content, titles, or individual notes are strictly
            inaccessible from Admin Control Centre.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
            Free Tier Server Storage
          </div>
          <div className="font-headline text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0] mt-1 tabular-nums">
            0 MB · {freePlan?.maxActiveCases ?? 15} Cases Max
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1">
            IndexedDB only · ₹0 cloud database cost
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
            Paid Quotas (Starter / Plus / Pro)
          </div>
          <div className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1 tabular-nums">
            {formatStorageQuotaLabel(starterPlan?.cloudStorageQuotaBytes ?? 0)} /{' '}
            {formatStorageQuotaLabel(plusPlan?.cloudStorageQuotaBytes ?? 0)} /{' '}
            {formatStorageQuotaLabel(proPlan?.cloudStorageQuotaBytes ?? 0)}
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1 tabular-nums">
            {starterPlan?.backupRetentionDays ?? 30}d, {plusPlan?.backupRetentionDays ?? 90}d &amp;{' '}
            {proPlan?.backupRetentionDays ?? 180}d SHA-256 restore retention
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
            SQL Schema 0003 &amp; 0004 Status
          </div>
          <div className="font-headline text-lg font-bold text-[#7A4B06] dark:text-[#FDE68A] mt-1">
            PROPOSED / GATED
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1">
            RLS migrations authored; awaiting staging Supabase
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4">
          <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
            Cloud Sync Status ({activeEnv})
          </div>
          <div className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] mt-1">
            {pauseCloudSync
              ? 'PAUSED BY OPS'
              : pauseCloudUploads
                ? 'READ-ONLY PAUSE'
                : 'LOCAL CONTRACT READY'}
          </div>
          <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-1">
            Catalogue v{catalogue.version} synced · Staging sync awaits secrets
          </p>
        </div>
      </div>

      {/* Emergency Cloud Sync Throttle & Pause Controls */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <PauseCircle className="w-5 h-5 text-[#7A4B06] dark:text-[#FDE68A]" aria-hidden="true" />
          <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Emergency Sync &amp; Upload Circuit Breakers (MFA + Audit Reason Required)
          </h3>
        </div>

        <label className="block text-xs space-y-1">
          <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">
            Operator Notice Shown When Sync Is Paused
          </span>
          <input
            type="text"
            value={pauseBanner}
            onChange={(e) => setPauseBanner(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs text-[#172B36] dark:text-[#E2ECEF]"
          />
        </label>

        <div className="space-y-3">
          <ToggleSwitch
            label="Pause Cloud Sync Globally"
            description="Returns HTTP 503 CLOUD_SYNC_PAUSED_BY_ADMIN cleanly; all client apps switch to Sync Paused and keep saving offline in IndexedDB."
            checked={pauseCloudSync}
            onChange={handleTogglePauseSync}
            testId="admin-toggle-pause-cloud-sync"
          />
          <ToggleSwitch
            label="Pause New Cloud Uploads Only (Keep Reads & JSON Exports Live)"
            description="Protects database IOPS or storage spikes while ensuring clinicians can still inspect and export existing cloud drafts."
            checked={pauseCloudUploads}
            onChange={handleTogglePauseUploads}
            testId="admin-toggle-pause-cloud-uploads"
          />
        </div>
      </section>

      {/* Freemium Tier Enforcement Matrix */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Live Published Plan Matrix (Catalogue v{catalogue.version})
          </h3>
        </div>
        <div className="overflow-x-auto cq-scroller-x">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                <th className="py-2 pr-4">Plan Tier</th>
                <th className="py-2 pr-4">INR Price</th>
                <th className="py-2 pr-4">Max Cases</th>
                <th className="py-2 pr-4">Cloud Allowance</th>
                <th className="py-2 pr-4">Max Devices</th>
                <th className="py-2 pr-4">Backup / Trash</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE7E7]/60 dark:divide-[#263B46]/60 tabular-nums">
              {orderedPlans.map((dynPlan) => {
                const plan = convertDynamicPlanToLegacyDefinition(dynPlan);
                return (
                  <tr key={plan.id} className="text-[#172B36] dark:text-[#E2ECEF]">
                    <td className="py-2.5 pr-4 font-semibold">{plan.shortLabel}</td>
                    <td className="py-2.5 pr-4 font-mono-code">
                      {dynPlan.pricing.monthlyPriceInr === 0
                        ? '₹0'
                        : `${formatInr(dynPlan.pricing.monthlyPriceInr)}/mo`}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-code">{plan.maxActiveCases}</td>
                    <td className="py-2.5 pr-4 font-mono-code">
                      {plan.cloudSyncEnabled
                        ? formatStorageQuotaLabel(plan.cloudStorageQuotaBytes)
                        : '0 MB (Local)'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-code">{plan.maxActiveDevices}</td>
                    <td className="py-2.5 pr-4 font-mono-code">
                      {plan.backupRetentionDays}d / {plan.deletedRecoveryDays}d
                    </td>
                    <td className="py-2.5">
                      {plan.isEnabledInMvp ? (
                        <span className="px-2 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] font-semibold">
                          Active in MVP
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] font-semibold">
                          <Lock className="w-3 h-3" aria-hidden="true" /> FUTURE · DISABLED
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Unit Economics Estimation Table (Explicitly Labeled Estimate) */}
      <section className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
          <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Unit Economics Projection (Labeled Estimate — Pre-Launch Baseline)
          </h3>
        </div>
        <div className="rounded-lg bg-[#FFF4DF] dark:bg-[#4D2E04]/55 border border-[#C98A2B]/40 p-3 flex items-start gap-2 text-xs text-[#6B4208] dark:text-[#FFF4DF]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Modeled estimates assuming 85% Free (local-only = $0 server storage) and 15% Plus/Pro
            accounts (~1.5 MB text + milestone snapshots + compressed backups each). Actual billed
            spend begins only after Supabase/Vercel production provisioning.
          </span>
        </div>
        <div className="overflow-x-auto cq-scroller-x">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                <th className="py-2 pr-4">Active Users Scale</th>
                <th className="py-2 pr-4">Paid Cloud Users (Est. 15%)</th>
                <th className="py-2 pr-4">Est. Cloud DB + Backup Size</th>
                <th className="py-2">Est. Monthly Infra Range (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE7E7]/60 dark:divide-[#263B46]/60 font-mono-code text-[#172B36] dark:text-[#E2ECEF]">
              {[
                { users: '100', paid: '15', storage: '~25 MB', cost: '$0 – $25 (Free/Pro starter)' },
                { users: '1,000', paid: '150', storage: '~250 MB', cost: '$25 – $65' },
                { users: '10,000', paid: '1,500', storage: '~2.5 GB', cost: '$95 – $240' },
                { users: '100,000', paid: '15,000', storage: '~25 GB', cost: '$420 – $980 (Read-replicas + PITR)' },
              ].map((row) => (
                <tr key={row.users}>
                  <td className="py-2 pr-4 font-bold">{row.users}</td>
                  <td className="py-2 pr-4">{row.paid}</td>
                  <td className="py-2 pr-4">{row.storage}</td>
                  <td className="py-2">{row.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
