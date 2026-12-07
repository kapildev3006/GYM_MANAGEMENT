"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCheck, Headphones, MessageSquare, Send, User } from "lucide-react";
import type { SupportMessage } from "@/types/support";

interface SupportChatThreadProps {
  messages: SupportMessage[];
  loading?: boolean;
  emptyText: string;
  incomingSenderName?: string;
  incomingAvatarMode?: "user" | "headphones";
  referenceNowMs: number;
  sending?: boolean;
  composerDisabled?: boolean;
  onSendMessage: (content: string) => Promise<void>;
}

function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDateDivider(iso: string, nowMs: number): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  if (!nowMs) {
    return dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const now = new Date(nowMs);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const diffDays = Math.round(
    (today.getTime() - msgDay.getTime()) / (24 * 60 * 60 * 1000),
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return dt.toLocaleDateString("en-US", { weekday: "long" });
  }
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function SupportChatThread({
  messages,
  loading = false,
  emptyText,
  incomingSenderName = "Member",
  incomingAvatarMode = "user",
  referenceNowMs,
  sending = false,
  composerDisabled = false,
  onSendMessage,
}: SupportChatThreadProps) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || sending || composerDisabled) return;
    setDraft("");
    await onSendMessage(content);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--background)]/40">
      {/* Scrollable Chat Canvas */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5"
      >
        {loading ? (
          <div className="flex h-full min-h-[200px] items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 text-center text-sm text-[var(--muted)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--foreground)]/[0.06]">
              <MessageSquare className="h-5 w-5 opacity-60" />
            </div>
            <p>{emptyText}</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.senderRole === "gym_owner";
            const currDayKey = toDayKey(new Date(msg.createdAt));
            const prevDayKey =
              idx > 0
                ? toDayKey(new Date(messages[idx - 1].createdAt))
                : null;
            const showDateDivider = idx === 0 || currDayKey !== prevDayKey;

            return (
              <div key={msg.id || `${idx}-${msg.createdAt}`}>
                {showDateDivider && (
                  <div className="my-4 flex items-center gap-3">
                    <div className="h-px flex-1 bg-[var(--border)]/70" />
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                      {formatDateDivider(msg.createdAt, referenceNowMs)}
                    </span>
                    <div className="h-px flex-1 bg-[var(--border)]/70" />
                  </div>
                )}

                <div
                  className={`flex items-end gap-2.5 ${
                    isMe ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isMe && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-slate-700 shadow-xs dark:text-[#CFFF50]">
                      {incomingAvatarMode === "headphones" ? (
                        <Headphones className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                  )}

                  <div className={`max-w-[75%] space-y-1 ${isMe ? "items-end" : "items-start"}`}>
                    {!isMe && (
                      <p className="px-1 text-[11px] font-medium text-[var(--muted)]">
                        {incomingSenderName}
                      </p>
                    )}

                    <div
                      className={`px-4 py-3 text-sm shadow-xs ${
                        isMe
                          ? "rounded-2xl rounded-br-sm bg-slate-800 text-white dark:bg-[#CFFF50] dark:text-black"
                          : "rounded-2xl rounded-bl-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words leading-relaxed">
                        {msg.message}
                      </p>
                      <div
                        className={`mt-1.5 flex items-center gap-1 text-[10px] ${
                          isMe
                            ? "justify-end text-white/70 dark:text-black/65"
                            : "text-[var(--muted)]"
                        }`}
                      >
                        <span>{formatTime(msg.createdAt)}</span>
                        {isMe && <CheckCheck className="h-3 w-3" />}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Elevated Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-1.5 pl-4 focus-within:border-[#6366F1]">
          <input
            type="text"
            value={draft}
            disabled={composerDisabled}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              composerDisabled
                ? "Support thread unavailable"
                : "Write a reply..."
            }
            className="flex-1 bg-transparent py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending || composerDisabled}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-800 px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40 dark:bg-[#CFFF50] dark:text-black"
          >
            {sending ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <>
                <span className="hidden sm:inline">Send</span>
                <Send className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
