"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Plus, RefreshCw, Search } from "lucide-react";
import {
  createInventoryApi,
  deleteInventoryApi,
  fetchInventory,
  updateInventoryApi,
} from "@/lib/api";
import { buildPreviewInventory } from "@/lib/preview-inventory";
import { InventoryFormModal } from "@/components/inventory/inventory-form-modal";
import {
  InventoryDetailsModal,
  InventoryList,
  InventoryStatCards,
} from "@/components/inventory/inventory-views";
import {
  getInventoryStatus,
  type InventoryFormInput,
  type InventoryItem,
  type InventoryStatusFilter,
} from "@/types/inventory";

const CATEGORY_FILTERS = [
  "All",
  "Supplements",
  "Beverages",
  "Merchandise",
  "Cleaning Supplies",
  "Office Supplies",
  "Accessories",
  "Nutrition",
  "Snacks",
  "Miscellaneous",
];

function InventoryPageContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlightId");

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryStatusFilter>("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [referenceNowMs, setReferenceNowMs] = useState(0);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    item?: InventoryItem | null;
  }>({ open: false, item: null });
  const [detailsItem, setDetailsItem] = useState<InventoryItem | null>(null);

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
        setItems(buildPreviewInventory());
        setIsPreviewMode(true);
        return;
      }

      const list = await fetchInventory();
      setItems(list);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load inventory";
      setErrorMessage(msg);
      setItems(buildPreviewInventory());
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
      setReferenceNowMs(Date.now());
      await loadAll();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const metrics = useMemo(() => {
    let totalItems = 0;
    let totalValue = 0;
    let lowStockCount = 0;
    let expiredCount = 0;

    for (const item of items) {
      totalItems += item.quantity;
      totalValue += item.purchasePrice * item.quantity;
      const st = getInventoryStatus(item, referenceNowMs);
      if (st === "Low Stock" || st === "Out of Stock") lowStockCount += 1;
      if (st === "Expired") expiredCount += 1;
    }

    return { totalItems, totalValue, lowStockCount, expiredCount };
  }, [items, referenceNowMs]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const st = getInventoryStatus(item, referenceNowMs);

      if (statusFilter === "Low Stock") {
        if (st !== "Low Stock" && st !== "Out of Stock") return false;
      } else if (statusFilter === "Expired") {
        if (st !== "Expired") return false;
      }

      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }

      if (q) {
        const matches =
          item.itemName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          st.toLowerCase().includes(q) ||
          (item.supplier?.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }

      return true;
    });
  }, [items, searchQuery, statusFilter, categoryFilter, referenceNowMs]);

  const handleSaveItem = async (
    input: InventoryFormInput,
    existing?: InventoryItem | null,
  ) => {
    try {
      if (isPreviewMode) {
        if (existing) {
          const updated: InventoryItem = { ...input, id: existing.id };
          setItems((prev) =>
            prev.map((i) => (i.id === existing.id ? updated : i)),
          );
          showToast("Inventory item updated!", "success");
        } else {
          const created: InventoryItem = {
            ...input,
            id: `inv-${Date.now()}`,
          };
          setItems((prev) => [created, ...prev]);
          showToast("Inventory item added!", "success");
        }
        return;
      }

      if (existing) {
        await updateInventoryApi({ ...input, id: existing.id });
        showToast("Inventory item updated!", "success");
      } else {
        await createInventoryApi(input);
        showToast("Inventory item added!", "success");
      }

      const refreshed = await fetchInventory();
      setItems(refreshed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save inventory item";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleDeleteItem = async (item: InventoryItem) => {
    try {
      if (isPreviewMode) {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        showToast("Inventory item removed.", "success");
        return;
      }

      await deleteInventoryApi(item.id);
      const refreshed = await fetchInventory();
      setItems(refreshed);
      showToast("Inventory item removed.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete inventory item";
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
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live inventory."}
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
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track equipment, supplements, and merchandise
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModalState({ open: true, item: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Item</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="mt-8">
        <InventoryStatCards
          totalItems={metrics.totalItems}
          totalValue={metrics.totalValue}
          lowStockCount={metrics.lowStockCount}
          expiredCount={metrics.expiredCount}
          selectedStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />
      </div>

      {/* Search & Category Filter */}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <div className="flex h-11 flex-1 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 lg:w-[300px] lg:flex-none">
          <Search className="mr-2.5 h-[18px] w-[18px] text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items..."
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <div className="relative flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5">
          <Filter className="mr-2 h-4 w-4 text-[var(--muted)]" />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-transparent pr-2 text-sm text-[var(--foreground)] focus:outline-none"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inventory List */}
      <div className="mt-6 flex-1">
        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : (
          <InventoryList
            items={filteredItems}
            highlightId={highlightId}
            referenceNowMs={referenceNowMs}
            onViewDetails={(item) => setDetailsItem(item)}
            onEdit={(item) => setFormModalState({ open: true, item })}
            onDelete={handleDeleteItem}
          />
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {formModalState.open && (
        <InventoryFormModal
          itemToEdit={formModalState.item}
          onClose={() => setFormModalState({ open: false, item: null })}
          onSave={handleSaveItem}
        />
      )}

      {/* Item Details Modal */}
      {detailsItem && (
        <InventoryDetailsModal
          item={detailsItem}
          referenceNowMs={referenceNowMs}
          onClose={() => setDetailsItem(null)}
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

export default function InventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <InventoryPageContent />
    </Suspense>
  );
}
