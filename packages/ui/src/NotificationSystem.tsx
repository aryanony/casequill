import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  MessageSquare,
  MoonStar,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  NOTIFICATION_CATEGORY_META,
  PRIORITY_BADGE_CLASSES,
  type NotificationCategory,
  type NotificationIconKey,
  type NotificationPriority,
} from './semantic-tokens.ts';
import { SelectDropdown } from './FormControls.tsx';

export const NotificationIcon: React.FC<{
  iconKey: NotificationIconKey;
  className?: string;
}> = ({ iconKey, className = 'w-4 h-4' }) => {
  switch (iconKey) {
    case 'check-circle':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'info':
      return <Info className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'alert-triangle':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'alert-circle':
      return <AlertCircle className={className} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'user-check':
      return <UserCheck className={className} aria-hidden="true" />;
    case 'credit-card':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'refresh-cw':
      return <RefreshCw className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'message-square':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'bell-ring':
    default:
      return <BellRing className={className} aria-hidden="true" />;
  }
};

export const NotificationCategoryBadge: React.FC<{
  category: NotificationCategory;
  priority?: NotificationPriority;
  compact?: boolean;
}> = ({ category, priority, compact = false }) => {
  const meta = NOTIFICATION_CATEGORY_META[category];
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold leading-none ${meta.badgeClasses}`}
      >
        <NotificationIcon iconKey={meta.iconKey} className="w-3 h-3 shrink-0" />
        <span>{compact ? meta.shortLabel : meta.label}</span>
      </span>
      {priority && (priority === 'urgent' || priority === 'high') && (
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${PRIORITY_BADGE_CLASSES[priority].classes}`}
        >
          {PRIORITY_BADGE_CLASSES[priority].label}
        </span>
      )}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* Floating Semantic Toast Notification                                       */
/* -------------------------------------------------------------------------- */

export interface FloatingToastProps {
  message: string;
  category?: NotificationCategory;
  actionLabel?: string;
  onAction?: () => void;
  undoLabel?: string;
  onUndo?: () => void;
  onDismiss?: () => void;
}

export const FloatingToastBanner: React.FC<FloatingToastProps> = ({
  message,
  category = 'success',
  actionLabel,
  onAction,
  undoLabel = 'Undo',
  onUndo,
  onDismiss,
}) => {
  const meta = NOTIFICATION_CATEGORY_META[category];
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="status-toast"
      className={`no-print cq-pop-enter cq-glass-surface fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium text-[#172B36] dark:text-[#E2ECEF] ${meta.borderClasses}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBoxClasses}`}
        >
          <NotificationIcon iconKey={meta.iconKey} className="w-4 h-4" />
        </span>
        <span className="leading-snug">{message}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            data-testid="toast-undo-btn"
            className="cq-press min-h-[34px] px-2.5 rounded-lg bg-[#E6F3F1] dark:bg-[#084E4A] text-[#084E4A] dark:text-[#D2F2EE] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{undoLabel}</span>
          </button>
        )}
        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="cq-press min-h-[34px] px-2.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="min-h-[34px] min-w-[34px] rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:bg-[#EEF3F4] dark:hover:bg-[#182A33] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Reusable Notification Inbox Drawer / Sheet                                 */
/* -------------------------------------------------------------------------- */

export interface NotificationInboxViewItem {
  id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  deliveryStatus: 'delivered_in_app' | 'queued_offline' | 'failed_retryable' | 'browser_blocked';
  deliveryNote?: string;
  action?: {
    label: string;
    targetSurface?: 'app' | 'site' | 'docs' | 'admin';
    targetNavTab?: 'today' | 'cases' | 'learn' | 'referrals' | 'account';
    retryable?: boolean;
  };
}

export interface NotificationInboxDrawerProps {
  open: boolean;
  items: ReadonlyArray<NotificationInboxViewItem>;
  doNotDisturb: boolean;
  inQuietHours: boolean;
  onClose: () => void;
  onToggleRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismissItem: (id: string) => void;
  onClearRead: () => void;
  onToggleDnd: () => void;
  onAction: (item: NotificationInboxViewItem) => void;
  onRetryDelivery?: (id: string) => void;
  onOpenSettings: () => void;
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

const DELIVERY_STATUS_LABEL: Record<NotificationInboxViewItem['deliveryStatus'], string> = {
  delivered_in_app: 'Delivered in-app',
  queued_offline: 'Queued offline',
  failed_retryable: 'Retry needed',
  browser_blocked: 'Browser push blocked',
};

export const NotificationInboxDrawer: React.FC<NotificationInboxDrawerProps> = ({
  open,
  items,
  doNotDisturb,
  inQuietHours,
  onClose,
  onToggleRead,
  onMarkAllRead,
  onDismissItem,
  onClearRead,
  onToggleDnd,
  onAction,
  onRetryDelivery,
  onOpenSettings,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'unread' | NotificationCategory>('all');
  const [query, setQuery] = useState('');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const unreadCount = useMemo(() => items.filter((i) => !i.read).length, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter === 'unread' && item.read) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'unread' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        NOTIFICATION_CATEGORY_META[item.category].label.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, query]);

  const priorityGroup = useMemo(
    () => filteredItems.filter((i) => i.priority === 'urgent' || i.priority === 'high'),
    [filteredItems],
  );
  const standardGroup = useMemo(
    () => filteredItems.filter((i) => i.priority === 'normal' || i.priority === 'low'),
    [filteredItems],
  );

  if (!open) return null;

  const renderItemCard = (item: NotificationInboxViewItem) => {
    const meta = NOTIFICATION_CATEGORY_META[item.category];
    return (
      <article
        key={item.id}
        data-testid={`inbox-item-${item.id}`}
        className={`rounded-2xl border p-3.5 transition-colors flex flex-col gap-2.5 ${
          item.read
            ? 'bg-[#F7F9F8] dark:bg-[#0B171D] border-[#DFE7E7] dark:border-[#263B46]'
            : `${meta.surfaceClasses}`
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBoxClasses}`}
            >
              <NotificationIcon iconKey={meta.iconKey} className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <NotificationCategoryBadge
                  category={item.category}
                  priority={item.priority}
                  compact
                />
                <span className="text-[11px] font-mono-code tabular-nums text-[#526571] dark:text-[#A3B4BE]">
                  {formatRelativeTime(item.createdAt)}
                </span>
                {!item.read && (
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#0F6B66] dark:text-[#72C8C0]">
                    · Unread
                  </span>
                )}
              </div>
              <h3 className="font-headline text-xs sm:text-sm font-bold text-[#172B36] dark:text-[#E2ECEF] leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] leading-relaxed">
                {item.message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismissItem(item.id)}
            aria-label={`Dismiss ${item.title}`}
            data-testid={`inbox-dismiss-${item.id}`}
            className="min-h-[34px] min-w-[34px] rounded-lg text-[#526571] dark:text-[#A3B4BE] hover:bg-white/70 dark:hover:bg-[#182A33] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#DFE7E7]/60 dark:border-[#263B46]/60">
          <div className="flex items-center gap-2 text-[11px] text-[#526571] dark:text-[#A3B4BE]">
            <span>{DELIVERY_STATUS_LABEL[item.deliveryStatus]}</span>
            {item.deliveryNote && <span>· {item.deliveryNote}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleRead(item.id)}
              data-testid={`inbox-toggle-read-${item.id}`}
              className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#172B36] dark:text-[#E2ECEF] hover:border-[#0F6B66] inline-flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>{item.read ? 'Mark unread' : 'Mark read'}</span>
            </button>

            {item.deliveryStatus === 'failed_retryable' && onRetryDelivery && (
              <button
                type="button"
                onClick={() => onRetryDelivery(item.id)}
                data-testid={`inbox-retry-${item.id}`}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#FFF4DF] dark:bg-[#4D2E04] text-[#7A4B06] dark:text-[#FDE68A] border border-[#C98A2B]/35 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}

            {item.action && (
              <button
                type="button"
                onClick={() => onAction(item)}
                data-testid={`inbox-action-${item.id}`}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#0F6B66] dark:bg-[#72C8C0] text-white dark:text-[#003734] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{item.action.label}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CaseQuill Notification Centre"
      data-testid="notification-inbox-drawer"
      className="fixed inset-0 z-[75] flex justify-end bg-[#0B171D]/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg h-full bg-white/92 dark:bg-[#0D1C24]/92 backdrop-blur-xl border-l border-[#DFE7E7]/85 dark:border-[#2C4552] shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#DFE7E7]/80 dark:border-[#263B46]/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E6F3F1] to-[#E2F5FA] dark:from-[#084E4A] dark:to-[#0E394F] text-[#0F6B66] dark:text-[#5EEAD4] border border-[#0EA5A0]/25 dark:border-[#2DD4BF]/30 flex items-center justify-center shrink-0">
              <Bell className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-base font-bold text-[#172B36] dark:text-[#E2ECEF] truncate">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span
                    data-testid="inbox-unread-badge"
                    className="px-2 py-0.5 rounded-full cq-tab-active font-mono-code tabular-nums text-[11px] font-bold"
                  >
                    {unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#526571] dark:text-[#A3B4BE] truncate">
                {doNotDisturb
                  ? 'Do Not Disturb is on'
                  : inQuietHours
                    ? 'Quiet hours active'
                    : 'Important updates only · No clinical text'}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close Notifications"
            data-testid="inbox-close-btn"
            className="min-h-[38px] min-w-[38px] rounded-xl border border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE] hover:text-[#172B36] dark:hover:text-[#E2ECEF] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Minimal Toolbar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] space-y-2 shrink-0">
          {items.length > 5 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[150px]">
                <Search
                  className="w-3.5 h-3.5 text-[#526571] dark:text-[#A3B4BE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search alerts..."
                  aria-label="Filter notifications by keyword"
                  data-testid="inbox-search-input"
                  className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-xs text-[#172B36] dark:text-[#E2ECEF] focus:outline-none focus:border-[#0F6B66]"
                />
              </div>

              <SelectDropdown<'all' | 'unread' | NotificationCategory>
                testId="inbox-category-filter"
                ariaLabel="Filter notifications by category"
                size="sm"
                minWidthClass="min-w-[150px]"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: 'all', label: `All (${items.length})` },
                  { value: 'unread', label: `Unread (${unreadCount})` },
                  ...Object.values(NOTIFICATION_CATEGORY_META).map((m) => ({
                    value: m.category,
                    label: m.label,
                  })),
                ]}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleDnd}
                aria-pressed={doNotDisturb}
                data-testid="inbox-dnd-toggle"
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  doNotDisturb
                    ? 'bg-[#FFF4DF] dark:bg-[#4D2E04] border-[#C98A2B]/40 text-[#7A4B06] dark:text-[#FDE68A]'
                    : 'bg-white dark:bg-[#112028] border-[#DFE7E7] dark:border-[#263B46] text-[#526571] dark:text-[#A3B4BE]'
                }`}
              >
                {doNotDisturb ? (
                  <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <MoonStar className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{doNotDisturb ? 'DND On' : 'Mute alerts'}</span>
              </button>

              {items.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    disabled={unreadCount === 0}
                    data-testid="inbox-mark-all-read"
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#172B36] dark:text-[#E2ECEF] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark read</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClearRead}
                    disabled={!items.some((i) => i.read)}
                    data-testid="inbox-clear-read"
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#DFE7E7] dark:border-[#263B46] bg-white dark:bg-[#112028] text-[11px] font-semibold text-[#526571] dark:text-[#A3B4BE] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear read</span>
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              data-testid="inbox-open-settings-btn"
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold text-[#0F6B66] dark:text-[#72C8C0] hover:bg-[#E6F3F1] dark:hover:bg-[#084E4A]/50 inline-flex items-center gap-1 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Inbox Feed */}
        <div className="cq-scroller-glass flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-[#DFE7E7] dark:border-[#263B46] bg-[#F7F9F8] dark:bg-[#0B171D] p-7 text-center space-y-2">
              <Bell className="w-6 h-6 text-[#0F6B66] dark:text-[#72C8C0] mx-auto opacity-80" aria-hidden="true" />
              <p className="font-headline text-sm font-bold text-[#172B36] dark:text-[#E2ECEF]">
                {items.length === 0 ? 'All caught up' : 'No matching alerts'}
              </p>
              <p className="text-xs text-[#526571] dark:text-[#A3B4BE] max-w-xs mx-auto leading-relaxed">
                {items.length === 0
                  ? 'Only important updates — sync issues, security notices, and backup confirmations — appear here.'
                  : 'Try clearing your search or filter to see all alerts.'}
              </p>
            </div>
          ) : (
            <>
              {priorityGroup.length > 0 && (
                <section aria-label="Priority notifications" className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                    Important ({priorityGroup.length})
                  </h3>
                  <div className="space-y-2.5">{priorityGroup.map(renderItemCard)}</div>
                </section>
              )}

              {standardGroup.length > 0 && (
                <section aria-label="Recent notifications" className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#526571] dark:text-[#A3B4BE]">
                    Recent ({standardGroup.length})
                  </h3>
                  <div className="space-y-2.5">{standardGroup.map(renderItemCard)}</div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
