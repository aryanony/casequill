import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { clampSliderValue, computeSliderPercent } from '../../packages/ui/src/haptics.ts';

const ROOT = path.resolve(__dirname, '..', '..');

describe('Neon-Glassmorphism Sliders, Slide Bars, Scrollbars & Micro-Elements', () => {
  it('defines Tailwind v4 dark variant, global glass scrollbars, neon bars, keycaps, and reduced-motion fallbacks in globals.css', () => {
    const css = fs.readFileSync(path.join(ROOT, 'apps/app/src/styles/globals.css'), 'utf8');

    expect(css).toContain('@import "tailwindcss";');
    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));');

    // Global & scroller scrollbar styling
    expect(css).toContain('*::-webkit-scrollbar');
    expect(css).toContain('*::-webkit-scrollbar-track');
    expect(css).toContain('*::-webkit-scrollbar-thumb');
    expect(css).toContain('scrollbar-width: thin');
    expect(css).toContain('.cq-scroller-x');
    expect(css).toContain('.cq-scroller-glass');

    // Neon/glassmorphism surface, bar, keycap, and active tab primitives
    expect(css).toContain('.cq-glass-surface');
    expect(css).toContain('.cq-glass-bar');
    expect(css).toContain('.cq-neon-bar');
    expect(css).toContain('.cq-progress-sheen');
    expect(css).toContain('.cq-keycap');
    expect(css).toContain('.cq-tab-active');

    // Universal native range input styling without breaking custom RangeSlider overlay
    expect(css).toContain("input[type='range']:not(.cq-range-native-overlay)");

    // Reduced motion safety
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.cq-progress-sheen::after');
  });

  it('wires neon-glass classes cleanly across shared FormControls, DesignSystem, SplashAndLoaders, and Navigation', () => {
    const formControls = fs.readFileSync(path.join(ROOT, 'packages/ui/src/FormControls.tsx'), 'utf8');
    const designSystem = fs.readFileSync(path.join(ROOT, 'packages/ui/src/DesignSystem.tsx'), 'utf8');
    const splashLoaders = fs.readFileSync(
      path.join(ROOT, 'packages/ui/src/SplashAndLoaders.tsx'),
      'utf8',
    );
    const appShell = fs.readFileSync(path.join(ROOT, 'apps/app/src/App.tsx'), 'utf8');
    const casesList = fs.readFileSync(
      path.join(ROOT, 'apps/app/src/features/CasesListView.tsx'),
      'utf8',
    );
    const workspace = fs.readFileSync(
      path.join(ROOT, 'apps/app/src/features/CaseWorkspace.tsx'),
      'utf8',
    );

    expect(formControls).toContain('cq-neon-bar');
    expect(formControls).toContain('cq-progress-sheen');
    expect(formControls).toContain('cq-range-native-overlay');
    expect(formControls).toContain('cq-glass-surface');
    expect(formControls).toContain('cq-scroller-glass');

    expect(designSystem).toContain('cq-glass-surface');
    expect(splashLoaders).toContain('cq-neon-bar');
    expect(appShell).toContain('cq-glass-bar');
    expect(appShell).toContain('cq-keycap');
    expect(appShell).toContain('cq-badge-glow');

    // Interactive horizontal scrollers use sleek .cq-scroller-x instead of hiding scrollbars
    expect(casesList).toContain('cq-scroller-x');
    expect(workspace).toContain('cq-scroller-x');
  });

  it('computes accurate slider clamping and percentage fill across viva & audio ranges', () => {
    expect(clampSliderValue(7, 2, 20, 1)).toBe(7);
    expect(clampSliderValue(99, 2, 20, 1)).toBe(20);
    expect(clampSliderValue(-5, 0, 100, 5)).toBe(0);
    expect(clampSliderValue(73, 0, 100, 5)).toBe(75);
    expect(computeSliderPercent(11, 2, 20)).toBe(50);
    expect(computeSliderPercent(75, 0, 100)).toBe(75);
  });
});
