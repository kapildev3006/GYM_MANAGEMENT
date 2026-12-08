"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LifeBuoy, RefreshCw, Users } from "lucide-react";
import {
  fetchCurrentUser,
  fetchMemberSupportMessages,
  fetchSuperadminMessages,
  fetchSupportMembers,
  markMemberSupportRead,
  markSuperadminMessagesRead,
  sendMemberSupportMessage,
  sendSuperadminMessage,
} from "@/lib/api";
import {
  buildPreviewMemberThreads,
  buildPreviewSuperadminMessages,
  PREVIEW_SUPPORT_MEMBERS,
} from "@/lib/preview-support";
import { SupportChatDrawer } from "@/components/support/chat-drawer";
import { MemberSupportPanel } from "@/components/support/member-support-panel";
import { SuperadminSupportPanel } from "@/components/support/superadmin-support-panel";
import {
  joinSuspensionSocketRoom,
  subscribeGymSocketEvent,
} from "@/lib/socket";
import type {
  SupportChatMember,
  SupportMessage,
  SupportTab,
} from "@/types/support";

function SupportPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const messageIdParam = searchParams.get("messageId");

  const [activeTab, setActiveTab] = useState<SupportTab>("member");
  const [referenceNowMs, setReferenceNowMs] = useState(0);

  // Member Support state
  const [members, setMembers] = useState<SupportChatMember[]>([]);
  const [selectedMember, setSelectedMember] =
    useState<SupportChatMember | null>(null);
  const [memberMessages, setMemberMessages] = useState<SupportMessage[]>([]);
  const [previewThreads, setPreviewThreads] = useState<
    Record<string, SupportMessage[]>
  >({});
  const [loadingMemberMessages, setLoadingMemberMessages] = useState(false);
  const [sendingMemberMessage, setSendingMemberMessage] = useState(false);

  // Superadmin Support state
  const [suspensionId, setSuspensionId] = useState<string | null>(null);
  const [superadminDrawerOpen, setSuperadminDrawerOpen] = useState(false);
  const [superadminMessages, setSuperadminMessages] = useState<
    SupportMessage[]
  >([]);
  const [loadingSuperadmin, setLoadingSuperadmin] = useState(false);
  const [sendingSuperadmin, setSendingSuperadmin] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [chatMembers, userData] = await Promise.all([
        fetchSupportMembers(),
        fetchCurrentUser().catch(() => null),
      ]);

      setMembers(chatMembers);
      const suspId = userData?.user?.suspensionId ?? null;
      setSuspensionId(suspId);

      if (suspId) {
        joinSuspensionSocketRoom(suspId);
        setLoadingSuperadmin(true);
        const saMsgs = await fetchSuperadminMessages(suspId);
        setSuperadminMessages(saMsgs);
        await markSuperadminMessagesRead(suspId);
        setLoadingSuperadmin(false);
      } else {
        setSuperadminMessages([]);
      }

      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load support";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      const threads = buildPreviewMemberThreads();
      setMembers(PREVIEW_SUPPORT_MEMBERS);
      setPreviewThreads(threads);
      setSuperadminMessages(buildPreviewSuperadminMessages());
      setSuspensionId("preview-thread");
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
      setLoadingSuperadmin(false);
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
    return () => {
      active = false;
    };
  }, [loadAll]);

  // Live Socket updates for Member Support and Superadmin Support messages
  useEffect(() => {
    if (isPreviewMode) return;
    return subscribeGymSocketEvent((name, payload) => {
      if (name === "new_member_support_message" && selectedMember) {
        const msg = (payload ?? {}) as { memberId?: string };
        if (!msg.memberId || msg.memberId === selectedMember.id) {
          void fetchMemberSupportMessages(selectedMember.id)
            .then((msgs) => {
              setMemberMessages(msgs);
              void markMemberSupportRead(selectedMember.id);
            })
            .catch(() => {});
        }
      } else if (name === "new_suspension_message" && suspensionId) {
        void fetchSuperadminMessages(suspensionId)
          .then((msgs) => setSuperadminMessages(msgs))
          .catch(() => {});
      }
    });
  }, [isPreviewMode, selectedMember, suspensionId]);

  // Switch to Superadmin tab & open drawer when ?messageId=... is present
  useEffect(() => {
    if (messageIdParam) {
      let active = true;
      const focusSuperadmin = async () => {
        await Promise.resolve();
        if (!active) return;
        setActiveTab("superadmin");
        setSuperadminDrawerOpen(true);
        router.replace("/support");
      };
      focusSuperadmin();
      return () => {
        active = false;
      };
    }
  }, [messageIdParam, router]);

  const handleOpenMemberDrawer = async (member: SupportChatMember) => {
    setSelectedMember(member);
    if (isPreviewMode) {
      setMemberMessages(previewThreads[member.id] ?? []);
      return;
    }

    setLoadingMemberMessages(true);
    try {
      const msgs = await fetchMemberSupportMessages(member.id);
      setMemberMessages(msgs);
      void markMemberSupportRead(member.id);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load chat history";
      showToast(msg, "error");
    } finally {
      setLoadingMemberMessages(false);
    }
  };

  const handleSendMemberMessage = async (content: string) => {
    if (!selectedMember) return;
    setSendingMemberMessage(true);

    try {
      if (isPreviewMode) {
        const newMsg: SupportMessage = {
          id: `sm-${Date.now()}`,
          senderRole: "gym_owner",
          message: content,
          createdAt: new Date().toISOString(),
          isRead: true,
        };
        setMemberMessages((prev) => [...prev, newMsg]);
        setPreviewThreads((prev) => ({
          ...prev,
          [selectedMember.id]: [...(prev[selectedMember.id] ?? []), newMsg],
        }));
        return;
      }

      const created = await sendMemberSupportMessage(
        selectedMember.id,
        content,
      );
      setMemberMessages((prev) => [...prev, created]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send message";
      showToast(msg, "error");
    } finally {
      setSendingMemberMessage(false);
    }
  };

  const handleSendSuperadminMessage = async (content: string) => {
    if (!suspensionId) return;
    setSendingSuperadmin(true);

    try {
      if (isPreviewMode) {
        const newMsg: SupportMessage = {
          id: `sa-${Date.now()}`,
          senderRole: "gym_owner",
          message: content,
          createdAt: new Date().toISOString(),
          isRead: true,
        };
        setSuperadminMessages((prev) => [...prev, newMsg]);
        return;
      }

      await sendSuperadminMessage(suspensionId, content);
      const refreshed = await fetchSuperadminMessages(suspensionId);
      setSuperadminMessages(refreshed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send support message";
      showToast(msg, "error");
    } finally {
      setSendingSuperadmin(false);
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  const isDrawerOpen =
    (activeTab === "member" && selectedMember !== null) ||
    (activeTab === "superadmin" && superadminDrawerOpen);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live support chats."}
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

      {/* Header & Compact Channel Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">
            Support Center
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Select a ticket row to open the slide-over conversation drawer
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Support channels"
          className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "member"}
            onClick={() => {
              setActiveTab("member");
              setSuperadminDrawerOpen(false);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === "member"
                ? "bg-slate-800 text-white shadow-xs dark:bg-[#CFFF50] dark:text-black"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Member Support</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                activeTab === "member"
                  ? "bg-white/20 text-white dark:bg-black/15 dark:text-black"
                  : "bg-[var(--foreground)]/10 text-[var(--foreground)]"
              }`}
            >
              {members.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "superadmin"}
            onClick={() => {
              setActiveTab("superadmin");
              setSelectedMember(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === "superadmin"
                ? "bg-slate-800 text-white shadow-xs dark:bg-[#CFFF50] dark:text-black"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            <LifeBuoy className="h-4 w-4" />
            <span>Superadmin Support</span>
          </button>
        </div>
      </div>

      {/* Main Ticket Table Surface */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {loading ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : activeTab === "member" ? (
          <MemberSupportPanel
            members={members}
            activeMemberId={selectedMember?.id ?? null}
            onOpenChat={(member) => void handleOpenMemberDrawer(member)}
          />
        ) : (
          <SuperadminSupportPanel
            messages={superadminMessages}
            hasThread={Boolean(suspensionId)}
            onOpenDrawer={() => setSuperadminDrawerOpen(true)}
          />
        )}
      </div>

      {/* Slide-Over Chat Drawer */}
      <SupportChatDrawer
        open={isDrawerOpen}
        mode={activeTab}
        title={
          activeTab === "superadmin"
            ? "Platform Support Desk"
            : selectedMember?.name ?? ""
        }
        subtitle={
          activeTab === "superadmin"
            ? "FitZone Superadmin support team"
            : selectedMember?.email ?? ""
        }
        imageUrl={
          activeTab === "member" ? selectedMember?.imageUrl : undefined
        }
        badgeText={
          activeTab === "superadmin"
            ? "Live Channel"
            : selectedMember?.status || "Active"
        }
        messages={activeTab === "superadmin" ? superadminMessages : memberMessages}
        loading={
          activeTab === "superadmin" ? loadingSuperadmin : loadingMemberMessages
        }
        sending={
          activeTab === "superadmin" ? sendingSuperadmin : sendingMemberMessage
        }
        composerDisabled={activeTab === "superadmin" && !suspensionId}
        emptyText={
          activeTab === "superadmin"
            ? suspensionId
              ? "No support history available."
              : "No active support thread for this gym account."
            : "No messages yet in this conversation."
        }
        referenceNowMs={referenceNowMs}
        onClose={() => {
          setSelectedMember(null);
          setSuperadminDrawerOpen(false);
        }}
        onSendMessage={
          activeTab === "superadmin"
            ? handleSendSuperadminMessage
            : handleSendMemberMessage
        }
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.tone === "success" ? "bg-[#10B981]" : "bg-red-500"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <SupportPageContent />
    </Suspense>
  );
}
