"use client";

import { useEffect } from "react";
import { Clock, Headphones, LifeBuoy, User, X } from "lucide-react";
import { SupportChatThread } from "@/components/support/chat-thread";
import type { SupportMessage } from "@/types/support";

interface SupportChatDrawerProps {
  open: boolean;
  mode: "member" | "superadmin";
  title: string;
  subtitle: string;
  imageUrl?: string | null;
  badgeText?: string;
  messages: SupportMessage[];
  loading: boolean;
  sending: boolean;
  composerDisabled?: boolean;
  emptyText: string;
  referenceNowMs: number;
  onClose: () => void;
  onSendMessage: (content: string) => Promise<void>;
}

export function SupportChatDrawer({
  open,
  mode,
  title,
  subtitle,
  imageUrl,
  badgeText,
  messages,
  loading,
  sending,
  composerDisabled = false,
  emptyText,
  referenceNowMs,
  onClose,
  onSendMessage,
}: SupportChatDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat drawer: ${title}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[540px] flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={title}
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                {mode === "superadmin" ? (
                  <LifeBuoy className="h-5 w-5" />
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-bold text-[var(--foreground)]">
                  {title}
                </h2>
                {badgeText && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {mode === "superadmin" && <Headphones className="h-3 w-3" />}
                    {badgeText}
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--muted)]">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close chat drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Retention Notice Strip */}
        {mode === "member" && (
          <div className="flex items-center gap-2 border-b border-[var(--border)]/60 bg-[var(--background)]/50 px-5 py-2 text-[11px] text-[var(--muted)]">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Resolve member issues directly. Messages auto-delete after 1 month.
            </span>
          </div>
        )}

        {/* Chat Messages & Composer */}
        <SupportChatThread
          messages={messages}
          loading={loading}
          emptyText={emptyText}
          incomingSenderName={
            mode === "superadmin" ? "Superadmin Support" : title
          }
          incomingAvatarMode={mode === "superadmin" ? "headphones" : "user"}
          referenceNowMs={referenceNowMs}
          sending={sending}
          composerDisabled={composerDisabled}
          onSendMessage={onSendMessage}
        />
      </div>
    </div>
  );
}
