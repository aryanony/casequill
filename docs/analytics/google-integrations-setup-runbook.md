# CaseQuill — Google Analytics 4, Tag Manager & Search Console Setup Runbook

> **Honest Current Status:** External Google credentials (`VITE_GA4_MEASUREMENT_ID`, `VITE_GTM_CONTAINER_ID`, `VITE_GSC_VERIFICATION_TOKEN`, `GA4_PROPERTY_ID`) are **NOT CONFIGURED** in this workspace. CaseQuill never fakes a connected status and never loads external Google tags until real credentials are supplied and the user explicitly grants public-site consent.

## 1. Missing Credentials Required Before Staging/Production Activation
| Environment Variable | Scope | Format Validation | Required? |
| --- | --- | --- | --- |
| `VITE_GA4_MEASUREMENT_ID` | Public Website & Docs (`apps/site`) | `^G-[A-Z0-9]{6,16}$` | Optional (for GA4) |
| `VITE_GTM_CONTAINER_ID` | Public Website & Docs (`apps/site`) | `^GTM-[A-Z0-9]{4,12}$` | Optional (for GTM) |
| `VITE_GSC_VERIFICATION_TOKEN` | Public Website `<meta name="google-site-verification">` | `^[A-Za-z0-9_-]{16,128}$` | Optional (for GSC) |
| `GA4_PROPERTY_ID` | Server / Reporting Docs | Numeric property ID | Optional |

## 2. Google Analytics 4 (GA4) Configuration Steps
1. Create a GA4 property dedicated exclusively to the **Public Website & Knowledge Hub** (`casequill.in` / `staging.casequill.in`).
2. **Disable** Google Signals, Ads Personalization, and Enhanced Measurement form-interaction tracking (to avoid capturing any form inputs).
3. Set Event Data Retention to **2 months** (minimum) or **14 months** as approved by DPO/legal counsel.
4. Copy the Measurement ID (`G-...`) into `VITE_GA4_MEASUREMENT_ID` in staging Vercel/hosting environment variables.
5. Configure Key Events / Funnel Explorations in GA4 using allowlisted public events:
   - `page_view` → `public_cta_clicked` → `sample_case_explored` → `pwa_install_accepted` / `ios_install_guide_opened`.

## 3. Google Tag Manager (GTM) & Consent Mode v2 Verification
1. Enable **Consent Overview** inside GTM Container Admin → Container Settings.
2. Require `analytics_storage` consent on every GA4 tag trigger; disallow all ad/remarketing tags (`ad_storage`, `ad_user_data`, `ad_personalization` stay permanently denied).
3. Verify in **GTM Preview / Tag Assistant**:
   - Before clicking **Accept Public Analytics**: `analytics_storage` = `denied`, zero `gtag/js` or `gtm.js` network requests fire.
   - After clicking **Accept Public Analytics**: `gtag('consent', 'update', { analytics_storage: 'granted' })` fires cleanly on `site` / `docs` only.
   - Inside Private Clinical Workspace or Admin Control Centre: confirm **zero** GA4/GTM scripts load regardless of env vars.

## 4. Google Search Console (GSC) Verification & Sitemap Submission
1. Add Domain or URL-prefix property for `https://casequill.in` in Google Search Console.
2. Copy the HTML tag verification token into `VITE_GSC_VERIFICATION_TOKEN`.
3. Submit `/sitemap.xml` (`public/sitemap.xml`) in GSC → Sitemaps.
4. Confirm in URL Inspection that `app.casequill.in` and `admin.casequill.in` return `noindex, nofollow` and are excluded from search indexing.
