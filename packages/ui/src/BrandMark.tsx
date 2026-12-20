import React from 'react';

export type BrandMarkVariant = 'mark' | 'lockup';
export type BrandMarkSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';

export interface CaseQuillBrandMarkProps {
  /** 'mark' = square emblem (headers, sidebars, badges); 'lockup' = full emblem + wordmark (splash, hero showcase). */
  variant?: BrandMarkVariant;
  size?: BrandMarkSize;
  /** Decorative hides image from assistive tech when adjacent HTML text already announces CaseQuill. */
  decorative?: boolean;
  /** Use luminous white plate so deep-navy strokes remain razor-sharp in both light & dark modes. */
  plate?: 'elevated' | 'subtle' | 'bare';
  /** Load immediately for above-the-fold header, splash, and hero slots. */
  eager?: boolean;
  alt?: string;
  className?: string;
  imgClassName?: string;
}

const MARK_SIZE_CLASSES: Record<BrandMarkSize, string> = {
  xs: 'w-8 h-8 rounded-[10px] p-[1px]',
  sm: 'w-10 h-10 rounded-xl p-[1px]',
  md: 'w-11 h-11 rounded-xl p-[2px]',
  lg: 'w-14 h-14 rounded-2xl p-[2px]',
  xl: 'w-[72px] h-[72px] rounded-2xl p-1',
  hero: 'w-24 h-24 sm:w-28 sm:h-28 rounded-3xl p-1',
};

const LOCKUP_SIZE_CLASSES: Record<BrandMarkSize, string> = {
  xs: 'w-24 h-24 rounded-xl p-1',
  sm: 'w-32 h-32 rounded-2xl p-1',
  md: 'w-40 h-40 rounded-2xl p-1.5',
  lg: 'w-48 h-48 rounded-3xl p-1.5',
  xl: 'w-56 h-56 sm:w-64 sm:h-64 rounded-3xl p-2',
  hero: 'w-60 h-60 sm:w-72 sm:h-72 rounded-[28px] p-2',
};

const PLATE_CLASSES: Record<'elevated' | 'subtle' | 'bare', string> = {
  elevated:
    'bg-white dark:bg-[#F8FBFD] border border-[#D4E2E7] dark:border-white/30 shadow-[0_4px_14px_-4px_rgba(11,46,89,0.22),0_0_12px_-6px_rgba(14,165,160,0.28)]',
  subtle:
    'bg-white/95 dark:bg-[#F4F8FB] border border-[#DFE7E7] dark:border-white/25 shadow-xs',
  bare: 'bg-transparent',
};

/**
 * Responsive, resolution-adaptive official CaseQuill brand emblem & full lockup component.
 * Automatically maintains crisp dark/light contrast, exact aspect ratio, and zero clipping across
 * desktop, tablet, Android, iOS, print, and high-DPI displays.
 */
export const CaseQuillBrandMark: React.FC<CaseQuillBrandMarkProps> = ({
  variant = 'mark',
  size = 'sm',
  decorative = true,
  plate = 'elevated',
  eager = true,
  alt = 'CaseQuill Clinical Documentation & Learning Workspace logo',
  className = '',
  imgClassName = '',
}) => {
  const isLockup = variant === 'lockup';
  const sizeClass = isLockup ? LOCKUP_SIZE_CLASSES[size] : MARK_SIZE_CLASSES[size];
  const plateClass = PLATE_CLASSES[plate];

  const src = isLockup ? '/brand/casequill-logo.png' : '/brand/casequill-mark.png';

  const srcSet = isLockup
    ? '/brand/casequill-logo.png 960w'
    : '/brand/casequill-mark-128.png 128w, /brand/casequill-mark.png 512w';

  const sizesAttr = isLockup ? '(max-width: 640px) 240px, 288px' : '(max-width: 640px) 44px, 112px';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden select-none transition-transform duration-200 ${sizeClass} ${plateClass} ${className}`}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizesAttr}
        alt={decorative ? '' : alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        className={`w-full h-full object-contain block ${imgClassName}`}
      />
    </span>
  );
};
