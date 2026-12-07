"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Apple,
  Coffee,
  Dumbbell,
  FlaskConical,
  IndianRupee,
  MoreVertical,
  PackageOpen,
  Paperclip,
  Pencil,
  Shirt,
  SprayCan,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  getInventoryStatus,
  type InventoryItem,
  type InventoryStatus,
  type InventoryStatusFilter,
} from "@/types/inventory";

interface InventoryStatCardsProps {
  totalItems: number;
  totalValue: number;
  lowStockCount: number;
  expiredCount: number;
  selectedStatus: InventoryStatusFilter;
  onSelectStatus: (status: InventoryStatusFilter) => void;
}

function formatInr(amount: number): string {
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function InventoryStatCards({
  totalItems,
  totalValue,
  lowStockCount,
  expiredCount,
  selectedStatus,
  onSelectStatus,
}: InventoryStatCardsProps) {
  const cards = [
    {
      title: "Total Items",
      value: String(totalItems),
      Icon: PackageOpen,
      iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      activeRing:
        "bg-blue-500/10 border-2 border-blue-500/50",
      isSelected: selectedStatus === "All",
      onClick: () => onSelectStatus("All"),
    },
    {
      title: "Total Value",
      value: `₹${formatInr(totalValue)}`,
      Icon: IndianRupee,
      iconBg: "bg-green-500/10 text-green-600 dark:text-green-400",
      activeRing:
        "bg-green-500/10 border-2 border-green-500/50",
      isSelected: false,
      onClick: () => onSelectStatus("All"),
    },
    {
      title: "Low Stock",
      value: String(lowStockCount),
      Icon: AlertTriangle,
      iconBg: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      activeRing:
        "bg-orange-500/10 border-2 border-orange-500/50",
      isSelected: selectedStatus === "Low Stock",
      onClick: () => onSelectStatus("Low Stock"),
    },
    {
      title: "Expired",
      value: String(expiredCount),
      Icon: AlertOctagon,
      iconBg: "bg-red-500/10 text-red-600 dark:text-red-400",
      activeRing:
        "bg-red-500/10 border-2 border-red-500/50",
      isSelected: selectedStatus === "Expired",
      onClick: () => onSelectStatus("Expired"),
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            className={`flex flex-col items-start gap-3 rounded-2xl p-5 text-left transition-all sm:flex-row sm:items-center sm:gap-4 sm:p-6 ${
              card.isSelected
                ? card.activeRing
                : "border border-[var(--border)] bg-[var(--surface)] shadow-sm hover:border-[var(--foreground)]/20"
            }`}
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconBg}`}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--muted)]">
                {card.title}
              </p>
              <p className="mt-1 truncate text-xl font-bold text-[var(--foreground)] sm:text-2xl">
                {card.value}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function getCategoryIcon(category: string): LucideIcon {
  switch (category) {
    case "Supplements":
    case "Nutrition":
      return FlaskConical;
    case "Beverages":
      return Coffee;
    case "Merchandise":
      return Shirt;
    case "Cleaning Supplies":
      return SprayCan;
    case "Office Supplies":
      return Paperclip;
    case "Accessories":
      return Dumbbell;
    case "Snacks":
      return Apple;
    default:
      return PackageOpen;
  }
}

function StatusBadge({ status }: { status: InventoryStatus }) {
  const colorClass =
    status === "In Stock"
      ? "bg-green-500/10 text-green-700 dark:bg-green-500/20 dark:text-green-300 dark:border dark:border-green-500/40"
      : status === "Low Stock"
        ? "bg-orange-500/10 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 dark:border dark:border-orange-500/40"
        : status === "Expired"
          ? "bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-300 dark:border dark:border-red-500/40"
          : "bg-slate-500/10 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300 dark:border dark:border-slate-500/40";

  return (
    <span
      className={`inline-block rounded-full px-3 py-1.5 text-xs font-bold ${colorClass}`}
    >
      {status}
    </span>
  );
}

function formatDate(iso?: string | null): string {
  if (!iso) return "N/A";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "N/A";
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function ActionMenu({
  item,
  openId,
  setOpenId,
  onEdit,
  onDelete,
}: {
  item: InventoryItem;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}) {
  const isOpen = openId === item.id;
  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={`Actions for ${item.itemName}`}
        onClick={() => setOpenId(isOpen ? null : item.id)}
        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onEdit(item);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onDelete(item);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function InventoryList({
  items,
  highlightId,
  referenceNowMs,
  onViewDetails,
  onEdit,
  onDelete,
}: {
  items: InventoryItem[];
  highlightId: string | null;
  referenceNowMs: number;
  onViewDetails: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 text-sm text-[var(--muted)]">
        No inventory items found.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="min-w-[820px] divide-y divide-[var(--border)]/60">
          {items.map((item) => {
            const Icon = getCategoryIcon(item.category);
            const status = getInventoryStatus(item, referenceNowMs);
            const isHighlighted = highlightId === item.id;

            return (
              <div
                key={item.id}
                onClick={() => onViewDetails(item)}
                className={`grid cursor-pointer grid-cols-[56px_minmax(180px,2fr)_minmax(110px,1fr)_minmax(120px,1fr)_minmax(110px,1fr)_minmax(125px,1fr)_40px] items-center gap-4 p-4 transition-colors hover:bg-[var(--foreground)]/[0.02] ${
                  isHighlighted
                    ? "bg-slate-800/10 dark:bg-[#CFFF50]/10"
                    : ""
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {item.itemName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {item.category}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted)]">Quantity</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--foreground)]">
                    {item.quantity} {item.unit}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted)]">Purchase Price</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--foreground)]">
                    ₹{item.purchasePrice.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted)]">Expiry Date</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--foreground)]">
                    {formatDate(item.expiryDate)}
                  </p>
                </div>

                <div>
                  <StatusBadge status={status} />
                </div>

                <ActionMenu
                  item={item}
                  openId={openMenuId}
                  setOpenId={setOpenMenuId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-4 lg:hidden">
        {items.map((item) => {
          const Icon = getCategoryIcon(item.category);
          const status = getInventoryStatus(item, referenceNowMs);

          return (
            <div
              key={item.id}
              onClick={() => onViewDetails(item)}
              className="cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {item.itemName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {item.category}
                  </p>
                </div>
                <ActionMenu
                  item={item}
                  openId={openMenuId}
                  setOpenId={setOpenMenuId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--muted)]">Qty</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                    {item.quantity} {item.unit}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--muted)]">Price</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                    ₹{item.purchasePrice.toFixed(2)}
                  </p>
                </div>
                <StatusBadge status={status} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function InventoryDetailsModal({
  item,
  referenceNowMs,
  onClose,
}: {
  item: InventoryItem;
  referenceNowMs: number;
  onClose: () => void;
}) {
  const status = getInventoryStatus(item, referenceNowMs);
  const rows: Array<{ label: string; value: string }> = [
    { label: "Item Name", value: item.itemName },
    { label: "Category", value: item.category },
    { label: "Quantity", value: `${item.quantity} ${item.unit}` },
    { label: "Status", value: status },
    { label: "Purchase Price", value: `₹${item.purchasePrice.toFixed(2)}` },
  ];

  if (item.sellingPrice !== undefined && item.sellingPrice !== null) {
    rows.push({
      label: "Selling Price",
      value: `₹${item.sellingPrice.toFixed(2)}`,
    });
  }
  if (item.supplier) {
    rows.push({ label: "Supplier", value: item.supplier });
  }
  if (item.purchaseDate) {
    rows.push({ label: "Purchase Date", value: formatDate(item.purchaseDate) });
  }
  if (item.expiryDate) {
    rows.push({ label: "Expiry Date", value: formatDate(item.expiryDate) });
  }
  if (item.minimumStock !== undefined && item.minimumStock !== null) {
    rows.push({ label: "Minimum Stock", value: String(item.minimumStock) });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-details-title"
    >
      <div className="w-full max-w-[500px] rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xl">
        <div className="flex items-center justify-between">
          <h2
            id="inventory-details-title"
            className="text-2xl font-bold text-[var(--foreground)]"
          >
            Item Details
          </h2>
          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start gap-4 text-sm">
              <span className="w-36 shrink-0 font-medium text-[var(--muted)]">
                {row.label}
              </span>
              <span className="font-bold text-[var(--foreground)]">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
