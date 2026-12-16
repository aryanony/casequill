import { describe, expect, it } from 'vitest';
import {
  PLAIN_LANGUAGE_GLOSSARY,
  translateAdminErrorToPlainLanguage,
} from '../../packages/ui/src/DesignSystem.tsx';
import { ONBOARDING_STEPS } from '../../apps/app/src/components/OnboardingGuideModal.tsx';

describe('Stage 11 — Human-Centred UX Design System & Plain-Language Safeguards', () => {
  it('provides plain everyday English replacements for key technical jargon', () => {
    expect(PLAIN_LANGUAGE_GLOSSARY.length).toBeGreaterThanOrEqual(10);
    const map = new Map(PLAIN_LANGUAGE_GLOSSARY.map((item) => [item.technical, item.everyday]));
    expect(map.get('Synchronization')).toBe('Sync your notes');
    expect(map.get('Authentication')).toBe('Sign in');
    expect(map.get('Configuration')).toBe('Settings');
    expect(map.get('Credentials')).toBe('Connection details');
    expect(map.get('De-identification')).toBe('Remove patient details');
  });

  it('translates raw admin/backend error codes into calm non-engineer diagnostics while preserving technical code', () => {
    const dbErr = translateAdminErrorToPlainLanguage('SUPABASE_CONNECTION_FAILED');
    expect(dbErr.title).toBe('Database connection needs attention');
    expect(dbErr.explanation.toLowerCase()).toContain('cannot connect');
    expect(dbErr.technicalCode).toBe('SUPABASE_CONNECTION_FAILED');

    const gate0Err = translateAdminErrorToPlainLanguage(
      'Blocked (403 GATE_0_LOCKED): AI features remain permanently locked off',
    );
    expect(gate0Err.title).toBe('AI features are safely locked off');
    expect(gate0Err.severity).toBe('info');

    const mfaErr = translateAdminErrorToPlainLanguage(
      'Blocked (403): Verified MFA is mandatory for administrative mutations.',
    );
    expect(mfaErr.title).toBe('Two-step verification is needed first');

    const rbacErr = translateAdminErrorToPlainLanguage(
      'Blocked (403): Role "support_readonly" is not permitted to perform "feature_flag.toggle".',
    );
    expect(rbacErr.title).toBe('Your role cannot make this change');
    expect(rbacErr.severity).toBe('error');

    const conflictErr = translateAdminErrorToPlainLanguage('HTTP 409 SYNC_CONFLICT');
    expect(conflictErr.title).toBe('Two versions need checking');
  });

  it('defines a concise 5-step illustrated onboarding tour covering core safety and offline basics', () => {
    expect(ONBOARDING_STEPS).toHaveLength(5);
    const titles = ONBOARDING_STEPS.map((s) => s.title).join(' ').toLowerCase();
    expect(titles).toContain('normal');
    expect(titles).toContain('signal');
    expect(titles).toContain('patient details');
    for (const step of ONBOARDING_STEPS) {
      expect(step.description.length).toBeLessThan(220);
      expect(step.illustration.length).toBeGreaterThan(0);
    }
  });
});
