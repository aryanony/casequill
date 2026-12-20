/**
 * CaseQuill Design System Tokens (Source: casequill_design_system.md & Stitch specs)
 * Zero-pill discipline, Ward/Capture (#F7F9F8) + Study/Present (#FCFAF5) + Dark (#0B171D)
 */
export const CASEQUILL_TOKENS = {
  colors: {
    deepTeal: '#0F6B66',
    darkTeal: '#084E4A',
    tealTint: '#E6F3F1',
    ink: '#172B36',
    inkSecondary: '#526571',
    warmPaper: '#FCFAF5',
    coolSurface: '#EEF3F4',
    wardBackground: '#F7F9F8',
    borderSubtle: '#DFE7E7',
    calmGreen: '#23856D',
    softGreen: '#E7F4EC',
    amberAttention: '#A86B16',
    softAmber: '#FFF4DF',
    clinicalError: '#B64A42',
    softError: '#FCEDEA',
    infoBlue: '#356F9D',
    softInfo: '#EAF2F9',
    darkBackground: '#0B171D',
    darkSurface: '#112028',
    darkSurfacePaper: '#16262F',
    darkPrimary: '#72C8C0',
  },
  spacing: {
    touchMinPx: 44,
    mobileMarginPx: 16,
    desktopMarginPx: 32,
  },
  featureFlags: {
    'ai.wording_polish.enabled': false,
    'ai.organise_entered_facts.enabled': false,
    'sharing.snapshot.enabled': false,
    'billing.plans.enabled': false,
    'calculators.offline.enabled': false,
  },
} as const;

export type FeatureFlagKey = keyof typeof CASEQUILL_TOKENS.featureFlags;
