"use client";

import { CheckCheck, Clock, X } from "lucide-react";
import type { BroadcastStatusItem } from "@/types/superadmin";

interface BroadcastStatusModalProps {
  subject: string;
  loading: boolean;
  items: BroadcastStatusItem[];
  onClose: () => void;
}

function formatReadAt(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BroadcastStatusModal({
  subject,
  loading,
  items,
  onClose,
}: BroadcastStatusModalProps) {
  const seenList = items.filter((s) => s.isRead);
  const unseenList = items.filter((s) => !s.isRead);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-[520px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 className="truncate text-base font-bold text-[var(--foreground)]">
            Status: {subject}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-7 w-7 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              No recipients found.
            </p>
          ) : (
            <div className="space-y-4">
              {seenList.length > 0 && (
                <div>
                  <p className="px-2 pb-2 text-sm font-bold text-emerald-500">
                    Seen ({seenList.length})
                  </p>
                  <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                    {seenList.map((s) => (
                      <div
                        key={s.userId}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
                            <CheckCheck className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--foreground)]">
                              {s.ownerName}
                            </p>
                            <p className="truncate text-xs text-[var(--muted)]">
                              {s.gymName}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-xs font-bold text-emerald-500">
                            Seen
                          </p>
                          {s.readAt && (
                            <p className="text-[10px] text-[var(--muted)]">
                              {formatReadAt(s.readAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {unseenList.length > 0 && (
                <div>
                  <p className="px-2 pb-2 text-sm font-bold text-orange-500">
                    Unseen ({unseenList.length})
                  </p>
                  <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                    {unseenList.map((s) => (
                      <div
                        key={s.userId}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
                            <Clock className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--foreground)]">
                              {s.ownerName}
                            </p>
                            <p className="truncate text-xs text-[var(--muted)]">
                              {s.gymName}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-orange-500">
                          Unseen
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--border)] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
