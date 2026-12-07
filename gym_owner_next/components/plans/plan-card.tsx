"use client";

import { Check, Dumbbell, Pencil, Trash2 } from "lucide-react";
import type { MembershipPlan } from "@/types/plan";

interface PlanCardProps {
  plan: MembershipPlan;
  onToggleActive: (plan: MembershipPlan, isActive: boolean) => void;
  onEdit: (plan: MembershipPlan) => void;
  onDelete: (plan: MembershipPlan) => void;
}

function normalizeHexColor(hex: string): string {
  const cleaned = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return "#CFFF50";
}

function hexToRgba(hex: string, alpha: number): string {
  const valid = normalizeHexColor(hex).slice(1);
  const r = Number.parseInt(valid.slice(0, 2), 16);
  const g = Number.parseInt(valid.slice(2, 4), 16);
  const b = Number.parseInt(valid.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatPrice(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(0);
}

export function PlanCard({
  plan,
  onToggleActive,
  onEdit,
  onDelete,
}: PlanCardProps) {
  const primaryColor = normalizeHexColor(plan.colorHex || "#CFFF50");
  const hasDiscount =
    plan.discountPrice !== undefined && plan.discountPrice > 0;
  const currency = plan.currencySymbol || "₹";
  const durationLower = (plan.duration || "month").toLowerCase();

  return (
    <div className="relative flex min-h-[580px] flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] transition-shadow hover:shadow-md">
      {/* Decorative subtle background orb matching Flutter _PlanCard */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[50px] -right-[50px] h-[250px] w-[250px] rounded-full"
        style={{ backgroundColor: hexToRgba(primaryColor, 0.15) }}
      />

      {/* Main Content */}
      <div className="relative z-10 flex flex-1 flex-col p-6">
        {/* Header Row */}
        <div className="flex items-start gap-4">
          <div
            className="flex shrink-0 items-center justify-center rounded-2xl p-3"
            style={{ backgroundColor: hexToRgba(primaryColor, 0.15) }}
          >
            <Dumbbell className="h-7 w-7" style={{ color: primaryColor }} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-[22px] font-bold leading-snug text-[var(--foreground)]">
              {plan.name}
            </h3>
            {!plan.isActive && (
              <span className="mt-1 inline-block rounded-xl bg-[#FEE2E2] px-2 py-1 text-[11px] font-bold text-[#DC2626]">
                Inactive
              </span>
            )}
          </div>
        </div>

        {/* Pricing */}
        <div className="mt-6">
          <div className="flex items-baseline">
            <span className="text-[40px] font-black leading-none tracking-[-0.025em] text-[var(--foreground)]">
              {currency}
              {formatPrice(hasDiscount ? plan.discountPrice! : plan.price)}
            </span>
            <span className="ml-1.5 text-[14px] font-semibold text-[#6366F1]">
              /{durationLower}
            </span>
          </div>

          {hasDiscount && (
            <p className="mt-1 text-[16px] text-[var(--muted)] line-through">
              {currency}
              {formatPrice(plan.price)}
            </p>
          )}

          <p className="mt-1 text-[12px] text-[var(--muted)]">
            Billed every {durationLower}
          </p>
        </div>

        {/* Divider */}
        <div className="my-6 border-t border-[var(--border)]" />

        {/* Features List */}
        <ul className="flex-1 space-y-3 overflow-y-auto pr-1">
          {plan.features.map((feature, index) => (
            <li key={`${plan.id}-feat-${index}`} className="flex items-start gap-3">
              <span
                className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: primaryColor }}
              >
                <Check className="h-3 w-3 stroke-[3] text-white" />
              </span>
              <span className="text-[13px] font-medium leading-snug text-[var(--foreground)]/85">
                {feature}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Footer Bar */}
      <div className="relative z-10 flex items-center justify-between border-t border-[var(--border)] bg-[var(--foreground)]/[0.02] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] font-medium text-[var(--foreground)]/70">
            {plan.isActive ? "Active" : "Inactive"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={plan.isActive}
            aria-label={`Toggle ${plan.name} active status`}
            onClick={() => onToggleActive(plan, !plan.isActive)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              plan.isActive
                ? "bg-[#10B981]"
                : "bg-slate-300 dark:bg-slate-600"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                plan.isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Edit Plan"
            aria-label={`Edit ${plan.name}`}
            onClick={() => onEdit(plan)}
            className="rounded-lg p-2 text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/10"
          >
            <Pencil className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            title="Delete Plan"
            aria-label={`Delete ${plan.name}`}
            onClick={() => onDelete(plan)}
            className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
