"use client";

import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { MembershipPlan, PlanFormInput } from "@/types/plan";

const PLAN_THEME_COLORS = [
  "#CFFF50",
  "#F44336",
  "#E91E63",
  "#9C27B0",
  "#673AB7",
  "#3F51B5",
  "#2196F3",
  "#03A9F4",
  "#00BCD4",
  "#009688",
  "#4CAF50",
  "#8BC34A",
  "#CDDC39",
  "#FFEB3B",
  "#FFC107",
  "#FF9800",
  "#FF5722",
  "#607D8B",
] as const;

interface PlanFormModalProps {
  plan?: MembershipPlan | null;
  onClose: () => void;
  onSave: (input: PlanFormInput, existingPlan?: MembershipPlan | null) => Promise<void>;
}

export function PlanFormModal({ plan, onClose, onSave }: PlanFormModalProps) {
  const isEditing = Boolean(plan);

  const [name, setName] = useState(plan?.name ?? "");
  const [price, setPrice] = useState(plan ? String(plan.price) : "");
  const [discountPrice, setDiscountPrice] = useState(
    plan?.discountPrice !== undefined && plan.discountPrice > 0
      ? String(plan.discountPrice)
      : "",
  );
  const [duration, setDuration] = useState(plan?.duration ?? "1 Month");
  const [currencySymbol, setCurrencySymbol] = useState(
    plan?.currencySymbol || "₹",
  );
  const [isActive, setIsActive] = useState(plan?.isActive ?? true);
  const [featuresText, setFeaturesText] = useState(
    plan?.features?.join("\n") ?? "",
  );
  const [selectedColor, setSelectedColor] = useState(
    plan?.colorHex || "#CFFF50",
  );
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number.parseFloat(price.trim());
    const parsedDiscount = discountPrice.trim()
      ? Number.parseFloat(discountPrice.trim())
      : undefined;

    if (!trimmedName || !price.trim() || !Number.isFinite(parsedPrice)) {
      setValidationError("Please enter a valid plan name and price.");
      return;
    }

    if (
      parsedDiscount !== undefined &&
      (!Number.isFinite(parsedDiscount) || parsedDiscount < 0)
    ) {
      setValidationError("Discount price must be a valid positive number.");
      return;
    }

    const features = featuresText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    setValidationError(null);
    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          price: parsedPrice,
          discountPrice: parsedDiscount,
          duration: duration.trim() || "1 Month",
          features,
          colorHex: selectedColor,
          currencySymbol,
          isActive,
        },
        plan,
      );
      onClose();
    } catch {
      // Parent handles API error toast; keep dialog open for retry
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2
            id="plan-modal-title"
            className="text-[20px] font-bold text-[var(--foreground)]"
          >
            {isEditing ? "Edit Plan" : "Add New Plan"}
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
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-6">
          <div className="space-y-4">
            {validationError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {validationError}
              </div>
            )}

            {/* Plan Name */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Plan Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pro Monthly"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                required
              />
            </div>

            {/* Price & Discount Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Price
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="1500"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Discount Price (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            {/* Currency & Duration */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Currency
                </label>
                <div className="flex h-[42px] overflow-hidden rounded-xl border border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setCurrencySymbol("₹")}
                    className={`flex-1 text-[13px] transition-colors ${
                      currencySymbol === "₹"
                        ? "bg-slate-800 font-bold text-white dark:bg-[#CFFF50] dark:text-black"
                        : "bg-transparent text-[var(--foreground)]/70 hover:bg-[var(--foreground)]/5"
                    }`}
                  >
                    ₹ INR
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrencySymbol("$")}
                    className={`flex-1 border-l border-[var(--border)] text-[13px] transition-colors ${
                      currencySymbol === "$"
                        ? "bg-slate-800 font-bold text-white dark:bg-[#CFFF50] dark:text-black"
                        : "bg-transparent text-[var(--foreground)]/70 hover:bg-[var(--foreground)]/5"
                    }`}
                  >
                    $ USD
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  Duration (e.g. 1 Month)
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="1 Month"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            {/* Status Switch */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-2.5">
              <div>
                <p className="text-[12px] text-[var(--muted)]">Status</p>
                <p className="text-[14px] font-semibold text-[var(--foreground)]">
                  {isActive ? "Active Plan" : "Inactive Plan"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  isActive ? "bg-[#10B981]" : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    isActive ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {/* Features Textarea */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Features (One per line)
              </label>
              <textarea
                rows={5}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={"Full Gym Floor Access\nLocker & Shower Facility\nFree Wi-Fi Access"}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            {/* Plan Theme Color Palette */}
            <div>
              <p className="mb-3 text-sm font-medium text-[var(--foreground)]">
                Plan Theme Color
              </p>
              <div className="flex flex-wrap gap-3">
                {PLAN_THEME_COLORS.map((hex) => {
                  const isSelected =
                    selectedColor.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select color ${hex}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedColor(hex)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-105 ${
                        isSelected
                          ? "ring-2 ring-[var(--foreground)] ring-offset-2 ring-offset-[var(--surface)]"
                          : ""
                      }`}
                      style={{
                        backgroundColor: hex,
                        border: isSelected ? "3px solid #FFFFFF" : "none",
                        boxShadow: isSelected
                          ? "0 4px 10px rgba(0, 0, 0, 0.25)"
                          : undefined,
                      }}
                    >
                      {isSelected && (
                        <Check className="h-[18px] w-[18px] stroke-[3] text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="mt-6">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-slate-800 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving
                ? isEditing
                  ? "Updating Plan..."
                  : "Saving Plan..."
                : isEditing
                  ? "Update Plan"
                  : "Save Plan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
