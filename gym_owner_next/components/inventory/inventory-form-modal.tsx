"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type {
  InventoryCategory,
  InventoryFormInput,
  InventoryItem,
  InventoryUnit,
} from "@/types/inventory";

interface InventoryFormModalProps {
  itemToEdit?: InventoryItem | null;
  onClose: () => void;
  onSave: (
    input: InventoryFormInput,
    existing?: InventoryItem | null,
  ) => Promise<void>;
}

const CATEGORIES: InventoryCategory[] = [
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

const UNITS: InventoryUnit[] = ["Box", "Bottle", "Piece"];

function isoToDateInput(iso?: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateInputToIso(key: string): string | null {
  if (!key) return null;
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).toISOString();
}

export function InventoryFormModal({
  itemToEdit,
  onClose,
  onSave,
}: InventoryFormModalProps) {
  const isEditing = Boolean(itemToEdit);

  const [itemName, setItemName] = useState(itemToEdit?.itemName ?? "");
  const [category, setCategory] = useState<string>(
    itemToEdit?.category ?? "Supplements",
  );
  const [unit, setUnit] = useState<string>(itemToEdit?.unit ?? "Piece");
  const [quantity, setQuantity] = useState(
    itemToEdit ? String(itemToEdit.quantity) : "",
  );
  const [minimumStock, setMinimumStock] = useState(
    itemToEdit?.minimumStock !== undefined && itemToEdit?.minimumStock !== null
      ? String(itemToEdit.minimumStock)
      : "",
  );
  const [purchasePrice, setPurchasePrice] = useState(
    itemToEdit ? String(itemToEdit.purchasePrice) : "",
  );
  const [sellingPrice, setSellingPrice] = useState(
    itemToEdit?.sellingPrice !== undefined && itemToEdit?.sellingPrice !== null
      ? String(itemToEdit.sellingPrice)
      : "",
  );
  const [supplier, setSupplier] = useState(itemToEdit?.supplier ?? "");
  const [purchaseDateKey, setPurchaseDateKey] = useState(
    isoToDateInput(itemToEdit?.purchaseDate),
  );
  const [expiryDateKey, setExpiryDateKey] = useState(
    isoToDateInput(itemToEdit?.expiryDate),
  );

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = itemName.trim();
    const parsedQty = Number.parseInt(quantity.trim(), 10);
    const parsedPurchase = Number.parseFloat(purchasePrice.trim());
    const parsedSelling = sellingPrice.trim()
      ? Number.parseFloat(sellingPrice.trim())
      : null;
    const parsedMinStock = minimumStock.trim()
      ? Number.parseInt(minimumStock.trim(), 10)
      : null;

    if (
      !trimmedName ||
      !quantity.trim() ||
      !Number.isFinite(parsedQty) ||
      parsedQty < 0 ||
      !purchasePrice.trim() ||
      !Number.isFinite(parsedPurchase) ||
      parsedPurchase < 0
    ) {
      setValidationError(
        "Please fill Item Name, valid Quantity, and Purchase Price.",
      );
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      await onSave(
        {
          itemName: trimmedName,
          category,
          unit,
          quantity: parsedQty,
          purchasePrice: parsedPurchase,
          sellingPrice:
            parsedSelling !== null && Number.isFinite(parsedSelling)
              ? parsedSelling
              : null,
          supplier: supplier.trim() || null,
          minimumStock:
            parsedMinStock !== null && Number.isFinite(parsedMinStock)
              ? parsedMinStock
              : null,
          purchaseDate: dateInputToIso(purchaseDateKey),
          expiryDate: dateInputToIso(expiryDateKey),
        },
        itemToEdit,
      );
      onClose();
    } catch {
      // Parent handles toast
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-[500px] flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-7 py-5">
          <h2
            id="inventory-modal-title"
            className="text-2xl font-bold text-[var(--foreground)]"
          >
            {isEditing ? "Edit Inventory Item" : "Add Inventory Item"}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-7">
          <div className="space-y-4">
            {validationError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {validationError}
              </div>
            )}

            {/* Item Name */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Item Name
              </label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Whey Isolate Protein (2kg)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                required
              />
            </div>

            {/* Category & Unit */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Unit
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quantity & Minimum Stock */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Minimum Stock
                </label>
                <input
                  type="number"
                  min="0"
                  value={minimumStock}
                  onChange={(e) => setMinimumStock(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            {/* Purchase Price & Selling Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Purchase Price / Unit (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Selling Price / Unit (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            {/* Supplier */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Supplier (Optional)
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. NutriCore Distributors"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            {/* Purchase Date & Expiry Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Purchase Date (Optional)
                </label>
                <input
                  type="date"
                  value={purchaseDateKey}
                  min="2000-01-01"
                  max="2100-12-31"
                  onChange={(e) => setPurchaseDateKey(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Expiry Date (Optional)
                </label>
                <input
                  type="date"
                  value={expiryDateKey}
                  min="2000-01-01"
                  max="2100-12-31"
                  onChange={(e) => setExpiryDateKey(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-7">
            <button
              type="submit"
              disabled={saving}
              className="h-12 w-full rounded-xl bg-slate-800 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving
                ? isEditing
                  ? "Saving Changes..."
                  : "Adding Item..."
                : isEditing
                  ? "Save Changes"
                  : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
