"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LayoutGrid, List, Plus, RefreshCw, Search } from "lucide-react";
import {
  createStaff,
  deleteMemberFile,
  deleteStaffApi,
  fetchStaff,
  updateStaffApi,
} from "@/lib/api";
import { PREVIEW_STAFF_LIST } from "@/lib/preview-staff";
import { StaffFormModal } from "@/components/staff/staff-form-modal";
import {
  FullStaffImageModal,
  StaffDetailsModal,
  StaffIdProofModal,
} from "@/components/staff/staff-details-modal";
import { StaffCardGrid, StaffListTable } from "@/components/staff/staff-views";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type { Staff } from "@/types/staff";

export default function StaffPage() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isListView, setIsListView] = useState(true);

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    staff?: Staff | null;
  }>({ open: false, staff: null });
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [fullImageStaff, setFullImageStaff] = useState<Staff | null>(null);
  const [idProofPreviewUrl, setIdProofPreviewUrl] = useState<string | null>(null);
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
      const list = await fetchStaff();
      setStaffList(list);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load staff";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setStaffList(PREVIEW_STAFF_LIST);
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
      const savedView = window.localStorage.getItem("isStaffListView");
      if (savedView === "false") {
        setIsListView(false);
      }
      await fetchAll();
    };
    init();
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handleToggleView = (listMode: boolean) => {
    setIsListView(listMode);
    window.localStorage.setItem("isStaffListView", String(listMode));
  };

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (s) => s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q),
    );
  }, [staffList, searchQuery]);

  const handleSaveStaff = async (
    payload: Omit<Staff, "id">,
    existingId?: string,
  ) => {
    if (isPreviewMode) {
      if (existingId) {
        setStaffList((prev) =>
          prev.map((s) => (s.id === existingId ? { ...payload, id: existingId } : s)),
        );
      } else {
        setStaffList((prev) => [{ ...payload, id: `s-${Date.now()}` }, ...prev]);
      }
      return;
    }

    if (existingId) {
      await updateStaffApi({ ...payload, id: existingId });
    } else {
      await createStaff(payload);
    }
    const updated = await fetchStaff();
    setStaffList(updated);
  };

  const handleDeleteStaff = async (id: string) => {
    if (isPreviewMode) {
      setStaffList((prev) => prev.filter((s) => s.id !== id));
      showToast("Staff member removed", "success");
      return;
    }
    try {
      await deleteStaffApi(id);
      const updated = await fetchStaff();
      setStaffList(updated);
      showToast("Staff member removed", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete staff";
      showToast(msg, "error");
    }
  };

  const handleRemoveIdProof = async (staff: Staff) => {
    if (!isPreviewMode && staff.idProofUrl?.startsWith("http")) {
      try {
        await deleteMemberFile(staff.idProofUrl);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete failed";
        showToast(`Warning: Failed to delete file from cloud: ${msg}`, "warning");
      }
    }

    const updatedStaff: Staff = { ...staff, idProofUrl: "" };
    if (isPreviewMode) {
      setStaffList((prev) =>
        prev.map((s) => (s.id === staff.id ? updatedStaff : s)),
      );
    } else {
      await updateStaffApi(updatedStaff);
      const updated = await fetchStaff();
      setStaffList(updated);
    }
    setSelectedStaff(null);
    showToast("ID Proof removed.", "success");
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
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live staff."}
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
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">Staff</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your gym staff and receptionists
          </p>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-4">
        <div className="flex h-12 flex-1 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 lg:w-[300px] lg:flex-none">
          <Search className="mr-2.5 h-[18px] w-[18px] text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name or role..."
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <div className="hidden lg:flex lg:flex-1" />

        <div className="hidden h-12 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:flex">
          <button
            type="button"
            aria-label="List view"
            onClick={() => handleToggleView(true)}
            className={`flex h-12 w-12 items-center justify-center transition-colors ${
              isListView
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
            className={`flex h-12 w-12 items-center justify-center border-l border-[var(--border)] transition-colors ${
              !isListView
                ? "bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                : "text-[var(--muted)]"
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFormModalState({ open: true, staff: null })}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-slate-800 px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Staff</span>
        </button>
        </div>
      </StickyHeaderBar>

      {/* Content */}
      <div className="mt-3">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-[var(--muted)]">
            No staff found
          </div>
        ) : (
          <>
            <div className="lg:hidden">
              <StaffCardGrid
                staffList={filteredStaff}
                onSelectStaff={setSelectedStaff}
                onViewImage={setFullImageStaff}
                onViewIdProof={setIdProofPreviewUrl}
                onEditStaff={(s) => setFormModalState({ open: true, staff: s })}
                onDeleteStaff={handleDeleteStaff}
              />
            </div>

            <div className="hidden lg:block">
              {isListView ? (
                <StaffListTable
                  staffList={filteredStaff}
                  onSelectStaff={setSelectedStaff}
                  onViewImage={setFullImageStaff}
                  onViewIdProof={setIdProofPreviewUrl}
                  onEditStaff={(s) => setFormModalState({ open: true, staff: s })}
                  onDeleteStaff={handleDeleteStaff}
                />
              ) : (
                <StaffCardGrid
                  staffList={filteredStaff}
                  onSelectStaff={setSelectedStaff}
                  onViewImage={setFullImageStaff}
                  onViewIdProof={setIdProofPreviewUrl}
                  onEditStaff={(s) => setFormModalState({ open: true, staff: s })}
                  onDeleteStaff={handleDeleteStaff}
                />
              )}
            </div>
          </>
        )}
      </div>

      {formModalState.open && (
        <StaffFormModal
          staffToEdit={formModalState.staff}
          isPreviewMode={isPreviewMode}
          onClose={() => setFormModalState({ open: false, staff: null })}
          onSave={handleSaveStaff}
          onNotify={showToast}
        />
      )}

      {selectedStaff && (
        <StaffDetailsModal
          staff={selectedStaff}
          onClose={() => setSelectedStaff(null)}
          onEdit={() => {
            const target = selectedStaff;
            setSelectedStaff(null);
            setFormModalState({ open: true, staff: target });
          }}
          onRemoveIdProof={handleRemoveIdProof}
        />
      )}

      {fullImageStaff && (
        <FullStaffImageModal
          staff={fullImageStaff}
          onClose={() => setFullImageStaff(null)}
        />
      )}

      {idProofPreviewUrl && (
        <StaffIdProofModal
          url={idProofPreviewUrl}
          onClose={() => setIdProofPreviewUrl(null)}
        />
      )}

      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-[70] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.tone === "success"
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
