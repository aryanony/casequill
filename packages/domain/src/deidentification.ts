export interface IdentifierWarning {
  category: 'phone_number' | 'abha_id' | 'email_address' | 'hospital_id' | 'explicit_name_cue';
  label: string;
  matchedSample: string;
  guidance: string;
}

export interface DeIdentificationScanResult {
  hasLikelyIdentifiers: boolean;
  warnings: IdentifierWarning[];
  limitationNotice: string;
}

const SCAN_PATTERNS: Array<{
  category: IdentifierWarning['category'];
  label: string;
  regex: RegExp;
  guidance: string;
}> = [
  {
    category: 'abha_id',
    label: 'Possible 14-digit ABHA / health ID',
    regex: /\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    guidance: 'Remove any ABHA number or 14-digit government/health identifier.',
  },
  {
    category: 'phone_number',
    label: 'Possible phone number',
    regex: /(?:\+91[-\s]?)?\b[6-9]\d{9}\b|\b\d{10}\b/g,
    guidance: 'Remove mobile or landline phone numbers before copying.',
  },
  {
    category: 'email_address',
    label: 'Possible email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    guidance: 'Remove personal email addresses.',
  },
  {
    category: 'hospital_id',
    label: 'Possible hospital / UHID / MRN number',
    regex: /\b(?:UHID|MRN|IPD|OPD|CR\s*No|Reg\.?\s*No|Bed\s*No)[:#\s-]*[A-Z0-9/-]{3,}\b/gi,
    guidance: 'Remove hospital registration numbers, UHID, MRN, or ward bed identifiers.',
  },
  {
    category: 'explicit_name_cue',
    label: 'Possible patient name or address label',
    regex: /\b(?:Patient\s+Name|Name\s*:\s*[A-Z][a-z]+|S\/O|D\/O|W\/O|Address\s*:)\b/gi,
    guidance: 'Remove direct patient names, relatives’ names, or home addresses.',
  },
];

/**
 * Local-only heuristic pattern scanner per PRD Section 4.8.
 * - Flags likely direct identifiers as a warning only.
 * - Never claims perfect detection.
 * - Never silently deletes or rewrites clinical facts.
 */
export function scanForLikelyIdentifiers(text: string): DeIdentificationScanResult {
  const warnings: IdentifierWarning[] = [];
  const seen = new Set<string>();

  for (const rule of SCAN_PATTERNS) {
    const matches = text.match(rule.regex);
    if (!matches) continue;

    for (const rawMatch of matches) {
      const normalized = rawMatch.trim();
      const dedupeKey = `${rule.category}:${normalized.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      warnings.push({
        category: rule.category,
        label: rule.label,
        matchedSample: maskMatchForDisplay(normalized),
        guidance: rule.guidance,
      });
    }
  }

  return {
    hasLikelyIdentifiers: warnings.length > 0,
    warnings,
    limitationNotice:
      'Local pattern check flags obvious numbers and labels only. It cannot guarantee detection of all names or indirect identifiers—verify manually before copying.',
  };
}

function maskMatchForDisplay(sample: string): string {
  if (sample.length <= 4) return sample;
  return `${sample.slice(0, 3)}…${sample.slice(-2)}`;
}
