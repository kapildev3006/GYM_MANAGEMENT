"use client";

import { ArrowLeft, CheckCheck, EyeOff } from "lucide-react";
import type { BroadcastDetails } from "@/types/broadcast";

interface BroadcastDetailsPaneProps {
  details: BroadcastDetails | null;
  loading: boolean;
  onBack: () => void;
}

function formatLongDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const datePart = dt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timePart = dt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} • ${timePart}`;
}

function formatShortDateTime(iso?: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const datePart = dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const timePart = dt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function BroadcastDetailsPane({
  details,
  loading,
  onBack,
}: BroadcastDetailsPaneProps) {
  if (loading || !details) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
      </div>
    );
  }

  const { broadcast, receipts } = details;
  const readCount = receipts.filter((r) => r.isRead).length;
  const totalCount = receipts.length;
  const readPercent =
    totalCount === 0 ? 0 : Math.round((readCount / totalCount) * 100);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-[var(--border)] p-6">
        <button
          type="button"
          aria-label="Back to broadcasts list"
          onClick={onBack}
          className="mb-4 rounded-lg p-1.5 text-[var(--foreground)] hover:bg-[var(--foreground)]/10 lg:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              {broadcast.subject}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Sent on {formatLongDateTime(broadcast.createdAt)}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-600 dark:text-green-400">
            <CheckCheck className="h-3.5 w-3.5" />
            {readCount}/{totalCount} Seen ({readPercent}%)
          </span>
        </div>

        <div className="mt-6 rounded-lg bg-[var(--foreground)]/[0.04] p-4">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--foreground)]">
            {broadcast.message}
          </p>
        </div>
      </div>

      {/* Receipts List */}
      <div className="flex-1 overflow-y-auto">
        {receipts.length === 0 ? (
          <div className="flex h-full min-h-[180px] items-center justify-center text-sm text-[var(--muted)]">
            No recipients found.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]/60 py-2">
            {receipts.map((receipt, idx) => {
              const name = receipt.member.name || "Unknown Member";
              return (
                <div
                  key={receipt.member.id || `${idx}-${name}`}
                  className={`flex items-center justify-between gap-4 px-6 py-3 ${
                    receipt.isRead ? "" : "bg-[var(--foreground)]/[0.02]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {receipt.member.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={receipt.member.imageUrl}
                        alt={name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800/10 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                        {(name.charAt(0) || "?").toUpperCase()}
                      </div>
                    )}

                    <span
                      className={`truncate text-sm ${
                        receipt.isRead
                          ? "font-medium text-[var(--foreground)]"
                          : "font-normal text-[var(--muted)]"
                      }`}
                    >
                      {name}
                    </span>
                  </div>

                  {receipt.isRead ? (
                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-1 text-xs font-bold text-green-600 dark:text-green-400">
                        <CheckCheck className="h-4 w-4" />
                        <span>Seen</span>
                      </div>
                      {receipt.readAt && (
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {formatShortDateTime(receipt.readAt)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1 text-xs text-[var(--muted)]">
                      <EyeOff className="h-4 w-4 opacity-70" />
                      <span>Not seen</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
