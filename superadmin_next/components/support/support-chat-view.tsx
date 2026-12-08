"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, Send, Trash2 } from "lucide-react";
import type {
  SupportChatMessage,
  SupportTicket,
  SupportTicketStatus,
} from "@/types/superadmin";

interface SupportChatViewProps {
  ticket: SupportTicket;
  onBackMobile: () => void;
  onSendMessage: (message: string) => Promise<void>;
  onUpdateStatus: (status: SupportTicketStatus) => void;
  onClearChat: () => Promise<void>;
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function getDateDividerLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (today.getTime() - msgDate.getTime()) / (24 * 60 * 60 * 1000),
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusMeta(status: SupportTicketStatus): {
  label: string;
  dot: string;
  pill: string;
} {
  if (status === "inProgress") {
    return {
      label: "In Progress",
      dot: "bg-blue-500",
      pill: "bg-blue-500/10 text-blue-500",
    };
  }
  if (status === "resolved") {
    return {
      label: "Resolved",
      dot: "bg-emerald-500",
      pill: "bg-emerald-500/10 text-emerald-500",
    };
  }
  return {
    label: "Open",
    dot: "bg-orange-500",
    pill: "bg-orange-500/10 text-orange-500",
  };
}

export function SupportChatView({
  ticket,
  onBackMobile,
  onSendMessage,
  onUpdateStatus,
  onClearChat,
}: SupportChatViewProps) {
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ticket.id, ticket.messages.length]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || sending) return;
    setReplyText("");
    setSending(true);
    try {
      await onSendMessage(trimmed);
    } finally {
      setSending(false);
    }
  };

  const statusMeta = getStatusMeta(ticket.status);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 lg:px-8 lg:py-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to ticket list"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--foreground)] hover:bg-black/5 md:hidden dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <Link
            href={ticket.gymId ? `/gyms/${ticket.gymId}` : "/gyms"}
            className="flex min-w-0 items-center gap-3.5 rounded-lg p-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-lg font-bold text-white">
              {(ticket.gymOwnerName.charAt(0) || "G").toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-[var(--foreground)] lg:text-lg">
                {ticket.gymOwnerName}
              </p>
              <p className="truncate text-xs text-[var(--muted)] lg:text-sm">
                {ticket.gymName} &bull; {ticket.issueType}
              </p>
            </div>
          </Link>
        </div>

        {/* Status Dropdown */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold lg:px-4 ${statusMeta.pill}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
            <span className="hidden sm:inline">{statusMeta.label}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus("open");
                  setMenuOpen(false);
                }}
                className="flex w-full px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Mark as Open
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus("inProgress");
                  setMenuOpen(false);
                }}
                className="flex w-full px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Mark as In Progress
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus("resolved");
                  setMenuOpen(false);
                }}
                className="flex w-full px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Mark as Resolved
              </button>
              <div className="my-1 border-t border-[var(--border)]" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void onClearChat();
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-medium text-red-500 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Chat</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Messages Timeline */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-8">
        {ticket.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
            No messages in this thread yet.
          </div>
        ) : (
          <div className="space-y-6">
            {ticket.messages.map((msg: SupportChatMessage, idx: number) => {
              const showDivider =
                idx === 0 ||
                getDateKey(msg.timestamp) !==
                  getDateKey(ticket.messages[idx - 1].timestamp);

              return (
                <div key={msg.id} className="space-y-6">
                  {showDivider && (
                    <div className="flex justify-center">
                      <span className="rounded-full bg-[var(--foreground)]/5 px-4 py-1.5 text-xs font-bold text-[var(--muted)]">
                        {getDateDividerLabel(msg.timestamp)}
                      </span>
                    </div>
                  )}

                  <div
                    className={`flex items-end gap-3 ${
                      msg.isFromAdmin ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!msg.isFromAdmin && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--border)] text-xs font-bold text-[var(--foreground)]">
                        {(msg.senderName.charAt(0) || "U").toUpperCase()}
                      </div>
                    )}

                    <div
                      className={`max-w-[78%] rounded-2xl p-4 ${
                        msg.isFromAdmin
                          ? "rounded-br-none bg-[#F59E0B] text-white"
                          : "rounded-bl-none border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {msg.message}
                      </p>
                      <p
                        className={`mt-2 text-[10px] ${
                          msg.isFromAdmin
                            ? "text-right text-white/75"
                            : "text-left text-[var(--muted)]"
                        }`}
                      >
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Reply Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-[var(--border)] bg-[var(--surface)] p-4 lg:p-6"
      >
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          disabled={sending}
          placeholder="Type your reply..."
          className="h-12 flex-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
        />
        <button
          type="submit"
          disabled={sending || !replyText.trim()}
          aria-label="Send reply"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
