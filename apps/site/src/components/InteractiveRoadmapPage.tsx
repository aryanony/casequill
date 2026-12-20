import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Database,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { RoadmapGatesDiagram } from './VisualDiagrams.tsx';

type Horizon = 'all' | 'now' | 'next' | 'later';

interface RoadmapTrackItem {
  id: string;
  track: string;
  horizon: Exclude<Horizon, 'all'>;
  statusLabel: string;
  codeProgressPct: number;
  gateTag: string;
  title: string;
  summary: string;
  deliverables: string[];
  unlockRequirement: string;
  Icon: React.FC<{ className?: string }>;
}

const ROADMAP_ITEMS: RoadmapTrackItem[] = [
  {
    id: 'clinical-core',
    track: 'Clinical Workspace',
    horizon: 'now',
    statusLabel: 'Built & Verified Locally',
    codeProgressPct: 95,
    gateTag: 'Draft v1 · Review Pending',
    title: '9 Specialties, 13 Templates & Deterministic Outputs',
    summary:
      'Structured capture across General Medicine, Surgery, OBG, Paediatrics, Orthopaedics, Psychiatry, ENT, Ophthalmology, and Dermatology with 151 structured fields and zero AI invention.',
    deliverables: [
      '9 explicit clinical fact labels distinguishing Negative vs Not Examined',
      '13 structured templates across 64 sections & 151 validated fields',
      'Deterministic Case Sheet, ISBAR handover, 30s Viva Cue Card & A4 print',
      '11 additional planned specialties mapped cleanly in the catalogue',
    ],
    unlockRequirement: 'Independent Indian clinical faculty review lifts the Draft v1 banner.',
    Icon: Stethoscope,
  },
  {
    id: 'offline-sync',
    track: 'Offline & Sync Engine',
    horizon: 'now',
    statusLabel: 'Built & Contract Verified',
    codeProgressPct: 90,
    gateTag: 'Awaiting Live Supabase Env',
    title: 'Offline-First IndexedDB & Conflict-Copy Multi-Device Sync',
    summary:
      'Free tier stays 100% local on device. Paid tiers sync via idempotent /api/v1 operations preserving duplicate conflict copies whenever two devices edit offline.',
    deliverables: [
      'Exact 6 save-state labels backed by genuine server acknowledgement',
      'Template ID preservation across all 9 specialties during create & sync',
      '4-choice conflict resolution (keep local, keep cloud, merge, keep both)',
      '50-user local concurrency benchmark passing with 0 cross-user leaks',
    ],
    unlockRequirement: 'Connect SUPABASE_URL & SUPABASE_ANON_KEY in Vercel and apply migrations 0001–0006.',
    Icon: Database,
  },
  {
    id: 'security-auth',
    track: 'Auth, Security & RLS',
    horizon: 'next',
    statusLabel: 'Code Hardened · Env Pending',
    codeProgressPct: 85,
    gateTag: 'Gate D-02 & Live RLS',
    title: 'Supabase Auth Lifecycle, Strict RBAC & Forced Row Isolation',
    summary:
      'Full PKCE browser auth helpers (OAuth, magic link, password, reset, resend verification, global sign-out), fail-closed API routes, and 6 additive SQL migrations with FORCE RLS.',
    deliverables: [
      'Non-enumerating auth messages and zero service-role keys in browser code',
      'Blocked self-service paid plan escalation and raw-body HMAC webhooks',
      'Production sandbox checkout hard lock and strict CORS origin allowlist',
      'Zero vulnerabilities across 249 audited packages (bun audit)',
    ],
    unlockRequirement: 'Provision live Supabase project, Google OAuth, SMTP, and legal sign-off for D-02.',
    Icon: ShieldCheck,
  },
  {
    id: 'vercel-deploy',
    track: 'Platform & PWA',
    horizon: 'now',
    statusLabel: 'Deploy Config Ready',
    codeProgressPct: 95,
    gateTag: 'Git → Vercel Ready',
    title: 'Combined Vercel Frontend + Backend Deployment & Installable PWA',
    summary:
      'Single Git repository builds the responsive React/Vite frontend and serves /api/* via a fail-closed serverless entrypoint with strict security headers and bun lockfile parity.',
    deliverables: [
      'Root vercel.json & /api/index.mjs serving /healthz, /readyz & /api/v1/*',
      '320px–1920px responsive shell tested with zero horizontal overflow',
      'Static-only service worker excluding /api/*, /auth/*, and private headers',
      'Desktop & mobile install guide with iOS Safari 5-step flow',
    ],
    unlockRequirement: 'Connect Git repo in Vercel, paste environment variables, and run post-deploy smoke test.',
    Icon: Smartphone,
  },
  {
    id: 'monetisation-growth',
    track: 'Pricing & Growth',
    horizon: 'next',
    statusLabel: 'Contracts Verified · Keys Pending',
    codeProgressPct: 85,
    gateTag: 'Merchant Credentials',
    title: 'Transparent INR Pricing, Coupons, Referrals & Partner Programmes',
    summary:
      'Free local-first tier stays permanently free. Starter, Plus, and Pro unlock cloud sync, encrypted backups, and higher quotas with dynamic Admin pricing & coupon controls.',
    deliverables: [
      'Public /pricing, /referral-programme, /affiliate & /campus-ambassador pages',
      'Server-authoritative entitlement & device quota enforcement',
      'Referral hold window, integer-paise commission ledger & fraud rules',
      'Raw-body HMAC Razorpay webhook handler (sandbox locked off in production)',
    ],
    unlockRequirement: 'Add live RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET & RAZORPAY_WEBHOOK_SECRET in Vercel.',
    Icon: Layers,
  },
  {
    id: 'ai-gateway',
    track: 'AI Governance & BYOK',
    horizon: 'later',
    statusLabel: 'Gate 0 Hard Locked',
    codeProgressPct: 80,
    gateTag: 'Gate 0 — Clinical AI OFF',
    title: 'Modular Multi-Provider AI Gateway & Encrypted Personal Key Vault',
    summary:
      'Backend-only fetch adapters (Google Gemini, OpenAI, Anthropic, custom HTTPS endpoints) plus AES-256-GCM BYOK vault and Admin AI Centre — while real patient notes stay permanently locked OFF.',
    deliverables: [
      'Zero third-party AI SDKs bundled in frontend builds',
      'Strict outbound HTTPS validator blocking loopback, private & metadata hosts',
      '6-step Settings → AI Settings → Connect Your AI flow with zero browser key storage',
      'Additive migration 0006 proposed with FORCE RLS on all 5 AI tables',
    ],
    unlockRequirement: 'Legal approval, zero-training provider terms, and synthetic evaluation sign-off required before any clinical AI activation.',
    Icon: Cpu,
  },
  {
    id: 'seo-docs',
    track: 'Site, Sitemap & Docs',
    horizon: 'now',
    statusLabel: 'Synchronized & Interactive',
    codeProgressPct: 95,
    gateTag: '40 Public URLs',
    title: 'Unified Route Registry, Visual Knowledge Hub & Honest Trust Suite',
    summary:
      'Single-source registry syncing 40 public indexable pages to sitemap.xml, strict noindex separation for private/admin/API routes, and 3-layer visual documentation guides.',
    deliverables: [
      'Interactive searchable Roadmap & Master Sitemap pages',
      '7 custom accessible SVG architecture & workflow diagrams',
      'Complete /docs Visual Knowledge Hub + internal engineering & launch runbooks',
      'Draft Trust/Legal policy pages clearly labeled pending qualified review',
    ],
    unlockRequirement: 'Qualified Indian legal counsel review before removing Draft v1.0 policy headers.',
    Icon: Globe,
  },
];

const HORIZON_META: Record<
  Exclude<Horizon, 'all'>,
  { label: string; badgeClass: string; icon: React.FC<{ className?: string }> }
> = {
  now: {
    label: 'NOW · Built & Verified',
    badgeClass: 'bg-[#E6F3F1] dark:bg-[#0D3B39] text-[#084E4A] dark:text-[#A8EAE4] border-[#0F6B66]/25',
    icon: CheckCircle2,
  },
  next: {
    label: 'NEXT · Staging & Legal Gates',
    badgeClass: 'bg-[#FFF4DF] dark:bg-[#4A320A] text-[#6B4208] dark:text-[#FFE7B3] border-[#C98A2B]/30',
    icon: Clock,
  },
  later: {
    label: 'LATER · Gate 0 Locked',
    badgeClass: 'bg-[#EEF3F4] dark:bg-[#1A2D37] text-[#354B57] dark:text-[#C5D5DE] border-[#526571]/25',
    icon: Lock,
  },
};

export interface InteractiveRoadmapPageProps {
  onOpenKnowledgeHub: (docPath?: string) => void;
  onOpenSitemap: () => void;
  onLaunchClinicalApp: () => void;
}

export const InteractiveRoadmapPage: React.FC<InteractiveRoadmapPageProps> = ({
  onOpenKnowledgeHub,
  onOpenSitemap,
  onLaunchClinicalApp,
}) => {
  const [horizon, setHorizon] = useState<Horizon>('all');
  const [expandedId, setExpandedId] = useState<string>('clinical-core');

  const filtered = useMemo(
    () => (horizon === 'all' ? ROADMAP_ITEMS : ROADMAP_ITEMS.filter((item) => item.horizon === horizon)),
    [horizon],
  );

  const avgReadiness = Math.round(
    ROADMAP_ITEMS.reduce((acc, i) => acc + i.codeProgressPct, 0) / ROADMAP_ITEMS.length,
  );

  return (
    <div className="space-y-8" data-testid="interactive-roadmap-page">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#F2F9F8] via-white to-[#FCF9F2] dark:from-[#0C2629] dark:via-[#112028] dark:to-[#182730] border border-[#CFE0DE] dark:border-[#263B46] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Dependency-Gated Product Roadmap
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-bold text-[#172B36] dark:text-[#E2ECEF] tracking-tight">
              Honest Roadmap: NOW / NEXT / LATER
            </h1>
            <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              CaseQuill advances strictly by verified engineering, clinical review, and legal safety gates — never arbitrary launch dates or unverified promises.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
            {[
              ['Code Readiness', `${avgReadiness}%`],
              ['Specialties', '9 / 20'],
              ['Public Routes', '40 URLs'],
              ['Clinical AI', 'Locked OFF'],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl bg-white/90 dark:bg-[#0D1A21]/90 border border-[#DFE7E7] dark:border-[#263B46] px-4 py-3 text-center"
              >
                <div className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">{label}</div>
                <div className="text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE7E6] dark:border-[#223742]">
          {([
            ['all', `All Tracks (${ROADMAP_ITEMS.length})`],
            ['now', 'NOW · Built & Verified'],
            ['next', 'NEXT · Launch Gates'],
            ['later', 'LATER · Gate 0 Locked'],
          ] as Array<[Horizon, string]>).map(([key, label]) => {
            const active = horizon === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setHorizon(key)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F6B66] border-[#0F6B66] text-white'
                    : 'bg-white dark:bg-[#112028] border-[#CBD6D8] dark:border-[#2E4654] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Visual Engineering Readiness Bars */}
      <section className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Track-by-Track Engineering Completion
          </h2>
          <span className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Reflects repository code &amp; automated tests (external credentials tracked separately)
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
          {ROADMAP_ITEMS.map((item) => (
            <div key={item.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  {item.track}
                </span>
                <span className="font-mono-code font-bold text-[#0F6B66] dark:text-[#72C8C0] shrink-0">
                  {item.codeProgressPct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E9F0F0] dark:bg-[#1D313C] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    item.horizon === 'now'
                      ? 'bg-[#0F6B66] dark:bg-[#52B7AE]'
                      : item.horizon === 'next'
                        ? 'bg-[#C98A2B]'
                        : 'bg-[#526571]'
                  }`}
                  style={{ width: `${item.codeProgressPct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Expandable Milestone Cards */}
      <section className="space-y-3.5">
        {filtered.map((item) => {
          const meta = HORIZON_META[item.horizon];
          const StatusIcon = meta.icon;
          const TrackIcon = item.Icon;
          const isOpen = expandedId === item.id;
          return (
            <article
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] overflow-hidden transition-colors hover:border-[#0F6B66]/50"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : item.id)}
                className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                aria-expanded={isOpen}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F3F1] dark:bg-[#0D3B39] flex items-center justify-center shrink-0">
                    <TrackIcon className="w-5 h-5 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                        {item.track}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3" aria-hidden="true" />
                        {meta.label}
                      </span>
                    </div>
                    <h3 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] max-w-2xl">
                      {item.summary}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:shrink-0 self-end sm:self-center">
                  <span className="text-xs font-semibold text-[#526571] dark:text-[#A3B4BE]">
                    {item.statusLabel}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[#0F6B66]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#526571]" aria-hidden="true" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-[#EDF2F3] dark:border-[#1E333E] grid md:grid-cols-3 gap-5">
                  <div className="md:col-span-2 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                      Verified Deliverables
                    </div>
                    <ul className="space-y-2">
                      {item.deliverables.map((d) => (
                        <li
                          key={d}
                          className="flex items-start gap-2 text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF]"
                        >
                          <CheckCircle2
                            className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl bg-[#F5F8F8] dark:bg-[#182A33] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-2 h-fit">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                      Gate &amp; Unlock Criteria
                    </div>
                    <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                      {item.gateTag}
                    </div>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                      {item.unlockRequirement}
                    </p>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Architecture Gate Diagram */}
      <section className="space-y-3">
        <h2 className="font-headline text-base sm:text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
          Visual Gate Progression Diagram
        </h2>
        <RoadmapGatesDiagram />
      </section>

      {/* Next Actions Footer Bar */}
      <section className="rounded-2xl bg-[#0F6B66] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-headline text-lg font-bold">
            Explore the Documentation &amp; Live Workspace
          </h2>
          <p className="text-xs sm:text-sm text-[#D7F0ED]">
            Inspect all 40 public routes, read the visual guides, or try offline case capture immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenKnowledgeHub('/docs')}
            className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Knowledge Hub
          </button>
          <button
            type="button"
            onClick={onOpenSitemap}
            className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Visual Sitemap
          </button>
          <button
            type="button"
            onClick={onLaunchClinicalApp}
            className="min-h-[42px] px-4 rounded-xl bg-white text-[#084E4A] hover:bg-[#F2F9F8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Launch App
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
};
