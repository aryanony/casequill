# CaseQuill — Technical SEO, Structured Data & Page-Wise Spec Reference

## 1. Single Source of Truth Architecture
All public route metadata, canonicals, sitemaps, robots directives, and Schema.org JSON-LD graphs derive programmatically from two shared modules so zero drift occurs between the Next.js public site (`apps/site`) and the interactive preview runtime:

- `packages/config/src/route-registry.ts` — Canonical registry of **35 public indexable routes** (`site` + `docs`) and **8 private/admin/system `noindex` routes**.
- `packages/config/src/seo-engine.ts` — Generates `RouteSeoSpec`, XSS-safe Schema.org JSON-LD `@graph` (`buildRouteJsonLdGraph`, `serializeJsonLdSafe`), and automated checks (`auditTechnicalSeoHealth`).
- `apps/app/src/lib/seo-head-sync.ts` — Dynamically synchronizes `<title>`, meta description, canonical, `robots`, OpenGraph, Twitter/X, `hreflang`, and `#casequill-route-jsonld` on public routes while stripping JSON-LD and enforcing `noindex, nofollow` on `clinical`, `admin`, and `states` surfaces.

## 2. Next.js Public Site (`apps/site`) SEO Files
- `apps/site/app/layout.tsx` — Sets `metadataBase` (`https://casequill.in`), Google Search Console verification slot (`NEXT_PUBLIC_GSC_VERIFICATION`), OG/Twitter defaults (`/og-card.svg`), and XSS-safe `Organization` + `WebSite` JSON-LD.
- `apps/site/app/routes.ts` — Exports `PUBLIC_SITE_ROUTES`, `buildNextRouteMetadata(path)`, and `buildPublicJsonLd(path)` for all 35 public routes.
- `apps/site/app/robots.ts` & `apps/site/public/robots.txt` — Allows `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`, and `Claude-SearchBot` on public educational pages while strictly disallowing `/api/`, `/app/`, `/admin/`, `/auth/`, `/system/`.
- `apps/site/app/sitemap.ts`, `apps/site/public/sitemap.xml`, and `public/sitemap.xml` — Synchronized 35-route canonical XML sitemap with `en-IN`, `en`, and `x-default` coverage.
- `public/robots.txt` (Private App Origin) — Strictly `Disallow: /` so private clinical drafts can never be indexed.

## 3. Schema.org JSON-LD Coverage Matrix
| Schema Type | Emitted On | Zero-Fabrication Guardrail |
| :--- | :--- | :--- |
| `Organization` + `WebSite` (`SearchAction`) | All 35 public routes | Accurate India educational entity; zero invented press/awards. |
| `BreadcrumbList` | All 35 public routes | Derived strictly from `PRODUCT_ROUTE_REGISTRY` breadcrumbs. |
| `SoftwareApplication` | `/`, `/product`, `/features` | `price: "0"`, `INR`, `EducationalApplication`; **zero `aggregateRating`**. |
| `FAQPage` | `/`, `/faq`, `/clinical-safety` | 6 verifiable documentation Q&As (`PUBLIC_AEO_FAQS`). |
| `HowTo` | `/how-it-works`, `/install`, `/docs/pwa-installation` | Step-by-step bedside workflow & iOS/Android PWA installation. |
| `LearningResource` | All `/docs*` and `/templates/*` routes | Explicitly labels Draft v1 templates; no fake peer-review credentials. |
| *(None — `null`)* | All 8 private/admin/system routes | Private app and Admin emit zero public JSON-LD and enforce `noindex, nofollow`. |

## 4. Core Web Vitals & Technical Checklist
- **Canonicalization:** Every public route emits a single self-referencing HTTPS canonical on `https://casequill.in`.
- **Social Sharing (SMO):** Branded 1200×630 SVG share card at `/og-card.svg` referenced by `og:image` and `twitter:image`.
- **Accessibility & SXO:** Mobile-first `0px` horizontal overflow (`390px`, `768px`, `1440px`), semantic landmarks, keyboard focusable controls, and `0` `axe-core` WCAG 2.2 AA violations.
- **Security & XSS Hygiene:** `serializeJsonLdSafe()` escapes `<`, `>`, and `&` inside JSON-LD script tags.
