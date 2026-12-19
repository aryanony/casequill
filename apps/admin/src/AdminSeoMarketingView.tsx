import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCode2,
  Globe,
  Link2,
  Lock,
  Megaphone,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SelectDropdown } from '@casequill/ui';
import {
  CASEQUILL_KEYWORD_CLUSTERS,
  OPTIMIZATION_DISCIPLINE_GLOSSARY,
  PUBLIC_AEO_FAQS,
  auditTechnicalSeoHealth,
  type SearchIntent,
} from '@casequill/config';
import {
  computeAggregatedAnalyticsSummary,
  getGoogleIntegrationsConfigStatus,
  readLocalTelemetryStore,
} from '../../app/src/lib/analytics-engine.ts';
import type { AdminRole } from './admin-store.ts';
import { CompatibilityGaugeSvg, FunnelStageChart } from './components/AnalyticsCharts.tsx';

export type SeoMarketingSubTabId =
  | 'seo_overview'
  | 'keywords_topical'
  | 'technical_schema'
  | 'geo_aeo_ai'
  | 'campaigns_cac'
  | 'offpage_backlinks';

const SUB_TABS: Array<{
  id: SeoMarketingSubTabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'seo_overview', label: '1. Overview & Glossary', Icon: Globe },
  { id: 'keywords_topical', label: '2. Keywords & Intent', Icon: Search },
  { id: 'technical_schema', label: '3. Technical & Schema (35)', Icon: FileCode2 },
  { id: 'geo_aeo_ai', label: '4. GEO / AEO / AI Crawlers', Icon: Sparkles },
  { id: 'campaigns_cac', label: '5. Campaigns & CAC Planner', Icon: Megaphone },
  { id: 'offpage_backlinks', label: '6. Off-Page & Digital PR', Icon: Link2 },
];

const ALLOWED_GROWTH_ROLES: AdminRole[] = [
  'owner',
  'platform_admin',
  'operations_admin',
  'security_admin',
  'support_readonly',
];

interface CampaignBlueprint {
  id: string;
  channel: string;
  objective: string;
  audience: string;
  landingRoute: string;
  spendStatus: 'DRAFT / PAUSED — ZERO SPEND';
  primaryMetric: string;
  guardrail: string;
}

const CAMPAIGN_BLUEPRINTS: ReadonlyArray<CampaignBlueprint> = [
  {
    id: 'camp_google_search',
    channel: 'Google Search Ads (High-Intent India MBBS)',
    objective: 'Capture bottom-of-funnel learners searching Medicine Long Case templates & offline ward notes.',
    audience: 'Indian MBBS 3rd/Final Year & CRRI Interns (en-IN)',
    landingRoute: '/templates/medicine-long-case',
    spendStatus: 'DRAFT / PAUSED — ZERO SPEND',
    primaryMetric: 'Synthetic Demo Launch → First Local Case Created',
    guardrail: 'No diagnostic/treatment claims; requires explicit owner approval + legal/clinical sign-off before activation.',
  },
  {
    id: 'camp_youtube_edu',
    channel: 'YouTube Medical Education (Organic + Optional Boost)',
    objective: '2–5 minute walkthroughs on 9 clinical fact states, 7-minute viva pacing, and source-only ISBAR.',
    audience: 'MBBS Clinical Posting & Viva Prep Learners',
    landingRoute: '/how-it-works',
    spendStatus: 'DRAFT / PAUSED — ZERO SPEND',
    primaryMetric: 'Engaged Guide Views + PWA Install Clicks',
    guardrail: '100% synthetic cases only (CQ-SYN1-M / CQ-SYN2-S); never show real hospital records.',
  },
  {
    id: 'camp_college_partners',
    channel: 'Medical College Societies & Academic Workshops',
    objective: 'Zero-spam campus demos with MBBS clinical clubs, student councils, and ward-posting orientation packs.',
    audience: 'Indian Medical Colleges & Student Associations',
    landingRoute: '/for-students',
    spendStatus: 'DRAFT / PAUSED — ZERO SPEND',
    primaryMetric: 'Institutional Workshop Requests & Cohort Retention',
    guardrail: 'Explicitly disclose Draft v1 status until Indian clinician template sign-off is complete.',
  },
  {
    id: 'camp_social_communities',
    channel: 'LinkedIn, Instagram & Telegram MBBS Study Channels (SMO)',
    objective: 'Share visual 1-page cheat sheets (Negative vs Not Examined, 5-step iOS PWA install, De-ID checklist).',
    audience: 'Medical Students, Interns & Clinical Educators',
    landingRoute: '/docs/fact-states',
    spendStatus: 'DRAFT / PAUSED — ZERO SPEND',
    primaryMetric: 'UTM-tagged Landing Visits (Consent-Respecting)',
    guardrail: 'No engagement bait, fake testimonials, or unverified medical advice.',
  },
];

const AI_CRAWLER_POLICIES: ReadonlyArray<{
  agent: string;
  role: string;
  publicSite: string;
  privateApp: string;
}> = [
  {
    agent: 'Googlebot / Bingbot',
    role: 'Traditional Search Indexing & SXO',
    publicSite: 'Allowed (index, follow · 35 public routes)',
    privateApp: 'Disallowed (/app, /admin, /api, /auth, /system)',
  },
  {
    agent: 'OAI-SearchBot',
    role: 'ChatGPT Search Citation & AEO/GEO',
    publicSite: 'Allowed on casequill.in + /llms.txt',
    privateApp: 'Strictly Disallowed (noindex, nofollow)',
  },
  {
    agent: 'PerplexityBot',
    role: 'Perplexity Answer Engine Discovery',
    publicSite: 'Allowed on casequill.in + /llms.txt',
    privateApp: 'Strictly Disallowed (noindex, nofollow)',
  },
  {
    agent: 'Claude-SearchBot',
    role: 'Claude Search Public Citation',
    publicSite: 'Allowed on casequill.in + /llms.txt',
    privateApp: 'Strictly Disallowed (noindex, nofollow)',
  },
];

const OFFPAGE_PR_INITIATIVES: ReadonlyArray<{
  initiative: string;
  authorityType: string;
  targetAsset: string;
  ethicsRule: string;
}> = [
  {
    initiative: 'Indian Medical Education Open Checklists (CBME Long/Short Case)',
    authorityType: 'Editorial Resource Links',
    targetAsset: '/templates/medicine-long-case',
    ethicsRule: 'Zero paid links or PBNs; earn citations through clear, non-diagnostic structure.',
  },
  {
    initiative: 'Clinical Documentation Honesty Whitepaper (9 Fact States)',
    authorityType: 'Medical Faculty & Academic Blogs',
    targetAsset: '/docs/fact-states',
    ethicsRule: 'Cite verifiable pedagogy principles; no fabricated peer-review badges.',
  },
  {
    initiative: 'Offline Hospital Ward PWA Engineering Case Study',
    authorityType: 'HealthTech & Web Engineering Publications',
    targetAsset: '/docs/offline-and-sync',
    ethicsRule: 'Accurate IndexedDB + conflict-copy engineering write-up; no fake uptime metrics.',
  },
  {
    initiative: 'De-Identification Checklist for MBBS Case Presentations',
    authorityType: 'Student Societies & College Noticeboards',
    targetAsset: '/clinical-safety',
    ethicsRule: 'Strictly educational; mark legal policies Draft v1.0 until Indian counsel review.',
  },
];

export interface AdminSeoMarketingViewProps {
  previewRole: AdminRole;
}

export const AdminSeoMarketingView: React.FC<AdminSeoMarketingViewProps> = ({ previewRole }) => {
  const [activeTab, setActiveTab] = useState<SeoMarketingSubTabId>('seo_overview');
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'India-First' | 'India + International'>('ALL');
  const [intentFilter, setIntentFilter] = useState<'ALL' | SearchIntent>('ALL');
  const [routeSearch, setRouteSearch] = useState('');

  // Transparent planning simulator inputs (clearly labeled simulator, never live spend)
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState(25000);
  const [estimatedCpcInr, setEstimatedCpcInr] = useState(14);
  const [landingToDemoPct, setLandingToDemoPct] = useState(18);
  const [demoToActiveCasePct, setDemoToActiveCasePct] = useState(35);

  const seoAudit = useMemo(() => auditTechnicalSeoHealth(), []);
  const googleStatus = useMemo(() => getGoogleIntegrationsConfigStatus(), []);
  const telemetrySummary = useMemo(
    () => computeAggregatedAnalyticsSummary(readLocalTelemetryStore()),
    [],
  );

  const filteredKeywords = useMemo(() => {
    return CASEQUILL_KEYWORD_CLUSTERS.filter((kw) => {
      const regionOk = regionFilter === 'ALL' || kw.regionFocus === regionFilter;
      const intentOk = intentFilter === 'ALL' || kw.intent === intentFilter;
      return regionOk && intentOk;
    });
  }, [regionFilter, intentFilter]);

  const filteredRoutes = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    if (!q) return seoAudit.routeSpecs;
    return seoAudit.routeSpecs.filter(
      (r) =>
        r.path.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.primaryKeyword.toLowerCase().includes(q) ||
        r.schemaTypes.some((s) => s.toLowerCase().includes(q)),
    );
  }, [seoAudit.routeSpecs, routeSearch]);

  const simClicks = Math.max(0, Math.floor(monthlyBudgetInr / Math.max(1, estimatedCpcInr)));
  const simDemoStarts = Math.floor((simClicks * landingToDemoPct) / 100);
  const simActivatedLearners = Math.floor((simDemoStarts * demoToActiveCasePct) / 100);
  const simCpaDemo = simDemoStarts > 0 ? Math.round(monthlyBudgetInr / simDemoStarts) : 0;
  const simCacLearner = simActivatedLearners > 0 ? Math.round(monthlyBudgetInr / simActivatedLearners) : 0;

  if (!ALLOWED_GROWTH_ROLES.includes(previewRole)) {
    return (
      <section
        data-testid="admin-seo-rbac-denied"
        className="rounded-2xl bg-[#FCEDEA] dark:bg-[#5C1C18]/70 border border-[#B64A42]/45 p-6 space-y-2 text-[#8C261F] dark:text-[#FECACA]"
      >
        <div className="flex items-center gap-2 font-headline font-bold text-base">
          <Lock className="w-5 h-5" aria-hidden="true" />
          SEO, GEO &amp; Marketing Hub Restricted (RBAC Enforced)
        </div>
        <p className="text-sm leading-relaxed">
          Your current preview role (<strong>{previewRole}</strong>) is scoped to clinical template governance only. Switch to{' '}
          <span className="font-mono-code font-semibold">platform_admin</span>,{' '}
          <span className="font-mono-code font-semibold">operations_admin</span>, or{' '}
          <span className="font-mono-code font-semibold">owner</span> to review public SEO, GEO/AEO, and acquisition readiness.
        </p>
      </section>
    );
  }

  const errorCount = seoAudit.issues.filter((i) => i.severity === 'error').length;
  const warningCount = seoAudit.issues.filter((i) => i.severity === 'warning').length;

  return (
    <div data-testid="admin-seo-marketing-hub" className="space-y-5">
      {/* Header + Honest Provenance Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              Stage 13 · SEO, GEO, AEO, AIO, AMO, SMO, AIX, AX &amp; Growth Hub
            </div>
            <h2 className="font-headline text-lg sm:text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Public Discoverability, Structured Data &amp; Performance Marketing Readiness
            </h2>
            <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] max-w-3xl leading-relaxed">
              Live code-level Technical SEO, Schema.org JSON-LD, GEO/AEO crawler rules, and honest pre-launch growth planning.
              Private clinical cases (<span className="font-mono-code">/app/*</span>) and Admin (<span className="font-mono-code">/admin</span>) stay strictly <span className="font-mono-code">noindex, nofollow</span> with zero PII sent to ad platforms.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-bold">
              Gate 0 Zero-AI Clinical Core
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-xs font-bold">
              Paid Spend: DRAFT / PAUSED
            </span>
          </div>
        </div>

        {/* Sub-Tab Selector */}
        <nav
          aria-label="SEO and marketing sections"
          className="flex flex-wrap gap-1.5 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]"
        >
          {SUB_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`admin-seo-tab-${id}`}
                onClick={() => setActiveTab(id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] border-[#0F6B66] dark:border-[#72C8C0]'
                    : 'bg-[#F7F9F8] dark:bg-[#0B171D] text-[#364954] dark:text-[#CBD7DD] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* TAB 1: Overview & Discipline Glossary */}
      {activeTab === 'seo_overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(260px,1fr)_minmax(0,1.618fr)] gap-5 items-stretch">
            <div className="min-w-0 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col items-center justify-center text-center gap-3">
              <CompatibilityGaugeSvg
                score={seoAudit.score}
                label="Technical SEO Health"
                subtitle={`${seoAudit.totalPublicRoutes} public routes · ${seoAudit.totalPrivateNoindexRoutes} noindex protected`}
              />
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                {seoAudit.passedChecks}/{seoAudit.totalChecks} deterministic code checks passed ({errorCount} errors · {warningCount} warnings)
              </p>
            </div>

            <div className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Public Indexable Routes</div>
                <div className="font-headline text-2xl font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  {seoAudit.totalPublicRoutes}
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  All mapped to canonicals, hreflang (en-IN / en / x-default), XML sitemap &amp; JSON-LD @graph.
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Private / Admin Noindex Shield</div>
                <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {seoAudit.totalPrivateNoindexRoutes}/{seoAudit.totalPrivateNoindexRoutes} Protected
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Strictly <span className="font-mono-code">noindex, nofollow</span>, excluded from sitemap, zero JSON-LD leakage.
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Google Search Console &amp; GA4</div>
                <div className="font-headline text-base font-bold text-[#6B4208] dark:text-[#F6C16E]">
                  {googleStatus.gscVerificationToken ? 'GSC Token Configured' : 'External APIs Not Connected'}
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  Live search rankings, impressions &amp; backlinks show 0 until GSC &amp; GA4 IDs are configured in production.
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
                <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Credibility &amp; Honesty Guard</div>
                <div className="font-headline text-base font-bold text-[#166534] dark:text-[#86EFAC] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Zero Fabricated Signals
                </div>
                <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  0 fake ratings (<span className="font-mono-code">aggregateRating</span>), 0 invented reviewers, Draft v1 disclosures enforced.
                </p>
              </div>
            </div>
          </div>

          {/* Complete Acronym & Discipline Coordination Glossary */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <div>
              <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Coordinated Optimization Discipline Glossary (Zero Overlap)
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Clear scope boundaries across all 12 search, answer-engine, AI-discovery, PWA, and social disciplines.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-bold">Discipline</th>
                    <th className="py-2 pr-3 font-bold">Status</th>
                    <th className="py-2 pr-3 font-bold">CaseQuill Scope</th>
                    <th className="py-2 font-bold">Boundary / Non-Overlap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                  {OPTIMIZATION_DISCIPLINE_GLOSSARY.map((item) => (
                    <tr key={item.acronym} className="align-top">
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">{item.acronym}</div>
                        <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] whitespace-normal max-w-[180px]">
                          {item.fullName}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                            item.activeStatus === 'Active Now'
                              ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                              : item.activeStatus === 'Pre-Launch Ready'
                                ? 'bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF]'
                                : 'bg-[#EEF2F4] dark:bg-[#1A2D36] text-[#526571] dark:text-[#A3B4BE]'
                          }`}
                        >
                          {item.activeStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[#172B36] dark:text-[#E2ECEF] leading-relaxed min-w-[220px]">
                        {item.applicableScopeForCaseQuill}
                      </td>
                      <td className="py-2.5 text-[#526571] dark:text-[#A3B4BE] leading-relaxed min-w-[200px]">
                        {item.boundariesAndNonOverlap}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Keyword Clusters & Search Intent */}
      {activeTab === 'keywords_topical' && (
        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                India-First &amp; International Keyword Clusters ({filteredKeywords.length} shown)
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Research Plan mapped to active CaseQuill routes. Live Google Search Console clicks &amp; rankings remain <strong>Pending GSC Connection</strong> (zero fabricated volumes).
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <SelectDropdown<'ALL' | 'India-First' | 'India + International'>
                testId="seo-region-filter"
                ariaLabel="Filter keywords by region"
                size="sm"
                minWidthClass="min-w-[165px]"
                value={regionFilter}
                onChange={setRegionFilter}
                options={[
                  { value: 'ALL', label: 'All Regions' },
                  { value: 'India-First', label: 'India-First' },
                  { value: 'India + International', label: 'India + International' },
                ]}
              />
              <SelectDropdown<'ALL' | SearchIntent>
                testId="seo-intent-filter"
                ariaLabel="Filter keywords by intent"
                size="sm"
                minWidthClass="min-w-[180px]"
                value={intentFilter}
                onChange={setIntentFilter}
                options={[
                  { value: 'ALL', label: 'All Intents' },
                  { value: 'informational', label: 'Informational (TOFU)' },
                  { value: 'commercial', label: 'Commercial (MOFU)' },
                  { value: 'transactional', label: 'Transactional (BOFU)' },
                  { value: 'navigational', label: 'Navigational (Brand)' },
                ]}
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredKeywords.map((kw) => (
              <div
                key={kw.id}
                className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0F6B66] text-white text-[11px] font-bold">
                      {kw.priority}
                    </span>
                    <span className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                      {kw.clusterName}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#0F6B66] dark:text-[#72C8C0]">
                      {kw.targetRoute}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    {kw.regionFocus} · {kw.intent.toUpperCase()} ({kw.funnelStage}) · Est. Difficulty: {kw.estimatedDifficulty}
                  </div>
                </div>
                <div className="text-xs text-[#172B36] dark:text-[#E2ECEF]">
                  <strong>Primary Query:</strong> <span className="font-mono-code">{kw.primaryKeyword}</span> · <strong>Audience:</strong> {kw.audience}
                </div>
                <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                  <strong>AEO Question Target:</strong> {kw.aeoQuestion}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE]">
                  <strong>Long-tail queries:</strong> {kw.secondaryKeywords.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Technical SEO & Schema.org Validation (All 35 Public Routes) */}
      {activeTab === 'technical_schema' && (
        <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Route-by-Route Technical SEO &amp; Schema.org Audit ({filteredRoutes.length}/{seoAudit.totalPublicRoutes})
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Generated directly from <span className="font-mono-code">PRODUCT_ROUTE_REGISTRY</span> &amp; <span className="font-mono-code">buildRouteJsonLdGraph()</span>.
              </p>
            </div>
            <input
              type="search"
              aria-label="Filter public routes"
              value={routeSearch}
              onChange={(e) => setRouteSearch(e.target.value)}
              placeholder="Filter route, keyword, or Schema type..."
              className="min-h-[38px] sm:w-72 px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs shrink-0"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                  <th className="py-2 pr-3 font-bold">Route</th>
                  <th className="py-2 pr-3 font-bold">Title / Meta Lengths</th>
                  <th className="py-2 pr-3 font-bold">JSON-LD @graph</th>
                  <th className="py-2 pr-3 font-bold">Hreflang / Robots</th>
                  <th className="py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                {filteredRoutes.map((spec) => {
                  const routeIssues = seoAudit.issues.filter((i) => i.routePath === spec.path);
                  return (
                    <tr key={spec.id} className="align-top">
                      <td className="py-2.5 pr-3 font-mono-code font-semibold text-[#0F6B66] dark:text-[#72C8C0] whitespace-nowrap">
                        {spec.path}
                      </td>
                      <td className="py-2.5 pr-3 min-w-[220px]">
                        <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">{spec.title}</div>
                        <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                          Title: {spec.title.length} chars · Desc: {spec.description.length} chars
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] font-mono-code text-[#364954] dark:text-[#CBD7DD] min-w-[180px]">
                        {spec.schemaTypes.join(', ')}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-[#526571] dark:text-[#A3B4BE] whitespace-nowrap">
                        <div>{spec.robots}</div>
                        <div>{spec.hreflangs.map((h) => h.lang).join(' · ')}</div>
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        {routeIssues.length === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-[11px] font-bold">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            {routeIssues.length} Note(s)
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
      )}

      {/* TAB 4: GEO, AEO, AIO, AIX & AX Readiness */}
      {activeTab === 'geo_aeo_ai' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                Machine-Readable Context (AX / AIO)
              </div>
              <div className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                /llms.txt &amp; /llms-full.txt Published
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                Provides concise &amp; full citation-ready entity facts, Gate 0 Zero-AI disclosure, 9 clinical fact states, and strict private-app exclusions.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                AEO Direct Answer Blocks
              </div>
              <div className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {PUBLIC_AEO_FAQS.length} Verified FAQPage Q&amp;As
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                40–60 word direct answers on public pages with honest Draft v1 editorial labels and zero diagnostic claims.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#6B4208] dark:text-[#F6C16E]">
                AI Search Citation Tracking
              </div>
              <div className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                0 Live Citations Recorded (Pre-Launch)
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                Honest baseline: manual monthly citation checks across Google AI Overviews, ChatGPT Search &amp; Perplexity begin after public domain launch.
              </p>
            </div>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Search &amp; AI Crawler Governance Matrix (robots.txt)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]">
                    <th className="py-2 pr-3 font-bold">Crawler / Agent</th>
                    <th className="py-2 pr-3 font-bold">Purpose</th>
                    <th className="py-2 pr-3 font-bold">Public Site (casequill.in)</th>
                    <th className="py-2 font-bold">Private App &amp; Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE7E7]/70 dark:divide-[#263B46]/70">
                  {AI_CRAWLER_POLICIES.map((row) => (
                    <tr key={row.agent}>
                      <td className="py-2.5 pr-3 font-mono-code font-bold text-[#172B36] dark:text-[#E2ECEF]">{row.agent}</td>
                      <td className="py-2.5 pr-3 text-[#526571] dark:text-[#A3B4BE]">{row.role}</td>
                      <td className="py-2.5 pr-3 text-[#084E4A] dark:text-[#72C8C0] font-semibold">{row.publicSite}</td>
                      <td className="py-2.5 text-[#8C261F] dark:text-[#F29D96] font-semibold">{row.privateApp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: Performance Marketing Blueprints & Interactive CAC/CPA Planner */}
      {activeTab === 'campaigns_cac' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-[#FFF4DF] dark:bg-[#5C3804]/60 border border-[#C98A2B]/40 p-4 text-xs text-[#6B4208] dark:text-[#FFF4DF] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0 max-w-prose">
              <strong>Zero Live Ad Spend Active:</strong> All paid channels below are strictly in <strong>DRAFT / PAUSED</strong> planning status. No ad spend or conversion pixels run without explicit owner approval, consent opt-in, and clinical/legal launch clearance.
            </div>
          </div>

          {/* Interactive CAC / CPA / Budget Planning Simulator */}
          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
            <div>
              <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Performance Marketing Unit Economics Simulator (Planning Model Only)
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] mt-0.5">
                Adjust hypothetical assumptions to model Search Ads / YouTube CPA &amp; CAC before approving any real campaign budget.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1">
                <span className="text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE]">Planned Monthly Budget (INR)</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={monthlyBudgetInr}
                  onChange={(e) => setMonthlyBudgetInr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-mono-code font-bold"
                />
              </label>

              <label className="block rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1">
                <span className="text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE]">Assumed Avg CPC (INR)</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={estimatedCpcInr}
                  onChange={(e) => setEstimatedCpcInr(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-mono-code font-bold"
                />
              </label>

              <label className="block rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1">
                <span className="text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE]">Landing → Demo Rate (%)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={landingToDemoPct}
                  onChange={(e) => setLandingToDemoPct(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-mono-code font-bold"
                />
              </label>

              <label className="block rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 space-y-1">
                <span className="text-[11px] font-bold text-[#526571] dark:text-[#A3B4BE]">Demo → First Case Rate (%)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={demoToActiveCasePct}
                  onChange={(e) => setDemoToActiveCasePct(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm font-mono-code font-bold"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl bg-[#E6F3F1]/60 dark:bg-[#084E4A]/40 p-3">
                <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">Modeled Clicks</div>
                <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {simClicks.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-xl bg-[#E6F3F1]/60 dark:bg-[#084E4A]/40 p-3">
                <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">Modeled Demo Launches</div>
                <div className="font-headline text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {simDemoStarts.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-xl bg-[#E6F3F1]/60 dark:bg-[#084E4A]/40 p-3">
                <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">Modeled Cost / Demo (CPA)</div>
                <div className="font-headline text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  ₹{simCpaDemo.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-xl bg-[#E6F3F1]/60 dark:bg-[#084E4A]/40 p-3">
                <div className="text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE]">Modeled Activated Learner CAC</div>
                <div className="font-headline text-xl font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                  ₹{simCacLearner.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </section>

          {/* Local Consented SXO Funnel + Channel Blueprints (Golden Ratio 1 : 1.618) */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,1fr)_minmax(0,1.618fr)] gap-5 items-start">
            <div className="min-w-0 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Local Consented SXO Funnel (This Browser)
              </h3>
              <FunnelStageChart steps={telemetrySummary.funnel} />
            </div>

            <div className="min-w-0 rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Channel Acquisition Blueprints (HealthTech Safe)
              </h3>
              <div className="space-y-2.5">
                {CAMPAIGN_BLUEPRINTS.map((camp) => (
                  <div
                    key={camp.id}
                    className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-headline font-bold text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]">
                        {camp.channel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FFF4DF] dark:bg-[#5C3804] text-[#6B4208] dark:text-[#FFF4DF] text-[10px] font-bold">
                        {camp.spendStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{camp.objective}</p>
                    <p className="text-[11px] text-[#364954] dark:text-[#CBD7DD]">
                      <strong>Landing:</strong> <span className="font-mono-code">{camp.landingRoute}</span> · <strong>North Star:</strong> {camp.primaryMetric}
                    </p>
                    <p className="text-[11px] text-[#0F6B66] dark:text-[#72C8C0]">
                      <strong>Guardrail:</strong> {camp.guardrail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: White-Hat Off-Page SEO, Backlinks & Digital PR */}
      {activeTab === 'offpage_backlinks' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
              <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Verified Referring Domains</div>
              <div className="font-headline text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">0 (Pre-Launch)</div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Populated only once Google Search Console Links report is verified post-launch.
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
              <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Link-Building Policy</div>
              <div className="font-headline text-lg font-bold text-[#0F6B66] dark:text-[#72C8C0]">100% White-Hat Only</div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Zero link farms, paid guest-post spam, or fake doctor endorsements.
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1">
              <div className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">Documentation Playbooks</div>
              <div className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#0F6B66]" aria-hidden="true" />
                5 Master Guides Ready
              </div>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Stored under <span className="font-mono-code">docs/seo-marketing/</span> with 12-month milestone roadmap.
              </p>
            </div>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Link-Worthy Asset &amp; Medical Authority Initiatives
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {OFFPAGE_PR_INITIATIVES.map((item) => (
                <div
                  key={item.initiative}
                  className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                      {item.initiative}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#0F6B66] shrink-0" aria-hidden="true" />
                  </div>
                  <div className="text-xs text-[#0F6B66] dark:text-[#72C8C0] font-semibold">
                    {item.authorityType} · Target: <span className="font-mono-code">{item.targetAsset}</span>
                  </div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">{item.ethicsRule}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
