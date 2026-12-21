/**
 * CaseQuill Single Source of Truth — Product-Wide Route Registry & Sitemap Generator (Stage 10).
 *
 * Defines canonical routes, surface ownership, taxonomy, permissions, indexing policy,
 * and honest release status across all 5 surfaces:
 *   1. site   — Public Website & Trust/Legal Pages (casequill.in)
 *   2. docs   — Public Visual Knowledge Hub (casequill.in/docs)
 *   3. app    — Private Clinical PWA (app.casequill.in — STRICT noindex)
 *   4. admin  — Privileged Admin Control Centre (admin.casequill.in — STRICT noindex)
 *   5. system — Global HTTP Error & System State screens (STRICT noindex)
 */

export type ProductSurface = 'site' | 'docs' | 'app' | 'admin' | 'system';

export type RouteAccessLevel = 'public' | 'authenticated' | 'admin_rbac';

export type FeatureReleaseStatus =
  | 'Active and Verified'
  | 'Active but Incomplete'
  | 'Needs External Integration'
  | 'Pending Clinical Approval'
  | 'Pending Legal Approval'
  | 'Future';

export type PublicTaxonomy =
  | 'Product'
  | 'How It Works'
  | 'Templates'
  | 'Learn'
  | 'Help'
  | 'Trust and Safety'
  | 'Updates';

export interface ProductRouteDefinition {
  id: string;
  surface: ProductSurface;
  path: string;
  title: string;
  description: string;
  taxonomy?: PublicTaxonomy;
  access: RouteAccessLevel;
  indexable: boolean;
  includeInSitemap: boolean;
  status: FeatureReleaseStatus;
  breadcrumbs: string[];
  audiences: string[];
  approvalBadge?: string;
}

export const PUBLIC_SITE_ORIGIN = 'https://casequill.in';
export const PRIVATE_APP_ORIGIN = 'https://app.casequill.in';
export const ADMIN_PANEL_ORIGIN = 'https://admin.casequill.in';
export const API_SERVICE_ORIGIN = 'https://api.casequill.in';

export const PRODUCT_ROUTE_REGISTRY: ReadonlyArray<ProductRouteDefinition> = [
  // =========================================================================
  // 1. PUBLIC WEBSITE — MAIN, PRODUCT, AUDIENCE & WORKFLOW PAGES
  // =========================================================================
  {
    id: 'site.home',
    surface: 'site',
    path: '/',
    title: 'CaseQuill — Structured Clinical Documentation & Learning Workspace',
    description:
      'Mobile-first, offline-capable clinical case documentation, deterministic Case Sheet, ISBAR handover, and viva workspace for Indian medical students and interns.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.overview',
    surface: 'site',
    path: '/product',
    title: 'Product Overview — CaseQuill',
    description:
      'Explore how CaseQuill structures bedside history and examination capture with 9 explicit clinical fact states and zero AI dependency.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Product'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.how_it_works',
    surface: 'site',
    path: '/how-it-works',
    title: 'How CaseQuill Works — Capture Once, Present Cleanly',
    description:
      'Step-by-step visual overview of bedside ward capture, 9-state certainty tracking, completeness review, and deterministic Case Sheet / ISBAR rendering.',
    taxonomy: 'How It Works',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'How It Works'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.features',
    surface: 'site',
    path: '/features',
    title: 'Features & Why CaseQuill — Clinical Honesty Without AI',
    description:
      'Compare explicit 9-state capture, offline IndexedDB drafting, conflict-safe sync, de-identification guards, and A4 print outputs.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Features'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.pricing',
    surface: 'site',
    path: '/pricing',
    title: 'Pricing & Plans (INR) — Free Offline Workspace & Cloud Sync',
    description:
      'Transparent MBBS-friendly INR pricing: Free forever offline workspace, Starter (₹49/mo) cloud backup, and Plus (₹149/mo) multi-device exam & residency continuity.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Pricing'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.referral_programme',
    surface: 'site',
    path: '/referral-programme',
    title: 'Student Referral Programme — Invite Batchmates & Earn | CaseQuill',
    description:
      'Invite MBBS batchmates to CaseQuill. Friends receive a 7-day Plus preview with zero card required, and you earn ₹49 wallet credit after verified paid activation.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Student Referral Programme'],
    audiences: ['MBBS Student', 'Intern / CRRI', 'PG Student'],
  },
  {
    id: 'site.affiliate',
    surface: 'site',
    path: '/affiliate',
    title: 'Affiliate Partner Programme — Medical Creators & Educators | CaseQuill',
    description:
      'Partner with CaseQuill to share ethical offline clinical learning tools with medical students and earn transparent net commissions on qualified subscriptions.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Affiliate Partner Programme'],
    audiences: ['Medical Creator', 'Educator', 'Student Community'],
  },
  {
    id: 'site.campus_ambassador',
    surface: 'site',
    path: '/campus-ambassador',
    title: 'Campus Ambassador Programme — Medical Colleges India | CaseQuill',
    description:
      'Represent CaseQuill at your medical college, run voluntary workflow walkthroughs, earn transparent commissions, and unlock a verified campus certificate.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Campus Ambassador Programme'],
    audiences: ['MBBS Student', 'Intern / CRRI', 'Student Club Lead'],
  },
  {
    id: 'site.for_students',
    surface: 'site',
    path: '/for-students',
    title: 'CaseQuill for MBBS Students — Ward Postings & Viva Prep',
    description:
      'Practice General Medicine Long and Short cases with honest missing-item checks, 3/7/15-minute presentation pacing, and printable viva cue cards.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'For MBBS Students'],
    audiences: ['MBBS Student'],
  },
  {
    id: 'site.for_interns',
    surface: 'site',
    path: '/for-interns',
    title: 'CaseQuill for Interns & CRRI — 90-Second Quick Notes & ISBAR',
    description:
      'Capture rapid bedside facts offline in 90 seconds, upgrade cleanly into a full Long Case, and draft source-only ISBAR handovers.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'For Interns / CRRI'],
    audiences: ['Intern / CRRI'],
  },
  {
    id: 'site.future_audiences',
    surface: 'site',
    path: '/future-audiences',
    title: 'Future Audiences (PGs, Doctors & Faculty) — CaseQuill',
    description:
      'Transparent overview of planned post-MVP workflows for postgraduate residents, doctors, and faculty reviewers. Clearly labeled as Future.',
    taxonomy: 'Updates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Future',
    breadcrumbs: ['Home', 'Future Audiences'],
    audiences: ['Future PG', 'Future Doctor', 'Future Faculty'],
    approvalBadge: 'Future Roadmap — Not Active in MVP',
  },
  {
    id: 'site.workflows',
    surface: 'site',
    path: '/workflows',
    title: 'Clinical Documentation Workflows — Long Case, Short Case, Quick Note & ISBAR',
    description:
      'Visual guide to Long Case, Short Case, 90-Second Quick Note, Case Sheet generation, ISBAR handover, Presentation/Viva, Offline Sync, and Export.',
    taxonomy: 'How It Works',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Workflows'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.templates',
    surface: 'site',
    path: '/templates',
    title: 'Clinical Templates Overview (Draft v1) — CaseQuill',
    description:
      'Explore General Medicine Long Case, Short Case, and 90-Second Quick Note draft v1 templates awaiting faculty clinician sign-off.',
    taxonomy: 'Templates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Clinical Approval',
    breadcrumbs: ['Home', 'Templates'],
    audiences: ['MBBS Student', 'Intern / CRRI', 'Clinical Reviewer'],
    approvalBadge: 'Draft template — clinical review pending',
  },
  {
    id: 'site.template_long',
    surface: 'site',
    path: '/templates/medicine-long-case',
    title: 'General Medicine Long Case Template (Draft v1) — CaseQuill',
    description:
      'Structured General Medicine Long Case draft template and synthetic practice demonstration (CQ-SYN1-M).',
    taxonomy: 'Templates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Clinical Approval',
    breadcrumbs: ['Home', 'Templates', 'Medicine Long Case'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
    approvalBadge: 'Draft template — clinical review pending',
  },
  {
    id: 'site.template_short',
    surface: 'site',
    path: '/templates/medicine-short-case',
    title: 'General Medicine Short Case Template (Draft v1) — CaseQuill',
    description:
      'Focused bedside examination Short Case draft template and synthetic practice demonstration (CQ-SYN2-S).',
    taxonomy: 'Templates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Clinical Approval',
    breadcrumbs: ['Home', 'Templates', 'Medicine Short Case'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
    approvalBadge: 'Draft template — clinical review pending',
  },
  {
    id: 'site.synthetic_demo',
    surface: 'site',
    path: '/synthetic-demo',
    title: 'Synthetic Case Demonstration — Explore Without Sign-In',
    description:
      'Inspect synthetic non-patient Medicine practice cases with intentional open gaps and deterministic Case Sheet / ISBAR previews.',
    taxonomy: 'Learn',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Synthetic Demo'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.install',
    surface: 'site',
    path: '/install',
    title: 'Install CaseQuill PWA — iPhone, Android & Desktop Guides',
    description:
      'Step-by-step instructions to install CaseQuill offline on iPhone/iPad Safari, Android Chrome, and Desktop browsers.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Install PWA'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.faq',
    surface: 'site',
    path: '/faq',
    title: 'Frequently Asked Questions — CaseQuill',
    description:
      'Honest answers on offline storage, de-identification, zero-AI manual operation, iOS Home Screen installation, and template review status.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'FAQ'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.help',
    surface: 'site',
    path: '/help',
    title: 'Help Centre & Troubleshooting — CaseQuill',
    description:
      'Find quick guides, offline backup instructions, iPhone Safari storage notes, and safe support channels.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Help Centre'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.about',
    surface: 'site',
    path: '/about',
    title: 'About CaseQuill — Clinical Honesty & Offline Craft',
    description:
      'Why CaseQuill is built mobile-first, offline-capable, and strictly non-diagnostic for Indian medical learners.',
    taxonomy: 'Product',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'About'],
    audiences: ['Public Visitor'],
  },
  {
    id: 'site.changelog',
    surface: 'site',
    path: '/changelog',
    title: 'Product Changelog & Release Notes — CaseQuill',
    description:
      'Verified milestones and completed releases across CaseQuill clinical workspace, PWA, and safety architecture.',
    taxonomy: 'Updates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Changelog'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.roadmap',
    surface: 'site',
    path: '/roadmap',
    title: 'Public Product Roadmap (NOW / NEXT / LATER) — CaseQuill',
    description:
      'Dependency-gated roadmap separating verified local capabilities from staging, clinical sign-off, legal review, and future phases.',
    taxonomy: 'Updates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Roadmap'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.status',
    surface: 'site',
    path: '/status',
    title: 'System Status & Readiness Gates — CaseQuill',
    description:
      'Real-time operational transparency on local-first workspace status, staging provisioning status, and Gate 0 AI lock.',
    taxonomy: 'Updates',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'System Status'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.sitemap_page',
    surface: 'site',
    path: '/sitemap',
    title: 'Visual Master Sitemap — CaseQuill',
    description:
      'Complete visual map of CaseQuill public pages, Knowledge Hub, private clinical app, separate admin plane, and system states.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Sitemap'],
    audiences: ['Public Visitor'],
  },
  {
    id: 'site.contact',
    surface: 'site',
    path: '/contact',
    title: 'Contact, Privacy & Security Inquiries — CaseQuill',
    description:
      'Safe channels for template feedback, accessibility requests, privacy inquiries, and security reports (never send patient data).',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Contact'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
    approvalBadge: 'Contact Channels Pending Final Entity Verification',
  },

  // =========================================================================
  // 2. PUBLIC TRUST, CLINICAL SAFETY & LEGAL POLICY PAGES (DRAFT STATUS VISIBLE)
  // =========================================================================
  {
    id: 'site.clinical_safety',
    surface: 'site',
    path: '/clinical-safety',
    title: 'Clinical Safety, Intended Purpose & Disclaimer — CaseQuill',
    description:
      'Educational documentation scope, zero diagnostic or prescribing output, explicit 9-state certainty, and usage limitations.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Clinical Safety'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI', 'Legal Reviewer'],
    approvalBadge: 'Draft v1.0 — Pending Clinical & Legal Review',
  },
  {
    id: 'site.privacy',
    surface: 'site',
    path: '/privacy',
    title: 'Privacy Policy (Draft — Pending Legal Review) — CaseQuill',
    description:
      'Draft privacy notice detailing local IndexedDB storage, de-identification rules, consent defaults, export, deletion, and retention.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Privacy Policy'],
    audiences: ['Public Visitor', 'Legal Reviewer'],
    approvalBadge: 'Draft v1.0 — Pending Qualified Indian Legal Review',
  },
  {
    id: 'site.terms',
    surface: 'site',
    path: '/terms',
    title: 'Terms of Service (Draft — Pending Legal Review) — CaseQuill',
    description:
      'Draft educational scope, user clinical responsibility, eligibility pending D-02 legal review, and acceptable use boundaries.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Terms of Service'],
    audiences: ['Public Visitor', 'Legal Reviewer'],
    approvalBadge: 'Draft v1.0 — Pending Qualified Indian Legal Review',
  },
  {
    id: 'site.acceptable_use',
    surface: 'site',
    path: '/acceptable-use',
    title: 'Acceptable Use & Responsible Use Policy (Draft) — CaseQuill',
    description:
      'Prohibition on entering real patient identifiers, misuse as a primary EHR, or automated abuse.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Acceptable Use'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
    approvalBadge: 'Draft v1.0 — Pending Legal Review',
  },
  {
    id: 'site.data_handling',
    surface: 'site',
    path: '/data-handling',
    title: 'Data Handling, Retention & Cookie Policy (Draft) — CaseQuill',
    description:
      'Accurate disclosure of local IndexedDB storage, essential preferences, zero advertising trackers, and data export/deletion flows.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Data Handling & Cookies'],
    audiences: ['Public Visitor', 'Legal Reviewer'],
    approvalBadge: 'Draft v1.0 — Pending Legal Review',
  },
  {
    id: 'site.security',
    surface: 'site',
    path: '/security',
    title: 'Security Practices & Vulnerability Disclosure — CaseQuill',
    description:
      'Defense-in-depth architecture, RLS ownership isolation design, static-only service worker caching, and responsible security reporting.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Trust & Safety', 'Security'],
    audiences: ['Public Visitor', 'Security Researcher'],
  },
  {
    id: 'site.accessibility',
    surface: 'site',
    path: '/accessibility',
    title: 'Accessibility Statement (WCAG 2.2 AA Goal) — CaseQuill',
    description:
      'Keyboard navigation, color-plus-text clinical state coding, touch target sizing, reduced motion support, and automated audit status.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Trust & Safety', 'Accessibility'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'site.subprocessors',
    surface: 'site',
    path: '/subprocessors',
    title: 'Subprocessor Information (Pre-Launch Register) — CaseQuill',
    description:
      'Transparent disclosure of planned staging/production infrastructure subprocessors pending formal provisioning and legal sign-off.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Subprocessors'],
    audiences: ['Public Visitor', 'Legal Reviewer'],
    approvalBadge: 'Pre-Launch Register — Pending Staging Verification',
  },
  {
    id: 'site.growth_terms',
    surface: 'site',
    path: '/growth-terms',
    title: 'Referral, Affiliate & Ambassador Programme Terms (Draft) | CaseQuill',
    description:
      'Draft v1.0 eligibility, attribution windows, refund reversal rules, non-withdrawable wallet credits, and disclosure policy pending Indian legal counsel review.',
    taxonomy: 'Trust and Safety',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Pending Legal Approval',
    breadcrumbs: ['Home', 'Trust & Safety', 'Growth Programme Terms'],
    audiences: ['Public Visitor', 'Partner', 'Ambassador', 'Legal Reviewer'],
    approvalBadge: 'Draft v1.0 — Pending Qualified Indian Legal Review',
  },

  // =========================================================================
  // 3. PUBLIC VISUAL KNOWLEDGE HUB (/docs)
  // =========================================================================
  {
    id: 'docs.home',
    surface: 'docs',
    path: '/docs',
    title: 'CaseQuill Visual Knowledge Hub — Guides, Diagrams & FAQs',
    description:
      'Visual-first beginner guides, role-based learning paths, interactive diagrams, PWA install walkthroughs, and troubleshooting for CaseQuill.',
    taxonomy: 'Learn',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'docs.getting_started',
    surface: 'docs',
    path: '/docs/getting-started',
    title: 'Getting Started with CaseQuill — 30-Second Visual Guide',
    description:
      'Start exploring synthetic practice cases or draft your first local structured case in under two minutes.',
    taxonomy: 'Learn',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub', 'Getting Started'],
    audiences: ['Public Visitor', 'MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'docs.fact_states',
    surface: 'docs',
    path: '/docs/fact-states',
    title: 'Understanding the 9 Clinical Fact States — Visual Guide',
    description:
      'Why CaseQuill separates Negative from Not Examined, Not Asked, and Not Entered so you never claim an unperformed exam.',
    taxonomy: 'Learn',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub', '9 Clinical Fact States'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'docs.outputs_isbar',
    surface: 'docs',
    path: '/docs/case-sheet-and-isbar',
    title: 'Deterministic Case Sheet, ISBAR & Viva Cue Cards — Guide',
    description:
      'How CaseQuill renders structured Case Sheets, source-only ISBAR handovers, and 3/7/15-minute viva cues deterministically without AI.',
    taxonomy: 'Learn',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub', 'Case Sheet & ISBAR'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'docs.offline_sync',
    surface: 'docs',
    path: '/docs/offline-and-sync',
    title: 'Offline Storage, Backups & Conflict-Safe Sync — Visual Guide',
    description:
      'Understand Dexie local storage, JSON exports, save states, and how CaseQuill preserves multi-device conflicts as separate copies.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub', 'Offline & Sync'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'docs.pwa_install',
    surface: 'docs',
    path: '/docs/pwa-installation',
    title: 'Installing CaseQuill on iPhone, Android & Desktop — Visual Guide',
    description:
      'Visual 5-step iOS Safari Add to Home Screen guide, Android Chromium install prompt, Desktop Dock install, and storage isolation tips.',
    taxonomy: 'Help',
    access: 'public',
    indexable: true,
    includeInSitemap: true,
    status: 'Active and Verified',
    breadcrumbs: ['Home', 'Knowledge Hub', 'PWA Installation'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },

  // =========================================================================
  // 4. PRIVATE CLINICAL PWA ROUTES (STRICT NOINDEX — EXCLUDED FROM SITEMAP)
  // =========================================================================
  {
    id: 'app.today',
    surface: 'app',
    path: '/app/today',
    title: 'Today — CaseQuill Private Workspace',
    description: 'Private offline-first bedside dashboard for local drafts and synthetic samples.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Today'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.cases',
    surface: 'app',
    path: '/app/cases',
    title: 'Cases — CaseQuill Private Workspace',
    description: 'Search, filter, sort, duplicate, archive, restore, and inspect local clinical drafts.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Cases'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.workspace',
    surface: 'app',
    path: '/app/cases/:caseId',
    title: 'Case Workspace — Capture, Readiness, Case Sheet, ISBAR & Present',
    description: 'Focused clinical capture and deterministic output workspace.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Cases', 'Workspace'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.learn',
    surface: 'app',
    path: '/app/learn',
    title: 'Learn & Feedback — CaseQuill Private Workspace',
    description: 'Synthetic case library, Why We Ask guidance, and local template/general feedback.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Learn'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.account',
    surface: 'app',
    path: '/app/account',
    title: 'Account, Auth States, PWA & Privacy — CaseQuill Private Workspace',
    description: 'Theme switcher, consent preferences, storage telemetry, PWA guide, export, and wipe controls.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Account'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.referrals',
    surface: 'app',
    path: '/app/referrals',
    title: 'Referrals & Rewards Dashboard — CaseQuill Private Workspace',
    description: 'Invite batchmates, share privacy-safe QR/links, track 7-day Plus previews, and apply wallet credits.',
    access: 'authenticated',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['App', 'Referrals'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },
  {
    id: 'app.auth',
    surface: 'app',
    path: '/auth/*',
    title: 'Authentication & Recovery States — CaseQuill',
    description: 'Sign in, Magic Link, OAuth callback, expired/invalid link, and D-02 eligibility states.',
    access: 'public',
    indexable: false,
    includeInSitemap: false,
    status: 'Needs External Integration',
    breadcrumbs: ['App', 'Auth'],
    audiences: ['MBBS Student', 'Intern / CRRI'],
  },

  // =========================================================================
  // 5. PRIVILEGED ADMIN CONTROL CENTRE (STRICT NOINDEX — EXCLUDED FROM SITEMAP)
  // =========================================================================
  {
    id: 'admin.control_centre',
    surface: 'admin',
    path: '/admin',
    title: 'CaseQuill Admin Control Centre',
    description: 'Separate privileged control plane with RBAC, MFA, Gate 0 lock, zero secrets, and zero private case access.',
    access: 'admin_rbac',
    indexable: false,
    includeInSitemap: false,
    status: 'Needs External Integration',
    breadcrumbs: ['Admin', 'Command Centre'],
    audiences: ['Owner', 'Platform Admin', 'Operations Admin', 'Security Admin', 'Clinical Reviewer', 'Support Admin'],
  },

  // =========================================================================
  // 6. SYSTEM & ERROR STATES (STRICT NOINDEX — EXCLUDED FROM SITEMAP)
  // =========================================================================
  {
    id: 'system.states',
    surface: 'system',
    path: '/system/states',
    title: 'System, Error & Recovery States — CaseQuill',
    description: 'Complete library of 12 HTTP global error screens, offline/sync/storage states, and sensitive action dialogs.',
    access: 'public',
    indexable: false,
    includeInSitemap: false,
    status: 'Active and Verified',
    breadcrumbs: ['System', 'States'],
    audiences: ['All Users', 'QA Engineer'],
  },
];

export function getSitemapEligibleRoutes(): ProductRouteDefinition[] {
  return PRODUCT_ROUTE_REGISTRY.filter(
    (route) =>
      route.includeInSitemap &&
      route.indexable &&
      route.access === 'public' &&
      (route.surface === 'site' || route.surface === 'docs'),
  );
}

export function generatePublicSitemapXml(origin = PUBLIC_SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const urls = getSitemapEligibleRoutes()
    .map((route) => {
      const loc = route.path === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${route.path}`;
      return `  <url><loc>${loc}</loc></url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
