"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  createMember,
  deleteMemberApi,
  fetchMembers,
  fetchPlansOptions,
  fetchTrainersOptions,
  reactivateMemberApi,
  suspendMemberApi,
  updateMemberApi,
} from "@/lib/api";
import {
  PREVIEW_MEMBERS,
  PREVIEW_PLANS,
  PREVIEW_TRAINERS,
} from "@/lib/preview-members";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import { MemberFormModal } from "@/components/members/member-form-modal";
import {
  FullMemberImageModal,
  MemberDetailsModal,
} from "@/components/members/member-details-modal";
import {
  MemberCardGrid,
  MemberListTable,
} from "@/components/members/member-views";
import { subscribeGymSocketEvent } from "@/lib/socket";
import type { Member, PlanOption, TrainerOption } from "@/types/member";

const STATUS_FILTERS = ["All", "Active", "Expiring Soon", "Expired", "Suspended"] as const;

interface MembersClientProps {
  initialMode: "live" | "unauthenticated" | "error";
  initialMembers: Member[];
  initialPlans: PlanOption[];
  initialTrainers: TrainerOption[];
  initialError?: string;
}

export function MembersClient({
  initialMode,
  initialMembers,
  initialPlans,
  initialTrainers,
  initialError,
}: MembersClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlightId");
  const actionParam = searchParams.get("action");

  const [members, setMembers] = useState<Member[]>(
    initialMode === "live" ? initialMembers : PREVIEW_MEMBERS,
  );
  const [plans, setPlans] = useState<PlanOption[]>(
    initialMode === "live" ? initialPlans : PREVIEW_PLANS,
  );
  const [trainers, setTrainers] = useState<TrainerOption[]>(
    initialMode === "live" ? initialTrainers : PREVIEW_TRAINERS,
  );
  const [loading, setLoading] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(initialMode !== "live");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError ?? null,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [isListView, setIsListView] = useState(true);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    member?: Member | null;
  }>({ open: false, member: null });
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [fullImageMember, setFullImageMember] = useState<Member | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error" | "warning";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "warning") => {
      setToast({ message, tone });
      setTimeout(() => setToast(null), 3500);
    },
    [],
  );

  const fetchAll = useCallback(async () => {
    try {
      const [mList, pList, tList] = await Promise.all([
        fetchMembers(),
        fetchPlansOptions(),
        fetchTrainersOptions(),
      ]);
      setMembers(mList);
      setPlans(pList);
      setTrainers(tList);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load members";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setMembers(PREVIEW_MEMBERS);
      setPlans(PREVIEW_PLANS);
      setTrainers(PREVIEW_TRAINERS);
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
      const savedView = window.localStorage.getItem("isMemberListView");
      if (savedView === "false") {
        setIsListView(false);
      }
      if (
        initialMode !== "live" &&
        window.localStorage.getItem("token")
      ) {
        await fetchAll();
      }
    };
    void init();

    const unsubscribe = subscribeGymSocketEvent((name) => {
      if (!active) return;
      if (name === "member_updated") {
        void fetchAll();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [fetchAll, initialMode]);

  useEffect(() => {
    if (actionParam !== "add") return;
    let active = true;
    const openFromQuery = async () => {
      await Promise.resolve();
      if (!active) return;
      setFormModalState({ open: true, member: null });
      router.replace("/members");
    };
    void openFromQuery();
    return () => {
      active = false;
    };
  }, [actionParam, router]);

  const handleToggleView = (listMode: boolean) => {
    setIsListView(listMode);
    window.localStorage.setItem("isMemberListView", String(listMode));
  };

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [members, searchQuery, statusFilter]);

  const handleSaveMember = async (
    payload: Omit<Member, "id">,
    existingId?: string,
  ) => {
    if (isPreviewMode) {
      if (existingId) {
        setMembers((prev) =>
          prev.map((m) => (m.id === existingId ? { ...payload, id: existingId } : m)),
        );
      } else {
        setMembers((prev) => [
          { ...payload, id: `m-${Date.now()}` },
          ...prev,
        ]);
      }
      return;
    }

    if (existingId) {
      await updateMemberApi({ ...payload, id: existingId });
    } else {
      await createMember(payload);
    }
    const updated = await fetchMembers();
    setMembers(updated);
  };

  const handleDeleteMember = async (id: string) => {
    if (isPreviewMode) {
      setMembers((prev) => prev.filter((m) => m.id !== id));
      showToast("Member removed", "success");
      return;
    }
    try {
      await deleteMemberApi(id);
      const updated = await fetchMembers();
      setMembers(updated);
      showToast("Member removed", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete member";
      showToast(msg, "error");
    }
  };

  const handleToggleMemberSuspension = async (member: Member) => {
    const isCurrentlySuspended = member.status === "Suspended";
    if (isPreviewMode) {
      const nextStatus = isCurrentlySuspended ? "Active" : "Suspended";
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m)),
      );
      setSelectedMember((prev) =>
        prev && prev.id === member.id ? { ...prev, status: nextStatus } : prev,
      );
      showToast(
        isCurrentlySuspended
          ? "Member suspension revoked (Preview Mode)"
          : "Member suspended (Preview Mode)",
        "success",
      );
      return;
    }

    try {
      const result = isCurrentlySuspended
        ? await reactivateMemberApi(member.id)
        : await suspendMemberApi(member.id);
      const updated = await fetchMembers();
      setMembers(updated);
      setSelectedMember((prev) =>
        prev && prev.id === member.id ? result.member : prev,
      );
      showToast(result.message, "success");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isCurrentlySuspended
            ? "Failed to revoke member suspension"
            : "Failed to suspend member";
      showToast(msg, "error");
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await fetchAll();
  };

  return (
    <StickyScrollPage className="shrink-0 p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in via /login to manage live members."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-2.5 py-1 font-semibold hover:bg-amber-500/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Live API</span>
          </button>
        </div>
      )}

      <StickyHeaderBar className="space-y-5">
        {/* Title */}
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">
            Members
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your gym members
          </p>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Mobile Search Button */}
            <button
              type="button"
              aria-label="Search members"
              onClick={() => setMobileSearchOpen(true)}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] lg:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Desktop Search Input */}
            <div className="hidden h-12 w-[300px] items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 lg:flex">
              <Search className="mr-2.5 h-5 w-5 text-[var(--muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search members..."
                className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              />
            </div>

            {/* Status Filter Dropdown */}
            <div className="relative flex h-12 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none bg-[var(--surface)] pr-6 text-sm text-[var(--foreground)] focus:outline-none"
              >
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[var(--muted)]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* List / Grid Toggle */}
            <div className="hidden h-12 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:flex">
              <button
                type="button"
                aria-label="List view"
                onClick={() => handleToggleView(true)}
                className={`flex h-12 w-12 items-center justify-center transition-colors ${isListView
                  ? "bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                  : "text-[var(--muted)]"
                  }`}
              >
                <List className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => handleToggleView(false)}
                className={`flex h-12 w-12 items-center justify-center border-l border-[var(--border)] transition-colors ${!isListView
                  ? "bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                  : "text-[var(--muted)]"
                  }`}
              >
                <LayoutGrid className="h-5 w-5" />
              </button>
            </div>

            {/* Add Member Button */}
            <button
              type="button"
              onClick={() => setFormModalState({ open: true, member: null })}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-slate-800 px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
            >
              <Plus className="h-[18px] w-[18px]" />
              <span>Add Member</span>
            </button>
          </div>
        </div>
      </StickyHeaderBar>

      {/* Content */}
      <div className="mt-3">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-[var(--muted)]">
            No members found
          </div>
        ) : (
          <>
            <div className="lg:hidden">
              <MemberCardGrid
                members={filteredMembers}
                highlightId={highlightId}
                onSelectMember={setSelectedMember}
                onViewImage={setFullImageMember}
                onEditMember={(m) => setFormModalState({ open: true, member: m })}
                onToggleSuspension={handleToggleMemberSuspension}
                onDeleteMember={handleDeleteMember}
              />
            </div>

            <div className="hidden lg:block">
              {isListView ? (
                <MemberListTable
                  members={filteredMembers}
                  highlightId={highlightId}
                  onSelectMember={setSelectedMember}
                  onViewImage={setFullImageMember}
                  onEditMember={(m) => setFormModalState({ open: true, member: m })}
                  onToggleSuspension={handleToggleMemberSuspension}
                  onDeleteMember={handleDeleteMember}
                />
              ) : (
                <MemberCardGrid
                  members={filteredMembers}
                  highlightId={highlightId}
                  onSelectMember={setSelectedMember}
                  onViewImage={setFullImageMember}
                  onEditMember={(m) => setFormModalState({ open: true, member: m })}
                  onToggleSuspension={handleToggleMemberSuspension}
                  onDeleteMember={handleDeleteMember}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Mobile Search Dialog */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 lg:hidden">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[var(--foreground)]">Search Members</h2>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="rounded-lg p-1 text-[var(--muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex h-12 items-center rounded-xl border border-[var(--border)] px-3">
              <Search className="mr-2 h-5 w-5 text-[var(--muted)]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search members..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-800 dark:text-[#CFFF50]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {formModalState.open && (
        <MemberFormModal
          memberToEdit={formModalState.member}
          plans={plans}
          trainers={trainers}
          isPreviewMode={isPreviewMode}
          onClose={() => setFormModalState({ open: false, member: null })}
          onSave={handleSaveMember}
          onNotify={showToast}
        />
      )}

      {/* Member Details Modal */}
      {selectedMember && (
        <MemberDetailsModal
          member={selectedMember}
          trainers={trainers}
          onClose={() => setSelectedMember(null)}
          onEdit={() => {
            const target = selectedMember;
            setSelectedMember(null);
            setFormModalState({ open: true, member: target });
          }}
          onToggleSuspension={handleToggleMemberSuspension}
          onViewImage={setFullImageMember}
        />
      )}

      {/* Full Image Lightbox */}
      {fullImageMember && (
        <FullMemberImageModal
          member={fullImageMember}
          onClose={() => setFullImageMember(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-[70] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.tone === "success"
            ? "bg-green-600"
            : toast.tone === "warning"
              ? "bg-orange-500"
              : "bg-red-600"
            }`}
        >
          {toast.message}
        </div>
      )}
    </StickyScrollPage>
  );
}
