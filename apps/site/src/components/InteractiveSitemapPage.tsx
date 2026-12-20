import React, { useMemo, useState } from 'react';
import { PRODUCT_ROUTE_REGISTRY, type ProductRouteDefinition } from '@casequill/config';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { ProductEcosystemDiagram } from './VisualDiagrams.tsx';

type SurfaceFilter = 'all' | 'site' | 'docs' | 'app' | 'admin' | 'system';

const SURFACE_META: Record<
  Exclude<SurfaceFilter, 'all'>,
  { label: string; shortLabel: string; badge: string; desc: string }
> = {
  site: {
    label: 'Public Website (casequill.in)',
    shortLabel: 'Public Site',
    badge: 'Indexable · In sitemap.xml',
    desc: 'Marketing, pricing, growth programmes, templates, roadmap, status & draft trust policies.',
  },
  docs: {
    label: 'Visual Knowledge Hub (/docs)',
    shortLabel: 'Docs Hub',
    badge: 'Indexable · In sitemap.xml',
    desc: 'Beginner-friendly 3-layer guides, diagrams, PWA installation steps & troubleshooting.',
  },
  app: {
    label: 'Private Clinical Workspace (app)',
    shortLabel: 'Clinical App',
    badge: 'Private · STRICT noindex',
    desc: 'Offline-first Dexie workspace, case capture, ISBAR, viva cue cards & BYOK settings.',
  },
  admin: {
    label: 'Admin Control Centre (admin)',
    shortLabel: 'Admin',
    badge: 'Restricted · STRICT noindex',
    desc: 'RBAC & MFA operations console, pricing, growth, database status & AI Gate 0 controls.',
  },
  system: {
    label: 'System & Error Recovery States',
    shortLabel: 'System',
    badge: 'Operational · STRICT noindex',
    desc: 'All 12 HTTP recovery screens (400–503 & maintenance) with zero leaked stack traces.',
  },
};

export interface InteractiveSitemapPageProps {
  onNavigateSite: (path: string) => void;
  onOpenKnowledgeHub: (docPath?: string) => void;
  onLaunchClinicalApp: () => void;
  onOpenAdmin: () => void;
  onOpenSystemStates: () => void;
}

export const InteractiveSitemapPage: React.FC<InteractiveSitemapPageProps> = ({
  onNavigateSite,
  onOpenKnowledgeHub,
  onLaunchClinicalApp,
  onOpenAdmin,
  onOpenSystemStates,
}) => {
  const [surface, setSurface] = useState<SurfaceFilter>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const indexableCount = useMemo(
    () => PRODUCT_ROUTE_REGISTRY.filter((r) => r.includeInSitemap).length,
    [],
  );
  const privateCount = PRODUCT_ROUTE_REGISTRY.length - indexableCount;

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups: Array<Exclude<SurfaceFilter, 'all'>> =
      surface === 'all' ? ['site', 'docs', 'app', 'admin', 'system'] : [surface];
    return groups
      .map((g) => ({
        surface: g,
        routes: PRODUCT_ROUTE_REGISTRY.filter((r) => {
          if (r.surface !== g) return false;
          if (!q) return true;
          return (
            r.path.toLowerCase().includes(q) ||
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.routes.length > 0);
  }, [surface, query]);

  const handleRouteOpen = (route: ProductRouteDefinition) => {
    if (route.surface === 'site') onNavigateSite(route.path);
    else if (route.surface === 'docs') onOpenKnowledgeHub(route.path);
    else if (route.surface === 'admin') onOpenAdmin();
    else if (route.surface === 'system') onOpenSystemStates();
    else onLaunchClinicalApp();
  };

  const handleCopyPath = async (route: ProductRouteDefinition, e: React.MouseEvent) => {
    e.stopPropagation();
    const full = route.includeInSitemap ? `https://casequill.in${route.path}` : route.path;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(route.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  return (
    <div className="space-y-7" data-testid="interactive-sitemap-page">
      {/* Header & Live Counts */}
      <header className="rounded-2xl bg-gradient-to-br from-[#F2F9F8] via-white to-[#F7F9FA] dark:from-[#0C2629] dark:via-[#112028] dark:to-[#13222A] border border-[#CFE0DE] dark:border-[#263B46] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F6B66] dark:text-[#72C8C0]">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              Single-Source Route Registry
            </div>
            <h1 className="font-headline text-2xl sm:text-4xl font-bold text-[#172B36] dark:text-[#E2ECEF] tracking-tight">
              Interactive Visual Master Sitemap
            </h1>
            <p className="text-sm sm:text-base text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Browse every canonical page in CaseQuill — cleanly separating public indexable pages in <code className="font-mono-code text-xs">sitemap.xml</code> from private <code className="font-mono-code text-xs">noindex</code> clinical, admin, and API surfaces.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-white dark:bg-[#0D1A21] border border-[#DFE7E7] dark:border-[#263B46] px-4 py-3 text-center">
              <div className="text-[11px] font-medium text-[#526571] dark:text-[#A3B4BE]">Total</div>
              <div className="text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {PRODUCT_ROUTE_REGISTRY.length}
              </div>
            </div>
            <div className="rounded-xl bg-[#E6F3F1] dark:bg-[#0D3B39] border border-[#0F6B66]/25 px-4 py-3 text-center">
              <div className="text-[11px] font-medium text-[#084E4A] dark:text-[#A8EAE4]">Indexable</div>
              <div className="text-xl font-bold text-[#084E4A] dark:text-[#D2F2EE]">
                {indexableCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#EEF3F4] dark:bg-[#1A2D37] border border-[#526571]/25 px-4 py-3 text-center">
              <div className="text-[11px] font-medium text-[#354B57] dark:text-[#C5D5DE]">Noindex</div>
              <div className="text-xl font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {privateCount}
              </div>
            </div>
          </div>
        </div>

        {/* Search + Surface Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-[#DCE7E6] dark:border-[#223742]">
          <div className="flex flex-wrap gap-2">
            {([
              ['all', 'All Surfaces'],
              ['site', 'Public Site'],
              ['docs', 'Docs Hub'],
              ['app', 'Clinical App'],
              ['admin', 'Admin'],
              ['system', 'System'],
            ] as Array<[SurfaceFilter, string]>).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSurface(key)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  surface === key
                    ? 'bg-[#0F6B66] border-[#0F6B66] text-white'
                    : 'bg-white dark:bg-[#112028] border-[#CBD6D8] dark:border-[#2E4654] text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="relative flex items-center w-full md:w-72">
            <Search className="w-4 h-4 text-[#526571] absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter routes (e.g. pricing, docs)..."
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border border-[#CBD6D8] dark:border-[#2E4654] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF]"
            />
          </label>
        </div>
      </header>

      {/* Ecosystem Diagram */}
      <ProductEcosystemDiagram />

      {/* Grouped Interactive Route Cards */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-8 text-center text-sm text-[#526571] dark:text-[#A3B4BE]">
          No routes matched &ldquo;{query}&rdquo;. Clear the search box to browse all {PRODUCT_ROUTE_REGISTRY.length} registered routes.
        </div>
      ) : (
        visibleGroups.map(({ surface: grp, routes }) => {
          const meta = SURFACE_META[grp];
          const isPublic = grp === 'site' || grp === 'docs';
          return (
            <section
              key={grp}
              className="rounded-2xl bg-white dark:bg-[#112028] border border-[#DFE7E7] dark:border-[#263B46] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EDF2F3] dark:border-[#1E333E]">
                <div className="space-y-0.5">
                  <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] flex items-center gap-2">
                    {isPublic ? (
                      <ShieldCheck className="w-4 h-4 text-[#0F6B66] dark:text-[#72C8C0]" aria-hidden="true" />
                    ) : (
                      <Lock className="w-4 h-4 text-[#526571] dark:text-[#A3B4BE]" aria-hidden="true" />
                    )}
                    {meta.label} ({routes.length})
                  </h2>
                  <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">{meta.desc}</p>
                </div>
                <span
                  className={`text-[11px] font-semibold px-3 py-1 rounded-full shrink-0 w-fit ${
                    isPublic
                      ? 'bg-[#E6F3F1] dark:bg-[#0D3B39] text-[#084E4A] dark:text-[#A8EAE4]'
                      : 'bg-[#EEF3F4] dark:bg-[#1A2D37] text-[#354B57] dark:text-[#C5D5DE]'
                  }`}
                >
                  {meta.badge}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {routes.map((route) => (
                  <div
                    key={route.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleRouteOpen(route)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRouteOpen(route);
                      }
                    }}
                    className="group text-left p-4 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] hover:border-[#0F6B66] dark:hover:border-[#72C8C0] bg-[#F8FAFA] dark:bg-[#0D1A21] flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono-code text-xs font-bold text-[#0F6B66] dark:text-[#72C8C0] break-all">
                          {route.path}
                        </span>
                        <button
                          type="button"
                          aria-label={`Copy URL for ${route.path}`}
                          onClick={(e) => void handleCopyPath(route, e)}
                          className="p-1.5 rounded-lg hover:bg-[#E6F3F1] dark:hover:bg-[#1B313B] text-[#526571] dark:text-[#A3B4BE] shrink-0 cursor-pointer"
                        >
                          {copiedId === route.id ? (
                            <Check className="w-3.5 h-3.5 text-[#0F6B66]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <div className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                        {route.title}
                      </div>
                      <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] line-clamp-2">
                        {route.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E8EFEF] dark:border-[#1D313B] text-[11px]">
                      <span className="font-medium text-[#526571] dark:text-[#A3B4BE]">
                        {route.includeInSitemap ? 'sitemap.xml' : 'noindex'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0F6B66] dark:text-[#72C8C0] group-hover:translate-x-0.5 transition-transform">
                        Open <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}

      {/* SEO & Crawler Boundary Footer */}
      <section className="rounded-2xl bg-[#F5F8F8] dark:bg-[#14242C] border border-[#DFE7E7] dark:border-[#263B46] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
            Crawler Separation &amp; XML Sitemap Integrity
          </h3>
          <p className="text-xs text-[#526571] dark:text-[#A3B4BE]">
            Public site (<code className="font-mono-code">robots.txt</code>) exposes only educational &amp; trust routes; private <code className="font-mono-code">/api/</code>, <code className="font-mono-code">/app/</code>, <code className="font-mono-code">/admin/</code>, <code className="font-mono-code">/auth/</code>, and <code className="font-mono-code">/system/</code> paths remain strictly blocked from search indexing.
          </p>
        </div>
        <a
          href="/sitemap.xml"
          target="_blank"
          rel="noreferrer"
          className="min-h-[40px] px-4 rounded-xl border border-[#0F6B66] dark:border-[#72C8C0] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center gap-1.5 shrink-0"
        >
          View sitemap.xml <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </section>
    </div>
  );
};
