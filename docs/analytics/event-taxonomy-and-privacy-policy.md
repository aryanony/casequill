# CaseQuill — Analytics Event Taxonomy, Consent & HealthTech Privacy Architecture

## 1. Strict Surface Separation & Zero-Leakage Rules
| Surface | URL / Scope | Third-Party GA4 / GTM | First-Party Scrubbed Telemetry | Robots / SEO |
| --- | --- | --- | --- | --- |
| **Public Website** | `?surface=site` (`casequill.in`) | Allowed **ONLY AFTER** explicit `public_analytics` opt-in & valid env IDs | Allowed after `public_analytics` opt-in | `index, follow` + `/sitemap.xml` |
| **Knowledge Hub** | `?surface=docs` (`/docs`) | Allowed **ONLY AFTER** explicit `public_analytics` opt-in & valid env IDs | Allowed after `public_analytics` opt-in | `index, follow` + `/sitemap.xml` |
| **Private Clinical Workspace** | Default (`app.casequill.in`) | **STRICTLY BLOCKED (NEVER LOADS)** | Optional allowlisted non-PII events ONLY after explicit `analytics` opt-in | `noindex, nofollow` |
| **Admin Control Centre** | `?surface=admin` (`admin.casequill.in`) | **STRICTLY BLOCKED (NEVER LOADS)** | **STRICTLY BLOCKED** | `noindex, nofollow` |

## 2. Hard HealthTech PII & Clinical Leakage Filter
Implemented in `apps/app/src/lib/analytics-engine.ts` (`sanitizeAnalyticsPayload`) and enforced server-side in `apps/api/src/router.ts` (`POST /api/v1/telemetry`):
- **Forbidden Keys Blocked:** `notes`, `facts`, `caseId`, `caseRef`, `patient`, `patientName`, `name`, `email`, `phone`, `mobile`, `uhid`, `mrn`, `aadhaar`, `token`, `jwt`, `authorization`, `password`, `secret`, `diagnosis`, `complaint`, `text`, `body`, `content`, `lat`, `lng`, `latitude`, `longitude`, `ip`, `userId`.
- **Forbidden Value Patterns Redacted/Rejected:** `CQ-...` case references, email addresses, 10-digit Indian mobile numbers, 12-digit Aadhaar numbers, JWT tokens (`eyJ...`), UHID/MRN/IPD/OPD identifiers, and private `/cases/:id` paths.
- **Unregistered Event Names:** Dropped immediately before storage or transmission.

## 3. Consent Governance & Google Consent Mode v2
- **Default State:** All optional analytics default strictly to `'denied'`.
- **Google Consent Mode v2 Initialization:**
  ```js
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  ```
- **Advertising Signals:** `ad_storage`, `ad_user_data`, and `ad_personalization` remain **permanently denied** even if the user accepts public website analytics.
- **Gate 0 Isolation:** Analytics consent **never** grants or implies AI processing consent (`ai_gate0: 'locked_off'`).
- **Withdrawal & Deletion:** Users can withdraw consent and delete all locally stored analytics data in one click from **Account & Privacy** or the Public Site **Analytics & Privacy Preferences** drawer.

## 4. Registered Allowlist Event Taxonomy
- `page_view`, `surface_switch`, `public_cta_clicked`, `utm_landing_captured`
- `onboarding_started`, `onboarding_completed`, `onboarding_skipped`, `sample_case_explored`
- `case_created_type`, `workspace_tab_viewed`, `export_action_completed`
- `pwa_install_prompt_shown`, `pwa_install_accepted`, `pwa_install_dismissed`, `pwa_standalone_launched`, `ios_install_guide_opened`
- `offline_mode_entered`, `web_vital_measured`, `compatibility_fallback_active`, `client_error_scrubbed`, `consent_updated`

## 5. Retention & Role-Based Admin Access
- **Admin Dashboard Access:** Scoped via least-privilege RBAC (`owner`, `platform_admin`, `operations_admin`, `security_admin`, `support_readonly`). Clinical reviewers (`clinical_reviewer`) are separated from operational analytics.
- **GA4 Retention Policy:** Configure GA4 event data retention to `14 months` (or minimum required `2 months`), disable Google Signals, and disable Ad Personalization across all properties.
