# CaseQuill — GEO, AEO, White-Hat Off-Page SEO & 12-Week Content Calendar

## 1. GEO / AEO / AIO / AIX / AX Execution Playbook
1. **Entity Consistency:** Every public page, JSON-LD block, `llms.txt`, and `llms-full.txt` states the exact same entity truth:
   - CaseQuill is an educational clinical documentation, Case Sheet, source-only ISBAR, and viva workspace for Indian MBBS students and CRRI interns.
   - Gate 0 Zero-AI: No AI writes notes, diagnoses, or prescriptions.
   - 9 Explicit Clinical Fact States prevent blank fields from falsely printing as "normal" or "NAD".
   - Current General Medicine templates are **Draft v1 (clinical review pending)**.
2. **Direct Answer Blocks (`PublicRouteAeoSummaryCard`):** Public pages present a concise 40–60 word direct answer immediately extractable by Google AI Overviews, Perplexity, and ChatGPT Search, paired with honest editorial status and contextual internal links.
3. **Machine-Readable Discovery (`/llms.txt` & `/llms-full.txt`):** Published at `apps/site/public/llms.txt`, `apps/site/public/llms-full.txt`, and `public/llms.txt` with explicit boundaries separating public guides from private IndexedDB drafts.
4. **AI Crawler Policy:** `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot` are permitted on `casequill.in` public documentation for accurate search citations, while strictly disallowed from `/app/*`, `/admin/*`, `/auth/*`, `/api/*`, and `/system/*`.

## 2. White-Hat Off-Page SEO & Digital PR Strategy
- **Zero Spam Policy:** No link farms, PBNs, paid guest-post schemes, fake doctor endorsements, or incentivized fake reviews.
- **Link-Worthy Educational Assets:**
  1. Open General Medicine Long & Short Case checklists (`/templates/medicine-long-case`, `/templates/medicine-short-case`) once clinician-reviewed.
  2. Visual "Negative vs Not Examined" viva honesty infographic (`/docs/fact-states`).
  3. De-identification privacy checklist for MBBS presentations (`/clinical-safety`).
  4. Offline hospital ward PWA engineering write-up (`/docs/offline-and-sync`).
- **Institutional Outreach:** Medical college academic societies, student-run clinical clubs, and Indian medical education blogs via transparent synthetic demos (`CQ-SYN1-M`, `CQ-SYN2-S`).

## 3. 12-Week Post-Launch Content & Distribution Calendar (Planned)

| Weeks | Pillar Focus | Deliverable & Target Route | Primary Channel(s) |
| :--- | :--- | :--- | :--- |
| **W1–W2** | Foundation & Technical Indexation | Submit `sitemap.xml` in Google Search Console & Bing Webmaster Tools; verify 35/35 public URLs indexed and 0 private URLs indexed. | GSC, Bing, Technical Audit |
| **W3–W4** | Medicine Long Case (TOFU) | Publish clinician-reviewed Long Case walkthrough + 3-min video demo (`CQ-SYN1-M`) linking to `/templates/medicine-long-case`. | Organic Search, YouTube |
| **W5–W6** | 9 Clinical Fact States (AEO/GEO) | Publish "Negative vs Not Examined in MBBS Vivas" visual cheat sheet on `/docs/fact-states`. | Search, LinkedIn, Instagram/Telegram Study Groups |
| **W7–W8** | CRRI ISBAR & 90-Second Notes (MOFU) | Publish source-only ISBAR handover guide + printable checklist on `/for-interns` and `/docs/case-sheet-and-isbar`. | Search, YouTube Shorts, Intern Communities |
| **W9–W10** | Offline Ward PWA Install (AMO/BOFU) | Publish 60-second iPhone Safari & Android Chrome offline install reels linking to `/install`. | YouTube, Instagram, College Societies |
| **W11–W12** | De-Identification & Audit Review | Publish MBBS Case De-Identification Checklist (`/clinical-safety`); run first manual AI-citation audit across Perplexity, ChatGPT Search & Google AI Overviews. | Digital PR, GSC Review, Monthly GEO Check |
