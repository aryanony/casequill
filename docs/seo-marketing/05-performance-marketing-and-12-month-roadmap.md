# CaseQuill — Performance Marketing Blueprint, SXO & 12-Month Milestone Roadmap

**CRITICAL SPEND & HONESTY DISCLOSURE:** All paid acquisition campaigns documented below are strictly in **DRAFT / PAUSED** status. Zero ad spend is active, no live ad accounts are connected, and no ranking, traffic, or revenue guarantees are fabricated. Paid acquisition requires explicit owner approval plus completion of clinical template sign-off and legal policy review.

## 1. Search Experience Optimization (SXO) & Conversion Funnel
CaseQuill's organic and paid landing funnel removes friction without dark patterns:
1. **Discovery (SEO / GEO / AEO / SMO):** Learner lands on a fast, mobile-first public route (`/`, `/templates/medicine-long-case`, `/docs/fact-states`, `/install`) with a direct answer and clear trust cues.
2. **Instant Proof (Zero-Signup Synthetic Demo):** One tap launches `CQ-SYN1-M` or `CQ-SYN2-S` inside the live clinical workspace to experience 9 fact states, deterministic Case Sheet, source-only ISBAR, and timed viva cue cards.
3. **Activation (First Local Case):** Learner starts a de-identified local draft offline in IndexedDB with zero mandatory paywall or intrusive modal.
4. **Retention (AMO / PWA Install):** Contextual Android/Desktop install prompt or 5-step iPhone Safari guide converts repeat visitors into Home Screen PWA users.

## 2. Draft Performance Marketing Channel Architecture (PAUSED)
| Channel | Campaign Type | Target Audience | Primary Landing Route | Conversion Event (Consented Only) |
| :--- | :--- | :--- | :--- | :--- |
| **Google Search Ads** | Exact/Phrase High-Intent (India) | MBBS 3rd/Final Year, CRRI Interns | `/templates/medicine-long-case`, `/install` | `demo_started`, `case_created`, `pwa_installed` |
| **YouTube Education** | Short Walkthroughs (Organic + Optional Test) | MBBS Practical & Viva Prep | `/how-it-works`, `/for-students` | `guide_engaged`, `demo_started` |
| **College Partnerships** | Campus Orientation Demos | Indian Medical College Societies | `/for-students`, `/clinical-safety` | Cohort activation (UTM-tagged) |
| **Email / Lifecycle (Opt-in)** | Weekly Template & Viva Tip Digest | Opted-in Learners Only | `/docs`, `/templates` | Repeat study sessions |

## 3. Consent-Safe Measurement & Unit Economics Taxonomy
- **UTM Discipline:** Standardized `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` captured strictly in the consented analytics engine (`apps/app/src/lib/analytics-engine.ts`) with zero clinical case text or PII.
- **Consent Mode v2:** Defaults to `denied` for `analytics_storage` and `ad_storage`; never fires GA4/GTM marketing hits before opt-in.
- **Unit Economics Modeling:** Use the Admin Control Centre → **SEO, GEO & Growth → 5. Campaigns & CAC Planner** to model hypothetical INR budget, CPC, Landing→Demo CVR, and Demo→First Case CAC prior to approving any real spend.

## 4. Realistic 12-Month Milestone Roadmap (No Fabricated Promises)

| Phase | Timeframe | Concrete Engineering, Content & Growth Milestones | Exit Criteria (Verifiable) |
| :--- | :--- | :--- | :--- |
| **Phase 1: Launch Readiness** | Months 1–2 | Complete Indian clinician review of Medicine Long/Short templates (remove Draft v1 banner), complete Indian legal review, connect production domain (`casequill.in`), verify GSC & GA4. | 35/35 public URLs indexed in GSC; 0 `/app` or `/admin` URLs indexed; 0 Core Web Vitals regressions. |
| **Phase 2: Organic & AEO Foundation** | Months 3–4 | Publish 12-week MBBS/CRRI educational guide & video series; verify `FAQPage`, `HowTo`, and `LearningResource` rich-result eligibility in Google Rich Results Test; start monthly manual AI-citation checks. | Baseline real GSC impressions/clicks established; verified synthetic demo conversion rate measured cleanly. |
| **Phase 3: Campus & Community Growth** | Months 5–8 | Run structured medical college society workshops; expand templates (e.g., Surgery/OBG/Pediatrics only after clinician approval); run small, owner-approved Google Search pilot tests if organic CVR validates product-market fit. | Documented real CAC/CPA from small pilot; positive student retention across ward postings. |
| **Phase 4: Scale & International / ASO Gate** | Months 9–12 | Evaluate Commonwealth/global `en` search demand; assess native store wrapper & ASO only if real iOS/Android store distribution is approved; continuously refine GEO/AEO based on observed GSC & referral data. | Sustainable organic + community acquisition mix with zero privacy or clinical-honesty compromises. |
