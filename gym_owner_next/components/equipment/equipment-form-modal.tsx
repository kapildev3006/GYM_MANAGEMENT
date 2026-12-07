"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type {
  Equipment,
  EquipmentFormInput,
  EquipmentStatus,
} from "@/types/equipment";

interface EquipmentFormModalProps {
  itemToEdit?: Equipment | null;
  onClose: () => void;
  onSave: (
    input: EquipmentFormInput,
    existing?: Equipment | null,
  ) => Promise<void>;
}

const STANDARD_TYPES = [
  "Cardio",
  "Strength",
  "Free Weights",
  "Functional Training",
  "Accessories",
  "Recovery Equipment",
  "Custom",
] as const;

const EQUIPMENT_STATUSES: EquipmentStatus[] = [
  "Active",
  "Under Maintenance",
  "Under Repair",
  "Damaged",
  "Retired",
];

export function EquipmentFormModal({
  itemToEdit,
  onClose,
  onSave,
}: EquipmentFormModalProps) {
  const isEditing = Boolean(itemToEdit);
  const initialIsStandard = itemToEdit
    ? (STANDARD_TYPES as readonly string[]).includes(itemToEdit.equipmentType)
    : true;

  const [machineName, setMachineName] = useState(
    itemToEdit?.machineName ?? "",
  );
  const [selectedType, setSelectedType] = useState<string>(
    itemToEdit
      ? initialIsStandard
        ? itemToEdit.equipmentType
        : "Custom"
      : "Cardio",
  );
  const [customType, setCustomType] = useState(
    itemToEdit && !initialIsStandard ? itemToEdit.equipmentType : "",
  );
  const [status, setStatus] = useState<EquipmentStatus>(
    itemToEdit?.status ?? "Active",
  );
  const [brand, setBrand] = useState(itemToEdit?.brand ?? "");
  const [purchasePrice, setPurchasePrice] = useState(
    itemToEdit ? String(itemToEdit.purchasePrice) : "",
  );
  const [location, setLocation] = useState(itemToEdit?.location ?? "");

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedName = machineName.trim();
    const trimmedBrand = brand.trim();
    const trimmedLocation = location.trim();
    const finalType =
      selectedType === "Custom" ? customType.trim() : selectedType;
    const parsedPrice = Number.parseFloat(purchasePrice.trim());

    if (
      !trimmedName ||
      !trimmedBrand ||
      !trimmedLocation ||
      !finalType ||
      !purchasePrice.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0
    ) {
      setValidationError(
        "Please fill Machine Name, Type, Brand, Purchase Price, and Location.",
      );
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      await onSave(
        {
          machineName: trimmedName,
          equipmentType: finalType,
          brand: trimmedBrand,
          purchasePrice: parsedPrice,
          status,
          location: trimmedLocation,
          purchaseDate:
            itemToEdit?.purchaseDate ?? new Date().toISOString(),
          warrantyExpiry: itemToEdit?.warrantyExpiry ?? null,
          supplier: itemToEdit?.supplier ?? null,
          serialNumber: itemToEdit?.serialNumber ?? null,
          notes: itemToEdit?.notes ?? null,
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
      aria-labelledby="equipment-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-[500px] flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-7 py-5">
          <h2
            id="equipment-modal-title"
            className="text-2xl font-bold text-[var(--foreground)]"
          >
            {isEditing ? "Edit Equipment" : "Add Equipment"}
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-7">
          <div className="space-y-4">
            {validationError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {validationError}
              </div>
            )}

            {/* Machine Name */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Machine Name
              </label>
              <input
                type="text"
                value={machineName}
                onChange={(e) => setMachineName(e.target.value)}
                placeholder="e.g. Commercial Treadmill T7X"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                required
              />
            </div>

            {/* Type & Status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Type
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {STANDARD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                >
                  {EQUIPMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedType === "Custom" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Custom Equipment Type
                </label>
                <input
                  type="text"
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  placeholder="Enter custom equipment type"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                  required
                />
              </div>
            )}

            {/* Brand & Purchase Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Brand
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Matrix Fitness"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Purchase Price (₹)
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
            </div>

            {/* Location / Zone */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Location / Zone (e.g. Cardio Section)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Cardio Section - Row A"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                required
              />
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
                  : "Adding Machine..."
                : isEditing
                  ? "Save Changes"
                  : "Add Machine"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
