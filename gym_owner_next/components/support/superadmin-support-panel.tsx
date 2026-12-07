"use client";

import { ArrowUpRight, Headphones, LifeBuoy, ShieldCheck } from "lucide-react";
import type { SupportMessage } from "@/types/support";

interface SuperadminSupportPanelProps {
  messages: SupportMessage[];
  hasThread: boolean;
  onOpenDrawer: () => void;
}

export function SuperadminSupportPanel({
  messages,
  hasThread,
  onOpenDrawer,
}: SuperadminSupportPanelProps) {
  const latestMessage =
    messages.length > 0 ? messages[messages.length - 1] : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
      <div className="hidden grid-cols-[minmax(240px,2fr)_minmax(140px,1fr)_minmax(130px,1fr)_160px] items-center gap-4 border-b border-[var(--border)] bg-[var(--foreground)]/[0.02] px-4 py-3 text-xs font-bold text-[var(--muted)] md:grid">
        <span>Support Channel</span>
        <span>Latest Update</span>
        <span>Status</span>
        <span className="text-right">Action</span>
      </div>

      <div
        onClick={onOpenDrawer}
        className="mt-3 flex cursor-pointer flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--background)]/40 p-5 transition-colors hover:bg-[var(--foreground)]/[0.03] md:mt-0 md:grid md:grid-cols-[minmax(240px,2fr)_minmax(140px,1fr)_minmax(130px,1fr)_160px] md:items-center md:rounded-none md:border-0 md:border-b md:bg-transparent md:px-4 md:py-5"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--foreground)]">
              FitZone Platform Support Desk
            </h2>
            <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
              {latestMessage
                ? latestMessage.message
                : "Direct ticket channel with the Superadmin team"}
            </p>
          </div>
        </div>

        <div className="text-xs text-[var(--muted)]">
          {messages.length}{" "}
          {messages.length === 1 ? "message" : "messages"}
        </div>

        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              hasThread
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-slate-500/10 text-[var(--muted)]"
            }`}
          >
            {hasThread ? (
              <Headphones className="h-3.5 w-3.5" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            {hasThread ? "Active Thread" : "No Open Thread"}
          </span>
        </div>

        <div className="flex md:justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer();
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 md:w-auto dark:bg-[#CFFF50] dark:text-black"
          >
            <span>Open Ticket Chat</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
