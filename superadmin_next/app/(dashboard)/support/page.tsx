"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  clearSupportTicketChat,
  fetchSupportTickets,
  markSupportTicketRead,
  sendSupportTicketMessage,
} from "@/lib/api";
import { PREVIEW_SUPPORT_TICKETS } from "@/lib/preview-data";
import { SupportChatView } from "@/components/support/support-chat-view";
import type {
  SupportChatMessage,
  SupportTicket,
  SupportTicketStatus,
} from "@/types/superadmin";

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildLocalAdminMessage(message: string): SupportChatMessage {
  const now = new Date();
  return {
    id: `local-${now.getTime()}`,
    senderName: "Superadmin",
    message,
    timestamp: now.toISOString(),
    isFromAdmin: true,
    isRead: true,
  };
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const loadTickets = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setTickets(PREVIEW_SUPPORT_TICKETS);
        setSelectedId((prev) => prev ?? PREVIEW_SUPPORT_TICKETS[0]?.id ?? null);
        setIsPreview(true);
        return;
      }

      const list = await fetchSupportTickets();
      setTickets(list);
      setSelectedId((prev) =>
        prev && list.some((t) => t.id === prev) ? prev : (list[0]?.id ?? null),
      );
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load support tickets",
      );
      setTickets(PREVIEW_SUPPORT_TICKETS);
      setSelectedId((prev) => prev ?? PREVIEW_SUPPORT_TICKETS[0]?.id ?? null);
      setIsPreview(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadTickets();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadTickets]);

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? null;
  const openCount = tickets.filter((t) => t.status !== "resolved").length;

  const handleSelectTicket = (ticket: SupportTicket) => {
    setSelectedId(ticket.id);
    setMobileShowChat(true);

    if (ticket.messages.some((m) => !m.isRead)) {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticket.id
            ? { ...t, messages: t.messages.map((m) => ({ ...m, isRead: true })) }
            : t,
        ),
      );
      if (!isPreview) {
        void markSupportTicketRead(ticket.id).catch(() => {});
      }
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!selectedTicket) return;

    if (isPreview) {
      const created = buildLocalAdminMessage(message);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? { ...t, messages: [...t.messages, created] }
            : t,
        ),
      );
      return;
    }

    try {
      const created = await sendSupportTicketMessage(
        selectedTicket.id,
        message,
      );
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id &&
          !t.messages.some((m) => m.id === created.id)
            ? { ...t, messages: [...t.messages, created] }
            : t,
        ),
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to send support reply",
      );
    }
  };

  const handleUpdateStatus = (status: SupportTicketStatus) => {
    if (!selectedTicket) return;
    setTickets((prev) =>
      prev.map((t) => (t.id === selectedTicket.id ? { ...t, status } : t)),
    );
  };

  const handleClearChat = async () => {
    if (!selectedTicket) return;
    if (isPreview) {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id ? { ...t, messages: [] } : t,
        ),
      );
      showToast("Cleared preview chat.");
      return;
    }

    try {
      await clearSupportTicketChat(selectedTicket.id);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id ? { ...t, messages: [] } : t,
        ),
      );
      showToast("Chat cleared.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to clear chat");
    }
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden">
      {isPreview && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to view live suspension tickets."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadTickets();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Split Support Pane */}
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
        {/* Ticket List Sidebar */}
        <aside
          className={`flex w-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:w-[350px] ${
            mobileShowChat ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] p-6">
            <h2 className="text-xl font-bold text-[var(--foreground)]">
              Support Tickets
            </h2>
            <span className="rounded-full bg-[#F59E0B]/10 px-3 py-1 text-xs font-bold text-[#F59E0B]">
              {openCount} Open
            </span>
          </div>

          <div className="flex-1 divide-y divide-[var(--border)] overflow-y-auto">
            {tickets.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--muted)]">
                No support tickets yet.
              </p>
            ) : (
              tickets.map((ticket) => {
                const isSelected = ticket.id === selectedId;
                const lastMsg = ticket.messages[ticket.messages.length - 1];
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => handleSelectTicket(ticket)}
                    className={`flex w-full flex-col p-5 text-left transition-colors ${
                      isSelected
                        ? "md:bg-[#F59E0B]/5"
                        : "hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-[var(--foreground)]">
                        {ticket.gymName}
                      </span>
                      <span className="shrink-0 text-xs text-[var(--muted)]">
                        {formatShortDate(lastMsg?.timestamp)}
                      </span>
                    </div>

                    <span className="mt-2 text-[13px] font-semibold text-[#F59E0B]">
                      {ticket.issueType}
                    </span>

                    <p className="mt-2 line-clamp-2 text-[13px] text-[var(--muted)]">
                      {lastMsg?.message ?? "No messages in thread."}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Chat View Panel */}
        <section
          className={`min-w-0 flex-1 flex-col bg-[var(--background)] ${
            mobileShowChat ? "flex" : "hidden md:flex"
          }`}
        >
          {selectedTicket ? (
            <SupportChatView
              ticket={selectedTicket}
              onBackMobile={() => setMobileShowChat(false)}
              onSendMessage={handleSendMessage}
              onUpdateStatus={handleUpdateStatus}
              onClearChat={handleClearChat}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-[var(--muted)]">
              Select a ticket to view details
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </div>
  );
}
