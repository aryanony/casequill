import React, { useEffect, useMemo, useState } from 'react';
import { syncRouteSeoHead } from '../../app/src/lib/seo-head-sync.ts';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  HelpCircle,
  Lock,
  Search,
  ShieldCheck,
  Smartphone,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { CaseQuillIllustration, type IllustrationName } from '@casequill/ui';
import {
  DeterministicPipelineDiagram,
  NineFactStatesDiagram,
  OfflineSyncConflictDiagram,
  ProductEcosystemDiagram,
  PwaInstallFlowDiagram,
  RoadmapGatesDiagram,
  SecurityTrustBoundaryDiagram,
} from './components/VisualDiagrams.tsx';

const DIAGRAM_TO_ILLUSTRATION: Record<string, IllustrationName> = {
  ecosystem: 'getting-started',
  facts: 'writing-notes',
  pipeline: 'learning',
  sync: 'sync-notes',
  pwa: 'install-app',
  security: 'privacy-shield',
  roadmap: 'getting-started',
};

export interface KnowledgeHubAppProps {
  initialDocPath?: string;
  onLaunchClinicalApp: () => void;
  onOpenPublicSite: (path?: string) => void;
  onOpenSystemStates: () => void;
}

type PublicDocRole = 'visitor' | 'mbbs' | 'intern' | 'future_pg';

interface KnowledgeArticle {
  id: string;
  path: string;
  category: string;
  title: string;
  readTime: string;
  audience: string[];
  approvalStatus: string;
  diagram:
    | 'ecosystem'
    | 'facts'
    | 'pipeline'
    | 'sync'
    | 'pwa'
    | 'security'
    | 'roadmap';
  layer1Summary: string;
  layer1Takeaways: string[];
  layer2Steps: Array<{ step: string; detail: string }>;
  doItems: string[];
  dontItems: string[];
  layer3Reference: string[];
  troubleshooting: Array<{ issue: string; fix: string }>;
}

const DOC_CATEGORIES = [
  'All Categories',
  '1. Getting Started',
  '2. Core Concepts',
  '3. Capture Workflows',
  '4. Clinical Fact States',
  '5. Completeness & Gaps',
  '6. Case Sheet & ISBAR',
  '7. Presentation & Viva',
  '8. Offline & Sync',
  '9. PWA Installation',
  '10. Account & Privacy',
  '11. De-Identification',
  '12. Templates (Draft v1)',
  '13. Troubleshooting',
  '14. Glossary',
  '15. Release Notes & Roadmap',
] as const;

const ARTICLES: KnowledgeArticle[] = [
  {
    id: 'getting-started',
    path: '/docs/getting-started',
    category: '1. Getting Started',
    title: 'Getting Started with CaseQuill in 2 Minutes',
    readTime: '2 min',
    audience: ['visitor', 'mbbs', 'intern'],
    approvalStatus: 'Verified Local Workflow · Gate 0 Zero-AI',
    diagram: 'ecosystem',
    layer1Summary:
      'CaseQuill lets you inspect synthetic practice cases immediately or draft structured offline bedside cases directly in your browser without setting up an account or using AI.',
    layer1Takeaways: [
      'Open Today to start a Medicine Long Case, Short Case, or 90-Second Quick Note.',
      'Drafts save automatically in local IndexedDB on your device.',
      'Zero AI models run in CaseQuill — everything rendered comes strictly from your entries.',
    ],
    layer2Steps: [
      { step: 'Explore a Synthetic Sample', detail: 'Open CQ-SYN1-M from Today or Cases to see real structured fields, explicit gaps, and deterministic outputs.' },
      { step: 'Clone or Create a Local Draft', detail: 'Click "Clone editable copy" or "+ New Case" to practice editing facts offline.' },
      { step: 'Review Readiness & Present', detail: 'Switch to Readiness to see missing/unexamined items neutrally, then inspect Case Sheet, ISBAR, and Present tabs.' },
    ],
    doItems: [
      'Use synthetic or strictly de-identified case references (e.g., CQ-2026-04).',
      'Install the PWA to your Home Screen before starting ward postings.',
    ],
    dontItems: [
      'Do not enter real patient names, phone numbers, Aadhaar, or hospital UHIDs.',
      'Do not rely on CaseQuill as a hospital medico-legal EHR.',
    ],
    layer3Reference: [
      'Storage Engine: Dexie IndexedDB local tables (cases, sync_queue, consents, feedback, templates).',
      'Supported Case Types (Draft v1): General Medicine Long Case, General Medicine Short Case, 90-Second Quick Note.',
      'Route Scope: Private Clinical PWA operates under strict noindex isolation.',
    ],
    troubleshooting: [
      { issue: 'Drafts disappeared after switching from Safari tab to Home Screen icon', fix: 'iOS isolates Safari and Home Screen PWA storage. Export a JSON backup from Account & Privacy before migrating.' },
    ],
  },
  {
    id: 'fact-states',
    path: '/docs/fact-states',
    category: '4. Clinical Fact States',
    title: 'Understanding the 9 Explicit Clinical Fact States',
    readTime: '3 min',
    audience: ['mbbs', 'intern'],
    approvalStatus: 'Core Clinical Safety Invariant',
    diagram: 'facts',
    layer1Summary:
      'In medicine, "not examined" is completely different from "examined and normal." CaseQuill enforces 9 explicit states so blanks are never auto-printed as normal.',
    layer1Takeaways: [
      'Confirmed findings are cleanly separated from explicit omissions.',
      'Pertinent Negatives must be selected intentionally — never defaulted.',
      'Uncertain findings can be flagged "Needs Review" for senior confirmation.',
    ],
    layer2Steps: [
      { step: 'Tap any clinical field chip', detail: 'Choose Present, Pertinent Negative, Measured Value, or an explicit omission state.' },
      { step: 'Use "Not Examined" honestly', detail: 'If you could not perform funduscopy or CNS exam during rounds, mark Not Examined rather than skipping silently.' },
      { step: 'Check the Readiness Tab', detail: 'Readiness lists every Not Asked, Not Examined, and Uncertain item neutrally so you know what to verify next.' },
    ],
    doItems: [
      'Record Pertinent Negatives only after actually asking or examining the patient.',
      'Use "Uncertain / Needs Review" for borderline murmurs or unclear timelines.',
    ],
    dontItems: [
      'Never mark a whole system "Normal" without examining it.',
      'Never expect CaseQuill to auto-complete unexamined findings.',
    ],
    layer3Reference: [
      '9 States: present, negative, measured, not_asked, not_examined, pending, unable, not_applicable, uncertain.',
      'Readiness Composer rules: Missing required items and explicit omissions surface in Open Gaps without punitive grades.',
    ],
    troubleshooting: [
      { issue: 'Why does Case Sheet say "Not examined" instead of hiding the line?', fix: 'Transparent omission display prevents accidental false claims during viva presentations and shift handovers.' },
    ],
  },
  {
    id: 'case-sheet-and-isbar',
    path: '/docs/case-sheet-and-isbar',
    category: '6. Case Sheet & ISBAR',
    title: 'Deterministic Case Sheet, Source-Only ISBAR & Viva Cue Cards',
    readTime: '4 min',
    audience: ['mbbs', 'intern'],
    approvalStatus: 'Deterministic Composer · Zero AI',
    diagram: 'pipeline',
    layer1Summary:
      'Capture bedside facts once. CaseQuill deterministically renders a formatted Case Sheet, a source-only ISBAR handover, and 3/7/15-minute viva cue cards with zero AI rewriting.',
    layer1Takeaways: [
      'Every sentence traces back 1-to-1 to a structured field you entered.',
      'De-Identification Confirmation Modal inspects text before copying or printing.',
      'Dedicated A4 Print view formats cleanly onto paper or Save-as-PDF.',
    ],
    layer2Steps: [
      { step: 'Open Case Sheet or ISBAR Tab', detail: 'Review the live deterministic preview alongside explicit Open Gaps.' },
      { step: 'Switch to Present / Viva Mode', detail: 'Pick 3-minute rapid round, 7-minute short case, or 15-minute long case pacing timer.' },
      { step: 'Copy or Print Safely', detail: 'Confirm the De-ID check before copying text to clipboard or printing A4 sheets.' },
    ],
    doItems: [
      'Read the De-ID scanner highlights carefully before sharing study notes.',
      'Use Print Cue Card for pocket-sized viva rehearsal.',
    ],
    dontItems: [
      'Do not override De-ID warnings if a real patient name or phone number slipped in.',
    ],
    layer3Reference: [
      'Composer Package: @casequill/composer pure functions (composeCaseSheet, composeISBAR, composeCueCard).',
      'Zero LLM / Generative API dependency enforced by build bundle tests.',
    ],
    troubleshooting: [
      { issue: 'Clipboard copy button shows a manual shortcut hint', fix: 'Some embedded browsers block programmatic clipboard writes; select the rendered text and press Ctrl/Cmd+C.' },
    ],
  },
  {
    id: 'offline-and-sync',
    path: '/docs/offline-and-sync',
    category: '8. Offline & Sync',
    title: 'Offline Storage, JSON Backups & Conflict-Safe Sync',
    readTime: '3 min',
    audience: ['mbbs', 'intern'],
    approvalStatus: 'Local Verified · Cloud Sync Pending Staging',
    diagram: 'sync',
    layer1Summary:
      'All drafts save instantly to IndexedDB on your device. When cloud sync is enabled after staging launch, multi-device conflicts are preserved as separate copies — never silently overwritten.',
    layer1Takeaways: [
      'Offline capture works identically with Wi-Fi and mobile data turned off.',
      'Service Worker caches only static UI files — never private clinical API responses.',
      'Export full JSON backups anytime from Account & Privacy.',
    ],
    layer2Steps: [
      { step: 'Draft Offline in Wards', detail: 'Watch the subtle "Saved on this device" indicator confirm each edit.' },
      { step: 'Back Up Before Clearing Browser Data', detail: 'Use Account & Privacy → Download JSON Backup before switching phones.' },
      { step: 'Resolve Multi-Device Conflicts Explicitly', detail: 'If two devices edit the same case offline, HTTP 409 saves a conflict copy so you keep both versions.' },
    ],
    doItems: [
      'Download periodic JSON backups of important study portfolios.',
      'Clear local data when logging off a shared hospital tablet.',
    ],
    dontItems: [
      'Do not clear browser site data without exporting drafts if you are working local-only.',
    ],
    layer3Reference: [
      'Idempotency: Sync outbox entries carry UUID keys and base version numbers.',
      'Conflict Handling: HTTP 409 Conflict preserves server and local copies for explicit user resolution.',
    ],
    troubleshooting: [
      { issue: 'Storage quota warning appears in private browsing mode', fix: 'Exit Incognito/Private mode or free browser storage; bundled synthetic samples remain readable.' },
    ],
  },
  {
    id: 'pwa-installation',
    path: '/docs/pwa-installation',
    category: '9. PWA Installation',
    title: 'Install CaseQuill on iPhone, Android & Desktop',
    readTime: '2 min',
    audience: ['visitor', 'mbbs', 'intern'],
    approvalStatus: 'Verified Cross-Platform PWA',
    diagram: 'pwa',
    layer1Summary:
      'Install CaseQuill as a standalone app from your browser for distraction-free full-screen ward capture — no app store download required.',
    layer1Takeaways: [
      'Android Chrome/Edge supports one-tap Install App prompts.',
      'iPhone/iPad requires Safari → Share (□↑) → Add to Home Screen.',
      'Desktop Chrome/Edge pins CaseQuill to your Dock or Taskbar.',
    ],
    layer2Steps: [
      { step: 'Android (Chrome / Edge)', detail: 'Open CaseQuill, tap "Install" in the header or browser menu (⋮) → Install App.' },
      { step: 'iPhone / iPad (Safari)', detail: 'Open in Apple Safari (not Chrome iOS), tap Share (□↑), scroll down, tap "Add to Home Screen", and confirm.' },
      { step: 'Desktop', detail: 'Click the Install icon inside the address bar to launch a dedicated window.' },
    ],
    doItems: [
      'Open CaseQuill from the Home Screen icon consistently on iOS so IndexedDB stays in one container.',
    ],
    dontItems: [
      'Do not try to install on iOS from an in-app browser (like WhatsApp or Instagram webview); open in Safari first.',
    ],
    layer3Reference: [
      'Manifest: public/manifest.webmanifest with maskable icons and shortcuts (New Long Case, 90s Quick Note, My Cases).',
      'Service Worker: public/sw.js with non-destructive update notification banner.',
    ],
    troubleshooting: [
      { issue: 'No automatic install popup on iPhone', fix: 'Apple Safari does not support `beforeinstallprompt`; always use the Share → Add to Home Screen 5-step guide.' },
    ],
  },
  {
    id: 'privacy-and-security',
    path: '/docs/privacy-and-security',
    category: '10. Account & Privacy',
    title: 'Privacy Hygiene, De-Identification & Security Boundaries',
    readTime: '3 min',
    audience: ['visitor', 'mbbs', 'intern', 'future_pg'],
    approvalStatus: 'Draft Policy · Technical Guards Active',
    diagram: 'security',
    layer1Summary:
      'CaseQuill isolates your notes locally, blocks accidental patient identifiers before export, and prevents administrative staff from ever viewing private clinical cases.',
    layer1Takeaways: [
      'Zero advertising trackers or third-party analytics by default.',
      'De-ID regex scanner checks names, phones, emails, Aadhaar, and UHIDs.',
      'Admin Control Centre has zero endpoints to read private clinical cases.',
    ],
    layer2Steps: [
      { step: 'Use Anonymous Case References', detail: 'Keep default references like CQ-2026-01 or generic labels like "58M Dyspnoea Ward Practice".' },
      { step: 'Review Consent Toggles', detail: 'Visit Account & Privacy to inspect or withdraw optional preferences anytime.' },
      { step: 'Wipe on Shared Devices', detail: 'Use the explicit confirmation wipe control before handing back a shared computer.' },
    ],
    doItems: [
      'Double-check free-text HOPI notes for doctor or hospital names before printing.',
    ],
    dontItems: [
      'Never photograph patient wristbands or upload identifiable clinical images.',
    ],
    layer3Reference: [
      'Trust Boundaries: Public Site/Docs (indexable) vs Private PWA (noindex) vs Separate Admin Plane (noindex + RBAC + Zero Case Read).',
      'Database Isolation Design: PostgreSQL Row Level Security (auth.uid() = owner_id).',
    ],
    troubleshooting: [
      { issue: 'De-ID modal flagged a number that is actually a lab value', fix: 'Verify the highlighted token carefully; if it is a genuine non-identifying clinical value, confirm explicitly to proceed.' },
    ],
  },
  {
    id: 'roadmap-and-glossary',
    path: '/docs/roadmap-and-glossary',
    category: '15. Release Notes & Roadmap',
    title: 'Roadmap Gates & Plain-Language Clinical/Tech Glossary',
    readTime: '3 min',
    audience: ['visitor', 'mbbs', 'intern', 'future_pg'],
    approvalStatus: 'Honest Release Classification',
    diagram: 'roadmap',
    layer1Summary:
      'See exactly what works locally today, what awaits staging, legal, or clinical sign-off next, and what is explicitly Future.',
    layer1Takeaways: [
      'NOW: Offline clinical workspace, deterministic composer, public site, /docs, and local Admin preview.',
      'NEXT: Live Supabase staging, Indian legal review, faculty clinical template sign-off, and ward UAT.',
      'LATER (FUTURE): PG specialties, faculty workflows, and governed AI after Gate 1+.',
    ],
    layer2Steps: [
      { step: 'Check Approval Badges', detail: 'Look for "Draft template — clinical review pending" and "Draft — Pending Legal Review" banners.' },
      { step: 'Share Non-Patient Template Feedback', detail: 'Inside the app Learn tab or workspace sections, log missing history/exam prompts for clinical reviewers.' },
    ],
    doItems: ['Use current Draft v1 templates for structured educational practice.'],
    dontItems: ['Do not assume Future PG/AI features are live in the current release.'],
    layer3Reference: [
      'Glossary — ISBAR: Identify, Situation, Background, Assessment, Recommendation (source-only handover format).',
      'Glossary — PWA: Progressive Web App installable from browser with offline capability.',
      'Glossary — Gate 0: Architectural lock prohibiting all AI inference and model bundles.',
      'Glossary — RLS: PostgreSQL Row Level Security isolating every user row at the database engine level.',
    ],
    troubleshooting: [],
  },
];

const GLOSSARY_TERMS = [
  ['9 Fact States', 'Explicit clinical certainty choices separating Pertinent Negative from Not Examined or Not Asked.'],
  ['Gate 0 (Zero AI)', 'Strict rule ensuring zero AI generation, zero LLM calls, and 100% deterministic outputs.'],
  ['De-Identification', 'Removing direct patient identifiers (name, phone, UHID, Aadhaar) so cases remain safe educational artifacts.'],
  ['ISBAR', 'Identify, Situation, Background, Assessment, Recommendation — structured clinical handover framework.'],
  ['IndexedDB (Dexie)', 'Local browser database keeping your ward drafts saved instantly even with zero signal.'],
  ['Conflict Copy (409)', 'Separate preserved copy created if two offline devices edit the same case simultaneously.'],
];

export const KnowledgeHubApp: React.FC<KnowledgeHubAppProps> = ({
  initialDocPath = '/docs',
  onLaunchClinicalApp,
  onOpenPublicSite,
  onOpenSystemStates,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<PublicDocRole>('mbbs');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [activeArticleId, setActiveArticleId] = useState<string>(() => {
    const matched = ARTICLES.find((a) => a.path === initialDocPath);
    return matched ? matched.id : ARTICLES[0].id;
  });
  const [expandedLayer3, setExpandedLayer3] = useState<boolean>(false);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((article) => {
      const catMatch =
        selectedCategory === 'All Categories' || article.category === selectedCategory;
      const textMatch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.layer1Summary.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.layer3Reference.some((r) => r.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [searchQuery, selectedCategory]);

  const activeArticle = useMemo(
    () =>
      filteredArticles.find((a) => a.id === activeArticleId) ??
      filteredArticles[0] ??
      ARTICLES[0],
    [filteredArticles, activeArticleId],
  );

  useEffect(() => {
    syncRouteSeoHead('docs', activeArticle.path);
  }, [activeArticle.path]);

  const renderDiagram = (kind: KnowledgeArticle['diagram']) => {
    switch (kind) {
      case 'ecosystem':
        return <ProductEcosystemDiagram />;
      case 'facts':
        return <NineFactStatesDiagram />;
      case 'pipeline':
        return <DeterministicPipelineDiagram />;
      case 'sync':
        return <OfflineSyncConflictDiagram />;
      case 'pwa':
        return <PwaInstallFlowDiagram />;
      case 'security':
        return <SecurityTrustBoundaryDiagram />;
      case 'roadmap':
        return <RoadmapGatesDiagram />;
    }
  };

  return (
    <div
      data-testid="knowledge-hub-surface"
      className="min-h-screen bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] flex flex-col"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#112028]/95 backdrop-blur-xs border-b border-[#DFE7E7] dark:border-[#263B46]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] font-headline font-bold text-sm flex items-center justify-center shrink-0">
              CQ
            </div>
            <div className="min-w-0">
              <div className="font-headline font-bold text-sm sm:text-base leading-none truncate">
                CaseQuill Visual Knowledge Hub
              </div>
              <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                /docs · 3-Layer Visual Guides &amp; Troubleshooting
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenPublicSite('/')}
              className="min-h-[36px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={onLaunchClinicalApp}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold"
            >
              Open App
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Visual Hero + Instant Search + Role Learning Paths */}
        <section className="rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#E6F3F1] dark:bg-[#084E4A] text-[11px] font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                Visual-First Public Documentation
              </span>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Learn CaseQuill in 30 seconds — or dive deep when you need reference detail.
              </h1>
            </div>

            {/* Public vs Internal Documentation Boundary Notice */}
            <div className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] px-3.5 py-2.5 text-xs text-[#526571] dark:text-[#A3B4BE] max-w-xs flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#0F6B66] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Public Boundary:</strong> Internal admin runbooks, security internals, and
                legal approval registers are kept strictly outside public <code className="font-mono-code">/docs</code>.
              </span>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative max-w-2xl">
            <Search
              className="w-4 h-4 text-[#526571] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="docs-instant-search"
              aria-label="Search Knowledge Hub guides, diagrams, and glossary"
              placeholder="Search guides, 9 fact states, ISBAR, iPhone install, offline sync..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-sm focus:outline-none focus:border-[#0F6B66]"
            />
          </div>

          {/* Role-Based Public Learning Paths */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
              Choose Your Public Learning Path
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                { id: 'visitor' as PublicDocRole, title: 'Public Visitor', sub: 'Start with Ecosystem & Synthetic Demo', jump: 'getting-started' },
                { id: 'mbbs' as PublicDocRole, title: 'MBBS Student', sub: '9 Fact States → Case Sheet → Viva', jump: 'fact-states' },
                { id: 'intern' as PublicDocRole, title: 'Intern / CRRI', sub: 'Offline Sync → Quick Note → ISBAR', jump: 'offline-and-sync' },
                { id: 'future_pg' as PublicDocRole, title: 'PGs & Doctors (FUTURE)', sub: 'Planned Post-MVP Roadmap Only', jump: 'roadmap-and-glossary' },
              ].map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role.id);
                    setActiveArticleId(role.jump);
                    setSelectedCategory('All Categories');
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    selectedRole === role.id
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66]'
                  }`}
                >
                  <div className="text-xs font-bold">{role.title}</div>
                  <div className="text-[11px] text-[#364954] dark:text-[#CBD7DD] mt-0.5">{role.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Main 2-Column Visual Hub */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Rail: Categories & Articles */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
              <label htmlFor="docs-category-select" className="block text-xs font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                Browse 15 Knowledge Categories
              </label>
              <select
                id="docs-category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-xs font-semibold"
              >
                {DOC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <nav aria-label="Knowledge Hub articles" className="space-y-1.5 pt-1">
                {filteredArticles.map((article) => {
                  const active = article.id === activeArticle.id;
                  return (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => {
                        setActiveArticleId(article.id);
                        setExpandedLayer3(false);
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#E6F3F1] dark:bg-[#084E4A]/50 border-[#0F6B66] text-[#084E4A] dark:text-[#D2F2EE]'
                          : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-transparent hover:border-[#DFE7E7]'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wide text-[#364954] dark:text-[#CBD7DD]">
                        {article.category} · {article.readTime}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold mt-0.5">
                        {article.title}
                      </div>
                    </button>
                  );
                })}
                {filteredArticles.length === 0 && (
                  <p className="text-xs text-[#526571] p-2">
                    No matching articles. Clear the filter or search query to view all guides.
                  </p>
                )}
              </nav>
            </div>

            {/* Quick Glossary Widget */}
            <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-4 space-y-3">
              <div className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                Plain-Language Glossary
              </div>
              <dl className="space-y-2 text-xs">
                {GLOSSARY_TERMS.map(([term, def]) => (
                  <div key={term} className="border-b last:border-b-0 border-[#DFE7E7] dark:border-[#263B46] pb-2 last:pb-0">
                    <dt className="font-bold text-[#0F6B66] dark:text-[#72C8C0]">{term}</dt>
                    <dd className="text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-snug">{def}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>

          {/* Right Pane: 3-Layer Article Viewer */}
          <article className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-6 sm:p-8 space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFE7E7] dark:border-[#263B46] pb-5">
              <div className="space-y-2 min-w-0">
                <p className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0]">
                  {activeArticle.category} · {activeArticle.approvalStatus} · LearningResource · Gate 0 Zero-AI ·{' '}
                  <span className="text-[#526571] dark:text-[#A3B4BE]">
                    {activeArticle.readTime} read
                  </span>
                </p>
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                  {activeArticle.title}
                </h2>
              </div>
              <CaseQuillIllustration
                name={DIAGRAM_TO_ILLUSTRATION[activeArticle.diagram] ?? 'learning'}
                className="hidden sm:block w-24 h-20 shrink-0"
              />
            </header>

            {/* LAYER 1: 30-Second Visual Summary */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Layer 1 · 30-Second Visual Summary</span>
              </div>
              <p className="text-sm sm:text-base text-[#172B36] dark:text-[#E2ECEF] leading-relaxed">
                {activeArticle.layer1Summary}
              </p>
              {renderDiagram(activeArticle.diagram)}
              <div className="grid sm:grid-cols-3 gap-3">
                {activeArticle.layer1Takeaways.map((tip) => (
                  <div
                    key={tip}
                    className="rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-3 text-xs text-[#364954] dark:text-[#CBD7DD] leading-relaxed"
                  >
                    {tip}
                  </div>
                ))}
              </div>
            </section>

            {/* LAYER 2: 3–5 Minute Guided Steps + Do / Don't */}
            <section className="space-y-4 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Layer 2 · Step-by-Step Guide &amp; Clinical Hygiene</span>
              </div>

              <ol className="space-y-3">
                {activeArticle.layer2Steps.map((s, index) => (
                  <li
                    key={s.step}
                    className="flex items-start gap-3 rounded-2xl bg-[#F7F9F8] dark:bg-[#0B171D] p-4 border border-[#DFE7E7] dark:border-[#263B46]"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#0F6B66] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                        {s.step}
                      </div>
                      <p className="text-xs sm:text-sm text-[#526571] dark:text-[#A3B4BE] mt-0.5 leading-relaxed">
                        {s.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Do / Don't Cards */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/30 border border-[#059669]/30 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#065F46] dark:text-[#6EE7B7] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Do</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#064E3B] dark:text-[#D1FAE5]">
                    {activeArticle.doItems.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#DC2626]/30 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Don&apos;t</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#7F1D1D] dark:text-[#FEE2E2]">
                    {activeArticle.dontItems.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* LAYER 3: Expandable Complete Technical Reference & Troubleshooting */}
            <section className="pt-2 border-t border-[#DFE7E7] dark:border-[#263B46] space-y-3">
              <button
                type="button"
                onClick={() => setExpandedLayer3((v) => !v)}
                aria-expanded={expandedLayer3}
                data-testid="docs-toggle-layer3"
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] flex items-center justify-between text-xs sm:text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]"
              >
                <span>Layer 3 · Complete Reference &amp; Troubleshooting Details</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${expandedLayer3 ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {expandedLayer3 && (
                <div className="rounded-2xl bg-[#F7F9F8] dark:bg-[#0B171D] border border-[#DFE7E7] dark:border-[#263B46] p-5 space-y-4 text-xs sm:text-sm">
                  <div className="space-y-1.5">
                    <div className="font-bold text-[#0F6B66] dark:text-[#72C8C0]">
                      Technical Reference Notes
                    </div>
                    <ul className="space-y-1.5 text-[#364954] dark:text-[#CBD7DD]">
                      {activeArticle.layer3Reference.map((ref) => (
                        <li key={ref}>• {ref}</li>
                      ))}
                    </ul>
                  </div>

                  {activeArticle.troubleshooting.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#DFE7E7] dark:border-[#263B46]">
                      <div className="font-bold text-[#9A5B0B] dark:text-[#F0B865]">
                        Troubleshooting
                      </div>
                      {activeArticle.troubleshooting.map((t) => (
                        <div key={t.issue} className="space-y-0.5">
                          <div className="font-semibold text-[#172B36] dark:text-[#E2ECEF]">
                            {t.issue}
                          </div>
                          <p className="text-[#526571] dark:text-[#A3B4BE]">{t.fix}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                <button
                  type="button"
                  onClick={onLaunchClinicalApp}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0F6B66] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>Try This in Clinical Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSystemStates}
                  className="text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:underline"
                >
                  Inspect System &amp; Error Recovery States →
                </button>
              </div>
            </section>
          </article>
        </div>
      </main>
    </div>
  );
};
