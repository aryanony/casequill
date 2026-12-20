/**
 * Public site foundation (casequill.in — Next.js App Router).
 * Strict boundary: ZERO access to private case tables, Dexie, or authenticated user data.
 * Renders only public educational copy and shared synthetic template definitions from @casequill/templates.
 */
import { MEDICINE_LONG_CASE_V1, PRIMARY_SYNTHETIC_CASE } from '@casequill/templates';

export const publicSiteMetadata = {
  title: 'CaseQuill — Capture once. Present with confidence.',
  description:
    'Mobile-first clinical documentation, learning, and presentation workspace for medical students, interns, and doctors. Offline-capable and useful without AI.',
  canonicalBaseUrl: 'https://casequill.in',
};

export function getPublicTemplatePreviewData() {
  return {
    template: {
      name: MEDICINE_LONG_CASE_V1.name,
      version: MEDICINE_LONG_CASE_V1.version,
      reviewStatus: MEDICINE_LONG_CASE_V1.reviewStatus,
      reviewNotice: MEDICINE_LONG_CASE_V1.reviewNotice,
      sectionCount: MEDICINE_LONG_CASE_V1.sections.length,
    },
    syntheticSample: {
      badge: 'SYNTHETIC — NOT A REAL PATIENT',
      caseRef: PRIMARY_SYNTHETIC_CASE.caseRef,
      title: PRIMARY_SYNTHETIC_CASE.title,
    },
  };
}
