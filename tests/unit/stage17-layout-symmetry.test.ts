import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '..', '..');

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Stage 17 — Golden Ratio, Symmetry & Anti-Squish Responsive Layout Contract', () => {
  it('prevents 1-word-per-line prose squishing in LearnView hero & Guided Practice Case and equalizes finding cards', () => {
    const learn = read('apps/app/src/features/LearnView.tsx');
    expect(learn).toContain('flex flex-col lg:flex-row lg:items-start justify-between gap-4');
    expect(learn).toContain('flex flex-wrap gap-2 lg:shrink-0 lg:justify-end');
    expect(learn).toContain('flex-1 min-w-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4');
    expect(learn).toContain('space-y-1.5 flex-1 min-w-0 max-w-prose');
    expect(learn).toContain('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch');
    expect(learn).toContain('h-full');
  });

  it('applies Golden Ratio (1.618:1 / 0.382:0.618) proportions across primary clinical, site, docs, and admin split layouts', () => {
    const goldenFiles: Array<[string, string]> = [
      ['apps/app/src/features/TodayView.tsx', '1.618fr'],
      ['apps/app/src/features/CasesListView.tsx', '1.618fr'],
      ['apps/app/src/features/CaseWorkspace.tsx', '1.618fr'],
      ['apps/app/src/features/CaptureSectionView.tsx', '1.618fr'],
      ['apps/app/src/features/CaseSheetView.tsx', '0.382fr'],
      ['apps/app/src/features/CaseSheetView.tsx', '0.618fr'],
      ['apps/site/src/KnowledgeHubApp.tsx', '1.618fr'],
      ['apps/site/src/PublicSiteApp.tsx', '1.618fr'],
      ['apps/admin/src/AdminNotificationsView.tsx', '1.618fr'],
      ['apps/admin/src/AdminSeoMarketingView.tsx', '1.618fr'],
    ];

    for (const [file, token] of goldenFiles) {
      const content = read(file);
      expect(content, `${file} should define Golden Ratio track ${token}`).toContain(token);
    }
  });

  it('enforces flex-1 min-w-0 text resilience and symmetrical card heights across all workspaces', () => {
    const flexResilientFiles = [
      'apps/app/src/features/TodayView.tsx',
      'apps/app/src/features/CasesListView.tsx',
      'apps/app/src/features/AccountPrivacyView.tsx',
      'apps/app/src/features/CaptureSectionView.tsx',
      'apps/app/src/features/CompletenessView.tsx',
      'apps/app/src/features/IsbarView.tsx',
      'apps/app/src/features/ExportView.tsx',
      'apps/app/src/components/SystemStatesLibrary.tsx',
      'apps/site/src/KnowledgeHubApp.tsx',
      'apps/site/src/PublicSiteApp.tsx',
      'apps/admin/src/AdminNotificationsView.tsx',
      'apps/admin/src/AdminAnalyticsViews.tsx',
      'apps/admin/src/AdminApp.tsx',
    ];

    for (const file of flexResilientFiles) {
      const content = read(file);
      expect(content, `${file} must guard flex prose containers with flex-1 min-w-0`).toContain(
        'flex-1 min-w-0',
      );
    }

    const exportView = read('apps/app/src/features/ExportView.tsx');
    expect(exportView).toContain('items-stretch');
    expect(exportView).toContain('cq-card-interactive cq-press min-h-[92px] h-full');
    expect(exportView).toContain('shadow-xs');

    const systemStates = read('apps/app/src/components/SystemStatesLibrary.tsx');
    expect(systemStates).toContain('items-stretch');
    expect(systemStates).toContain('h-full shadow-xs');

    const publicSite = read('apps/site/src/PublicSiteApp.tsx');
    expect(publicSite).toContain('items-stretch');
  });
});
