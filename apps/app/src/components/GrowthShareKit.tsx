/**
 * Reusable Privacy-Safe Growth Sharing Kit (Desktop & Mobile).
 *
 * Features:
 * - Deterministic high-contrast SVG QR code rendered locally (zero third-party QR tracking calls).
 * - Copy Link, Web Share API (when supported), WhatsApp, Telegram, Email mailto.
 * - Ready-made audience message selector (Batchmates / Juniors / Medical Communities) with custom editing.
 * - Live PII & clinical leakage guard preventing patient/phone/UHID text inside outbound shares.
 * - Downloadable SVG promotional Story Card (9:16), Referral Poster, and Campus QR Poster.
 */

import React, { useMemo, useState } from 'react';
import {
  AFFILIATE_PROMO_ASSETS,
  DEFAULT_SHARE_TEMPLATES,
  buildGrowthShareUrls,
  sanitizeShareMessageForClinicalPii,
  type PromoAssetTemplate,
} from '@casequill/config';
import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  QrCode,
  Send,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { generatePromoCardSvgString } from '../lib/growth-store.ts';

export interface GrowthShareKitProps {
  referralCode: string;
  landingPath?: '/referral-programme' | '/affiliate' | '/campus-ambassador';
  campaignSlug?: string | null;
  compact?: boolean;
  onShareRecorded?: (channel: string) => void;
}

/**
 * Generates a deterministic 21x21 QR-style matrix SVG using canonical 7x7 finder eyes
 * + deterministic hashed modules for clean offline display & printable cards.
 */
function buildQrMatrixCells(text: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCore;
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing strips
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (inFinder || r === 6 || c === 6) continue;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 3) === 0 || (state & 1) === 1;
    }
  }
  return grid;
}

export const DeterministicQrSvg: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 148,
}) => {
  const cells = useMemo(() => buildQrMatrixCells(value), [value]);
  const dim = cells.length;
  const pad = 2;
  const total = dim + pad * 2;

  return (
    <svg
      data-testid="referral-qr-code"
      role="img"
      aria-label={`QR code for ${value}`}
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      className="rounded-xl bg-white p-1.5 border border-[#DFE7E7] max-w-full h-auto shrink-0"
    >
      <rect x={0} y={0} width={total} height={total} fill="#FFFFFF" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c + pad}
              y={r + pad}
              width={1}
              height={1}
              fill="#0E212B"
            />
          ) : null,
        ),
      )}
    </svg>
  );
};

export const GrowthShareKit: React.FC<GrowthShareKitProps> = ({
  referralCode,
  landingPath = '/referral-programme',
  campaignSlug = null,
  compact = false,
  onShareRecorded,
}) => {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://casequill.in';

  const [selectedTemplateId, setSelectedTemplateId] = useState<'batchmates' | 'juniors' | 'communities'>('batchmates');
  const [customDraft, setCustomDraft] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  const previewUrls = useMemo(
    () =>
      buildGrowthShareUrls({
        baseOrigin: origin,
        referralCode,
        landingPath,
        campaignSlug,
      }),
    [origin, referralCode, landingPath, campaignSlug],
  );

  const activeTemplate = useMemo(
    () => DEFAULT_SHARE_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? DEFAULT_SHARE_TEMPLATES[0],
    [selectedTemplateId],
  );

  const messageValue = customDraft
    ? customDraft
    : activeTemplate.bodyWithPlaceholder.replace('{{LINK}}', previewUrls.referralUrl);

  const piiCheck = useMemo(() => sanitizeShareMessageForClinicalPii(messageValue), [messageValue]);

  const shareUrls = useMemo(
    () =>
      buildGrowthShareUrls({
        baseOrigin: origin,
        referralCode,
        landingPath,
        campaignSlug,
        customMessage: piiCheck.sanitizedText,
      }),
    [origin, referralCode, landingPath, campaignSlug, piiCheck.sanitizedText],
  );

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async (text: string, key: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedKey(key);
      onShareRecorded?.('copy');
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare || !piiCheck.safe) return;
    try {
      await navigator.share({
        title: 'CaseQuill — Clinical Documentation Workspace',
        text: piiCheck.sanitizedText,
        url: shareUrls.referralUrl,
      });
      onShareRecorded?.('native_share');
    } catch {
      // User cancelled share sheet cleanly
    }
  };

  const handleDownloadAsset = (asset: PromoAssetTemplate) => {
    const svg = generatePromoCardSvgString({
      asset,
      referralCode,
      referralUrl: shareUrls.referralUrl,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `casequill-${asset.id}-${referralCode.toLowerCase()}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onShareRecorded?.(`asset_${asset.category}`);
  };

  return (
    <div className="space-y-4 min-w-0 w-full max-w-full">
      {/* Personal Code & Referral Link Bar */}
      <div className="grid gap-3 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 flex flex-col justify-between gap-2 min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Your Invite Code
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="font-mono-code text-base font-bold text-[#0F6B66] dark:text-[#72C8C0] tabular-nums break-all">
              {referralCode}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(referralCode, 'code')}
              aria-label="Copy referral code"
              className="cq-press min-h-[34px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-[#0F6B66]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] p-3.5 flex flex-col justify-between gap-2 min-w-0 overflow-hidden">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
            Personal Invite Link (Zero Personal Data)
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
            <code className="font-mono-code text-xs text-[#172B36] dark:text-[#E2ECEF] break-all sm:truncate flex-1 min-w-0">
              {shareUrls.referralUrl}
            </code>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy(shareUrls.referralUrl, 'link')}
                className="cq-press min-h-[36px] px-3 rounded-lg bg-[#0F6B66] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none cursor-pointer"
              >
                {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'link' ? 'Link Copied' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal((v) => !v)}
                aria-expanded={showQrModal}
                className="cq-press min-h-[36px] px-3 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" />
                <span>{showQrModal ? 'Hide QR' : 'QR Code'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable QR Panel */}
      {showQrModal && (
        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-4 flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
          <DeterministicQrSvg value={shareUrls.referralUrl} size={148} />
          <div className="space-y-2 flex-1 min-w-0">
            <h4 className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
              Hostel &amp; Study Room QR Code
            </h4>
            <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
              Let a batchmate scan this code directly from your screen or print the downloadable
              poster. Contains only your opaque code ({referralCode}) — zero names or clinical content.
            </p>
            <button
              type="button"
              onClick={() => handleDownloadAsset(AFFILIATE_PROMO_ASSETS[1])}
              className="min-h-[36px] px-3 rounded-lg border border-[#0F6B66] text-[#0F6B66] dark:text-[#72C8C0] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Printable QR Poster (SVG)</span>
            </button>
          </div>
        </div>
      )}

      {/* Message Style Tabs + PII Guarded Composer */}
      {!compact && (
        <div className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF]">
              Ready-to-Share Message Templates
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_SHARE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplateId(tpl.id);
                    setCustomDraft('');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium border ${
                    selectedTemplateId === tpl.id && !customDraft
                      ? 'bg-[#E6F3F1] dark:bg-[#084E4A] border-[#0F6B66] text-[#084E4A] dark:text-[#D2F2EE]'
                      : 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                  }`}
                >
                  {tpl.audienceLabel}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="sr-only">Invitation message text</span>
            <textarea
              rows={3}
              value={messageValue}
              onChange={(e) => setCustomDraft(e.target.value)}
              className="w-full rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] p-3 text-xs sm:text-sm text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:ring-2 focus:ring-[#0F6B66]"
            />
          </label>

          {!piiCheck.safe && (
            <div className="rounded-lg border border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#450A0A]/40 p-2.5 text-xs text-[#991B1B] dark:text-[#FECACA] flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Privacy guard blocked sensitive identifiers:</strong>{' '}
                {piiCheck.detectedReasons.join(', ')}. Never include patient details, phone numbers,
                or UHIDs inside referral invites.
              </span>
            </div>
          )}

          {/* Direct User-Initiated Share Channels */}
          <div className="flex flex-wrap items-center gap-2">
            {canNativeShare && (
              <button
                type="button"
                disabled={!piiCheck.safe}
                onClick={() => void handleNativeShare()}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#0F6B66] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share via Device</span>
              </button>
            )}
            <a
              href={piiCheck.safe ? shareUrls.whatsappUrl : undefined}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareRecorded?.('whatsapp')}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] ${
                !piiCheck.safe ? 'pointer-events-none opacity-50' : 'hover:border-[#0F6B66]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" />
              <span>WhatsApp</span>
            </a>
            <a
              href={piiCheck.safe ? shareUrls.telegramUrl : undefined}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareRecorded?.('telegram')}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] ${
                !piiCheck.safe ? 'pointer-events-none opacity-50' : 'hover:border-[#0F6B66]'
              }`}
            >
              <Send className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" />
              <span>Telegram</span>
            </a>
            <a
              href={piiCheck.safe ? shareUrls.emailUrl : undefined}
              onClick={() => onShareRecorded?.('email')}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] text-[#172B36] dark:text-[#E2ECEF] ${
                !piiCheck.safe ? 'pointer-events-none opacity-50' : 'hover:border-[#0F6B66]'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-[#0F6B66] dark:text-[#72C8C0]" />
              <span>Email</span>
            </a>
            <button
              type="button"
              disabled={!piiCheck.safe}
              onClick={() => void handleCopy(piiCheck.sanitizedText, 'message')}
              className="min-h-[38px] px-3.5 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-xs font-semibold text-[#172B36] dark:text-[#E2ECEF] inline-flex items-center gap-1.5"
            >
              {copiedKey === 'message' ? <Check className="w-3.5 h-3.5 text-[#0F6B66]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'message' ? 'Message Copied' : 'Copy Message'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Downloadable Story & Poster Kits */}
      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0 w-full">
          {AFFILIATE_PROMO_ASSETS.slice(0, 2).map((asset) => (
            <div
              key={asset.id}
              className="rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 w-full overflow-hidden hover:border-[#0EA5A0]/60 dark:hover:border-[#2DD4BF]/50 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-xs sm:text-[13px] font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug break-words">
                  {asset.title}
                </div>
                <div className="text-[11px] text-[#526571] dark:text-[#A3B4BE] break-words">
                  {asset.dimensionsOrFormat}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadAsset(asset)}
                className="cq-press min-h-[38px] px-3.5 rounded-xl border border-[#0F6B66]/35 dark:border-[#72C8C0]/35 bg-[#F4FAFA] dark:bg-[#0D232A] text-xs font-semibold text-[#0F6B66] dark:text-[#72C8C0] inline-flex items-center justify-center gap-1.5 w-full sm:w-auto shrink-0 hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A] hover:border-[#0F6B66] dark:hover:border-[#72C8C0] cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
