import React, { useMemo, useState } from 'react';
import {
  buildRouteSeoSpec,
  PRODUCT_ROUTE_REGISTRY,
  type ProductRouteDefinition,
} from '@casequill/config';
import {
  composeCaseSheet,
  formatCaseSheetPlainText,
  formatISBARPlainText,
} from '@casequill/composer';
import {
  getTemplateById,
  PRIMARY_SYNTHETIC_CASE,
  SYNTHETIC_CASES,
} from '@casequill/templates';
import {
  CaseQuillBrandMark,
  CaseQuillIllustration,
  SelectDropdown,
  StatusBadge,
  WorkflowStrip,
} from '@casequill/ui';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  LogIn,
  Map,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DeterministicPipelineDiagram,
  NineFactStatesDiagram,
  OfflineSyncConflictDiagram,
  ProductEcosystemDiagram,
  PwaInstallFlowDiagram,
  SecurityTrustBoundaryDiagram,
} from './components/VisualDiagrams.tsx';
import { InteractiveRoadmapPage } from './components/InteractiveRoadmapPage.tsx';
import { InteractiveSitemapPage } from './components/InteractiveSitemapPage.tsx';
import {
  capturePublicAcquisitionIfConsented,
  readAnalyticsConsentPreferences,
  sanitizePublicPath,
  saveAnalyticsConsentPreferences,
  trackAnalyticsEvent,
  withdrawAndDeleteAllAnalyticsData,
  type AnalyticsConsentPreferences,
} from '../../app/src/lib/analytics-engine.ts';
import type { BillingInterval, PlanTier } from '@casequill/schemas';
import {
  AffiliateProgrammePublicPage,
  CampusAmbassadorPublicPage,
  GrowthTermsPublicPage,
  ReferralProgrammePublicPage,
} from './components/GrowthPublicPages.tsx';
import { HomePricingPreviewSection, PricingPageSection } from './components/PricingPageSection.tsx';
import { syncRouteSeoHead } from '../../app/src/lib/seo-head-sync.ts';

export interface PublicSiteAppProps {
  initialPath?: string;
  onLaunchClinicalApp: (selectedPlan?: { planTier: PlanTier; interval: BillingInterval }) => void;
  onLaunchReferralsHub?: () => void;
  onOpenSignIn?: () => void;
  onOpenKnowledgeHub: (docPath?: string) => void;
  onOpenSystemStates: () => void;
  onOpenAdmin: () => void;
}

type SitePagePath =
  | '/'
  | '/product'
  | '/how-it-works'
  | '/features'
  | '/pricing'
  | '/referral-programme'
  | '/affiliate'
  | '/campus-ambassador'
  | '/growth-terms'
  | '/for-students'
  | '/for-interns'
  | '/future-audiences'
  | '/workflows'
  | '/templates'
  | '/templates/medicine-long-case'
  | '/templates/medicine-short-case'
  | '/synthetic-demo'
  | '/install'
  | '/faq'
  | '/help'
  | '/about'
  | '/changelog'
  | '/roadmap'
  | '/status'
  | '/sitemap'
  | '/contact'
  | '/clinical-safety'
  | '/privacy'
  | '/terms'
  | '/acceptable-use'
  | '/data-handling'
  | '/security'
  | '/accessibility'
  | '/subprocessors';

const FAQ_ITEMS = [
  {
    q: 'Does CaseQuill use AI to write case notes or suggest diagnoses?',
    a: 'No. CaseQuill operates under Gate 0 (Zero AI). Every Case Sheet, ISBAR handover, and viva cue card is deterministically composed from the exact facts you entered. No AI model is bundled or called.',
    category: 'Safety',
  },
  {
    q: 'What happens if I leave a field blank during bedside capture?',
    a: 'Blank fields remain explicitly marked as Not Entered, Not Asked, or Not Examined. CaseQuill never prints "normal" or "NAD" unless you explicitly confirm it.',
    category: 'Clinical Honesty',
  },
  {
    q: 'Can I use CaseQuill inside hospital wards with poor or no mobile signal?',
    a: 'Yes. CaseQuill is an offline-first Progressive Web App backed by local IndexedDB (Dexie). Your drafts save immediately on your device and queue safely without losing work.',
    category: 'Offline',
  },
  {
    q: 'Should I enter real patient names, phone numbers, or UHIDs?',
    a: 'No. CaseQuill is an educational documentation and presentation workspace for de-identified or synthetic learning cases. Built-in de-identification checks warn and block accidental identifiers before copy or export.',
    category: 'Privacy',
  },
  {
    q: 'Are the General Medicine Long Case and Short Case templates finalized?',
    a: 'They are currently Draft v1 templates (explicitly labeled "Draft template — clinical review pending") awaiting formal review and sign-off by Indian medical faculty clinicians before public launch.',
    category: 'Templates',
  },
  {
    q: 'How do I install CaseQuill on iPhone or Android?',
    a: 'On Android Chrome/Edge, tap the browser Install prompt. On iPhone/iPad Safari, tap Share (□↑) → Add to Home Screen. Note that iOS keeps Home Screen PWA storage separate from Safari tabs.',
    category: 'Install',
  },
];

const LEGAL_POLICY_META: Record<
  string,
  {
    title: string;
    badge: string;
    version: string;
    summary: string;
    sections: Array<{ heading: string; points: string[] }>;
  }
> = {
  '/clinical-safety': {
    title: 'Clinical Safety, Intended Purpose & Disclaimer',
    badge: 'Draft v1.0 — Pending Clinical & Legal Review',
    version: 'Draft v1.0 · Not Legally Effective Until Sign-Off',
    summary:
      'CaseQuill is an educational clinical documentation, structure, and presentation workspace for Indian MBBS students and interns. It is strictly non-diagnostic and not an Electronic Health Record (EHR) or medical device.',
    sections: [
      {
        heading: '1. Intended Educational Scope',
        points: [
          'Designed to help learners structure bedside history taking, physical examination records, Case Sheets, source-only ISBAR handovers, and viva presentation cues.',
          'Does NOT generate diagnoses, differential rankings, drug doses, investigation orders, or clinical advice.',
          'Does NOT replace hospital case sheets, attending physician judgment, or institutional medical records.',
        ],
      },
      {
        heading: '2. Explicit 9-State Certainty & Zero Assumed Normals',
        points: [
          'Every clinical fact uses one of 9 explicit states so omitted examinations or unasked questions are transparently labeled instead of auto-filled as normal.',
          'Readiness checks report missing or unexamined items neutrally without punitive scores or pass/fail clinical judgments.',
        ],
      },
      {
        heading: '3. Gate 0 Zero-AI Policy',
        points: [
          'All outputs are 100% deterministic transformations of user-entered facts. Artificial intelligence is completely disabled in the current build.',
        ],
      },
    ],
  },
  '/privacy': {
    title: 'Privacy Policy (Draft — Pending Legal Review)',
    badge: 'Draft v1.0 — Pending Qualified Indian Legal Review',
    version: 'Draft v1.0 · Review Gate Open (DPDP Act 2023 Readiness Pending Counsel)',
    summary:
      'This draft explains how CaseQuill minimizes data collection, keeps drafts local-first on your device, enforces de-identification hygiene, and avoids advertising trackers. Legal entity details and statutory designations remain pending qualified Indian legal sign-off.',
    sections: [
      {
        heading: '1. Data Fiduciary & Grievance Officer (Pending Legal Finalization)',
        points: [
          'Legal Entity Name & Registered Address: [PENDING LEGAL ENTITY INCORPORATION / COUNSEL SIGN-OFF].',
          'Designated Grievance Officer / Data Protection Contact: [PENDING FORMAL DESIGNATION PRIOR TO PUBLIC LAUNCH].',
          'Do NOT send real patient records, Aadhaar numbers, UHIDs, or clinical photographs to any CaseQuill channel.',
        ],
      },
      {
        heading: '2. Data Stored Locally vs Optional Account Sync',
        points: [
          'In the current local-first workspace, your drafts, consent preferences, and feedback live inside your browser IndexedDB storage on your device.',
          'When staging/production Supabase sync is formally launched, synced records are planned to be owner-scoped via PostgreSQL Row Level Security (auth.uid() = owner_id).',
          'Admin personnel have zero API endpoints or views to read private clinical case notes.',
        ],
      },
      {
        heading: '3. User Controls: Export, Withdrawal & Deletion',
        points: [
          'Export all local drafts in open JSON format at any time from Account & Privacy.',
          'Clear all local drafts and preferences on shared or personal devices with explicit confirmation.',
          'Optional analytics and research consents default to OFF and can be withdrawn at any time.',
        ],
      },
    ],
  },
  '/terms': {
    title: 'Terms of Service (Draft — Pending Legal Review)',
    badge: 'Draft v1.0 — Pending Qualified Indian Legal Review',
    version: 'Draft v1.0 · Not Binding Until Legal Counsel Approval',
    summary:
      'Draft terms governing educational use of CaseQuill, user responsibility for de-identification, eligibility verification (Decision D-02), and prohibition of use as a primary clinical record.',
    sections: [
      {
        heading: '1. Eligibility & Account Rules (D-02 Pending Legal Sign-Off)',
        points: [
          'Intended for adult medical students (MBBS) and interns (CRRI) in India. Minimum age and institutional eligibility thresholds are tracked under Decision D-02 pending legal review.',
        ],
      },
      {
        heading: '2. User Responsibility & De-Identification Mandate',
        points: [
          'You agree not to enter direct patient identifiers (full names, phone numbers, Aadhaar, UHID/MRN, residential addresses, or identifiable photos).',
          'You remain solely responsible for verifying any clinical presentation or handover against institutional protocols and supervising doctors.',
        ],
      },
      {
        heading: '3. Draft Templates & Intellectual Property',
        points: [
          'Clinical templates are currently marked Draft v1 pending qualified clinical review. No warranty of completeness or exam-board endorsement is claimed.',
        ],
      },
    ],
  },
  '/acceptable-use': {
    title: 'Acceptable Use & Responsible Use Policy (Draft)',
    badge: 'Draft v1.0 — Pending Legal Review',
    version: 'Draft v1.0 · Educational Hygiene Standard',
    summary:
      'Clear rules keeping CaseQuill safe for learners, patients, and hospital environments.',
    sections: [
      {
        heading: 'Prohibited Uses',
        points: [
          'Entering identifiable Protected Health Information (PHI) or real patient identifiers.',
          'Using CaseQuill as a primary hospital Electronic Health Record or medico-legal chart.',
          'Attempting to bypass de-identification gates, scrape accounts, or probe admin endpoints.',
          'Representing CaseQuill draft templates as official NMC or university-endorsed exam keys.',
        ],
      },
    ],
  },
  '/data-handling': {
    title: 'Data Handling, Retention & Cookie Policy (Draft)',
    badge: 'Draft v1.0 — Pending Legal Review',
    version: 'Draft v1.0 · Zero Advertising Trackers',
    summary:
      'Exact breakdown of browser storage used by CaseQuill. We use zero third-party advertising cookies or cross-site tracking pixels.',
    sections: [
      {
        heading: 'Browser Storage Used',
        points: [
          'IndexedDB (Dexie): Stores local clinical drafts, offline sync outbox, consent decisions, and local feedback.',
          'LocalStorage: Stores essential UI preferences (Light/Dark/System theme and non-blocking PWA hint dismissal).',
          'Service Worker Cache: Strictly static app shell assets only; never caches /api/* responses or private clinical JSON.',
        ],
      },
      {
        heading: 'Retention & Shared Device Safety',
        points: [
          'Local drafts persist until you delete them, wipe browser site data, or clear data from Account & Privacy.',
          'Always use "Clear local drafts" before returning a shared ward tablet or hospital computer.',
        ],
      },
    ],
  },
  '/security': {
    title: 'Security Practices & Vulnerability Disclosure',
    badge: 'Active Technical Controls · Staging Pentest Pending',
    version: 'Architecture v1.0 · Honest Pre-Launch Disclosure',
    summary:
      'Defense-in-depth engineering designed to protect learner drafts and enforce strict boundaries between public, clinical, and administrative surfaces.',
    sections: [
      {
        heading: 'Implemented Technical Safeguards',
        points: [
          'Zero secrets in client bundles; private admin and API credentials strictly server-side.',
          'Static-only Service Worker caching prevents private API responses from persisting in browser caches.',
          'De-identification scanner guards clipboard copy and print/export flows.',
          'Admin Control Plane architecturally isolated with zero endpoints to read private clinical case tables.',
          'PostgreSQL Row Level Security migrations written and locally tested; live staging verification pending credentialed Supabase provisioning.',
        ],
      },
      {
        heading: 'Responsible Vulnerability Reporting',
        points: [
          'Security contact address: [PENDING PRODUCTION DOMAIN MAILBOX — security@casequill.in NOT YET ACTIVE].',
          'Never test vulnerabilities using real patient information.',
        ],
      },
    ],
  },
  '/accessibility': {
    title: 'Accessibility Statement (WCAG 2.2 AA Goal)',
    badge: 'Automated axe-core Verified · Screen-Reader UAT Pending',
    version: 'Accessibility Target: WCAG 2.2 Level AA',
    summary:
      'CaseQuill is engineered for stressed, bright, and dim hospital ward environments with high-contrast text, non-color state coding, keyboard navigation, and reduced-motion support.',
    sections: [
      {
        heading: 'Implemented Accessibility Features',
        points: [
          'All 9 clinical fact states pair distinct text labels and icons with color — never color alone.',
          'Keyboard-accessible modals, tabs, drawers, and visible focus outlines across light and dark modes.',
          '44px minimum touch targets for one-handed ward mobile capture.',
          'Automated axe-core verification passes with zero serious/critical violations across core surfaces.',
        ],
      },
      {
        heading: 'Known Remaining Verification',
        points: [
          'Manual assistive-technology testing with NVDA, VoiceOver on iOS, and TalkBack on Android is scheduled during real-device UAT prior to public release.',
        ],
      },
    ],
  },
  '/subprocessors': {
    title: 'Subprocessor Information (Pre-Launch Register)',
    badge: 'Pre-Launch Register — Pending Staging & Legal Sign-Off',
    version: 'Register Draft v1.0',
    summary:
      'CaseQuill currently runs locally in your browser with zero live third-party data transfer. Below is our planned infrastructure subprocessor register prior to staging/beta launch.',
    sections: [
      {
        heading: 'Planned Infrastructure Providers (Pending Provisioning & DPA)',
        points: [
          'Supabase (PostgreSQL Database & Authentication) — Planned primary cloud database & auth provider (Region selection pending Mumbai/India legal review under DPDP).',
          'Web Hosting / Edge CDN (Vercel or equivalent) — Planned static site & PWA edge delivery.',
          'AI Model Providers — NONE. Gate 0 prohibits all third-party AI APIs and LLM subprocessors.',
        ],
      },
    ],
  },
};

export const PublicSiteApp: React.FC<PublicSiteAppProps> = ({
  initialPath = '/',
  onLaunchClinicalApp,
  onLaunchReferralsHub,
  onOpenSignIn,
  onOpenKnowledgeHub,
  onOpenSystemStates,
  onOpenAdmin,
}) => {
  const [activePath, setActivePath] = useState<SitePagePath>(
    (PRODUCT_ROUTE_REGISTRY.some((r) => r.surface === 'site' && r.path === initialPath)
      ? initialPath
      : '/') as SitePagePath,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [demoTab, setDemoTab] = useState<'case_sheet' | 'isbar'>('case_sheet');
  const [selectedDemoId, setSelectedDemoId] = useState(PRIMARY_SYNTHETIC_CASE.id);
  const [contactTopic, setContactTopic] = useState('Template Clinical Feedback');
  const [contactSaved, setContactSaved] = useState(false);

  const currentRoute = useMemo<ProductRouteDefinition>(
    () =>
      PRODUCT_ROUTE_REGISTRY.find((r) => r.path === activePath) ??
      PRODUCT_ROUTE_REGISTRY[0],
    [activePath],
  );

  const publicSiteRoutes = useMemo(
    () => PRODUCT_ROUTE_REGISTRY.filter((r) => r.surface === 'site'),
    [],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const routeMatches = PRODUCT_ROUTE_REGISTRY.filter(
      (r) =>
        (r.surface === 'site' || r.surface === 'docs') &&
        (r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.path.toLowerCase().includes(q)),
    ).slice(0, 6);
    return routeMatches;
  }, [searchQuery]);

  const demoCase = useMemo(
    () => SYNTHETIC_CASES.find((c) => c.id === selectedDemoId) ?? PRIMARY_SYNTHETIC_CASE,
    [selectedDemoId],
  );
  const demoTemplate = useMemo(
    () => getTemplateById(demoCase.templateId),
    [demoCase.templateId],
  );
  const demoCaseSheet = useMemo(
    () => composeCaseSheet(demoCase, demoTemplate),
    [demoCase, demoTemplate],
  );
  const demoOpenGapCount = useMemo(
    () =>
      demoCaseSheet.sections
        .flatMap((section) => section.lines)
        .filter((line) => line.isGap).length,
    [demoCaseSheet],
  );
  const demoCaseSheetText = useMemo(
    () => formatCaseSheetPlainText(demoCase, demoTemplate),
    [demoCase, demoTemplate],
  );
  const demoIsbarText = useMemo(
    () => formatISBARPlainText(demoCase, demoTemplate),
    [demoCase, demoTemplate],
  );

  const navigateSite = (path: SitePagePath) => {
    setActivePath(path);
    setSearchOpen(false);
    setSearchQuery('');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderLegalPolicyPage = (policyPath: string) => {
    const policy = LEGAL_POLICY_META[policyPath];
    if (!policy) return null;
    return (
      <article className="space-y-6">
        <div className="rounded-2xl border border-[#C98A2B]/40 bg-[#FFF4DF] dark:bg-[#5C3804]/40 p-4 sm:p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#9A5B0B] dark:text-[#F0B865] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0 max-w-prose text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF] space-y-1">
            <div className="font-bold uppercase tracking-wide">{policy.badge}</div>
            <p className="leading-relaxed">
              {policy.version}. Do not rely on this draft as legally executed compliance counsel.
              CaseQuill makes zero claims of NMC, DPDP, GDPR, HIPAA, or clinical certification.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#DFE7E7] dark:border-[#263B46] pb-5">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {policy.title}
            </h1>
            <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              {policy.summary}
            </p>
          </div>

          <div className="space-y-6">
            {policy.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {section.heading}
                </h2>
                <ul className="space-y-2 text-sm text-[#364954] dark:text-[#CBD7DD]">
                  {section.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-1" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(LEGAL_POLICY_META).map(([p, meta]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigateSite(p as SitePagePath)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                activePath === p
                  ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                  : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
              }`}
            >
              {meta.title.split(' (')[0]}
            </button>
          ))}
        </div>
      </article>
    );
  };

  const renderPageBody = () => {
    if (LEGAL_POLICY_META[activePath]) {
      return renderLegalPolicyPage(activePath);
    }

    switch (activePath) {
      case '/':
      case '/product':
        return (
          <div className="space-y-10">
            {/* Editorial Visual Hero */}
            <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-10 space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                Works offline on your phone · Zero AI (Gate 0) · Pre-launch Draft v1 templates
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.618fr)_minmax(310px,1fr)] gap-8 items-center">
                <div className="min-w-0 space-y-4">
                  <h1 className="font-headline text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-[#172B36] dark:text-[#E2ECEF]">
                    Bedside clinical notes that never pretend an unchecked finding is normal.
                  </h1>
                  <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed max-w-2xl">
                    Made for Indian MBBS students and interns (CRRI). Take Long Cases, Short Cases,
                    and 90-second Quick Notes offline with 9 clear finding labels — then turn your
                    own entries into a neat Case Sheet, handover summary, and viva cue card.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onLaunchClinicalApp()}
                      data-testid="site-launch-app-cta"
                      className="cq-press min-h-[44px] px-4 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 hover:bg-[#084E4A]"
                    >
                      <span>Open Clinical App</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSite('/synthetic-demo')}
                      data-testid="site-synthetic-demo-cta"
                      className="cq-press min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm font-semibold whitespace-nowrap text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
                    >
                      Try Practice Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenKnowledgeHub('/docs')}
                      data-testid="site-open-docs-cta"
                      className="cq-press min-h-[44px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-sm font-semibold whitespace-nowrap text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1]/60"
                    >
                      Visual Help Hub
                    </button>
                  </div>
                </div>

                <div className="min-w-0 rounded-2xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4">
                  <div className="flex items-center gap-3.5 pb-3 border-b border-[#DFE7E7] dark:border-[#263B46]">
                    <CaseQuillBrandMark
                      variant="lockup"
                      size="sm"
                      decorative={false}
                      alt="CaseQuill clinical education emblem and wordmark"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                        Four Safety Promises
                      </div>
                      <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-snug">
                        Structured history &amp; examination workspace — capture once, present clearly.
                      </p>
                    </div>
                  </div>
                  {[
                    ['9 Clear Finding Labels', 'Separate Confirmed Absent from Not Checked or Not Asked.'],
                    ['Zero AI Guesswork', 'Your Case Sheet shows only what you actually entered.'],
                    ['Saved on This Phone', 'Keep writing inside lifts, wards, and low-signal areas.'],
                    ['Remove Patient Details', 'Built-in checks warn before you copy or print any identifier.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <CheckCircle2 className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">{title}:</span>{' '}
                        <span className="text-[#526571] dark:text-[#A3B4BE]">{desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <WorkflowStrip
                label="How CaseQuill works in four steps"
                steps={[
                  { step: 1, title: 'Pick a case type', subtitle: 'Long Case, Short Case, or 90-Second Quick Note.' },
                  { step: 2, title: 'Tap honest labels', subtitle: 'Mark findings Present, Absent, Measured, or Not Checked.' },
                  { step: 3, title: 'Review open gaps', subtitle: 'See missed questions or exams before ward rounds.' },
                  { step: 4, title: 'Present or print', subtitle: 'Use your neat Case Sheet, ISBAR, or timed viva card.' },
                ]}
              />
            </section>

            {/* Visual Ecosystem Diagram */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  How the CaseQuill Ecosystem Fits Together
                </h2>
                <button
                  type="button"
                  onClick={() => navigateSite('/how-it-works')}
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1 hover:underline"
                >
                  <span>See step-by-step workflow</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <ProductEcosystemDiagram />
            </section>

            {/* Audience Cards with Explicit FUTURE distinction */}
            <section className="grid md:grid-cols-3 gap-4 items-stretch">
              <div className="cq-card-hover rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                    Active MVP Audience
                  </span>
                  <h3 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    MBBS Clinical Students
                  </h3>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    Structure Medicine Long &amp; Short cases, spot unexamined sections before ward
                    rounds, and rehearse with 3/7/15-minute viva cue cards.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateSite('/for-students')}
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1"
                >
                  <span>Explore student workflow</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="cq-card-hover rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                    Active MVP Audience
                  </span>
                  <h3 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    Interns &amp; CRRI
                  </h3>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    Log a 90-second Quick Note offline during busy rounds, upgrade seamlessly to a
                    full Long Case, and draft source-only ISBAR handovers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateSite('/for-interns')}
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1"
                >
                  <span>Explore intern workflow</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="cq-card-hover rounded-2xl bg-[#F7F9F8] dark:bg-[#0E1C24] border border-dashed border-[#9FB3B8] dark:border-[#3A5260] p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2">
                  <StatusBadge status="pending" label="FUTURE · NOT LIVE IN MVP" />
                  <h3 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    PGs, Doctors &amp; Faculty
                  </h3>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    Specialty templates (Surgery, OBG, Paediatrics) and faculty rubric workflows are
                    planned for post-MVP phases after clinical review and staging gates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateSite('/future-audiences')}
                  className="text-xs font-semibold text-[#334155] dark:text-slate-300 inline-flex items-center gap-1"
                >
                  <span>See honest Future scope</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* Transparent INR Pricing Preview Section */}
            <HomePricingPreviewSection
              onNavigatePricing={() => navigateSite('/pricing')}
              onSelectPlan={(planTier, interval) => {
                if (planTier === 'free') {
                  onLaunchClinicalApp();
                } else {
                  onLaunchClinicalApp({ planTier, interval });
                }
              }}
            />
          </div>
        );

      case '/pricing':
        return (
          <PricingPageSection
            onSelectPlan={(planTier, interval) => {
              if (planTier === 'free') {
                onLaunchClinicalApp();
              } else {
                onLaunchClinicalApp({ planTier, interval });
              }
            }}
            onTrySyntheticDemo={() => navigateSite('/synthetic-demo')}
          />
        );

      case '/how-it-works':
      case '/workflows':
        return (
          <div className="space-y-8">
            <header className="space-y-2">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                How CaseQuill Works — Capture Once, Present Cleanly
              </h1>
              <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] max-w-3xl">
                Every clinical output is generated deterministically from your structured capture —
                zero AI guesswork, zero silent omission of unexamined systems.
              </p>
            </header>

            <DeterministicPipelineDiagram />
            <NineFactStatesDiagram />
            <OfflineSyncConflictDiagram />

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['1. Long Case', 'Full General Medicine history, systemic exam, vitals, and readiness check.'],
                ['2. Short Case', 'Focused bedside examination workflow optimized for viva stations.'],
                ['3. 90s Quick Note', 'Rapid ward capture that upgrades to a Long Case without losing a single fact.'],
                ['4. Print & Viva', 'A4 Case Sheet, source-only ISBAR handover, and 3/7/15-min presentation pacing.'],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-1.5"
                >
                  <div className="font-headline font-bold text-sm text-[#0F6B66] dark:text-[#72C8C0]">
                    {title}
                  </div>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case '/features':
        return (
          <div className="space-y-8">
            <header className="space-y-2">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Features &amp; Clinical Architecture
              </h1>
              <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE]">
                Built around clinical honesty, offline reliability, and privacy-by-architecture.
              </p>
            </header>
            <SecurityTrustBoundaryDiagram />
            <div className="grid md:grid-cols-2 gap-4">
              {[
                ['9 Explicit Fact States', 'Present, Pertinent Negative, Measured Value, Not Asked, Not Examined, Pending, Patient Unable, Not Applicable, and Uncertain/Needs Review.'],
                ['Neutral Readiness Review', 'Highlights missing or unexamined items clearly without grading or shaming learners.'],
                ['Conflict-Safe Sync Design', 'Idempotent local outbox plus HTTP 409 conflict-copy preservation so multi-device edits never silently overwrite ward notes.'],
                ['Strict De-ID Export Gate', 'Scans clipboard copies and print sheets for names, phones, Aadhaar, and UHIDs before confirmation.'],
                ['Installable PWA', 'Works standalone on iOS Safari, Android Chrome/Edge, and Desktop with static-only Service Worker caching.'],
                ['Strict Surface Isolation', 'Public site, Knowledge Hub, private clinical PWA, and Admin Control Centre never mix private notes into public or admin endpoints.'],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-1.5"
                >
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                    {title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case '/for-students':
      case '/for-interns':
      case '/future-audiences':
        return (
          <div className="space-y-6">
            {activePath === '/future-audiences' && (
              <div className="rounded-2xl border border-[#64748B]/40 bg-[#F1F5F9] dark:bg-slate-800/70 p-4 text-xs sm:text-sm text-[#334155] dark:text-slate-200">
                <strong>FUTURE ROADMAP — NOT ACTIVE IN MVP:</strong> Postgraduate specialty modules,
                practicing doctor clinics, and faculty assessment dashboards are planned post-beta
                phases and are not currently active.
              </div>
            )}
            <header className="space-y-2">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {currentRoute.title}
              </h1>
              <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE]">
                {currentRoute.description}
              </p>
            </header>
            <DeterministicPipelineDiagram />
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-4">
              <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {activePath === '/for-students'
                  ? 'Designed for MBBS Ward Postings & Viva Stations'
                  : activePath === '/for-interns'
                    ? 'Designed for Fast CRRI Rounds & Safe Handovers'
                    : 'Planned Post-MVP Expansion (Subject to Clinical & Legal Gates)'}
              </h2>
              <ul className="space-y-2.5 text-sm text-[#364954] dark:text-[#CBD7DD]">
                {(activePath === '/for-students'
                  ? [
                      'Practice with bundled synthetic Medicine Long & Short cases before entering the ward.',
                      'Track every unasked history question or unexamined system with explicit badges.',
                      'Rehearse presentations with 3-minute, 7-minute, and 15-minute pacing cue cards.',
                    ]
                  : activePath === '/for-interns'
                    ? [
                        'Open 90-second Quick Note offline during fast morning rounds.',
                        'Convert any Quick Note into a full Long Case with zero re-typing.',
                        'Compose source-only ISBAR handovers with explicit de-identification confirmation.',
                      ]
                    : [
                        'FUTURE: Specialty templates for Surgery, OBG, Paediatrics, and Orthopaedics.',
                        'FUTURE: Optional faculty rubric feedback queues (strictly opt-in, de-identified).',
                        'FUTURE: Governed AI assistance ONLY after Gate 1+ legal, DPDP, and clinical safety sign-off.',
                      ]
                ).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0] shrink-0 mt-1" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onLaunchClinicalApp()}
                className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Open Clinical Workspace</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );

      case '/templates':
      case '/templates/medicine-long-case':
      case '/templates/medicine-short-case':
        return (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#C98A2B]/40 bg-[#FFF4DF] dark:bg-[#5C3804]/40 p-4 text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="flex-1 min-w-0 max-w-prose">
                <strong>Draft template — clinical review pending:</strong> General Medicine Long
                Case, Short Case, and Quick Note Draft v1 templates are structured for educational
                practice and await formal Indian faculty clinician sign-off before public launch.
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              {currentRoute.title}
            </h1>
            <div className="grid md:grid-cols-3 gap-4 items-stretch">
              {[
                {
                  path: '/templates/medicine-long-case' as SitePagePath,
                  name: 'General Medicine Long Case (Draft v1)',
                  sections: 'Demographics (De-ID), Chief Complaints, HOPI, Past/Drug/Personal History, Vitals, General & Systemic Exam, Summary.',
                  sample: 'CQ-SYN1-M',
                },
                {
                  path: '/templates/medicine-short-case' as SitePagePath,
                  name: 'General Medicine Short Case (Draft v1)',
                  sections: 'Focused Bedside Inspection, Palpation, Percussion, Auscultation, Key Pertinent Negatives, Viva Cue Summary.',
                  sample: 'CQ-SYN2-S',
                },
                {
                  path: '/workflows' as SitePagePath,
                  name: '90-Second Quick Note (Draft v1)',
                  sections: 'Rapid Chief Complaint, Vitals, Red-Flag Negatives, One-Click Upgrade to Medicine Long Case.',
                  sample: 'Quick → Long',
                },
              ].map((tpl) => (
                <div
                  key={tpl.name}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <span className="inline-block px-2 py-0.5 rounded bg-[#FFF4DF] text-[#6B4208] text-[11px] font-bold">
                      Draft template — clinical review pending
                    </span>
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {tpl.name}
                    </h2>
                    <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                      {tpl.sections}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
                    <span className="font-mono-code text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                      {tpl.sample}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateSite('/synthetic-demo')}
                      className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                    >
                      Inspect synthetic sample →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case '/synthetic-demo':
        return (
          <div className="space-y-6">
            <header className="space-y-2">
              <span className="inline-block px-2.5 py-1 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                100% Synthetic Non-Patient Data · Deterministic Zero-AI Preview
              </span>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Live Synthetic Case Demonstration
              </h1>
              <p className="text-sm text-[#526571] dark:text-[#A3B4BE]">
                Inspect how CaseQuill deterministically composes a Case Sheet and source-only ISBAR
                handover while preserving explicit unexamined gaps.
              </p>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {SYNTHETIC_CASES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSelectedDemoId(sample.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
                      selectedDemoId === sample.id
                        ? 'bg-[#0F6B66] text-white border-[#0F6B66]'
                        : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF]'
                    }`}
                  >
                    {sample.caseRef} · {sample.title}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-1">
                <button
                  type="button"
                  onClick={() => setDemoTab('case_sheet')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    demoTab === 'case_sheet'
                      ? 'bg-[#0F6B66] text-white'
                      : 'text-[#526571] dark:text-[#A3B4BE]'
                  }`}
                >
                  Case Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setDemoTab('isbar')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    demoTab === 'isbar'
                      ? 'bg-[#0F6B66] text-white'
                      : 'text-[#526571] dark:text-[#A3B4BE]'
                  }`}
                >
                  Source-Only ISBAR
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-4">
              {demoTab === 'case_sheet' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE7E7] dark:border-[#263B46] pb-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                        {demoCase.caseRef} · {demoTemplate.name}
                      </div>
                      <h2 className="font-headline text-lg font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {demoCase.title}
                      </h2>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded bg-[#FFF4DF] text-[#6B4208] font-semibold shrink-0">
                      {demoOpenGapCount} explicit open gap(s)
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] bg-[#F7F9F8] dark:bg-[#0B171D] p-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] overflow-x-auto">
                    {demoCaseSheetText}
                  </pre>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                    Source-Only ISBAR Handover (Zero Unentered Claims)
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-[#172B36] dark:text-[#E2ECEF] bg-[#F7F9F8] dark:bg-[#0B171D] p-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] overflow-x-auto">
                    {demoIsbarText}
                  </pre>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onLaunchClinicalApp()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>Clone &amp; Edit in Clinical Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        );

      case '/install':
        return (
          <div className="space-y-6">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Install CaseQuill PWA — iPhone, Android &amp; Desktop
            </h1>
            <PwaInstallFlowDiagram />
            <div className="rounded-2xl bg-[#FFF4DF] dark:bg-[#5C3804]/40 border border-[#C98A2B]/40 p-5 text-xs sm:text-sm text-[#6B4208] dark:text-[#FFF4DF] space-y-1.5">
              <div className="font-bold">Important iPhone / iPad Safari Storage Note</div>
              <p>
                iOS maintains separate local IndexedDB storage for regular Safari tabs vs. a Home
                Screen PWA icon. Install CaseQuill to your Home Screen first, or export a JSON
                backup before switching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenKnowledgeHub('/docs/pwa-installation')}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Open Full Visual Install Guide in /docs</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );

      case '/faq':
      case '/help':
        return (
          <div className="space-y-6">
            <header className="space-y-2">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {activePath === '/faq' ? 'Frequently Asked Questions' : 'Help Centre & Troubleshooting'}
              </h1>
              <p className="text-sm text-[#526571] dark:text-[#A3B4BE]">
                Clear, non-jargon answers for ward use, offline safety, privacy, and installation.
              </p>
            </header>
            <div className="space-y-3">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 sm:p-5"
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-semibold text-sm sm:text-base text-[#172B36] dark:text-[#E2ECEF]">
                    <span>{item.q}</span>
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] shrink-0">
                      {item.category}
                    </span>
                  </summary>
                  <p className="mt-3 text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenKnowledgeHub('/docs')}
                className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold"
              >
                Browse Visual Knowledge Hub (/docs)
              </button>
              <button
                type="button"
                onClick={onOpenSystemStates}
                className="min-h-[42px] px-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs sm:text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]"
              >
                View Error &amp; Recovery States Library
              </button>
            </div>
          </div>
        );

      case '/about':
        return (
          <div className="space-y-6">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              About CaseQuill
            </h1>
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-sm text-[#364954] dark:text-[#CBD7DD] leading-relaxed">
              <CaseQuillBrandMark
                variant="lockup"
                size="sm"
                decorative={false}
                alt="CaseQuill full logo lockup"
                className="shrink-0"
              />
              <div className="flex-1 min-w-0 max-w-prose space-y-4">
                <p>
                  CaseQuill was architected around a simple bedside observation: generic note apps
                  lose clinical structure, while automated or AI-padded templates risk inventing
                  &quot;normal&quot; physical findings that were never actually examined.
                </p>
                <p>
                  By combining a mobile-first offline IndexedDB workspace, 9 explicit clinical fact
                  states, deterministic Case Sheet and source-only ISBAR rendering, and strict
                  de-identification guards, CaseQuill supports Indian MBBS students and interns in
                  building disciplined clinical reasoning habits.
                </p>
                <div className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-bold text-[#172B36] dark:text-[#E2ECEF]">Aaryan Gupta</span>{' '}
                    <span className="text-[#526571] dark:text-[#A3B4BE]">· Owner, Developer &amp; Builder</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <a
                      href="https://aryanony.pages.dev/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                    >
                      Portfolio
                    </a>
                    <a
                      href="https://linkedin.com/in/aryanony/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                    >
                      LinkedIn
                    </a>
                    <a
                      href="https://t.me/+yBoyBg8jlf00ZDNl"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                    >
                      Telegram Community
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <ProductEcosystemDiagram />
          </div>
        );

      case '/changelog':
        return (
          <div className="space-y-6">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Product Changelog &amp; Verified Milestones
            </h1>
            <div className="space-y-4">
              {[
                {
                  ver: 'Stage 10 · Complete Product Experience',
                  status: 'Active and Verified (Local)',
                  notes: [
                    'Unified Route Registry across Public Site, Knowledge Hub (/docs), Private App, Admin, and System States.',
                    'Visual-first Public Website, Draft Trust/Legal Policy Suite, 7 accessible inline SVG diagrams, and 12 HTTP Global Error screens.',
                  ],
                },
                {
                  ver: 'Stage 9 · Cross-Device PWA, Responsive Polish & Separate Admin Plane',
                  status: 'Active and Verified (Local)',
                  notes: [
                    'Cross-device responsive layout (320px–1920px), iOS 5-step install modal, static-only Service Worker, and isolated Admin Control Centre.',
                  ],
                },
                {
                  ver: 'Stage 8 · Backend Sync, Conflict Preservation & Supabase RLS Prep',
                  status: 'Needs External Integration (Live Staging)',
                  notes: [
                    'Version-checked /api/v1 sync endpoints, HTTP 409 conflict copy preservation, and PostgreSQL RLS migrations prepared for staging credentials.',
                  ],
                },
                {
                  ver: 'Stages 1–7 · Core Clinical Workspace & Deterministic Composer',
                  status: 'Active and Verified (Local)',
                  notes: [
                    '9 explicit clinical fact states, neutral readiness review, Medicine Long/Short/Quick Draft v1 templates, De-ID modal, and A4 Print/Viva modes.',
                  ],
                },
              ].map((entry) => (
                <div
                  key={entry.ver}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF]">
                      {entry.ver}
                    </h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]">
                      {entry.status}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
                    {entry.notes.map((n) => (
                      <li key={n}>• {n}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      case '/roadmap':
        return (
          <InteractiveRoadmapPage
            onOpenKnowledgeHub={onOpenKnowledgeHub}
            onOpenSitemap={() => navigateSite('/sitemap')}
            onLaunchClinicalApp={() => onLaunchClinicalApp()}
          />
        );

      case '/status':
        return (
          <div className="space-y-6">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              System Status &amp; Pre-Launch Readiness Gates
            </h1>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                ['Local Clinical PWA Workspace', 'PASS (Local Verified)', 'emerald'],
                ['Gate 0 Zero-AI Lock', 'ACTIVE & ENFORCED', 'emerald'],
                ['Live Supabase Staging & RLS Execution', 'BLOCKED (Awaiting Staging Project Credentials)', 'amber'],
                ['Qualified Indian Legal Sign-Off (DPDP / Terms)', 'PENDING HUMAN APPROVAL', 'amber'],
                ['Clinical Faculty Sign-Off on Draft v1 Templates', 'PENDING HUMAN APPROVAL', 'amber'],
                ['Public Launch Readiness', 'NOT READY — Pre-Launch Gates Open', 'red'],
              ].map(([name, status, tone]) => (
                <div
                  key={name}
                  className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 flex items-center justify-between gap-3"
                >
                  <span className="flex-1 min-w-0 text-sm font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                    {name}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded shrink-0 ${
                      tone === 'emerald'
                        ? 'bg-[#E6F3F1] text-[#084E4A]'
                        : tone === 'amber'
                          ? 'bg-[#FFF4DF] text-[#6B4208]'
                          : 'bg-[#FCEDEA] text-[#7A2822]'
                    }`}
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );

      case '/sitemap':
        return (
          <InteractiveSitemapPage
            onNavigateSite={(path) => navigateSite(path as SitePagePath)}
            onOpenKnowledgeHub={onOpenKnowledgeHub}
            onLaunchClinicalApp={() => onLaunchClinicalApp()}
            onOpenAdmin={onOpenAdmin}
            onOpenSystemStates={onOpenSystemStates}
          />
        );

      case '/contact':
        return (
          <div className="space-y-6">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Contact, Privacy &amp; Accessibility Inquiries
            </h1>
            <div className="rounded-2xl border border-[#B64A42]/35 bg-[#FCEDEA] dark:bg-[#7A2822]/40 p-4 text-xs sm:text-sm text-[#7A2822] dark:text-[#FCEDEA]">
              <strong>Patient Privacy Rule:</strong> Never submit real patient names, phone numbers,
              UHIDs, photos, or clinical records through any contact or support form.
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 space-y-4">
              <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE]">
                Production domain mailboxes and Grievance Officer details are pending legal entity
                finalization. You may draft a local non-patient inquiry preview below.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSaved(true);
                }}
                className="space-y-3 max-w-xl"
              >
                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-semibold mb-1">
                    Topic
                  </label>
                  <SelectDropdown
                    id="contact-topic"
                    testId="contact-topic-select"
                    ariaLabel="Contact inquiry topic"
                    value={contactTopic}
                    onChange={setContactTopic}
                    className="w-full"
                    options={[
                      { value: 'Template Clinical Feedback', label: 'Template Clinical Feedback' },
                      { value: 'Accessibility Improvement', label: 'Accessibility Improvement' },
                      { value: 'Privacy / Data Inquiry', label: 'Privacy / Data Inquiry' },
                      { value: 'Security Report (No Patient Data)', label: 'Security Report (No Patient Data)' },
                    ]}
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold mb-1">
                    Message (De-identified / General only)
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    placeholder="Describe your question or feedback without any patient identifiers..."
                    className="w-full p-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#0F6B66] text-white text-sm font-semibold"
                >
                  Save Local Inquiry Preview
                </button>
                {contactSaved && (
                  <p className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                    Saved locally in preview mode — production inbox routing activates after staging launch.
                  </p>
                )}
              </form>
            </div>
          </div>
        );

      case '/referral-programme':
        return (
          <ReferralProgrammePublicPage
            onNavigateSite={(p) => navigateSite(p)}
            onLaunchReferralsHub={() =>
              onLaunchReferralsHub ? onLaunchReferralsHub() : onLaunchClinicalApp()
            }
          />
        );

      case '/affiliate':
        return (
          <AffiliateProgrammePublicPage
            onNavigateSite={(p) => navigateSite(p)}
            onLaunchReferralsHub={() =>
              onLaunchReferralsHub ? onLaunchReferralsHub() : onLaunchClinicalApp()
            }
          />
        );

      case '/campus-ambassador':
        return (
          <CampusAmbassadorPublicPage
            onNavigateSite={(p) => navigateSite(p)}
            onLaunchReferralsHub={() =>
              onLaunchReferralsHub ? onLaunchReferralsHub() : onLaunchClinicalApp()
            }
          />
        );

      case '/growth-terms':
        return (
          <GrowthTermsPublicPage
            onNavigateSite={(p) => navigateSite(p)}
            onLaunchReferralsHub={() =>
              onLaunchReferralsHub ? onLaunchReferralsHub() : onLaunchClinicalApp()
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <div
      data-testid="public-site-surface"
      className="min-h-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] flex flex-col"
    >
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#112028]/95 backdrop-blur-xs border-b border-[#DFE7E7] dark:border-[#263B46]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => navigateSite('/')}
              className="flex items-center gap-2.5 text-left shrink-0"
            >
              <CaseQuillBrandMark variant="mark" size="sm" decorative />
              <div>
                <div className="font-headline font-bold text-sm sm:text-base leading-none">
                  CaseQuill
                </div>
                <div className="text-[10px] text-[#526571] dark:text-[#A3B4BE]">
                  Public Website
                </div>
              </div>
            </button>

            <nav aria-label="Public website navigation" className="hidden lg:flex items-center gap-1 ml-3">
              {[
                ['/', 'Home'],
                ['/how-it-works', 'How It Works'],
                ['/pricing', 'Pricing'],
                ['/templates', 'Templates'],
                ['/synthetic-demo', 'Demo'],
                ['/clinical-safety', 'Safety'],
              ].map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => navigateSite(p as SitePagePath)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activePath === p
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onOpenKnowledgeHub('/docs')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1]/60"
              >
                Help Hub
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              aria-label="Search public pages and guides"
              className="cq-press min-h-[38px] px-2.5 sm:px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
            </button>
            {onOpenSignIn && (
              <button
                type="button"
                onClick={onOpenSignIn}
                data-testid="public-site-signin-btn"
                className="cq-press min-h-[38px] px-2.5 sm:px-3.5 rounded-xl border border-[#0F6B66]/45 dark:border-[#72C8C0]/45 bg-[#E6F3F1] dark:bg-[#084E4A]/45 text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onLaunchClinicalApp()}
              className="cq-press min-h-[38px] px-3 sm:px-3.5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open App
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Quick Navigation Strip so Pricing is one tap away */}
        <nav
          aria-label="Mobile public website navigation"
          className="lg:hidden border-t border-[#DFE7E7]/70 dark:border-[#263B46]/70 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          {[
            ['/', 'Home'],
            ['/pricing', 'Pricing & Plans'],
            ['/how-it-works', 'How It Works'],
            ['/templates', 'Templates'],
            ['/synthetic-demo', 'Demo'],
            ['/clinical-safety', 'Safety'],
          ].map(([p, label]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigateSite(p as SitePagePath)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activePath === p
                  ? 'bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734]'
                  : 'text-[#526571] dark:text-[#A3B4BE] bg-[#F7F9F8] dark:bg-[#0B171D]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Instant Public Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] px-4 py-3">
            <div className="max-w-3xl mx-auto space-y-2">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-[#526571]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pages, templates, privacy policy, install guides..."
                  aria-label="Search CaseQuill public website and Knowledge Hub"
                  className="flex-1 min-h-[38px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-sm"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-2 rounded-lg hover:bg-black/5"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {searchResults.length > 0 && (
                <div className="rounded-xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] divide-y divide-[#DFE7E7] dark:divide-[#263B46]">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() =>
                        res.surface === 'docs'
                          ? onOpenKnowledgeHub(res.path)
                          : navigateSite(res.path as SitePagePath)
                      }
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#F7F9F8] dark:hover:bg-[#182A33] flex items-center justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] truncate">
                          {res.title}
                        </div>
                        <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                          {res.description}
                        </div>
                      </div>
                      <span className="font-mono-code text-[11px] text-[#0F6B66] shrink-0">
                        {res.path}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Compact Page Switcher */}
      <div className="lg:hidden border-b border-[#DFE7E7] dark:border-[#263B46] bg-white/88 dark:bg-[#112028]/88 backdrop-blur-md px-4 py-2 overflow-x-auto cq-scroller-x">
        <div className="flex items-center gap-1.5 min-w-max">
          {[
            ['/', 'Home'],
            ['/how-it-works', 'How It Works'],
            ['/pricing', 'Pricing'],
            ['/referral-programme', 'Referrals'],
            ['/affiliate', 'Affiliates'],
            ['/campus-ambassador', 'Ambassadors'],
            ['/templates', 'Templates'],
            ['/synthetic-demo', 'Demo'],
            ['/install', 'Install'],
            ['/privacy', 'Privacy'],
            ['/sitemap', 'Sitemap'],
          ].map(([p, label]) => (
            <button
              key={p}
              type="button"
              onClick={() => navigateSite(p as SitePagePath)}
              className={`cq-press px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                activePath === p
                  ? 'cq-tab-active'
                  : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-transparent text-[#526571] dark:text-[#A3B4BE]'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOpenKnowledgeHub('/docs')}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE]"
          >
            Docs
          </button>
        </div>
      </div>

      {/* Breadcrumbs + Main Content */}
      <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#526571] dark:text-[#A3B4BE]">
          {currentRoute.breadcrumbs.map((crumb, i) => (
            <React.Fragment key={crumb}>
              {i > 0 && <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />}
              <span className={i === currentRoute.breadcrumbs.length - 1 ? 'font-semibold text-[#172B36] dark:text-[#E2ECEF]' : ''}>
                {crumb}
              </span>
            </React.Fragment>
          ))}
        </nav>

        {renderPageBody()}

        {/* AEO / GEO Direct Answer, Entity Transparency & Related Internal Links */}
        <PublicRouteAeoSummaryCard
          routePath={currentRoute.path}
          onNavigateSite={(p) => navigateSite(p as SitePagePath)}
          onOpenKnowledgeHub={onOpenKnowledgeHub}
        />
      </main>

      {/* Complete Public Footer */}
      <footer className="border-t border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE7E7]/70 dark:border-[#263B46]/70">
          <div className="flex items-center gap-3">
            <CaseQuillBrandMark variant="mark" size="sm" decorative />
            <div>
              <div className="font-headline font-bold text-sm text-[#172B36] dark:text-[#E2ECEF]">
                CaseQuill
              </div>
              <div className="text-xs text-[#526571] dark:text-[#A3B4BE]">
                Capture once. Present with confidence.
              </div>
            </div>
          </div>
          <span className="text-xs font-mono-code text-[#0F6B66] dark:text-[#72C8C0]">
            casequill.in · Gate 0 Zero-AI
          </span>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2">
            <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">Product &amp; Growth</div>
            {(['/', '/product', '/how-it-works', '/features', '/pricing', '/referral-programme', '/affiliate', '/campus-ambassador', '/for-students', '/for-interns', '/future-audiences'] as SitePagePath[]).map((p) => {
              const r = publicSiteRoutes.find((x) => x.path === p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => navigateSite(p)}
                  className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]"
                >
                  {r?.breadcrumbs[r.breadcrumbs.length - 1] ?? p}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">Templates &amp; Help</div>
            {(['/templates', '/synthetic-demo', '/install', '/faq', '/help', '/changelog', '/roadmap', '/status'] as SitePagePath[]).map((p) => {
              const r = publicSiteRoutes.find((x) => x.path === p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => navigateSite(p)}
                  className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]"
                >
                  {r?.breadcrumbs[r.breadcrumbs.length - 1] ?? p}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">Trust &amp; Legal (Draft)</div>
            {(['/clinical-safety', '/privacy', '/terms', '/growth-terms', '/acceptable-use', '/data-handling', '/security', '/accessibility', '/subprocessors'] as SitePagePath[]).map((p) => {
              const r = publicSiteRoutes.find((x) => x.path === p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => navigateSite(p)}
                  className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]"
                >
                  {r?.breadcrumbs[r.breadcrumbs.length - 1] ?? p}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="font-headline font-bold text-[#172B36] dark:text-[#E2ECEF]">Surfaces</div>
            <button type="button" onClick={() => onLaunchClinicalApp()} className="block text-left font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
              Clinical Workspace (Private App)
            </button>
            <button type="button" onClick={() => onOpenKnowledgeHub('/docs')} className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]">
              Visual Knowledge Hub (/docs)
            </button>
            <button type="button" onClick={onOpenSystemStates} className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]">
              System &amp; Error States Library
            </button>
            <button type="button" onClick={() => navigateSite('/sitemap')} className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]">
              Visual Master Sitemap
            </button>
            <button type="button" onClick={() => navigateSite('/contact')} className="block text-left text-[#526571] dark:text-[#A3B4BE] hover:text-[#0F6B66]">
              Contact &amp; Inquiries
            </button>
            <PublicConsentFooterTrigger />
          </div>
        </div>
        <div className="border-t border-[#DFE7E7] dark:border-[#263B46] py-4 px-4 text-center text-[11px] text-[#526571] dark:text-[#A3B4BE] space-y-1">
          <div>
            CaseQuill · Educational Clinical Documentation Workspace · Gate 0 (Zero AI) · Legal
            policies and clinical templates are Draft v1 pending qualified review.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>
              Built by{' '}
              <a
                href="https://aryanony.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
              >
                Aaryan Gupta
              </a>
            </span>
            <a
              href="https://linkedin.com/in/aryanony/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0F6B66] dark:hover:text-[#72C8C0] hover:underline"
            >
              LinkedIn
            </a>
            <a
              href="https://t.me/+yBoyBg8jlf00ZDNl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0F6B66] dark:hover:text-[#72C8C0] hover:underline"
            >
              Official Telegram Group
            </a>
          </div>
        </div>
      </footer>

      <PublicConsentBanner currentPath={currentRoute.path} />
    </div>
  );
};

const PublicConsentFooterTrigger: React.FC = () => {
  const handleReopen = () => {
    saveAnalyticsConsentPreferences({ bannerDismissed: false }, 'site');
    window.dispatchEvent(new CustomEvent('casequill:consent-banner-open'));
  };
  return (
    <button
      type="button"
      onClick={handleReopen}
      data-testid="public-consent-manage-btn"
      className="block text-left text-[#0F6B66] dark:text-[#72C8C0] font-semibold hover:underline"
    >
      Analytics &amp; Privacy Preferences
    </button>
  );
};

const PublicConsentBanner: React.FC<{ currentPath: string }> = ({ currentPath }) => {
  const [prefs, setPrefs] = useState<AnalyticsConsentPreferences>(() =>
    readAnalyticsConsentPreferences(),
  );
  const [open, setOpen] = useState<boolean>(() => !readAnalyticsConsentPreferences().bannerDismissed);

  React.useEffect(() => {
    const onOpen = () => {
      setPrefs(readAnalyticsConsentPreferences());
      setOpen(true);
    };
    window.addEventListener('casequill:consent-banner-open', onOpen);
    return () => window.removeEventListener('casequill:consent-banner-open', onOpen);
  }, []);

  React.useEffect(() => {
    syncRouteSeoHead('site', currentPath);
  }, [currentPath]);

  React.useEffect(() => {
    if (prefs.public_analytics === 'granted') {
      trackAnalyticsEvent('page_view', 'site', {
        path: sanitizePublicPath(currentPath),
        surface: 'site',
        viewportBucket: window.innerWidth < 640 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop',
      });
    }
  }, [currentPath, prefs.public_analytics]);

  if (!open) return null;

  const handleAccept = () => {
    const next = saveAnalyticsConsentPreferences(
      { public_analytics: 'granted', bannerDismissed: true },
      'site',
    );
    setPrefs(next);
    setOpen(false);
    capturePublicAcquisitionIfConsented('site');
    trackAnalyticsEvent('page_view', 'site', {
      path: sanitizePublicPath(currentPath),
      surface: 'site',
    });
  };

  const handleEssentialOnly = () => {
    const next = saveAnalyticsConsentPreferences(
      { public_analytics: 'denied', bannerDismissed: true },
      'site',
    );
    setPrefs(next);
    setOpen(false);
  };

  const handleWithdrawAndClear = () => {
    const next = withdrawAndDeleteAllAnalyticsData('site');
    setPrefs(next);
    setOpen(false);
  };

  return (
    <aside
      aria-label="Public website analytics preferences"
      data-testid="public-consent-banner"
      className="fixed bottom-3 inset-x-3 sm:left-auto sm:right-4 sm:max-w-lg z-40 rounded-2xl bg-white dark:bg-[#112028] border border-[#0F6B66]/40 dark:border-[#72C8C0]/40 shadow-xl p-4 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Privacy-First Website Analytics (Off by Default)
          </div>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
            No third-party analytics load until you choose Accept. Optional GA4/GTM applies{' '}
            <span className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">only to this Public Website</span>{' '}
            — never to your private clinical drafts, never for ads, and never for AI (Gate 0 locked).
          </p>
          <p className="font-mono-code text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            Current status: public_analytics={prefs.public_analytics} • ad_storage=denied
          </p>
        </div>
        <button
          type="button"
          onClick={handleEssentialOnly}
          aria-label="Close and keep essential only"
          className="p-1.5 rounded-lg text-[#526571] hover:bg-[#F7F9F8] dark:hover:bg-[#182A33]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleAccept}
          data-testid="public-consent-accept-btn"
          className="min-h-[40px] px-3.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold"
        >
          Accept Public Analytics
        </button>
        <button
          type="button"
          onClick={handleEssentialOnly}
          data-testid="public-consent-deny-btn"
          className="min-h-[40px] px-3.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]"
        >
          Keep Essential Only
        </button>
        {prefs.public_analytics === 'granted' && (
          <button
            type="button"
            onClick={handleWithdrawAndClear}
            data-testid="public-consent-withdraw-btn"
            className="min-h-[40px] px-3 rounded-lg border border-[#B64A42]/40 text-xs font-semibold text-[#7A2822] dark:text-[#F29D96]"
          >
            Withdraw &amp; Delete
          </button>
        )}
      </div>
    </aside>
  );
};

const PublicRouteAeoSummaryCard: React.FC<{
  routePath: string;
  onNavigateSite: (path: string) => void;
  onOpenKnowledgeHub: (docPath?: string) => void;
}> = ({ routePath, onNavigateSite, onOpenKnowledgeHub }) => {
  const seoSpec = useMemo(() => buildRouteSeoSpec(routePath), [routePath]);

  return (
    <section
      aria-label="Quick summary and related clinical documentation guides"
      data-testid="public-aeo-summary-card"
      className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col gap-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
          Quick Summary &amp; Source Transparency
        </div>
        <span className="text-[11px] font-mono-code text-[#526571] dark:text-[#A3B4BE]">
          Status: {seoSpec.editorialStatus} • Gate 0 Zero-AI
        </span>
      </div>
      <p className="text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
        {seoSpec.directAnswerSummary}
      </p>
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <span className="font-semibold text-[#526571] dark:text-[#A3B4BE]">Related guides:</span>
        <button
          type="button"
          onClick={() => onNavigateSite('/templates/medicine-long-case')}
          className="px-2.5 py-1 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
        >
          Medicine Long Case
        </button>
        <button
          type="button"
          onClick={() => onNavigateSite('/templates/medicine-short-case')}
          className="px-2.5 py-1 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
        >
          Medicine Short Case
        </button>
        <button
          type="button"
          onClick={() => onOpenKnowledgeHub('/docs/fact-states')}
          className="px-2.5 py-1 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
        >
          9 Clinical Fact States
        </button>
        <button
          type="button"
          onClick={() => onOpenKnowledgeHub('/docs/case-sheet-and-isbar')}
          className="px-2.5 py-1 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
        >
          Source-Only ISBAR Guide
        </button>
        <button
          type="button"
          onClick={() => onNavigateSite('/install')}
          className="px-2.5 py-1 rounded-lg bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]"
        >
          Offline PWA Install
        </button>
      </div>
    </section>
  );
};
