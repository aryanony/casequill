import React from 'react';

interface DiagramProps {
  className?: string;
}

/**
 * 1. Product Ecosystem Diagram: Public Site, Visual Knowledge Hub, Private Clinical PWA,
 * Separate Admin Control Plane, and Trusted /api/v1 + Supabase RLS boundary.
 */
export const ProductEcosystemDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 300"
    role="img"
    aria-labelledby="eco-title eco-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#F8FAFB] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="eco-title">CaseQuill Product Ecosystem Architecture</title>
    <desc id="eco-desc">
      Visual architecture separating the Public Website and Public Knowledge Hub from the
      private Clinical PWA, separate Admin Control Plane, and server-side API with Row Level Security.
    </desc>

    {/* Public Zone */}
    <rect x="20" y="22" width="235" height="256" rx="16" fill="#EDF7F6" stroke="#005259" strokeWidth="1.5" strokeDasharray="5 4" />
    <text x="38" y="48" fontSize="11" fontWeight="700" fill="#005259" letterSpacing="0.08em">
      PUBLIC INDEXABLE ZONE
    </text>

    <rect x="36" y="64" width="203" height="86" rx="12" fill="#FFFFFF" stroke="#B9D5D3" strokeWidth="1.5" />
    <text x="52" y="92" fontSize="14" fontWeight="700" fill="#0F172A">Public Website (site)</text>
    <text x="52" y="112" fontSize="11.5" fill="#475569">Product, Templates, FAQ</text>
    <text x="52" y="130" fontSize="11.5" fill="#475569">Draft Legal &amp; Trust Pages</text>

    <rect x="36" y="168" width="203" height="86" rx="12" fill="#FFFFFF" stroke="#B9D5D3" strokeWidth="1.5" />
    <text x="52" y="196" fontSize="14" fontWeight="700" fill="#0F172A">Knowledge Hub (/docs)</text>
    <text x="52" y="216" fontSize="11.5" fill="#475569">3-Layer Visual Guides</text>
    <text x="52" y="234" fontSize="11.5" fill="#475569">Install, Workflows &amp; Glossary</text>

    {/* Private Clinical App */}
    <rect x="292" y="22" width="246" height="256" rx="16" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2" />
    <text x="310" y="48" fontSize="11" fontWeight="700" fill="#0F766E" letterSpacing="0.08em">
      PRIVATE NOINDEX WORKSPACE
    </text>

    <rect x="308" y="64" width="214" height="104" rx="12" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
    <text x="324" y="92" fontSize="14" fontWeight="700" fill="#0F172A">Clinical PWA (app)</text>
    <text x="324" y="112" fontSize="11.5" fill="#334155">Capture, Readiness &amp; Viva</text>
    <text x="324" y="130" fontSize="11.5" fill="#334155">Dexie IndexedDB Offline-First</text>
    <text x="324" y="148" fontSize="11" fontWeight="700" fill="#005259">Gate 0: Deterministic · Zero AI</text>

    <rect x="308" y="184" width="214" height="72" rx="12" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <text x="324" y="210" fontSize="13" fontWeight="700" fill="#92400E">Privacy &amp; Safety Guardrails</text>
    <text x="324" y="230" fontSize="11.5" fill="#78350F">De-ID Scan + SW Static-Only</text>
    <text x="324" y="246" fontSize="11" fill="#78350F">Zero Clinical Cache on Logout</text>

    {/* Trusted Backend + Admin */}
    <rect x="574" y="22" width="226" height="256" rx="16" fill="#F1F5F9" stroke="#334155" strokeWidth="1.5" />
    <text x="592" y="48" fontSize="11" fontWeight="700" fill="#334155" letterSpacing="0.08em">
      TRUSTED SERVER &amp; ADMIN
    </text>

    <rect x="590" y="64" width="194" height="88" rx="12" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
    <text x="606" y="92" fontSize="13.5" fontWeight="700" fill="#0F172A">/api/v1 + Postgres RLS</text>
    <text x="606" y="112" fontSize="11.5" fill="#475569">Owner-Scoped Queries</text>
    <text x="606" y="130" fontSize="11.5" fill="#475569">Conflict-Safe Idempotent Sync</text>

    <rect x="590" y="170" width="194" height="86" rx="12" fill="#FEF2F2" stroke="#B91C1C" strokeWidth="1.5" />
    <text x="606" y="196" fontSize="13.5" fontWeight="700" fill="#991B1B">Admin Control Plane</text>
    <text x="606" y="216" fontSize="11.5" fill="#7F1D1D">Templates, Flags, Audit Logs</text>
    <text x="606" y="234" fontSize="11" fontWeight="700" fill="#991B1B">Zero Access to Private Cases</text>

    {/* Connectors */}
    <path d="M 255 110 L 292 110" stroke="#005259" strokeWidth="2" markerEnd="url(#arrow-teal)" />
    <path d="M 538 108 L 590 108" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow-slate)" />
    <line x1="590" y1="212" x2="538" y2="212" stroke="#B91C1C" strokeWidth="2" strokeDasharray="4 4" />
    <text x="546" y="205" fontSize="10" fontWeight="700" fill="#991B1B">BLOCKED</text>

    <defs>
      <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#005259" />
      </marker>
      <marker id="arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
      </marker>
    </defs>
  </svg>
);

/**
 * 2. Nine Explicit Clinical Fact States Diagram (Zero Assumed Normals)
 */
export const NineFactStatesDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 265"
    role="img"
    aria-labelledby="fact-title fact-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#FFFFFF] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="fact-title">Nine Explicit Clinical Fact States</title>
    <desc id="fact-desc">
      CaseQuill separates confirmed positive or negative clinical facts from explicit unexamined,
      unasked, deferred, or uncertain states so omitted findings are never printed as normal.
    </desc>

    <text x="24" y="34" fontSize="13" fontWeight="700" fill="#005259">
      CLINICAL SAFETY INVARIANT: BLANK FIELDS ARE NEVER ASSUMED NORMAL
    </text>

    {/* Column 1: Confirmed */}
    <rect x="24" y="50" width="244" height="194" rx="14" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
    <text x="40" y="76" fontSize="12" fontWeight="700" fill="#0F766E">CONFIRMED EVIDENCE (3)</text>
    <rect x="40" y="90" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#99F6E4" />
    <text x="52" y="114" fontSize="12.5" fontWeight="600" fill="#0F172A">1. Present (Positive finding)</text>
    <rect x="40" y="138" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#99F6E4" />
    <text x="52" y="162" fontSize="12.5" fontWeight="600" fill="#0F172A">2. Pertinent Negative</text>
    <rect x="40" y="186" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#99F6E4" />
    <text x="52" y="210" fontSize="12.5" fontWeight="600" fill="#0F172A">3. Measured / Recorded Value</text>

    {/* Column 2: Explicit Omission */}
    <rect x="288" y="50" width="244" height="194" rx="14" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <text x="304" y="76" fontSize="12" fontWeight="700" fill="#B45309">EXPLICIT OMISSIONS (3)</text>
    <rect x="304" y="90" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FDE68A" />
    <text x="316" y="114" fontSize="12.5" fontWeight="600" fill="#0F172A">4. Not Asked Yet</text>
    <rect x="304" y="138" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FDE68A" />
    <text x="316" y="162" fontSize="12.5" fontWeight="600" fill="#0F172A">5. Not Examined Yet</text>
    <rect x="304" y="186" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FDE68A" />
    <text x="316" y="210" fontSize="12.5" fontWeight="600" fill="#0F172A">6. Pending / Not Available</text>

    {/* Column 3: Boundary & Review */}
    <rect x="552" y="50" width="244" height="194" rx="14" fill="#FEF2F2" stroke="#B91C1C" strokeWidth="1.5" />
    <text x="568" y="76" fontSize="12" fontWeight="700" fill="#991B1B">BOUNDARY &amp; REVIEW (3)</text>
    <rect x="568" y="90" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FECACA" />
    <text x="580" y="114" fontSize="12.5" fontWeight="600" fill="#0F172A">7. Patient Unable / Unknown</text>
    <rect x="568" y="138" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FECACA" />
    <text x="580" y="162" fontSize="12.5" fontWeight="600" fill="#0F172A">8. Not Applicable (Explicit)</text>
    <rect x="568" y="186" width="212" height="38" rx="8" fill="#FFFFFF" stroke="#FECACA" />
    <text x="580" y="210" fontSize="12.5" fontWeight="600" fill="#0F172A">9. Uncertain / Needs Review</text>
  </svg>
);

/**
 * 3. Deterministic Case-to-Presentation Pipeline Diagram (Zero AI)
 */
export const DeterministicPipelineDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 200"
    role="img"
    aria-labelledby="pipe-title pipe-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#F8FAFB] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="pipe-title">Deterministic Clinical Documentation Pipeline</title>
    <desc id="pipe-desc">
      Four deterministic steps from structured ward capture to readiness checks, source-only
      case sheet and ISBAR outputs, and timed viva cue cards with zero AI generation.
    </desc>

    {[
      { x: 20, step: 'STEP 1', title: 'Structured Capture', line1: 'Long, Short or Quick', line2: '9 explicit fact states', fill: '#FFFFFF', stroke: '#005259' },
      { x: 222, step: 'STEP 2', title: 'Neutral Readiness', line1: 'Missing & unexamined', line2: 'Zero punitive grades', fill: '#F0FDFA', stroke: '#0F766E' },
      { x: 424, step: 'STEP 3', title: 'Source-Only Outputs', line1: 'Case Sheet & ISBAR', line2: 'De-ID export gate', fill: '#FFFBEB', stroke: '#D97706' },
      { x: 626, step: 'STEP 4', title: 'Viva & Handover', line1: 'Cue cards & timer', line2: 'Print / PDF ready', fill: '#FFFFFF', stroke: '#334155' },
    ].map((box, idx) => (
      <g key={box.step}>
        <rect x={box.x} y="38" width="174" height="122" rx="14" fill={box.fill} stroke={box.stroke} strokeWidth="1.75" />
        <text x={box.x + 16} y="64" fontSize="10.5" fontWeight="700" fill={box.stroke} letterSpacing="0.08em">
          {box.step}
        </text>
        <text x={box.x + 16} y="88" fontSize="14" fontWeight="700" fill="#0F172A">
          {box.title}
        </text>
        <text x={box.x + 16} y="114" fontSize="11.5" fill="#475569">
          {box.line1}
        </text>
        <text x={box.x + 16} y="134" fontSize="11.5" fill="#475569">
          {box.line2}
        </text>
        {idx < 3 && (
          <path
            d={`M ${box.x + 174} 99 L ${box.x + 202} 99`}
            stroke="#005259"
            strokeWidth="2.2"
            markerEnd="url(#pipe-arrow)"
          />
        )}
      </g>
    ))}

    <defs>
      <marker id="pipe-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#005259" />
      </marker>
    </defs>
  </svg>
);

/**
 * 4. Offline-First Sync & Conflict-Preservation Diagram
 */
export const OfflineSyncConflictDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 225"
    role="img"
    aria-labelledby="sync-title sync-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#FFFFFF] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="sync-title">Offline-First Sync and Conflict Preservation Flow</title>
    <desc id="sync-desc">
      Edits save instantaneously to local Dexie IndexedDB, queue idempotently while offline,
      sync via version-checked API calls when online, and preserve conflicts as a separate copy.
    </desc>

    <rect x="20" y="34" width="175" height="156" rx="14" fill="#F0FDFA" stroke="#005259" strokeWidth="1.75" />
    <text x="36" y="64" fontSize="11" fontWeight="700" fill="#005259">WARD DEVICE (LOCAL)</text>
    <text x="36" y="90" fontSize="13.5" fontWeight="700" fill="#0F172A">Dexie IndexedDB</text>
    <text x="36" y="114" fontSize="11.5" fill="#334155">Instant writes offline</text>
    <text x="36" y="134" fontSize="11.5" fill="#334155">Durable Sync Outbox</text>
    <text x="36" y="156" fontSize="11" fontWeight="600" fill="#0F766E">Zero data loss in lift</text>

    <rect x="235" y="34" width="190" height="156" rx="14" fill="#F8FAFB" stroke="#475569" strokeWidth="1.5" />
    <text x="251" y="64" fontSize="11" fontWeight="700" fill="#475569">IDEMPOTENT SYNC</text>
    <text x="251" y="90" fontSize="13.5" fontWeight="700" fill="#0F172A">Version Check Gate</text>
    <text x="251" y="114" fontSize="11.5" fill="#334155">Base version matches?</text>
    <text x="251" y="134" fontSize="11.5" fill="#334155">UUID idempotency key</text>
    <text x="251" y="156" fontSize="11" fill="#475569">Retries safely on 408/503</text>

    {/* Success Path */}
    <rect x="475" y="24" width="322" height="78" rx="12" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
    <text x="493" y="50" fontSize="11" fontWeight="700" fill="#047857">MATCH → CLEAN COMMIT</text>
    <text x="493" y="72" fontSize="13" fontWeight="700" fill="#0F172A">Synced to Owner-Scoped Postgres (RLS)</text>
    <text x="493" y="90" fontSize="11" fill="#334155">Updated version returned to local device</text>

    {/* Conflict Path */}
    <rect x="475" y="122" width="322" height="82" rx="12" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <text x="493" y="148" fontSize="11" fontWeight="700" fill="#B45309">MISMATCH (HTTP 409) → ZERO SILENT OVERWRITE</text>
    <text x="493" y="170" fontSize="13" fontWeight="700" fill="#0F172A">Both Versions Preserved + Conflict Copy</text>
    <text x="493" y="189" fontSize="11" fill="#78350F">User reviews diff &amp; resolves explicitly</text>

    <path d="M 195 112 L 235 112" stroke="#005259" strokeWidth="2" />
    <path d="M 425 84 L 475 64" stroke="#059669" strokeWidth="2" />
    <path d="M 425 138 L 475 162" stroke="#D97706" strokeWidth="2" />
  </svg>
);

/**
 * 5. Cross-Platform PWA Install Flow Diagram (iOS Safari, Android Chrome, Desktop)
 */
export const PwaInstallFlowDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 220"
    role="img"
    aria-labelledby="pwa-title pwa-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#F8FAFB] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="pwa-title">Install CaseQuill PWA Across iOS, Android, and Desktop</title>
    <desc id="pwa-desc">
      Side-by-side steps to install the CaseQuill Progressive Web App on iOS Safari,
      Android Chrome or Edge, and Desktop browsers for full-screen offline ward use.
    </desc>

    {/* Android */}
    <rect x="20" y="24" width="246" height="172" rx="14" fill="#FFFFFF" stroke="#005259" strokeWidth="1.5" />
    <text x="36" y="52" fontSize="11" fontWeight="700" fill="#005259">ANDROID (CHROME / EDGE)</text>
    <text x="36" y="80" fontSize="12.5" fontWeight="600" fill="#0F172A">1. Open app in Chrome</text>
    <text x="36" y="106" fontSize="12.5" fontWeight="600" fill="#0F172A">2. Tap Install App banner</text>
    <text x="36" y="132" fontSize="12.5" fontWeight="600" fill="#0F172A">   (or menu ⋮ → Install)</text>
    <text x="36" y="162" fontSize="11.5" fill="#0F766E">Opens standalone without URL bar</text>

    {/* iOS Safari */}
    <rect x="287" y="24" width="246" height="172" rx="14" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
    <text x="303" y="52" fontSize="11" fontWeight="700" fill="#0F766E">IPHONE / IPAD (SAFARI)</text>
    <text x="303" y="80" fontSize="12.5" fontWeight="600" fill="#0F172A">1. Open in Apple Safari</text>
    <text x="303" y="106" fontSize="12.5" fontWeight="600" fill="#0F172A">2. Tap Share icon (□↑)</text>
    <text x="303" y="132" fontSize="12.5" fontWeight="600" fill="#0F172A">3. Tap Add to Home Screen</text>
    <text x="303" y="162" fontSize="11.5" fill="#0F766E">Manual flow (iOS has no prompt)</text>

    {/* Desktop */}
    <rect x="554" y="24" width="246" height="172" rx="14" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
    <text x="570" y="52" fontSize="11" fontWeight="700" fill="#475569">DESKTOP (CHROME / EDGE)</text>
    <text x="570" y="80" fontSize="12.5" fontWeight="600" fill="#0F172A">1. Click Install icon in</text>
    <text x="570" y="106" fontSize="12.5" fontWeight="600" fill="#0F172A">   browser address bar</text>
    <text x="570" y="132" fontSize="12.5" fontWeight="600" fill="#0F172A">2. Pin to Dock or Taskbar</text>
    <text x="570" y="162" fontSize="11.5" fill="#475569">Fast keyboard &amp; print layout</text>
  </svg>
);

/**
 * 6. Security & Privacy Trust Boundary Diagram
 */
export const SecurityTrustBoundaryDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 220"
    role="img"
    aria-labelledby="sec-title sec-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#FFFFFF] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="sec-title">CaseQuill Security and Privacy Trust Boundaries</title>
    <desc id="sec-desc">
      Four enforced trust controls: static-only service worker caching, de-identification check
      before export, database Row Level Security per owner, and hard admin isolation from private notes.
    </desc>

    {[
      { x: 20, tag: 'CONTROL 1', title: 'Static-Only SW', body: 'API & clinical JSON never cached by Service Worker.', color: '#005259' },
      { x: 222, tag: 'CONTROL 2', title: 'De-ID Export Gate', body: 'Blocks names, phones, UHIDs before share/print.', color: '#B45309' },
      { x: 424, tag: 'CONTROL 3', title: 'Postgres RLS', body: 'auth.uid() = owner_id enforced at DB engine level.', color: '#0F766E' },
      { x: 626, tag: 'CONTROL 4', title: 'Zero Private Admin', body: 'Admin API has zero endpoints for private user cases.', color: '#991B1B' },
    ].map((item) => (
      <g key={item.tag}>
        <rect x={item.x} y="30" width="174" height="160" rx="14" fill="#F8FAFB" stroke={item.color} strokeWidth="1.75" />
        <text x={item.x + 14} y="56" fontSize="10.5" fontWeight="700" fill={item.color} letterSpacing="0.08em">
          {item.tag}
        </text>
        <text x={item.x + 14} y="84" fontSize="14" fontWeight="700" fill="#0F172A">
          {item.title}
        </text>
        <foreignObject x={item.x + 14} y="96" width="146" height="84">
          <p className="text-[11.5px] leading-relaxed text-slate-600">{item.body}</p>
        </foreignObject>
      </g>
    ))}
  </svg>
);

/**
 * 7. Roadmap & Approval Gates Diagram (NOW / NEXT / LATER)
 */
export const RoadmapGatesDiagram: React.FC<DiagramProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 820 215"
    role="img"
    aria-labelledby="road-title road-desc"
    className={`w-full h-auto rounded-2xl border border-[#DCE5E7] bg-[#F8FAFB] dark:border-slate-700 dark:bg-slate-900 ${className}`}
  >
    <title id="road-title">CaseQuill NOW, NEXT, and LATER Roadmap with Approval Gates</title>
    <desc id="road-desc">
      Release sequence from current deterministic offline-first foundation through external legal,
      clinical, and staging sign-off gates to future postgraduate and AI-governed phases.
    </desc>

    <rect x="20" y="28" width="244" height="160" rx="14" fill="#ECFDF5" stroke="#059669" strokeWidth="1.75" />
    <text x="38" y="54" fontSize="11" fontWeight="700" fill="#047857">NOW · BUILT &amp; LOCAL VERIFIED</text>
    <text x="38" y="80" fontSize="13.5" fontWeight="700" fill="#0F172A">Deterministic Core PWA</text>
    <text x="38" y="106" fontSize="11.5" fill="#334155">• 9 Fact States + Readiness</text>
    <text x="38" y="126" fontSize="11.5" fill="#334155">• Case Sheet, ISBAR, Viva</text>
    <text x="38" y="146" fontSize="11.5" fill="#334155">• Public Site, /docs &amp; Admin</text>
    <text x="38" y="166" fontSize="11.5" fill="#047857">• Zero AI (Gate 0 active)</text>

    <rect x="288" y="28" width="244" height="160" rx="14" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.75" />
    <text x="306" y="54" fontSize="11" fontWeight="700" fill="#B45309">NEXT · HUMAN &amp; STAGING GATES</text>
    <text x="306" y="80" fontSize="13.5" fontWeight="700" fill="#0F172A">Pre-Launch Sign-Offs</text>
    <text x="306" y="106" fontSize="11.5" fill="#78350F">• Live Supabase Staging Proof</text>
    <text x="306" y="126" fontSize="11.5" fill="#78350F">• Qualified Indian Legal Review</text>
    <text x="306" y="146" fontSize="11.5" fill="#78350F">• Clinical Reviewer Sign-Off</text>
    <text x="306" y="166" fontSize="11.5" fill="#78350F">• Real Device Ward UAT</text>

    <rect x="556" y="28" width="244" height="160" rx="14" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" strokeDasharray="5 4" />
    <text x="574" y="54" fontSize="11" fontWeight="700" fill="#475569">LATER · FUTURE (NOT LIVE)</text>
    <text x="574" y="80" fontSize="13.5" fontWeight="700" fill="#0F172A">Post-Beta Expansion</text>
    <text x="574" y="106" fontSize="11.5" fill="#475569">• PG / Resident Specialties</text>
    <text x="574" y="126" fontSize="11.5" fill="#475569">• Faculty Review Workflows</text>
    <text x="574" y="146" fontSize="11.5" fill="#475569">• Governed AI (Post-Gate 1+)</text>
    <text x="574" y="166" fontSize="11.5" fill="#475569">• Native Mobile Evaluation</text>
  </svg>
);
