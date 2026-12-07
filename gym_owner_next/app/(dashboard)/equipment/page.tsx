"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Plus, RefreshCw, Search } from "lucide-react";
import {
  createEquipmentApi,
  deleteEquipmentApi,
  fetchEquipment,
  updateEquipmentApi,
} from "@/lib/api";
import { buildPreviewEquipment } from "@/lib/preview-equipment";
import { EquipmentFormModal } from "@/components/equipment/equipment-form-modal";
import {
  EquipmentList,
  EquipmentStatCards,
} from "@/components/equipment/equipment-views";
import type {
  Equipment,
  EquipmentFormInput,
  EquipmentStatusFilter,
} from "@/types/equipment";

const TYPE_FILTERS = [
  "All",
  "Cardio",
  "Strength",
  "Free Weights",
  "Functional Training",
  "Accessories",
  "Recovery Equipment",
  "Custom",
];

function EquipmentPageContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlightId");

  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<EquipmentStatusFilter>("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    item?: Equipment | null;
  }>({ open: false, item: null });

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
        setEquipmentList(buildPreviewEquipment());
        setIsPreviewMode(true);
        return;
      }

      const list = await fetchEquipment();
      setEquipmentList(list);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load equipment";
      setErrorMessage(msg);
      setEquipmentList(buildPreviewEquipment());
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

  const metrics = useMemo(() => {
    let activeCount = 0;
    let maintenanceCount = 0;
    let repairCount = 0;

    for (const item of equipmentList) {
      if (item.status === "Active") activeCount += 1;
      else if (item.status === "Under Maintenance") maintenanceCount += 1;
      else if (item.status === "Under Repair") repairCount += 1;
    }

    return {
      totalMachines: equipmentList.length,
      activeCount,
      maintenanceCount,
      repairCount,
    };
  }, [equipmentList]);

  const filteredEquipment = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return equipmentList.filter((e) => {
      if (statusFilter !== "All" && e.status !== statusFilter) return false;
      if (typeFilter !== "All") {
        if (typeFilter === "Custom") {
          const standard = TYPE_FILTERS.slice(1, -1);
          if (standard.includes(e.equipmentType)) return false;
        } else if (e.equipmentType !== typeFilter) {
          return false;
        }
      }

      if (q) {
        const matches =
          e.machineName.toLowerCase().includes(q) ||
          e.brand.toLowerCase().includes(q) ||
          e.equipmentType.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          e.status.toLowerCase().includes(q) ||
          (e.supplier?.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }

      return true;
    });
  }, [equipmentList, searchQuery, statusFilter, typeFilter]);

  const handleSaveEquipment = async (
    input: EquipmentFormInput,
    existing?: Equipment | null,
  ) => {
    try {
      if (isPreviewMode) {
        if (existing) {
          const updated: Equipment = { ...input, id: existing.id };
          setEquipmentList((prev) =>
            prev.map((item) => (item.id === existing.id ? updated : item)),
          );
          showToast("Equipment updated!", "success");
        } else {
          const created: Equipment = { ...input, id: `eq-${Date.now()}` };
          setEquipmentList((prev) => [created, ...prev]);
          showToast("Equipment added!", "success");
        }
        return;
      }

      if (existing) {
        await updateEquipmentApi({ ...input, id: existing.id });
        showToast("Equipment updated!", "success");
      } else {
        await createEquipmentApi(input);
        showToast("Equipment added!", "success");
      }

      const refreshed = await fetchEquipment();
      setEquipmentList(refreshed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save equipment";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleDeleteEquipment = async (item: Equipment) => {
    try {
      if (isPreviewMode) {
        setEquipmentList((prev) => prev.filter((e) => e.id !== item.id));
        showToast("Equipment removed.", "success");
        return;
      }

      await deleteEquipmentApi(item.id);
      const refreshed = await fetchEquipment();
      setEquipmentList(refreshed);
      showToast("Equipment removed.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete equipment";
      showToast(msg, "error");
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadAll();
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live equipment."}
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

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">
            Equipment Management
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track machines, weights, and maintenance schedules
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, item: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Equipment</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="mt-8">
        <EquipmentStatCards
          totalMachines={metrics.totalMachines}
          activeCount={metrics.activeCount}
          maintenanceCount={metrics.maintenanceCount}
          repairCount={metrics.repairCount}
          selectedStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />
      </div>

      {/* Search & Type Filter */}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <div className="flex h-11 flex-1 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 lg:w-[300px] lg:flex-none">
          <Search className="mr-2.5 h-[18px] w-[18px] text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search equipment or zone..."
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <div className="relative flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5">
          <Filter className="mr-2 h-4 w-4 text-[var(--muted)]" />
          <select
            aria-label="Filter by equipment type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-transparent pr-2 text-sm text-[var(--foreground)] focus:outline-none"
          >
            {TYPE_FILTERS.map((type) => (
              <option key={type} value={type}>
                {type === "All" ? "All Types" : type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Equipment List */}
      <div className="mt-6 flex-1">
        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : (
          <EquipmentList
            items={filteredEquipment}
            highlightId={highlightId}
            onEdit={(item) => setModalState({ open: true, item })}
            onDelete={handleDeleteEquipment}
          />
        )}
      </div>

      {/* Add / Edit Equipment Modal */}
      {modalState.open && (
        <EquipmentFormModal
          itemToEdit={modalState.item}
          onClose={() => setModalState({ open: false, item: null })}
          onSave={handleSaveEquipment}
        />
      )}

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

export default function EquipmentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <EquipmentPageContent />
    </Suspense>
  );
}
