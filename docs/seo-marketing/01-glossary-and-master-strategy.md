# CaseQuill — Master Optimization Glossary & Coordinated Strategy (Stage 13)

**Status:** Pre-Launch Production Architecture · **Gate 0 Zero-AI Clinical Core Preserved** · **Zero Fabricated Authority**

## 1. Strategic Objective
Make CaseQuill (`https://casequill.in`) accurately discoverable across traditional search engines (Google, Bing), AI answer engines (Google AI Overviews, ChatGPT Search, Perplexity, Claude Search), mobile PWA install surfaces, and Indian medical education communities — while keeping private clinical notes (`https://app.casequill.in`) and platform administration (`https://admin.casequill.in`) strictly isolated (`noindex, nofollow`, zero PII to marketing tags).

## 2. Accurate, Non-Overlapping Discipline Glossary

| Discipline | Full Name | Applicable Scope for CaseQuill | Status | Boundary / Non-Overlap Rule |
| :--- | :--- | :--- | :--- | :--- |
| **SEO** | Search Engine Optimization (Technical, On-Page, Off-Page) | Organic discoverability for all 35 public routes on `casequill.in` and `/docs` across Google & Bing. | Active Now | Strictly excludes `/app/*`, `/admin/*`, `/auth/*`, `/api/*`, and `/system/*`. |
| **Local SEO** | Local & Institutional Search Optimization | India-first MBBS ecosystem terminology (NMC/CBME, CRRI, General Medicine Long/Short Case, Indian ward postings). | Pre-Launch Ready | No fake city doorway pages or fake Google Business Profile addresses. |
| **International SEO** | Multi-Region Search Optimization | `hreflang` signals (`en-IN`, `en`, `x-default`) so Commonwealth/global medical students searching ISBAR & clerkship tools discover CaseQuill cleanly. | Active Now | No duplicate thin translated pages until localized curriculum templates exist. |
| **GEO** | Generative Engine Optimization | Entity consistency, structured Schema.org `@graph`, and verifiable product facts so generative search cites CaseQuill accurately. | Active Now | Never invents medical citations, clinician reviewers, or fake authority signals. |
| **AEO** | Answer Engine Optimization | 40–60 word direct answers on public pages + `FAQPage` and `HowTo` JSON-LD for clinical documentation workflow questions. | Active Now | Strictly non-diagnostic documentation education; never clinical treatment advice. |
| **AIO / LLMO** | AI Optimization / Large Language Model Optimization | Consolidated operational layer (`llms.txt`, `llms-full.txt`, entity graph) clarifying Gate 0 Zero-AI & 9 explicit clinical fact states. | Active Now | Governs external AI search comprehension only — never introduces in-app AI. |
| **AIX** | AI Experience Optimization | Post-click landing experience for learners arriving from AI answers: clear direct answer, Draft v1 transparency, instant synthetic demo. | Active Now | Optimizes human discovery UX without dark patterns or gated popups. |
| **AX** | Agent / Answer Experience Optimization | Read-only machine-readable public surfaces (`JSON-LD`, `llms.txt`, `sitemap.xml`) for research/discovery agents. | Active Now | Zero autonomous agent access to private clinical drafts, auth, or Admin. |
| **SXO** | Search Experience Optimization | Fast Core Web Vitals, mobile legibility, clear internal linking, and seamless Search → Synthetic Demo → First Local Case conversion. | Active Now | Zero intrusive interstitials or forced sign-up walls before demo exploration. |
| **AMO** | App Marketing & PWA Distribution Optimization | Optimizing web-to-PWA installs (`/install`, Web App Manifest, 5-step iOS Safari Add to Home Screen, Android Chromium install prompt). | Active Now | Covers PWA install marketing today; cleanly separate from native store ASO. |
| **ASO** | App Store Optimization | Deferred until actual Google Play Store / Apple App Store native or Capacitor distribution exists. | Future (Gated) | Never displays fake store badges or `aggregateRating` markup prior to real store listings. |
| **SMO** | Social Media Optimization | Rich OG/Twitter share cards (`/og-card.svg`), visual medical workflow diagrams, and educational distribution across YouTube/LinkedIn/study groups. | Active Now | Strictly de-identified synthetic cases (`CQ-SYN1-M`, `CQ-SYN2-S`); zero patient data. |

## 3. Non-Negotiable HealthTech & Privacy Guardrails
1. **Strict Public / Private Separation:**
   - `https://casequill.in` (`apps/site` + Knowledge Hub `/docs`): Public educational pages (`index, follow`).
   - `https://app.casequill.in` (`apps/app`): Private clinical workspace (`noindex, nofollow`, `robots.txt: Disallow: /`).
   - `https://admin.casequill.in` (`apps/admin`): Restricted Control Centre (`noindex, nofollow`, RBAC + MFA).
2. **Zero Clinical Data in Marketing Tools:** GA4, GTM, and future ad tags never receive patient data, case text, vitals, complaints, or identifiers. Consent Mode v2 defaults to `denied` until explicit opt-in.
3. **Editorial Honesty:** All General Medicine templates remain visibly marked **Draft v1 (clinical review pending)** and legal policies **Draft v1.0 (pending qualified Indian legal review)** until signed off.
