/**
 * Client-side Study Lens Engine (Zero DB cost, offline-first, instant).
 *
 * Transforms any book page deterministically into tailored learning formats
 * without extra Supabase reads/writes or per-click API calls — ideal for
 * massive user scale on a free Supabase tier.
 */

export type StudyGoalId =
  | 'full_book'
  | 'exam_tomorrow'
  | 'exam_next_month'
  | 'written_exam'
  | 'viva_prep'
  | 'practical_bedside'
  | 'quick_revision'
  | 'personal_interest';

export type StudyToneId = 'standard' | 'simple' | 'memorable';
export type StudyFormatId = 'reading' | 'visual';
export type StudyLengthId = 'short' | 'balanced' | 'full';

export interface StudyLensPrefs {
  goal: StudyGoalId;
  tone: StudyToneId;
  format: StudyFormatId;
  length: StudyLengthId;
  inkLines: boolean;
}

export const DEFAULT_STUDY_LENS: StudyLensPrefs = {
  goal: 'full_book',
  tone: 'standard',
  format: 'reading',
  length: 'balanced',
  inkLines: false,
};

const STORAGE_KEY = 'casequill.study_lens.v1';

export const STUDY_GOAL_OPTIONS: Array<{
  id: StudyGoalId;
  label: string;
  shortHint: string;
}> = [
  { id: 'full_book', label: 'Full Book', shortHint: 'Exact original page text' },
  { id: 'exam_tomorrow', label: 'Exam Tomorrow', shortHint: 'High-yield rapid recall bullets' },
  { id: 'exam_next_month', label: 'Exam Next Month', shortHint: 'Structured mastery plan' },
  { id: 'written_exam', label: 'Written Exam', shortHint: 'Structured answer headings' },
  { id: 'viva_prep', label: 'Viva Prep', shortHint: 'Interactive Q&A flip cards' },
  { id: 'practical_bedside', label: 'Practical Bedside', shortHint: 'Real-world clinical approach' },
  { id: 'quick_revision', label: 'Quick Revision', shortHint: 'Fast summary & anchors' },
  { id: 'personal_interest', label: 'Deep Learning', shortHint: 'Calm big-picture understanding' },
];

export const STUDY_TONE_OPTIONS: Array<{ id: StudyToneId; label: string }> = [
  { id: 'standard', label: 'Clinical' },
  { id: 'simple', label: 'Easy & Simple' },
  { id: 'memorable', label: 'Funny & Memorable' },
];

export const STUDY_LENGTH_OPTIONS: Array<{ id: StudyLengthId; label: string }> = [
  { id: 'short', label: 'Short' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'full', label: 'Full' },
];

export function loadStudyLensPrefs(): StudyLensPrefs {
  if (typeof window === 'undefined') return DEFAULT_STUDY_LENS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDY_LENS;
    const parsed = JSON.parse(raw) as Partial<StudyLensPrefs>;
    return {
      goal: STUDY_GOAL_OPTIONS.some((o) => o.id === parsed.goal) ? (parsed.goal as StudyGoalId) : 'full_book',
      tone: STUDY_TONE_OPTIONS.some((o) => o.id === parsed.tone) ? (parsed.tone as StudyToneId) : 'standard',
      format: parsed.format === 'visual' ? 'visual' : 'reading',
      length: STUDY_LENGTH_OPTIONS.some((o) => o.id === parsed.length) ? (parsed.length as StudyLengthId) : 'balanced',
      inkLines: Boolean(parsed.inkLines),
    };
  } catch {
    return DEFAULT_STUDY_LENS;
  }
}

export function saveStudyLensPrefs(prefs: StudyLensPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Safe noop in restricted storage
  }
}

export interface VivaCardItem {
  id: string;
  question: string;
  answer: string;
  anchor: string;
}

export interface VisualConceptNode {
  id: string;
  label: string;
  detail: string;
  tag: 'core' | 'mechanism' | 'clinical' | 'recall';
}

export interface ParsedPageStudyPack {
  headline: string;
  leadSummary: string;
  keyPoints: string[];
  anchors: string[];
  comparisonPairs: Array<{ left: string; right: string }>;
  vivaCards: VivaCardItem[];
  visualNodes: VisualConceptNode[];
  mnemonicHook: string;
  readTimeMin: number;
  wordCount: number;
}

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'along', 'always', 'among', 'because', 'before',
  'being', 'below', 'between', 'could', 'during', 'early', 'first', 'found', 'given',
  'includes', 'include', 'including', 'known', 'lasting', 'leading', 'often', 'other',
  'should', 'since', 'small', 'still', 'their', 'there', 'these', 'those', 'through',
  'under', 'until', 'using', 'where', 'which', 'while', 'within', 'without', 'would',
]);

function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[-•*]\s*/, '').trim())
    .filter((s) => s.length >= 18);
}

function extractKeywordAnchors(text: string, maxCount = 6): string[] {
  const counts = new Map<string, number>();
  const words = text.match(/[A-Za-z][A-Za-z-]{4,}/g) ?? [];
  for (const raw of words) {
    const lower = raw.toLowerCase();
    if (STOP_WORDS.has(lower)) continue;
    counts.set(lower, (counts.get(lower) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, maxCount)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));
}

function simplifySentence(sentence: string): string {
  return sentence
    .replace(/\bcharacterized by\b/gi, 'marked by')
    .replace(/\bpredominant\b/gi, 'main')
    .replace(/\bsimultaneous attempts at\b/gi, 'trying at the same time to')
    .replace(/\bexudative oedema\b/gi, 'fluid leaking and swelling')
    .replace(/\bvascular permeability\b/gi, 'leaky blood vessels')
    .replace(/\bprolonged\b/gi, 'long-lasting')
    .replace(/\bsubsequent\b/gi, 'next')
    .replace(/\bmanifestations?\b/gi, 'signs')
    .replace(/\bdyspnoea\b/gi, 'shortness of breath')
    .replace(/\bhaematuria\b/gi, 'blood in urine')
    .replace(/\binfiltration\b/gi, 'moving in');
}

function makeMemorableLine(sentence: string, idx: number): string {
  const simple = simplifySentence(sentence);
  const hooks = [
    'Think of it like a fire alarm going off: ',
    'Plot twist to remember: ',
    'Exam-hall cheat visual: ',
    'Stick this in your brain: ',
  ];
  return `${hooks[idx % hooks.length]}${simple}`;
}

export function buildStudyPack(
  sectionTitle: string,
  chapterTitle: string,
  rawText: string,
  prefs: StudyLensPrefs,
): ParsedPageStudyPack {
  const cleanText = rawText.trim();
  const words = cleanText ? cleanText.split(/\s+/).length : 0;
  const readTimeMin = Math.max(1, Math.round(words / 180));
  const rawSentences = splitSentences(cleanText);
  const baseSentences = rawSentences.length > 0 ? rawSentences : [cleanText || sectionTitle];

  const transformLine = (s: string, idx: number) => {
    if (prefs.tone === 'simple') return simplifySentence(s);
    if (prefs.tone === 'memorable') return makeMemorableLine(s, idx);
    return s;
  };

  const maxPoints =
    prefs.length === 'short' ? 3 : prefs.length === 'balanced' ? 5 : Math.min(8, baseSentences.length);

  const keyPoints = baseSentences.slice(0, maxPoints).map((s, i) => transformLine(s, i));
  const anchors = extractKeywordAnchors(`${sectionTitle} ${cleanText}`, prefs.length === 'short' ? 4 : 6);

  // Detect natural "Acute vs Chronic" or "X ... whereas / while / contrast" comparison pairs
  const comparisonPairs: Array<{ left: string; right: string }> = [];
  if (/\bvs\b|\bversus\b/i.test(sectionTitle) && baseSentences.length >= 2) {
    const mid = Math.ceil(baseSentences.length / 2);
    comparisonPairs.push({
      left: simplifySentence(baseSentences.slice(0, mid).join(' ')),
      right: simplifySentence(baseSentences.slice(mid).join(' ')),
    });
  } else if (baseSentences.length >= 4) {
    comparisonPairs.push({
      left: simplifySentence(baseSentences[0]),
      right: simplifySentence(baseSentences[baseSentences.length - 1]),
    });
  }

  // Interactive Viva Q&A cards directly grounded in real page text
  const vivaCards: VivaCardItem[] = baseSentences.slice(0, Math.min(4, maxPoints + 1)).map((s, idx) => {
    const anchor = anchors[idx % Math.max(1, anchors.length)] ?? sectionTitle;
    const prompts = [
      `How would you summarize "${sectionTitle}" in one crisp viva line?`,
      `What is the key mechanism or hallmark linked to ${anchor}?`,
      `Which distinction or clinical point must you mention about ${anchor}?`,
      `If an examiner asks what comes next in "${chapterTitle}", what do you answer?`,
    ];
    return {
      id: `viva_${idx}`,
      question: prompts[idx % prompts.length],
      answer: transformLine(s, idx),
      anchor,
    };
  });

  // Visual Concept Map nodes
  const tags: VisualConceptNode['tag'][] = ['core', 'mechanism', 'clinical', 'recall'];
  const visualNodes: VisualConceptNode[] = baseSentences.slice(0, Math.min(6, maxPoints + 1)).map((s, idx) => ({
    id: `node_${idx}`,
    label: anchors[idx] ?? `Key Step ${idx + 1}`,
    detail: simplifySentence(s),
    tag: tags[idx % tags.length],
  }));

  const mnemonicInitials = anchors
    .slice(0, 5)
    .map((a) => a.charAt(0).toUpperCase())
    .join(' · ');

  const mnemonicHook = mnemonicInitials
    ? `Memory chain: ${mnemonicInitials} — ${anchors.slice(0, 5).join(' → ')}`
    : `Anchor on: ${sectionTitle}`;

  return {
    headline: sectionTitle,
    leadSummary: transformLine(baseSentences[0], 0),
    keyPoints,
    anchors,
    comparisonPairs,
    vivaCards,
    visualNodes,
    mnemonicHook,
    readTimeMin,
    wordCount: words,
  };
}

export function getLensBadgeLabel(prefs: StudyLensPrefs): string {
  const goal = STUDY_GOAL_OPTIONS.find((g) => g.id === prefs.goal)?.label ?? 'Full Book';
  if (prefs.format === 'visual') return `${goal} · Visual`;
  if (prefs.tone === 'memorable') return `${goal} · Memorable`;
  if (prefs.tone === 'simple') return `${goal} · Simple`;
  return goal;
}
