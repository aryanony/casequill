# CaseQuill — Keyword Database, Search Intent & Competitor Gap Research

**Data Honesty Notice:** Keyword clusters below represent structured pre-launch search-intent research mapped directly to live CaseQuill routes in `packages/config/src/seo-engine.ts`. Live search impressions, CTR, and average positions remain **Pending Google Search Console Connection** — zero traffic numbers or rankings are fabricated.

## 1. Priority Keyword Clusters (India-First & International)

| Priority | Cluster | Primary Query | Region | Audience | Intent (Funnel) | Target Route |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P0** | General Medicine Long Case Format | `medicine long case presentation format mbbs` | India-First | 3rd/Final Year MBBS | Informational (TOFU) | `/templates/medicine-long-case` |
| **P0** | General Medicine Short Case Exam | `medicine short case examination format mbbs` | India-First | MBBS Practical Prep | Informational (TOFU) | `/templates/medicine-short-case` |
| **P0** | ISBAR Clinical Handover | `isbar clinical handover template for medical interns` | India + Int'l | CRRI Interns & Residents | Commercial (MOFU) | `/docs/case-sheet-and-isbar` |
| **P0** | Offline Ward Note-Taking PWA | `offline medical case note taking app for students` | India + Int'l | MBBS & CRRI Interns | Transactional (BOFU) | `/install` |
| **P0** | Negative vs Not Examined Honesty | `difference between negative and not examined clinical documentation` | India + Int'l | MBBS, Interns, Faculty | Informational (TOFU) | `/docs/fact-states` |
| **P0** | Brand & Navigation | `casequill clinical documentation workspace` | India + Int'l | Brand Searchers | Navigational (BOFU) | `/` |
| **P1** | Viva Cue Card Pacing | `medical viva case presentation cue card structure` | India-First | MBBS Viva Prep | Commercial (MOFU) | `/for-students` |
| **P1** | CRRI 90-Second Quick Notes | `crri internship bedside notes workflow india` | India-First | CRRI Interns | Commercial (MOFU) | `/for-interns` |
| **P1** | De-Identification Privacy | `how to de-identify patient case presentation mbbs` | India + Int'l | Students & Colleges | Informational (MOFU) | `/clinical-safety` |
| **P1** | Zero-AI Deterministic Tools | `clinical documentation practice tool without ai` | India + Int'l | Privacy-Conscious Learners | Commercial (BOFU) | `/features` |

## 2. Competitor Category Analysis & Honest Positioning Gaps

| Alternative Category | Typical Strengths | Structural Gaps CaseQuill Addresses |
| :--- | :--- | :--- |
| **Generic Note Apps (Notion, OneNote, Docs)** | Flexible free-text editing, familiar UI. | No clinical fact-state model; easy to confuse blank with normal; slow bedside capture; no source-only ISBAR or timed viva cards. |
| **PDF Case Sheet Printouts / Paper Notebooks** | Zero battery needed, accepted in vivas. | Difficult to restructure into 3/7/15-min viva cues or ISBAR; no conflict-safe search/backup; no de-identification scan before sharing. |
| **AI Medical Scribes / Clinical LLMs** | Fast prose summarization in western clinics. | Hallucination risk (filling unexamined items as "normal"), requires constant internet, high cost, inappropriate for MBBS learning integrity. |
| **Hospital EHR / EMR Portals** | Legal patient record systems. | Not designed for MBBS viva learning, unavailable to students offline, contains real PHI unsuitable for study sheets. |

## 3. Topical Authority Map (Hub & Spoke)
- **Pillar 1 — Indian MBBS Case Documentation (`/templates`, `/templates/medicine-long-case`, `/templates/medicine-short-case`)**
  - Spokes: Presenting Complaints → HPI chronology → General Physical Exam → Systemic Exam → Learner Summary.
- **Pillar 2 — Clinical Honesty & Deterministic Outputs (`/docs/fact-states`, `/docs/case-sheet-and-isbar`, `/how-it-works`)**
  - Spokes: 9 Explicit Fact States, Negative vs Not Examined, Source-Only ISBAR, 3 / 7 / 15-Minute Viva Cue Cards.
- **Pillar 3 — Offline Hospital Ward Readiness & Privacy (`/install`, `/docs/offline-and-sync`, `/clinical-safety`, `/privacy`)**
  - Spokes: IndexedDB offline persistence, Conflict-copy sync safety, De-identification checklist before export/print, Gate 0 Zero-AI architecture.
