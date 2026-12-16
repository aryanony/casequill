import React from 'react';

export type IllustrationName =
  | 'getting-started'
  | 'create-case'
  | 'writing-notes'
  | 'saved-on-phone'
  | 'offline-mode'
  | 'sync-notes'
  | 'learning'
  | 'privacy-shield'
  | 'install-app'
  | 'feedback'
  | 'error-recovery'
  | 'empty-cases';

export interface IllustrationProps {
  name: IllustrationName;
  className?: string;
  decorative?: boolean;
  label?: string;
}

const DEFAULT_LABELS: Record<IllustrationName, string> = {
  'getting-started': 'Illustration showing a clean clinical notebook opening step by step',
  'create-case': 'Illustration showing starting a structured patient study case sheet',
  'writing-notes': 'Illustration showing checking honest clinical findings on a bedside sheet',
  'saved-on-phone': 'Illustration showing notes safely stored inside a smartphone',
  'offline-mode': 'Illustration showing uninterrupted clinical notes working without signal',
  'sync-notes': 'Illustration showing two devices syncing clinical study notes safely',
  learning: 'Illustration showing structured learning cards and clinical review cues',
  'privacy-shield': 'Illustration showing a protective shield removing patient identifiers',
  'install-app': 'Illustration showing adding CaseQuill to a mobile home screen',
  feedback: 'Illustration showing sending a helpful note to improve templates',
  'error-recovery': 'Illustration showing a calm repair checklist while local notes stay safe',
  'empty-cases': 'Illustration showing an open desk ready for your first clinical case note',
};

export const CaseQuillIllustration: React.FC<IllustrationProps> = ({
  name,
  className = 'w-28 h-24',
  decorative = true,
  label,
}) => {
  const ariaProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': label ?? DEFAULT_LABELS[name] };

  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...ariaProps}
    >
      {/* Soft consistent clinical backdrop shape */}
      <rect
        x="10"
        y="12"
        width="140"
        height="96"
        rx="20"
        className="fill-[#E6F3F1] dark:fill-[#112A30]"
      />
      <circle
        cx="132"
        cy="28"
        r="14"
        className="fill-[#D2ECE8] dark:fill-[#163B40]"
      />
      <circle
        cx="28"
        cy="94"
        r="10"
        className="fill-[#FFF4DF] dark:fill-[#3C2B12]"
      />

      {name === 'getting-started' && (
        <g>
          <rect
            x="38"
            y="24"
            width="84"
            height="72"
            rx="12"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.5"
          />
          <rect x="64" y="18" width="32" height="12" rx="6" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <circle cx="56" cy="46" r="5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path d="M54 46L55.5 47.5L58.5 44.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="68" y="43" width="40" height="6" rx="3" className="fill-[#172B36] dark:fill-[#E2ECEF]" opacity="0.85" />
          <circle cx="56" cy="64" r="5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path d="M54 64L55.5 65.5L58.5 62.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="68" y="61" width="34" height="6" rx="3" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.7" />
          <circle cx="56" cy="82" r="5" className="fill-[#FFF4DF] dark:fill-[#5C3804] stroke-[#C98A2B]" strokeWidth="1.8" />
          <rect x="68" y="79" width="28" height="6" rx="3" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.5" />
        </g>
      )}

      {name === 'create-case' && (
        <g>
          <rect
            x="34"
            y="24"
            width="68"
            height="74"
            rx="11"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.5"
          />
          <rect x="46" y="38" width="36" height="6" rx="3" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="46" y="52" width="44" height="5" rx="2.5" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.6" />
          <rect x="46" y="64" width="38" height="5" rx="2.5" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.45" />
          <rect x="46" y="76" width="26" height="5" rx="2.5" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.45" />
          <circle cx="108" cy="76" r="20" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path d="M108 67V85M99 76H117" className="stroke-white dark:stroke-[#003734]" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {name === 'writing-notes' && (
        <g>
          <rect
            x="32"
            y="24"
            width="86"
            height="72"
            rx="12"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
          />
          <rect x="44" y="36" width="24" height="12" rx="6" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="72" y="36" width="34" height="12" rx="6" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
          <rect x="44" y="56" width="60" height="6" rx="3" className="fill-[#172B36] dark:fill-[#E2ECEF]" opacity="0.7" />
          <rect x="44" y="70" width="48" height="6" rx="3" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.5" />
          <path
            d="M114 38L128 52L104 76L94 78L96 68L114 38Z"
            className="fill-[#FFF4DF] dark:fill-[#5C3804] stroke-[#C98A2B]"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'saved-on-phone' && (
        <g>
          <rect
            x="52"
            y="18"
            width="56"
            height="84"
            rx="14"
            className="fill-white dark:fill-[#182A33] stroke-[#172B36] dark:stroke-[#72C8C0]"
            strokeWidth="2.6"
          />
          <rect x="70" y="24" width="20" height="3.5" rx="1.75" className="fill-[#94A3B8]" />
          <rect x="61" y="35" width="38" height="10" rx="5" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
          <rect x="61" y="50" width="30" height="6" rx="3" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.55" />
          <circle cx="106" cy="80" r="16" className="fill-[#166534] dark:fill-[#22C55E]" />
          <path
            d="M99 80L104 85L114 74"
            className="stroke-white dark:stroke-[#062814]"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'offline-mode' && (
        <g>
          <path
            d="M46 74H112C120 74 126 68 126 60C126 53 121 47 114 46C112 34 101 26 88 26C76 26 66 33 63 44C52 45 44 53 44 63C44 69 45 74 46 74Z"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.5"
          />
          <path d="M46 32L116 88" className="stroke-[#C98A2B]" strokeWidth="3" strokeLinecap="round" />
          <rect x="58" y="80" width="44" height="16" rx="8" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path
            d="M72 88L77 92L88 83"
            className="stroke-white dark:stroke-[#003734]"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'sync-notes' && (
        <g>
          <rect
            x="28"
            y="34"
            width="38"
            height="58"
            rx="9"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
          />
          <rect x="36" y="45" width="22" height="5" rx="2.5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="36" y="55" width="18" height="4" rx="2" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.6" />
          <rect
            x="94"
            y="28"
            width="42"
            height="64"
            rx="10"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
          />
          <rect x="103" y="40" width="24" height="5" rx="2.5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="103" y="50" width="20" height="4" rx="2" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.6" />
          <path d="M70 54H90M85 49L90 54L85 59" className="stroke-[#0F6B66] dark:stroke-[#72C8C0]" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M90 70H70M75 65L70 70L75 75" className="stroke-[#C98A2B]" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {name === 'learning' && (
        <g>
          <path
            d="M34 36C34 32 37 29 41 29H74C78 29 80 31 80 35V89C80 86 77 84 74 84H41C37 84 34 86 34 89V36Z"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
          />
          <path
            d="M126 36C126 32 123 29 119 29H86C82 29 80 31 80 35V89C80 86 83 84 86 84H119C123 84 126 86 126 89V36Z"
            className="fill-[#FCFAF5] dark:fill-[#14252E] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
          />
          <rect x="44" y="42" width="24" height="5" rx="2.5" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="44" y="53" width="26" height="4.5" rx="2.25" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.55" />
          <rect x="44" y="63" width="20" height="4.5" rx="2.25" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.55" />
          <circle cx="103" cy="54" r="12" className="fill-[#FFF4DF] dark:fill-[#5C3804] stroke-[#C98A2B]" strokeWidth="2" />
          <path d="M98 54L102 58L109 50" className="stroke-[#7A4B06] dark:stroke-[#FDE68A]" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {name === 'privacy-shield' && (
        <g>
          <path
            d="M80 20L116 34V61C116 82 100 96 80 103C60 96 44 82 44 61V34L80 20Z"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.8"
          />
          <path
            d="M80 32L104 41V60C104 75 93 85 80 91C67 85 56 75 56 60V41L80 32Z"
            className="fill-[#E6F3F1] dark:fill-[#084E4A]"
          />
          <path
            d="M70 61L77 68L92 52"
            className="stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'install-app' && (
        <g>
          <rect
            x="52"
            y="18"
            width="56"
            height="84"
            rx="14"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.5"
          />
          <rect x="64" y="34" width="32" height="32" rx="9" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path
            d="M80 42V57M74 51L80 57L86 51"
            className="stroke-white dark:stroke-[#003734]"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="66" y="76" width="28" height="6" rx="3" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.6" />
        </g>
      )}

      {name === 'feedback' && (
        <g>
          <path
            d="M34 32C34 27.6 37.6 24 42 24H118C122.4 24 126 27.6 126 32V74C126 78.4 122.4 82 118 82H68L48 98V82H42C37.6 82 34 78.4 34 74V32Z"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="48" y="40" width="64" height="6" rx="3" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <rect x="48" y="53" width="48" height="5" rx="2.5" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.6" />
          <rect x="48" y="64" width="34" height="5" rx="2.5" className="fill-[#526571] dark:fill-[#A3B4BE]" opacity="0.45" />
        </g>
      )}

      {name === 'error-recovery' && (
        <g>
          <rect
            x="36"
            y="26"
            width="88"
            height="68"
            rx="14"
            className="fill-white dark:fill-[#182A33] stroke-[#C98A2B]"
            strokeWidth="2.5"
          />
          <circle cx="80" cy="52" r="14" className="fill-[#FFF4DF] dark:fill-[#5C3804]" />
          <path d="M80 45V54" className="stroke-[#7A4B06] dark:stroke-[#FDE68A]" strokeWidth="3" strokeLinecap="round" />
          <circle cx="80" cy="60" r="1.8" className="fill-[#7A4B06] dark:fill-[#FDE68A]" />
          <rect x="54" y="74" width="52" height="8" rx="4" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
        </g>
      )}

      {name === 'empty-cases' && (
        <g>
          <rect
            x="38"
            y="24"
            width="74"
            height="72"
            rx="12"
            className="fill-white dark:fill-[#182A33] stroke-[#0F6B66] dark:stroke-[#72C8C0]"
            strokeWidth="2.4"
            strokeDasharray="5 4"
          />
          <rect x="52" y="42" width="46" height="6" rx="3" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
          <rect x="52" y="55" width="36" height="5" rx="2.5" className="fill-[#E6F3F1] dark:fill-[#084E4A]" />
          <circle cx="110" cy="78" r="18" className="fill-[#0F6B66] dark:fill-[#72C8C0]" />
          <path d="M110 70V86M102 78H118" className="stroke-white dark:stroke-[#003734]" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
