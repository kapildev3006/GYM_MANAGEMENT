"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { SuperadminPlan } from "@/types/superadmin";

interface PlanFormModalProps {
  plan?: SuperadminPlan | null;
  onClose: () => void;
  onSave: (next: SuperadminPlan) => void;
}

function parseCurrencyAndAmount(raw: string): {
  currency: "$" | "₹";
  amount: string;
} {
  const currency = raw.trim().startsWith("₹") ? "₹" : "$";
  const amount = raw.replace(/[$₹\s]/g, "");
  return { currency, amount };
}

export function PlanFormModal({ plan, onClose, onSave }: PlanFormModalProps) {
  const isEditing = Boolean(plan);
  const parsedPrice = parseCurrencyAndAmount(plan?.price ?? "$0");
  const parsedDiscount = parseCurrencyAndAmount(plan?.discountPrice ?? "$0");

  const [name, setName] = useState(plan?.name ?? "");
  const [currency, setCurrency] = useState<"$" | "₹">(parsedPrice.currency);
  const [priceAmount, setPriceAmount] = useState(
    plan ? parsedPrice.amount : "",
  );
  const [isDiscountActive, setIsDiscountActive] = useState(
    plan?.isDiscountActive ?? false,
  );
  const [discountAmount, setDiscountAmount] = useState(
    plan ? parsedDiscount.amount : "",
  );
  const [description, setDescription] = useState(plan?.description ?? "");
  const [featuresText, setFeaturesText] = useState(
    plan ? plan.features.join("\n") : "",
  );
  const [isPopular, setIsPopular] = useState(plan?.isPopular ?? false);
  const [isActive, setIsActive] = useState(plan?.isActive ?? true);
  const [isTrialActive, setIsTrialActive] = useState(
    plan?.isTrialActive ?? true,
  );
  const [trialDays, setTrialDays] = useState(String(plan?.trialDays ?? 7));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanPriceNum = priceAmount.replace(/[^0-9]/g, "") || "0";
    const cleanDiscNum = discountAmount.replace(/[^0-9]/g, "") || "0";
    const features = featuresText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    onSave({
      id: plan?.id ?? `plan-${Date.now()}`,
      name: name.trim() || "New Plan",
      price: `${currency}${cleanPriceNum}`,
      discountPrice: `${currency}${cleanDiscNum}`,
      isDiscountActive,
      description: description.trim() || "Plan description",
      features,
      isPopular,
      isActive,
      isTrialActive,
      trialDays: Number.parseInt(trialDays, 10) || 7,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            {isEditing ? "Edit Plan" : "Create New Plan"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Plan Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Pro"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "$" | "₹")}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              >
                <option value="$">USD ($)</option>
                <option value="₹">INR (₹)</option>
              </select>
            </div>
            <div className="col-span-7">
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Price Amount
              </label>
              <input
                type="number"
                min={0}
                value={priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
                placeholder="99"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              />
            </div>
          </div>

          {/* Enable Discount */}
          <label className="flex cursor-pointer items-center justify-between py-1">
            <span className="text-sm font-medium text-[var(--foreground)]">
              Enable Discount
            </span>
            <input
              type="checkbox"
              checked={isDiscountActive}
              onChange={(e) => setIsDiscountActive(e.target.checked)}
              className="h-4 w-4 accent-[#161616] dark:accent-[#F59E0B]"
            />
          </label>

          {isDiscountActive && (
            <div className="flex items-center gap-3">
              <div className="flex h-[42px] items-center rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm font-semibold text-[var(--foreground)]">
                {currency}
              </div>
              <input
                type="number"
                min={0}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder="Discounted Price"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe who this plan is for..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Features (one per line)
            </label>
            <textarea
              rows={4}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              placeholder={"Unlimited members\nAdvanced Analytics\nPriority Support"}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <label className="flex cursor-pointer items-center justify-between py-1">
              <span className="text-sm font-medium text-[var(--foreground)]">
                Mark as Most Popular
              </span>
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="h-4 w-4 accent-[#161616] dark:accent-[#F59E0B]"
              />
            </label>

            {!isEditing && (
              <label className="flex cursor-pointer items-center justify-between py-1">
                <span className="text-sm font-medium text-[var(--foreground)]">
                  Active Status
                </span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#161616] dark:accent-[#F59E0B]"
                />
              </label>
            )}

            <label className="flex cursor-pointer items-center justify-between py-1">
              <span className="text-sm font-medium text-[var(--foreground)]">
                Enable Free Trial
              </span>
              <input
                type="checkbox"
                checked={isTrialActive}
                onChange={(e) => setIsTrialActive(e.target.checked)}
                className="h-4 w-4 accent-[#161616] dark:accent-[#F59E0B]"
              />
            </label>

            {isTrialActive && (
              <div className="pt-1">
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  Trial Days
                </label>
                <input
                  type="number"
                  min={1}
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#161616] px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
          >
            {isEditing ? "Save Changes" : "Create Plan"}
          </button>
        </div>
      </form>
    </div>
  );
}
