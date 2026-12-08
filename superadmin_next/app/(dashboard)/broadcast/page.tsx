"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { BarChart3, RefreshCw, Search, Send, Type } from "lucide-react";
import {
  fetchBroadcastGymOwners,
  fetchBroadcastHistory,
  fetchBroadcastStatus,
  sendSuperadminBroadcast,
} from "@/lib/api";
import {
  PREVIEW_BROADCAST_HISTORY,
  PREVIEW_BROADCAST_OWNERS,
} from "@/lib/preview-data";
import { BroadcastStatusModal } from "@/components/broadcast/broadcast-status-modal";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type {
  BroadcastGymOwner,
  BroadcastHistoryItem,
  BroadcastStatusItem,
} from "@/types/superadmin";

type BroadcastTab = "compose" | "history";
type StatusFilter = "All" | "Active" | "Inactive";

function formatSentAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildPreviewBroadcast(
  subject: string,
  message: string,
  recipients: string[],
): BroadcastHistoryItem {
  const now = new Date();
  return {
    id: `bc-${now.getTime()}`,
    subject,
    message,
    sentAt: now.toISOString(),
    recipients,
  };
}

function buildPreviewStatusList(
  item: BroadcastHistoryItem,
  owners: BroadcastGymOwner[],
): BroadcastStatusItem[] {
  const now = new Date().toISOString();
  return item.recipients.map((id, idx) => {
    const owner = owners.find((o) => o.id === id);
    const isRead = idx % 2 === 0;
    return {
      userId: id,
      ownerName: owner?.ownerName ?? `Owner ${idx + 1}`,
      gymName: owner?.gymName ?? "FitZone Partner",
      isRead,
      readAt: isRead ? now : null,
    };
  });
}

export default function BroadcastPage() {
  const [activeTab, setActiveTab] = useState<BroadcastTab>("compose");

  const [owners, setOwners] = useState<BroadcastGymOwner[]>([]);
  const [history, setHistory] = useState<BroadcastHistoryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(true);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [statusModalItem, setStatusModalItem] =
    useState<BroadcastHistoryItem | null>(null);
  const [statusItems, setStatusItems] = useState<BroadcastStatusItem[]>([]);
  const [statusLoading, setStatusLoading] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadBroadcastData = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setOwners(PREVIEW_BROADCAST_OWNERS);
        setSelectedIds(PREVIEW_BROADCAST_OWNERS.map((o) => o.id));
        setSelectAll(true);
        setHistory(PREVIEW_BROADCAST_HISTORY);
        setIsPreview(true);
        return;
      }

      const [ownersList, historyList] = await Promise.all([
        fetchBroadcastGymOwners(),
        fetchBroadcastHistory(),
      ]);
      setOwners(ownersList);
      setSelectedIds(ownersList.map((o) => o.id));
      setSelectAll(ownersList.length > 0);
      setHistory(historyList);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load broadcast data",
      );
      setOwners(PREVIEW_BROADCAST_OWNERS);
      setSelectedIds(PREVIEW_BROADCAST_OWNERS.map((o) => o.id));
      setSelectAll(true);
      setHistory(PREVIEW_BROADCAST_HISTORY);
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
        await loadBroadcastData();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadBroadcastData]);

  const filteredOwners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return owners.filter((g) => {
      if (!g.gymName || g.gymName === "No Gym") return false;
      if (statusFilter === "Active" && g.status !== "active") return false;
      if (
        statusFilter === "Inactive" &&
        g.status !== "suspended" &&
        g.status !== "inactive"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        g.ownerName.toLowerCase().includes(q) ||
        g.gymName.toLowerCase().includes(q)
      );
    });
  }, [owners, searchQuery, statusFilter]);

  const handleToggleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedIds(filteredOwners.map((o) => o.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleStatusFilterChange = (next: StatusFilter) => {
    setStatusFilter(next);
    setSelectAll(false);
    setSelectedIds([]);
  };

  const handleToggleOwner = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      setSelectAll(
        filteredOwners.length > 0 &&
          filteredOwners.every((o) => next.includes(o.id)),
      );
      return next;
    });
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (!cleanSubject || !cleanMessage) {
      showToast("Please enter a subject and message");
      return;
    }
    if (selectedIds.length === 0) {
      showToast("Please select at least one recipient");
      return;
    }

    setSending(true);
    try {
      const sentItem = isPreview
        ? buildPreviewBroadcast(cleanSubject, cleanMessage, selectedIds)
        : await sendSuperadminBroadcast({
            subject: cleanSubject,
            message: cleanMessage,
            recipientIds: selectedIds,
          });

      setHistory((prev) => [sentItem, ...prev]);
      showToast(
        `Broadcast sent to ${selectedIds.length} recipients successfully!`,
      );
      setSubject("");
      setMessage("");
      setSelectAll(true);
      setSelectedIds(owners.map((o) => o.id));
      setActiveTab("history");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to send broadcast",
      );
    } finally {
      setSending(false);
    }
  };

  const handleOpenStatus = async (item: BroadcastHistoryItem) => {
    setStatusModalItem(item);
    setStatusLoading(true);
    try {
      if (isPreview) {
        setStatusItems(buildPreviewStatusList(item, owners));
      } else {
        const list = await fetchBroadcastStatus(item.id);
        setStatusItems(list);
      }
    } catch {
      setStatusItems([]);
    } finally {
      setStatusLoading(false);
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
    <StickyScrollPage className="shrink-0 space-y-5 pb-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to send live broadcasts."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadBroadcastData();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Sticky-on-scroll-up Header + Tabs */}
      <StickyHeaderBar className="pb-0">
        <div className="border-b border-[var(--border)]">
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            Broadcast Messages
          </h2>
          <div className="mt-4 flex gap-6">
            {(["compose", "history"] as const).map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`border-b-2 pb-3 text-sm font-bold capitalize transition-colors ${
                    selected
                      ? "border-[#161616] text-[var(--foreground)] dark:border-[#F59E0B]"
                      : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      </StickyHeaderBar>

      {/* Compose Tab */}
      {activeTab === "compose" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Compose Message Form */}
          <form
            onSubmit={handleSend}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.03)] lg:col-span-3"
          >
            <h3 className="text-lg font-bold text-[var(--foreground)]">
              Compose Message
            </h3>

            <div className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                  Subject
                </label>
                <div className="relative">
                  <Type className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. New Feature Update: Advanced Analytics"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] py-3 pr-4 pl-10 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                  Message Body
                </label>
                <textarea
                  rows={11}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your broadcast message here..."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#161616] px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#F59E0B] dark:text-black"
                >
                  <Send className="h-4 w-4" />
                  <span>{sending ? "Sending..." : "Send Broadcast"}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Recipients Selector */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.03)] lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[var(--foreground)]">
                Recipients
              </h3>
              <span className="rounded-xl bg-[var(--foreground)]/10 px-3 py-1 text-xs font-bold text-[var(--foreground)]">
                {selectedIds.length} Selected
              </span>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-3 border-b border-[var(--border)] pb-3">
              <input
                type="checkbox"
                checked={selectAll}
                onChange={(e) => handleToggleSelectAll(e.target.checked)}
                className="h-4 w-4 accent-[#161616] dark:accent-[#F59E0B]"
              />
              <span className="text-sm font-bold text-[var(--foreground)]">
                Select All Gym Owners
              </span>
            </label>

            {/* Status Filter */}
            <div className="mt-4 grid grid-cols-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-1">
              {(["All", "Active", "Inactive"] as const).map((status) => {
                const selected = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleStatusFilterChange(status)}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[var(--foreground)]/15 text-[var(--foreground)]"
                        : "text-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gym owners..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] py-2.5 pr-3 pl-9 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              />
            </div>

            {/* Scrollable List */}
            <div className="mt-4 h-[380px] space-y-1 overflow-y-auto pr-1">
              {filteredOwners.length === 0 ? (
                <p className="py-12 text-center text-sm text-[var(--muted)]">
                  No gym owners match filter.
                </p>
              ) : (
                filteredOwners.map((owner) => {
                  const isChecked = selectedIds.includes(owner.id);
                  const isActive = owner.status === "active";
                  return (
                    <label
                      key={owner.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleOwner(owner.id)}
                        className="h-4 w-4 shrink-0 accent-[#161616] dark:accent-[#F59E0B]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-[var(--foreground)]">
                            {owner.ownerName}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              isActive
                                ? "bg-emerald-500/10 text-emerald-500"
                                : "bg-orange-500/10 text-orange-500"
                            }`}
                          >
                            {owner.status}
                          </span>
                        </div>
                        <p className="truncate text-xs text-[var(--muted)]">
                          {owner.gymName}
                        </p>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        /* History Tab */
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void loadBroadcastData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--muted)]">
              No broadcast messages sent yet.
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-bold text-[var(--foreground)]">
                      {item.subject}
                    </h4>
                    <p className="mt-2 line-clamp-2 text-sm text-[var(--foreground)]/80">
                      {item.message}
                    </p>
                    <div className="mt-2 space-y-0.5 text-xs text-[var(--muted)]">
                      <p>Sent on: {formatSentAt(item.sentAt)}</p>
                      <p>Recipients: {item.recipients.length}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleOpenStatus(item)}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-[var(--foreground)]/10 px-4 py-2.5 text-xs font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/15 sm:self-center"
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span>View Status</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {statusModalItem && (
        <BroadcastStatusModal
          subject={statusModalItem.subject}
          loading={statusLoading}
          items={statusItems}
          onClose={() => setStatusModalItem(null)}
        />
      )}

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}
