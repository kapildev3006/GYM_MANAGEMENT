"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Radio, RefreshCw } from "lucide-react";
import {
  fetchBroadcastDetails,
  fetchBroadcasts,
  fetchMembers,
  sendBroadcastApi,
} from "@/lib/api";
import { buildPreviewBroadcastsData } from "@/lib/preview-broadcasts";
import { PREVIEW_MEMBERS } from "@/lib/preview-members";
import { BroadcastDetailsPane } from "@/components/broadcasts/broadcast-details-pane";
import { NewBroadcastForm } from "@/components/broadcasts/new-broadcast-form";
import type {
  BroadcastDetails,
  BroadcastItem,
  SendBroadcastInput,
} from "@/types/broadcast";
import type { Member } from "@/types/member";

function formatListTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const datePart = dt.toLocaleDateString("en-US", {
    month: "short",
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

export default function BroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  const [selectedBroadcastId, setSelectedBroadcastId] = useState<string | null>(
    null,
  );
  const [selectedDetails, setSelectedDetails] =
    useState<BroadcastDetails | null>(null);
  const [previewDetailsMap, setPreviewDetailsMap] = useState<
    Record<string, BroadcastDetails>
  >({});

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [sending, setSending] = useState(false);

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
      const token = window.localStorage.getItem("token");
      if (!token) {
        const preview = buildPreviewBroadcastsData();
        setBroadcasts(preview.list);
        setPreviewDetailsMap(preview.detailsMap);
        setMembers(PREVIEW_MEMBERS);
        setIsPreviewMode(true);
        return;
      }

      const [bList, mList] = await Promise.all([
        fetchBroadcasts(),
        fetchMembers(),
      ]);
      setBroadcasts(bList);
      setMembers(mList);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load broadcasts";
      setErrorMessage(msg);
      const preview = buildPreviewBroadcastsData();
      setBroadcasts(preview.list);
      setPreviewDetailsMap(preview.detailsMap);
      setMembers(PREVIEW_MEMBERS);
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
      await loadAll();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const handleSelectBroadcast = async (broadcast: BroadcastItem) => {
    setSelectedBroadcastId(broadcast.id);
    setIsCreatingNew(false);

    if (isPreviewMode) {
      setSelectedDetails(
        previewDetailsMap[broadcast.id] ?? {
          broadcast,
          receipts: [],
        },
      );
      return;
    }

    setLoadingDetails(true);
    try {
      const details = await fetchBroadcastDetails(broadcast.id);
      setSelectedDetails(details);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load broadcast details";
      showToast(msg, "error");
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSendBroadcast = async (input: SendBroadcastInput) => {
    setSending(true);
    try {
      if (isPreviewMode) {
        const id = `bc-${Date.now()}`;
        const created: BroadcastItem = {
          id,
          subject: input.subject,
          message: input.message,
          createdAt: new Date().toISOString(),
        };

        const targetMembers = input.memberIds?.length
          ? members.filter((m) => input.memberIds!.includes(m.id))
          : members.filter((m) => m.status === "Active");

        const details: BroadcastDetails = {
          broadcast: created,
          receipts: targetMembers.map((m) => ({
            member: { id: m.id, name: m.name, imageUrl: m.imageUrl },
            isRead: false,
            readAt: null,
          })),
        };

        setBroadcasts((prev) => [created, ...prev]);
        setPreviewDetailsMap((prev) => ({ ...prev, [id]: details }));
        setSelectedBroadcastId(id);
        setSelectedDetails(details);
        setIsCreatingNew(false);
        showToast("Broadcast sent successfully.", "success");
        return;
      }

      const created = await sendBroadcastApi(input);
      const refreshed = await fetchBroadcasts();
      setBroadcasts(refreshed);
      setIsCreatingNew(false);
      if (created.id) {
        const details = await fetchBroadcastDetails(created.id);
        setSelectedBroadcastId(created.id);
        setSelectedDetails(details);
      }
      showToast("Broadcast sent successfully.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send broadcast";
      showToast(msg, "error");
      throw err;
    } finally {
      setSending(false);
    }
  };

  const handleBackToList = () => {
    setSelectedBroadcastId(null);
    setSelectedDetails(null);
    setIsCreatingNew(false);
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  const showRightOnMobile = isCreatingNew || selectedBroadcastId !== null;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {isPreviewMode && (
        <div className="mx-6 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to send and track live broadcasts."}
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

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Pane: Broadcast List (40% on desktop) */}
        <div
          className={`h-full min-h-0 flex-col border-[var(--border)] lg:flex lg:w-[40%] lg:shrink-0 lg:border-r ${
            showRightOnMobile ? "hidden" : "flex w-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] p-6">
            <h1 className="text-2xl font-bold text-[var(--foreground)]">
              Broadcasts
            </h1>

            <button
              type="button"
              onClick={() => {
                setIsCreatingNew(true);
                setSelectedBroadcastId(null);
                setSelectedDetails(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
            >
              <Plus className="h-[18px] w-[18px]" />
              <span>New</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex h-full min-h-[240px] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
              </div>
            ) : broadcasts.length === 0 ? (
              <div className="flex h-full min-h-[240px] items-center justify-center p-6 text-sm text-[var(--muted)]">
                No broadcasts sent yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {broadcasts.map((b) => {
                  const isSelected =
                    selectedBroadcastId === b.id && !isCreatingNew;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => void handleSelectBroadcast(b)}
                      className={`block w-full px-6 py-4 text-left transition-colors ${
                        isSelected
                          ? "bg-slate-800/10 dark:bg-[#CFFF50]/10"
                          : "hover:bg-[var(--foreground)]/[0.03]"
                      }`}
                    >
                      <p
                        className={`text-sm ${
                          isSelected
                            ? "font-bold text-[var(--foreground)]"
                            : "font-semibold text-[var(--foreground)]"
                        }`}
                      >
                        {b.subject}
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--muted)]">
                        {formatListTimestamp(b.createdAt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Composer / Details / Placeholder (60% on desktop) */}
        <div
          className={`min-w-0 flex-1 flex-col bg-[var(--surface)] ${
            showRightOnMobile ? "flex" : "hidden lg:flex"
          }`}
        >
          {isCreatingNew ? (
            <NewBroadcastForm
              members={members}
              sending={sending}
              onBack={handleBackToList}
              onSend={handleSendBroadcast}
            />
          ) : selectedBroadcastId ? (
            <BroadcastDetailsPane
              details={selectedDetails}
              loading={loadingDetails}
              onBack={handleBackToList}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <Radio className="h-16 w-16 text-[var(--muted)]" />
              <p className="mt-4 text-base text-[var(--muted)]">
                Select a broadcast to view details
              </p>
            </div>
          )}
        </div>
      </div>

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
