"use client";

import { Suspense, useState, type ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  Crown,
  Dumbbell,
  Gem,
  LayoutGrid,
  Pencil,
  Plus,
} from "lucide-react";
import { PREVIEW_SUBSCRIPTION_PLANS } from "@/lib/preview-data";
import { PlanFormModal } from "@/components/plans/plan-form-modal";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type { SuperadminPlan } from "@/types/superadmin";

type BillingCycle = "monthly" | "quarterly" | "annual";

const QUARTERLY_DISCOUNT = 10;
const ANNUAL_DISCOUNT = 15;

const BILLING_TABS: Array<{
  value: BillingCycle;
  label: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { value: "monthly", label: "Monthly", icon: Calendar },
  { value: "quarterly", label: "Quarterly", icon: CalendarDays },
  { value: "annual", label: "Annually", icon: CalendarRange },
];

const TIER_STYLES: Array<{
  primaryColor: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
}> = [
  { primaryColor: "#6366F1", icon: Dumbbell },
  { primaryColor: "#16A34A", icon: Crown },
  { primaryColor: "#D97706", icon: Gem },
];

function adjustPrice(originalPrice: string, cycle: BillingCycle): string {
  if (cycle === "monthly") return originalPrice;
  const factor =
    cycle === "annual"
      ? (100 - ANNUAL_DISCOUNT) / 100
      : (100 - QUARTERLY_DISCOUNT) / 100;

  return originalPrice.replace(/([$₹]\s*)(\d+)/, (_, curr: string, num: string) => {
    const next = Math.round(Number.parseInt(num, 10) * factor);
    return `${curr}${next}`;
  });
}

function getBillingSubtext(
  plan: SuperadminPlan,
  adjustedPrice: string,
  adjustedDiscount: string,
  cycle: BillingCycle,
): string {
  if (cycle === "monthly") return "Billed every month";

  const baseAmount = Number.parseInt(adjustedPrice.replace(/[^0-9]/g, ""), 10) || 0;
  const discAmount =
    Number.parseInt(adjustedDiscount.replace(/[^0-9]/g, ""), 10) || 0;
  const curr = plan.price.replace(/[0-9\s]/g, "") || "₹";
  const activeAmount = plan.isDiscountActive ? discAmount : baseAmount;

  return cycle === "quarterly"
    ? `Billed ${curr}${activeAmount * 3} every 3 months`
    : `Billed ${curr}${activeAmount * 12} every year`;
}

function PlansContent() {
  const searchParams = useSearchParams();
  const initialCreateOpen = searchParams.get("add") === "1";

  const [plans, setPlans] = useState<SuperadminPlan[]>(PREVIEW_SUBSCRIPTION_PLANS);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");

  const [modalOpen, setModalOpen] = useState(initialCreateOpen);
  const [editingPlan, setEditingPlan] = useState<SuperadminPlan | null>(null);

  const openCreateModal = () => {
    setEditingPlan(null);
    setModalOpen(true);
  };

  const openEditModal = (plan: SuperadminPlan) => {
    setEditingPlan(plan);
    setModalOpen(true);
  };

  const handleSavePlan = (nextPlan: SuperadminPlan) => {
    if (editingPlan) {
      setPlans((prev) =>
        prev.map((p) => (p.id === editingPlan.id ? nextPlan : p)),
      );
    } else {
      setPlans((prev) => [...prev, nextPlan]);
    }
  };

  const handleToggleActive = (planId: string) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, isActive: !p.isActive } : p)),
    );
  };

  return (
    <StickyScrollPage className="shrink-0 space-y-6 pb-6">
      {/* Sticky-on-scroll-up Header & Billing Cycle */}
      <StickyHeaderBar className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              Plans &amp; Pricing
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Manage subscription tiers and pricing for gym owners.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg bg-[#161616] px-5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
          >
            <Plus className="h-4 w-4" />
            <span>Create Plan</span>
          </button>
        </div>

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <span className="text-sm font-bold text-[var(--foreground)]">
            Billing cycle
          </span>

          <div className="inline-flex max-w-full overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[0_4px_10px_rgba(0,0,0,0.02)]">
            {BILLING_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = billingCycle === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setBillingCycle(tab.value)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm transition-all ${
                    selected
                      ? "bg-[var(--background)] font-bold text-[var(--foreground)] shadow-sm dark:bg-[#222222]"
                      : "font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </StickyHeaderBar>

      {/* Plans Grid */}
      <div className="flex flex-wrap items-start gap-6">
        {plans.map((plan, idx) => {
          const style = TIER_STYLES[idx] ?? {
            primaryColor: "#64748B",
            icon: LayoutGrid,
          };
          const TierIcon = style.icon;
          const adjustedPrice = adjustPrice(plan.price, billingCycle);
          const adjustedDiscount = adjustPrice(
            plan.discountPrice || plan.price,
            billingCycle,
          );
          const billingSubtext = getBillingSubtext(
            plan,
            adjustedPrice,
            adjustedDiscount,
            billingCycle,
          );

          return (
            <div
              key={plan.id}
              className="relative flex w-full flex-col overflow-hidden rounded-3xl bg-[var(--surface)] md:w-[340px]"
              style={{
                borderWidth: plan.isPopular ? 2 : 1,
                borderStyle: "solid",
                borderColor: plan.isPopular
                  ? style.primaryColor
                  : "var(--border)",
                boxShadow: plan.isPopular
                  ? `0 15px 30px ${style.primaryColor}26`
                  : "0 15px 30px rgba(0, 0, 0, 0.04)",
              }}
            >
              {/* Decorative Corner Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -bottom-12 h-[250px] w-[250px] rounded-full"
                style={{ backgroundColor: `${style.primaryColor}24` }}
              />

              {plan.isPopular ? (
                <div
                  className="w-full py-2 text-center text-xs font-bold text-white"
                  style={{ backgroundColor: style.primaryColor }}
                >
                  Most Popular
                </div>
              ) : (
                <div className="h-8" />
              )}

              <div
                className={`relative z-10 flex-1 px-8 pb-6 ${
                  plan.isPopular ? "pt-6" : "pt-0"
                }`}
              >
                {/* Plan Title & Description */}
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${style.primaryColor}26` }}
                  >
                    <TierIcon
                      className="h-7 w-7"
                      style={{ color: style.primaryColor }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-[22px] font-bold text-[var(--foreground)]">
                        {plan.name}
                      </h3>
                      {!plan.isActive && (
                        <span className="shrink-0 rounded-xl bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-600">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-snug text-[var(--muted)]">
                      {plan.description}
                    </p>
                  </div>
                </div>

                {/* Price */}
                <div className="mt-8">
                  <div className="flex items-baseline gap-1">
                    <span className="text-[40px] font-black leading-none tracking-[-1px] text-[var(--foreground)]">
                      {plan.isDiscountActive ? adjustedDiscount : adjustedPrice}
                    </span>
                    <span className="text-sm font-semibold text-[#6366F1]">
                      /month
                    </span>
                  </div>

                  {plan.isDiscountActive && (
                    <p className="mt-2 text-sm font-semibold text-[var(--muted)] line-through opacity-70">
                      {adjustedPrice}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-[var(--muted)]">
                    {billingSubtext}
                  </p>
                </div>

                {/* Free Trial Pill */}
                {plan.isTrialActive ? (
                  <div
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold"
                    style={{
                      backgroundColor: `${style.primaryColor}26`,
                      color: style.primaryColor,
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{plan.trialDays} Days Free Trial</span>
                  </div>
                ) : (
                  <div className="mt-2" />
                )}

                {/* Features List */}
                <ul className="mt-7 space-y-4">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3">
                      <span
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: style.primaryColor }}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span className="text-[13px] font-medium text-[var(--foreground)]/85">
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Footer Actions (Active Switch + Edit Button) */}
              <div className="relative z-10 flex items-center justify-between border-t border-[var(--border)] bg-[var(--foreground)]/[0.02] px-6 py-4">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={plan.isActive}
                    onClick={() => handleToggleActive(plan.id)}
                    className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                    style={{
                      backgroundColor: plan.isActive
                        ? style.primaryColor
                        : "var(--border)",
                    }}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        plan.isActive ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span
                    className={`text-[13px] font-semibold ${
                      plan.isActive
                        ? "text-[var(--foreground)]"
                        : "text-[var(--muted)] opacity-60"
                    }`}
                  >
                    {plan.isActive ? "Active" : "Inactive"}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => openEditModal(plan)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Plan Modal */}
      {modalOpen && (
        <PlanFormModal
          key={editingPlan?.id ?? "create"}
          plan={editingPlan}
          onClose={() => setModalOpen(false)}
          onSave={handleSavePlan}
        />
      )}
    </StickyScrollPage>
  );
}

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
        </div>
      }
    >
      <PlansContent />
    </Suspense>
  );
}
