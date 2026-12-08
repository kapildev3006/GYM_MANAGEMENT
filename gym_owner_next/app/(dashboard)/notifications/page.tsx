"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellOff,
  Check,
  CheckCheck,
  CreditCard,
  Info,
  MoreVertical,
  Package,
  RefreshCw,
  Trash2,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  fetchNotificationsStrict,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import { buildPreviewNotifications } from "@/lib/preview-notifications";
import { subscribeGymSocketEvent } from "@/lib/socket";
import type { NotificationItem } from "@/types/dashboard";

function getNotificationStyle(
  type: string | undefined,
  isRead: boolean,
): {
  Icon: LucideIcon;
  bgClass: string;
  textClass: string;
} {
  const normalized = (type || "System").toLowerCase();
  const dimClass = isRead ? "opacity-55" : "";

  switch (normalized) {
    case "payment":
      return {
        Icon: CreditCard,
        bgClass: `bg-red-500/10 ${dimClass}`,
        textClass: `text-red-500 ${dimClass}`,
      };
    case "inventory":
      return {
        Icon: Package,
        bgClass: `bg-orange-500/10 ${dimClass}`,
        textClass: `text-orange-500 ${dimClass}`,
      };
    case "maintenance":
      return {
        Icon: Wrench,
        bgClass: `bg-blue-500/10 ${dimClass}`,
        textClass: `text-blue-500 ${dimClass}`,
      };
    default:
      return {
        Icon: Info,
        bgClass: `bg-green-500/10 ${dimClass}`,
        textClass: `text-green-600 dark:text-green-400 ${dimClass}`,
      };
  }
}

function formatRelativeTime(iso: string, nowMs: number): string {
  if (!nowMs) return "";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return "a moment ago";
  const mins = Math.floor(diffSec / 60);
  if (mins === 1) return "a minute ago";
  if (mins < 60) return `${mins} minutes ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 1) return "about an hour ago";
  if (hrs < 24) return `${hrs} hours ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "a day ago" : `${days} days ago`;
}

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [referenceNowMs, setReferenceNowMs] = useState(0);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailNotification, setDetailNotification] =
    useState<NotificationItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const list = await fetchNotificationsStrict();
      setNotifications(list);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load notifications";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setNotifications(buildPreviewNotifications());
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      setReferenceNowMs(Date.now());
      await loadAll();
    };
    init();
    const unsubscribe = subscribeGymSocketEvent((name) => {
      if (!active) return;
      if (name === "new_notification") {
        void loadAll();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadAll]);

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    if (!isPreviewMode) {
      try {
        await markNotificationRead(id);
      } catch {
        // Ignore silent failure on read mark
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (!isPreviewMode) {
      try {
        await markAllNotificationsRead();
      } catch {
        // Best-effort sync
      }
    }
  };

  const handleDeleteLocal = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleCardClick = (notification: NotificationItem) => {
    if (!notification.isRead) {
      void handleMarkAsRead(notification.id);
    }
    if (notification.targetRoute) {
      router.push(notification.targetRoute);
    } else {
      setDetailNotification(notification);
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live notifications."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium transition-colors hover:bg-amber-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Stay updated on important events
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-800/10 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-800/15 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50] dark:hover:bg-[#CFFF50]/25"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Auto-delete Notice Banner */}
      <div className="mt-8 mb-4 flex items-center gap-2.5 rounded-lg border border-orange-500/40 bg-orange-500/10 px-3.5 py-2.5 text-[13px] text-orange-600 dark:text-orange-400">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          Note: Notifications are automatically deleted after 2 days.
        </span>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex min-h-[280px] flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center py-16 text-center">
          <BellOff className="h-12 w-12 text-[var(--muted)]" />
          <p className="mt-4 text-lg font-medium text-[var(--muted)]">
            No notifications
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const { Icon, bgClass, textClass } = getNotificationStyle(
              notification.type,
              notification.isRead,
            );
            const isMenuOpen = openMenuId === notification.id;

            return (
              <div
                key={notification.id}
                onClick={() => handleCardClick(notification)}
                className={`flex cursor-pointer items-start gap-4 rounded-xl border bg-[var(--surface)] px-5 py-4 transition-all ${
                  notification.isRead
                    ? "border-[var(--border)]"
                    : "border-slate-800/30 shadow-sm dark:border-[#CFFF50]/30"
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${bgClass} ${textClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      className={`text-base ${
                        notification.isRead
                          ? "font-normal text-[var(--foreground)]/75"
                          : "font-bold text-[var(--foreground)]"
                      }`}
                    >
                      {notification.title}
                    </h3>
                    <span className="text-xs text-[var(--muted)]">
                      {formatRelativeTime(
                        notification.timestamp,
                        referenceNowMs,
                      )}
                    </span>
                  </div>

                  <p
                    className={`mt-1.5 text-sm leading-relaxed ${
                      notification.isRead
                        ? "text-[var(--muted)]"
                        : "text-[var(--foreground)]/85"
                    }`}
                  >
                    {notification.message}
                  </p>
                </div>

                <div
                  className="relative shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Notification actions"
                    onClick={() =>
                      setOpenMenuId(isMenuOpen ? null : notification.id)
                    }
                    className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
                  >
                    <MoreVertical className="h-[18px] w-[18px]" />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            void handleMarkAsRead(notification.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
                        >
                          <Check className="h-4 w-4" />
                          <span>Mark as Read</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          handleDeleteLocal(notification.id);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Dialog (when notification has no targetRoute) */}
      {detailNotification && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notification-detail-title"
        >
          <div className="w-full max-w-[440px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {(() => {
                  const { Icon, textClass } = getNotificationStyle(
                    detailNotification.type,
                    false,
                  );
                  return <Icon className={`h-5 w-5 shrink-0 ${textClass}`} />;
                })()}
                <h3
                  id="notification-detail-title"
                  className="text-lg font-bold text-[var(--foreground)]"
                >
                  {detailNotification.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setDetailNotification(null)}
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--foreground)]/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-base leading-relaxed text-[var(--foreground)]/90">
              {detailNotification.message}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailNotification(null)}
                className="rounded-xl px-4 py-2 text-sm font-bold text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
