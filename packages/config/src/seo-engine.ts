/**
 * CaseQuill Master SEO, Technical SEO, GEO, AEO, AIO, AMO, SMO, AIX, AX & Marketing Engine (Stage 13).
 *
 * Single source of truth for:
 * - Accurate, non-overlapping acronym & discipline glossary
 * - Page-wise SEO, OpenGraph, Twitter/X, hreflang & canonical specifications for all 35 public routes
 * - Schema.org JSON-LD graph generation (Organization, WebSite, WebApplication, BreadcrumbList, FAQPage, HowTo, LearningResource)
 * - XSS-safe JSON-LD serialization
 * - India-first & international medical-education keyword cluster registry (honestly marked research estimates)
 * - Automated Technical SEO, Indexing Boundary & Honesty Auditor
 *
 * STRICT CREDIBILITY & PRIVACY GUARANTEES:
 * - NEVER fabricates clinical reviewers, ratings (aggregateRating), awards, testimonials, or live traffic numbers.
 * - Strictly isolates Private Clinical App (/app/*) and Admin (/admin) as `noindex, nofollow` and excludes them from sitemaps & llms.txt.
 * - Gate 0 Zero-AI remains 100% preserved inside the clinical product; GEO/AEO/AIX/AX apply strictly to public educational discoverability.
 */

import {
  PRIVATE_APP_ORIGIN,
  PRODUCT_ROUTE_REGISTRY,
  PUBLIC_SITE_ORIGIN,
  getSitemapEligibleRoutes,
  type ProductRouteDefinition,
} from './route-registry.ts';

export interface DisciplineGlossaryEntry {
  acronym: string;
  fullName: string;
  applicableScopeForCaseQuill: string;
  activeStatus: 'Active Now' | 'Pre-Launch Ready' | 'Future (Gated)';
  boundariesAndNonOverlap: string;
}

export const OPTIMIZATION_DISCIPLINE_GLOSSARY: ReadonlyArray<DisciplineGlossaryEntry> = [
  {
    acronym: 'SEO',
    fullName: 'Search Engine Optimization (Technical, On-Page, Off-Page)',
    applicableScopeForCaseQuill:
      'Organic search discoverability for public marketing pages (casequill.in) and Knowledge Hub (/docs) across Google & Bing.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Strictly excludes private clinical app (app.casequill.in) and Admin (admin.casequill.in) via noindex/robots rules.',
  },
  {
    acronym: 'Local SEO',
    fullName: 'Local & Institutional Search Optimization',
    applicableScopeForCaseQuill:
      'Only where genuinely relevant: India-first MBBS medical college ecosystem (NMC/CBME terminology, CRRI, Indian ward round norms). No fake Google Business Profile locations.',
    activeStatus: 'Pre-Launch Ready',
    boundariesAndNonOverlap:
      'Applies to India-specific curriculum language & regional partnerships, never fake city doorway pages.',
  },
  {
    acronym: 'International SEO',
    fullName: 'International / Multi-Region Search Optimization',
    applicableScopeForCaseQuill:
      'Clean en-IN primary hreflang with en / x-default fallback so UK/Commonwealth/global medical students searching ISBAR & clinical clerkship tools can discover CaseQuill.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Uses hreflang signals without duplicating thin translated pages until localized curriculum templates exist.',
  },
  {
    acronym: 'GEO',
    fullName: 'Generative Engine Optimization',
    applicableScopeForCaseQuill:
      'Optimizing CaseQuill public pages, entity definitions, and structured guides so generative systems (Google AI Overviews, ChatGPT Search, Perplexity, Gemini, Copilot) cite CaseQuill accurately.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Focuses on verifiable facts, entity consistency, and llms.txt — never fabricated medical citations or fake authority.',
  },
  {
    acronym: 'AEO',
    fullName: 'Answer Engine Optimization',
    applicableScopeForCaseQuill:
      'Concise 40–60 word direct answers, structured FAQPage & HowTo Schema.org markup, and clear clinical documentation definitions on public guides.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Complements GEO with snippet-ready Q&A blocks strictly limited to documentation workflow education (non-diagnostic).',
  },
  {
    acronym: 'AIO / LLMO',
    fullName: 'AI Optimization / Large Language Model Optimization',
    applicableScopeForCaseQuill:
      'Consolidated operational layer ensuring public documentation, llms.txt, llms-full.txt, and JSON-LD entity graphs accurately describe CaseQuill scope (Gate 0 Zero-AI, 9 explicit fact states).',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Unified with GEO/AEO to prevent duplicate work; governs how external AI search engines understand CaseQuill, NOT in-app AI.',
  },
  {
    acronym: 'AIX',
    fullName: 'AI Experience Optimization',
    applicableScopeForCaseQuill:
      'Ensuring users arriving from AI answers (ChatGPT/Perplexity/Google AI Mode) land on transparent, citation-backed pages with instant synthetic demo access and honest Gate 0 / Draft v1 disclosures.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Optimizes the human experience of discovering CaseQuill via AI search; keeps clinical workspace 100% deterministic without AI.',
  },
  {
    acronym: 'AX',
    fullName: 'Agent / Answer Experience Optimization',
    applicableScopeForCaseQuill:
      'Read-only machine-readable public surfaces (JSON-LD, llms.txt, sitemap.xml, OpenAPI health) so discovery/research agents read accurate public product facts cleanly.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Strict security boundary: autonomous external agents have ZERO access to private clinical drafts, auth flows, or Admin.',
  },
  {
    acronym: 'SXO',
    fullName: 'Search Experience Optimization',
    applicableScopeForCaseQuill:
      'Combining search intent fulfillment with fast Core Web Vitals, mobile-first legibility, zero intrusive popups, and frictionless Try Synthetic Demo → Start Local Case conversion.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Bridges organic rankings and product UX without dark patterns or gated popups.',
  },
  {
    acronym: 'AMO',
    fullName: 'App Marketing & PWA Distribution Optimization',
    applicableScopeForCaseQuill:
      'Optimizing web-to-PWA installation conversion (Web App Manifest metadata, /install landing page, 5-step iOS Home Screen guide, Android Chromium install prompts).',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Covers PWA install marketing today; separates cleanly from native app-store ASO.',
  },
  {
    acronym: 'ASO',
    fullName: 'App Store Optimization',
    applicableScopeForCaseQuill:
      'Deferred until actual Google Play Store / Apple App Store native or Capacitor wrapper distribution is shipped.',
    activeStatus: 'Future (Gated)',
    boundariesAndNonOverlap:
      'Never publishes fake store ratings or store badges prior to real store listings.',
  },
  {
    acronym: 'SMO',
    fullName: 'Social Media Optimization',
    applicableScopeForCaseQuill:
      'Rich OpenGraph & Twitter/X cards (og-card.svg), shareable visual medical workflow diagrams, and professional distribution across YouTube, LinkedIn, Instagram/Telegram MBBS study communities.',
    activeStatus: 'Active Now',
    boundariesAndNonOverlap:
      'Strictly educational and de-identified; zero patient stories or engagement bait.',
  },
];

export type SearchIntent = 'informational' | 'commercial' | 'navigational' | 'transactional';

export interface KeywordClusterEntry {
  id: string;
  clusterName: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  regionFocus: 'India-First' | 'India + International' | 'International';
  audience: string;
  intent: SearchIntent;
  funnelStage: 'TOFU' | 'MOFU' | 'BOFU';
  targetRoute: string;
  aeoQuestion: string;
  estimatedDifficulty: 'Low' | 'Medium' | 'High';
  priority: 'P0' | 'P1' | 'P2';
  status: 'Mapped to Active Page' | 'Planned Content Guide' | 'Future Audience';
}

export const CASEQUILL_KEYWORD_CLUSTERS: ReadonlyArray<KeywordClusterEntry> = [
  {
    id: 'kw_med_long_case',
    clusterName: 'General Medicine Long Case Format',
    primaryKeyword: 'medicine long case presentation format mbbs',
    secondaryKeywords: [
      'general medicine long case sheet format india',
      'how to write medicine long case history and examination',
      'mbbs final year medicine long case template',
      'cbme medicine long case checklist',
    ],
    regionFocus: 'India-First',
    audience: '3rd & Final Year MBBS Students',
    intent: 'informational',
    funnelStage: 'TOFU',
    targetRoute: '/templates/medicine-long-case',
    aeoQuestion: 'What is the standard General Medicine Long Case presentation format for MBBS students in India?',
    estimatedDifficulty: 'Medium',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_med_short_case',
    clusterName: 'General Medicine Short Case Examination',
    primaryKeyword: 'medicine short case examination format mbbs',
    secondaryKeywords: [
      'mbbs clinical short case presentation tips',
      'bedside short case checklist general medicine',
      '3 minute short case presentation structure',
    ],
    regionFocus: 'India-First',
    audience: 'MBBS Students (Ward Postings & Practicals)',
    intent: 'informational',
    funnelStage: 'TOFU',
    targetRoute: '/templates/medicine-short-case',
    aeoQuestion: 'How do you structure a General Medicine Short Case bedside examination and presentation?',
    estimatedDifficulty: 'Low',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_isbar_handover',
    clusterName: 'ISBAR Clinical Handover & Intern Rounds',
    primaryKeyword: 'isbar clinical handover template for medical interns',
    secondaryKeywords: [
      'isbar handover format hospital ward india',
      'crri intern ward handover structure',
      'source only isbar summary generator offline',
      'isbar medical communication example',
    ],
    regionFocus: 'India + International',
    audience: 'CRRI Interns & Junior Residents',
    intent: 'commercial',
    funnelStage: 'MOFU',
    targetRoute: '/docs/case-sheet-and-isbar',
    aeoQuestion: 'How does source-only ISBAR clinical handover drafting work without AI fabrication?',
    estimatedDifficulty: 'Medium',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_offline_ward_notes',
    clusterName: 'Offline Clinical Note-Taking PWA',
    primaryKeyword: 'offline medical case note taking app for students',
    secondaryKeywords: [
      'ward note taking app works without internet',
      'clinical case sheet pwa iphone android',
      'offline clinical documentation study tool',
      'medical student bedside notes app india',
    ],
    regionFocus: 'India + International',
    audience: 'MBBS Students & CRRI Interns',
    intent: 'transactional',
    funnelStage: 'BOFU',
    targetRoute: '/install',
    aeoQuestion: 'Which medical student clinical case note-taking workspace works completely offline in hospital wards?',
    estimatedDifficulty: 'Low',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_clinical_honesty_states',
    clusterName: 'Negative vs Not Examined Clinical Honesty',
    primaryKeyword: 'difference between negative and not examined clinical documentation',
    secondaryKeywords: [
      'avoiding false normal in medical case sheet',
      'how to document unexamined signs in viva',
      'explicit clinical fact states medical education',
    ],
    regionFocus: 'India + International',
    audience: 'MBBS Students, Interns & Clinical Educators',
    intent: 'informational',
    funnelStage: 'TOFU',
    targetRoute: '/docs/fact-states',
    aeoQuestion: 'Why should medical students separate Confirmed Absent (Negative) from Not Examined or Not Asked in a case sheet?',
    estimatedDifficulty: 'Low',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_viva_cue_cards',
    clusterName: 'Clinical Viva & Ward Presentation Pacing',
    primaryKeyword: 'medical viva case presentation cue card structure',
    secondaryKeywords: [
      'how to present long case in 7 minutes mbbs',
      'ward rounds case presentation format india',
      'clinical viva preparation tool medical students',
    ],
    regionFocus: 'India-First',
    audience: 'MBBS Students Preparing for Practicals',
    intent: 'commercial',
    funnelStage: 'MOFU',
    targetRoute: '/for-students',
    aeoQuestion: 'How can MBBS students pace a Medicine Long Case presentation for 3, 7, or 15-minute ward rounds?',
    estimatedDifficulty: 'Low',
    priority: 'P1',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_crri_quick_note',
    clusterName: 'CRRI 90-Second Bedside Quick Notes',
    primaryKeyword: 'crri internship bedside notes workflow india',
    secondaryKeywords: [
      '90 second clinical quick note format',
      'fast ward round notes for medical interns',
      'convert quick ward notes into full case sheet',
    ],
    regionFocus: 'India-First',
    audience: 'CRRI / Compulsory Rotating Medical Interns',
    intent: 'commercial',
    funnelStage: 'MOFU',
    targetRoute: '/for-interns',
    aeoQuestion: 'How can CRRI interns capture rapid bedside findings in 90 seconds and expand them into a full Case Sheet later?',
    estimatedDifficulty: 'Low',
    priority: 'P1',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_deid_student_privacy',
    clusterName: 'De-Identified Medical Case Study Privacy',
    primaryKeyword: 'how to de-identify patient case presentation mbbs',
    secondaryKeywords: [
      'medical student case sheet privacy checklist india',
      'remove patient identifiers before printing case sheet',
      'dpdp medical education notes privacy best practices',
    ],
    regionFocus: 'India + International',
    audience: 'MBBS Students, Interns & Medical Colleges',
    intent: 'informational',
    funnelStage: 'MOFU',
    targetRoute: '/clinical-safety',
    aeoQuestion: 'What patient identifiers should medical students remove before exporting or printing a practice case sheet?',
    estimatedDifficulty: 'Low',
    priority: 'P1',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_zero_ai_docs',
    clusterName: 'Non-AI Deterministic Medical Study Tools',
    primaryKeyword: 'clinical documentation practice tool without ai',
    secondaryKeywords: [
      'deterministic case sheet generator medical students',
      'no ai medical note organizer offline',
      'safe clinical documentation learning software',
    ],
    regionFocus: 'India + International',
    audience: 'Students, Faculty & Privacy-Conscious Institutions',
    intent: 'commercial',
    funnelStage: 'BOFU',
    targetRoute: '/features',
    aeoQuestion: 'Does CaseQuill use AI to write clinical notes or suggest medical diagnoses?',
    estimatedDifficulty: 'Low',
    priority: 'P1',
    status: 'Mapped to Active Page',
  },
  {
    id: 'kw_brand_casequill',
    clusterName: 'Brand & Product Navigation',
    primaryKeyword: 'casequill clinical documentation workspace',
    secondaryKeywords: [
      'casequill app',
      'casequill synthetic demo',
      'casequill pwa install iphone',
    ],
    regionFocus: 'India + International',
    audience: 'Returning & Branded Searchers',
    intent: 'navigational',
    funnelStage: 'BOFU',
    targetRoute: '/',
    aeoQuestion: 'What is CaseQuill and who is it built for?',
    estimatedDifficulty: 'Low',
    priority: 'P0',
    status: 'Mapped to Active Page',
  },
];

export interface RouteSeoSpec {
  id: string;
  path: string;
  surface: ProductRouteDefinition['surface'];
  title: string;
  description: string;
  canonicalUrl: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType: 'website' | 'article';
  ogImage: string;
  locale: string;
  hreflangs: Array<{ lang: string; href: string }>;
  primaryKeyword: string;
  intent: SearchIntent;
  directAnswerSummary: string;
  editorialStatus: string;
  schemaTypes: string[];
}

const ROUTE_DIRECT_ANSWERS: Record<string, { primaryKeyword: string; intent: SearchIntent; answer: string }> = {
  '/': {
    primaryKeyword: 'clinical case documentation workspace for mbbs students',
    intent: 'transactional',
    answer:
      'CaseQuill is a mobile-first, offline-capable clinical documentation, Case Sheet, source-only ISBAR handover, and viva presentation workspace for Indian MBBS students and CRRI interns. It uses 9 explicit clinical fact states and runs deterministically without AI (Gate 0).',
  },
  '/how-it-works': {
    primaryKeyword: 'how structured bedside clinical documentation works',
    intent: 'informational',
    answer:
      'CaseQuill follows a 4-step deterministic workflow: choose a Long Case, Short Case, or 90-Second Quick Note; mark each finding with one of 9 honest certainty states; review unexamined or missing items neutrally; and render printable Case Sheets, ISBAR handovers, and timed viva cue cards.',
  },
  '/features': {
    primaryKeyword: 'clinical documentation workspace without ai',
    intent: 'commercial',
    answer:
      'CaseQuill combines 9 explicit clinical fact states, offline IndexedDB drafting, conflict-preserving sync, built-in de-identification checks, and deterministic A4 Case Sheet, ISBAR, and viva cue card generation — with zero AI generation or diagnostic claims.',
  },
  '/pricing': {
    primaryKeyword: 'casequill pricing plans india mbbs medical notes app',
    intent: 'commercial',
    answer:
      'CaseQuill is free forever on your own device (up to 15 active cases and portable SHA-256 JSON backups). Optional encrypted cloud storage, cross-device sync, and automated restore points start at ₹49/month (Starter), ₹149/month (Plus), and ₹299/month (Pro) with clear annual discounts.',
  },
  '/for-students': {
    primaryKeyword: 'mbbs clinical case presentation study workspace',
    intent: 'commercial',
    answer:
      'MBBS students use CaseQuill during ward postings and practical prep to document de-identified Medicine Long and Short cases offline, track unexamined systems honestly, and rehearse 3, 7, or 15-minute viva presentations.',
  },
  '/for-interns': {
    primaryKeyword: 'crri intern bedside quick notes and isbar handover',
    intent: 'commercial',
    answer:
      'CRRI interns capture rapid bedside findings offline in 90 seconds, upgrade Quick Notes into full Long Cases without retyping, and format source-only ISBAR handovers with explicit missing-information flags.',
  },
  '/templates/medicine-long-case': {
    primaryKeyword: 'general medicine long case format mbbs india',
    intent: 'informational',
    answer:
      'The CaseQuill General Medicine Long Case template (Draft v1 — clinical review pending) organizes presenting complaints, history of present illness, systemic history, general physical examination, systemic exam, investigations, and learner-written summary using 9 explicit clinical fact states.',
  },
  '/templates/medicine-short-case': {
    primaryKeyword: 'general medicine short case examination checklist mbbs',
    intent: 'informational',
    answer:
      'The CaseQuill General Medicine Short Case template (Draft v1 — clinical review pending) focuses on rapid bedside general examination, targeted systemic signs, confirmed pertinent negatives, and concise 3-minute viva cue cards.',
  },
  '/install': {
    primaryKeyword: 'install offline medical notes pwa iphone android',
    intent: 'transactional',
    answer:
      'Install CaseQuill as a Progressive Web App on Android Chrome/Edge via the native Install prompt, or on iPhone/iPad Safari via Share → Add to Home Screen for full-screen offline clinical note drafting.',
  },
  '/faq': {
    primaryKeyword: 'casequill faq offline clinical documentation zero ai',
    intent: 'informational',
    answer:
      'CaseQuill is an educational clinical documentation workspace with AI permanently disabled (Gate 0). Blank fields never convert to normal, drafts save offline in IndexedDB, and de-identification checks guard every copy or export.',
  },
  '/docs/fact-states': {
    primaryKeyword: '9 clinical fact states negative vs not examined',
    intent: 'informational',
    answer:
      'CaseQuill enforces 9 distinct clinical fact states — Present, Negative, Not Entered, Not Asked, Not Examined, Not Available, Not Applicable, Needs Review, and Conflicting — preventing blank fields from ever falsely printing as normal or NAD.',
  },
  '/docs/case-sheet-and-isbar': {
    primaryKeyword: 'deterministic case sheet and source-only isbar handover',
    intent: 'informational',
    answer:
      'Every Case Sheet, ISBAR handover, and viva cue card in CaseQuill is deterministically formatted directly from the exact entries you recorded, explicitly listing gaps rather than filling them with AI assumptions.',
  },
  '/referral-programme': {
    primaryKeyword: 'casequill student referral programme mbbs reward',
    intent: 'commercial',
    answer:
      'Verified CaseQuill students can invite batchmates with a personal code or QR card. Friends receive a 7-day Plus preview with no payment card required, and referrers earn ₹49 non-withdrawable subscription wallet credit once the friend completes a verified paid subscription.',
  },
  '/affiliate': {
    primaryKeyword: 'casequill affiliate partner programme medical creators',
    intent: 'commercial',
    answer:
      'Medical educators, MBBS content creators, and student communities earn transparent net revenue commissions (starting at 20% for Standard Affiliates for 6 months, excluding GST, refunds, and wallet credits) through tracked links and authorised coupons.',
  },
  '/campus-ambassador': {
    primaryKeyword: 'casequill medical college campus ambassador programme india',
    intent: 'commercial',
    answer:
      'MBBS students and CRRI interns can apply to become CaseQuill Campus Ambassadors, host voluntary workflow walkthroughs, earn 15% eligible commission, and unlock a verified certificate upon genuine completion—with zero MLM recruitment chains.',
  },
  '/growth-terms': {
    primaryKeyword: 'casequill growth referral affiliate terms draft',
    intent: 'informational',
    answer:
      'Draft v1.0 growth rules covering 30-day attribution windows, anti-self-referral protections, 14-day refund hold reversals, non-withdrawable wallet limits, and advertising disclosures pending Indian legal counsel review.',
  },
};

export const PUBLIC_AEO_FAQS: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'What is CaseQuill and who is it built for?',
    answer:
      'CaseQuill is a mobile-first, offline-capable clinical documentation, learning, and presentation workspace designed for Indian MBBS students and CRRI interns. It structures de-identified practice cases into Case Sheets, source-only ISBAR handovers, and timed viva cue cards.',
  },
  {
    question: 'Does CaseQuill use AI to write case notes or diagnose patients?',
    answer:
      'No. CaseQuill operates under Gate 0 (Zero AI). No AI model is bundled or called, and CaseQuill never generates diagnoses, differentials, or prescriptions. Every output is deterministically formatted strictly from the facts you enter.',
  },
  {
    question: 'Why does CaseQuill separate Negative from Not Examined or Not Asked?',
    answer:
      'In bedside clinical documentation and vivas, leaving an item blank does not mean it was normal. CaseQuill uses 9 explicit clinical fact states so unexamined or unasked items stay transparently marked instead of falsely printing as normal or NAD.',
  },
  {
    question: 'Does CaseQuill work offline inside hospital wards without mobile signal?',
    answer:
      'Yes. CaseQuill is an offline-first Progressive Web App backed by local IndexedDB storage. Drafts save immediately on your phone or laptop without internet access and can be exported anytime as JSON or printable A4 sheets.',
  },
  {
    question: 'Should I enter real patient names, phone numbers, or UHIDs into CaseQuill?',
    answer:
      'No. CaseQuill is an educational documentation workspace for synthetic or strictly de-identified learning cases, not a hospital EHR. Built-in de-identification checks warn and block accidental patient identifiers before copy or print.',
  },
  {
    question: 'Are CaseQuill templates and legal policies clinically and legally finalized?',
    answer:
      'Current General Medicine templates are explicitly labeled Draft v1 (clinical review pending) and public legal policies are Draft v1.0 awaiting qualified Indian clinical and legal sign-off prior to public launch.',
  },
];

export function buildRouteSeoSpec(
  routePath: string,
  origin = PUBLIC_SITE_ORIGIN,
): RouteSeoSpec {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const normalizedPath = routePath === '/' ? '/' : routePath.replace(/\/+$/, '');
  const found =
    PRODUCT_ROUTE_REGISTRY.find((r) => r.path === normalizedPath) ??
    PRODUCT_ROUTE_REGISTRY[0];

  const isPublicIndexable = found.indexable && (found.surface === 'site' || found.surface === 'docs');
  const canonicalUrl =
    isPublicIndexable
      ? found.path === '/'
        ? `${cleanOrigin}/`
        : `${cleanOrigin}${found.path}`
      : `${PRIVATE_APP_ORIGIN}${found.path}`;

  const directMeta = ROUTE_DIRECT_ANSWERS[found.path];
  const ogType: 'website' | 'article' =
    found.surface === 'docs' || found.path.startsWith('/templates/') ? 'article' : 'website';

  const schemaTypes: string[] = [];
  if (isPublicIndexable) {
    schemaTypes.push('Organization', 'WebSite', 'BreadcrumbList');
    if (
      found.path === '/' ||
      found.path === '/product' ||
      found.path === '/features' ||
      found.path === '/pricing'
    ) {
      schemaTypes.push('SoftwareApplication');
    }
    if (
      found.path === '/' ||
      found.path === '/faq' ||
      found.path === '/clinical-safety' ||
      found.path === '/pricing'
    ) {
      schemaTypes.push('FAQPage');
    }
    if (found.path === '/install' || found.path === '/docs/pwa-installation' || found.path === '/how-it-works') {
      schemaTypes.push('HowTo');
    }
    if (found.surface === 'docs' || found.path.startsWith('/templates/')) {
      schemaTypes.push('LearningResource');
    }
  }

  return {
    id: found.id,
    path: found.path,
    surface: found.surface,
    title: found.title,
    description: found.description,
    canonicalUrl,
    robots: isPublicIndexable ? 'index, follow' : 'noindex, nofollow',
    ogType,
    ogImage: `${cleanOrigin}/og-image.png`,
    locale: 'en_IN',
    hreflangs: isPublicIndexable
      ? [
          { lang: 'en-IN', href: canonicalUrl },
          { lang: 'en', href: canonicalUrl },
          { lang: 'x-default', href: canonicalUrl },
        ]
      : [],
    primaryKeyword: directMeta?.primaryKeyword ?? `${found.breadcrumbs[found.breadcrumbs.length - 1]?.toLowerCase() ?? 'casequill'} casequill`,
    intent: directMeta?.intent ?? (found.surface === 'docs' ? 'informational' : 'commercial'),
    directAnswerSummary: directMeta?.answer ?? found.description,
    editorialStatus: found.approvalBadge ?? found.status,
    schemaTypes,
  };
}

/**
 * Builds a verified, zero-fabrication Schema.org JSON-LD @graph for any public CaseQuill route.
 * Returns null for private/admin/system noindex routes.
 */
export function buildRouteJsonLdGraph(
  routePath: string,
  origin = PUBLIC_SITE_ORIGIN,
): Record<string, unknown> | null {
  const spec = buildRouteSeoSpec(routePath, origin);
  if (spec.robots !== 'index, follow') {
    return null;
  }

  const cleanOrigin = origin.replace(/\/+$/, '');
  const found =
    PRODUCT_ROUTE_REGISTRY.find((r) => r.path === spec.path) ??
    PRODUCT_ROUTE_REGISTRY[0];

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Organization',
      '@id': `${cleanOrigin}/#organization`,
      name: 'CaseQuill',
      url: `${cleanOrigin}/`,
      logo: `${cleanOrigin}/brand/casequill-mark.png`,
      description:
        'Educational clinical documentation, deterministic Case Sheet, ISBAR handover, and viva learning workspace for Indian medical students and interns. Gate 0 Zero-AI.',
      areaServed: {
        '@type': 'Country',
        name: 'India',
      },
      knowsAbout: [
        'Clinical Case Presentation',
        'General Medicine Long Case Documentation',
        'ISBAR Clinical Handover',
        'Offline Medical Education PWA',
        'De-Identified Clinical Learning Notes',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${cleanOrigin}/#website`,
      name: 'CaseQuill',
      url: `${cleanOrigin}/`,
      inLanguage: 'en-IN',
      publisher: { '@id': `${cleanOrigin}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${cleanOrigin}/docs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: found.breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb,
        item: index === found.breadcrumbs.length - 1 ? spec.canonicalUrl : `${cleanOrigin}/`,
      })),
    },
  ];

  if (spec.schemaTypes.includes('SoftwareApplication')) {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${cleanOrigin}/#software`,
      name: 'CaseQuill',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web, Android Chrome PWA, iOS Safari PWA, Windows, macOS, Linux',
      url: `${cleanOrigin}/`,
      image: `${cleanOrigin}/og-image.png`,
      description:
        'Mobile-first, offline-capable clinical case documentation workspace with 9 explicit clinical fact states, deterministic Case Sheet, source-only ISBAR handover, and viva cue cards. AI disabled (Gate 0).',
      isAccessibleForFree: true,
      offers:
        found.path === '/pricing'
          ? [
              {
                '@type': 'Offer',
                name: 'Free Local-First',
                price: '0',
                priceCurrency: 'INR',
                url: `${cleanOrigin}/pricing`,
              },
              {
                '@type': 'Offer',
                name: 'Starter Monthly',
                price: '49',
                priceCurrency: 'INR',
                url: `${cleanOrigin}/pricing`,
              },
              {
                '@type': 'Offer',
                name: 'Plus Monthly',
                price: '149',
                priceCurrency: 'INR',
                url: `${cleanOrigin}/pricing`,
              },
              {
                '@type': 'Offer',
                name: 'Pro Monthly',
                price: '299',
                priceCurrency: 'INR',
                url: `${cleanOrigin}/pricing`,
              },
            ]
          : {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'INR',
            },
      publisher: { '@id': `${cleanOrigin}/#organization` },
      featureList: [
        '9 Explicit Clinical Fact States (Negative separated from Not Examined)',
        'Offline-First IndexedDB Bedside Capture',
        'Deterministic Case Sheet, Source-Only ISBAR & Timed Viva Cue Cards',
        'Built-in De-Identification Check Before Copy or Print',
        'Gate 0 Zero-AI Deterministic Architecture',
      ],
    });
  }

  if (spec.schemaTypes.includes('FAQPage')) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: PUBLIC_AEO_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  if (spec.schemaTypes.includes('HowTo')) {
    const isInstall = spec.path === '/install' || spec.path === '/docs/pwa-installation';
    graph.push({
      '@type': 'HowTo',
      name: isInstall
        ? 'How to Install CaseQuill Offline PWA on iPhone, Android & Desktop'
        : 'How to Capture and Present a Structured Bedside Clinical Case in CaseQuill',
      description: spec.directAnswerSummary,
      step: isInstall
        ? [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Open CaseQuill in Safari (iOS) or Chrome/Edge (Android/Desktop)',
              text: 'Navigate to CaseQuill in your mobile or desktop browser.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Trigger Add to Home Screen or Install Prompt',
              text: 'On Android/Desktop tap Install App. On iPhone/iPad Safari tap Share and select Add to Home Screen.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Launch Standalone Offline Workspace',
              text: 'Open CaseQuill from your Home Screen to draft structured cases offline in local IndexedDB storage.',
            },
          ]
        : [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Choose a Case Template',
              text: 'Select General Medicine Long Case, Short Case, or 90-Second Quick Note.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Record Honest Finding States',
              text: 'Mark each finding Present, Negative, Not Examined, Not Asked, or Needs Review without blank-to-normal assumptions.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Review Gaps & Generate Outputs',
              text: 'Inspect open items in Readiness, confirm de-identification, and print or present your deterministic Case Sheet, ISBAR, or viva cue card.',
            },
          ],
    });
  }

  if (spec.schemaTypes.includes('LearningResource')) {
    graph.push({
      '@type': 'LearningResource',
      name: spec.title,
      description: spec.description,
      url: spec.canonicalUrl,
      inLanguage: 'en-IN',
      educationalLevel: 'MBBS Undergraduate & CRRI Medical Intern',
      learningResourceType: spec.path.startsWith('/templates/')
        ? 'Clinical Documentation Template (Draft v1)'
        : 'Visual Educational Guide',
      isAccessibleForFree: true,
      author: { '@id': `${cleanOrigin}/#organization` },
      publisher: { '@id': `${cleanOrigin}/#organization` },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * XSS-safe JSON-LD serializer escaping `<`, `>`, and `&` inside script blocks.
 */
export function serializeJsonLdSafe(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export interface TechnicalSeoAuditResult {
  score: number;
  totalPublicRoutes: number;
  totalPrivateNoindexRoutes: number;
  passedChecks: number;
  totalChecks: number;
  issues: Array<{ routePath: string; severity: 'error' | 'warning'; message: string }>;
  routeSpecs: RouteSeoSpec[];
}

/**
 * Pure automated Technical SEO, Structured Data, Indexing Boundary & Credibility Auditor.
 */
export function auditTechnicalSeoHealth(origin = PUBLIC_SITE_ORIGIN): TechnicalSeoAuditResult {
  const publicRoutes = getSitemapEligibleRoutes();
  const privateRoutes = PRODUCT_ROUTE_REGISTRY.filter((r) => !r.indexable);
  const issues: TechnicalSeoAuditResult['issues'] = [];
  const routeSpecs: RouteSeoSpec[] = [];

  let totalChecks = 0;
  let passedChecks = 0;

  const check = (ok: boolean, routePath: string, severity: 'error' | 'warning', message: string) => {
    totalChecks += 1;
    if (ok) {
      passedChecks += 1;
    } else {
      issues.push({ routePath, severity, message });
    }
  };

  for (const route of publicRoutes) {
    const spec = buildRouteSeoSpec(route.path, origin);
    routeSpecs.push(spec);

    check(spec.title.length >= 20 && spec.title.length <= 85, route.path, 'warning', `Title length (${spec.title.length}) outside recommended range.`);
    check(spec.description.length >= 70 && spec.description.length <= 210, route.path, 'warning', `Description length (${spec.description.length}) outside snippet target.`);
    check(spec.canonicalUrl.startsWith(origin.replace(/\/+$/, '')), route.path, 'error', 'Canonical URL must match public site origin.');
    check(spec.robots === 'index, follow', route.path, 'error', 'Public sitemap route must be index, follow.');

    const graph = buildRouteJsonLdGraph(route.path, origin);
    const serialized = graph ? serializeJsonLdSafe(graph) : '';
    check(Boolean(graph && Array.isArray(graph['@graph'])), route.path, 'error', 'Missing Schema.org JSON-LD graph.');
    check(!serialized.includes('aggregateRating'), route.path, 'error', 'Fabricated aggregateRating detected.');
  }

  for (const priv of privateRoutes) {
    const spec = buildRouteSeoSpec(priv.path, origin);
    check(spec.robots === 'noindex, nofollow', priv.path, 'error', 'Private/Admin/System route MUST enforce noindex, nofollow.');
    check(!priv.includeInSitemap, priv.path, 'error', 'Private/Admin/System route MUST be excluded from sitemap.');
    check(buildRouteJsonLdGraph(priv.path, origin) === null, priv.path, 'error', 'Private/Admin/System route MUST NOT emit public JSON-LD.');
  }

  const score = totalChecks === 0 ? 100 : Math.round((passedChecks / totalChecks) * 100);
  return {
    score,
    totalPublicRoutes: publicRoutes.length,
    totalPrivateNoindexRoutes: privateRoutes.length,
    passedChecks,
    totalChecks,
    issues,
    routeSpecs,
  };
}
