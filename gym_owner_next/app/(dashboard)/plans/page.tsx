"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import {
  createPlan,
  deletePlanApi,
  fetchPlans,
  updatePlanApi,
} from "@/lib/api";
import { PREVIEW_PLANS_LIST } from "@/lib/preview-plans";
import { PlanCard } from "@/components/plans/plan-card";
import { PlanFormModal } from "@/components/plans/plan-form-modal";
import type { MembershipPlan, PlanFormInput } from "@/types/plan";

function PlansPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    plan?: MembershipPlan | null;
  }>({ open: false, plan: null });

  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error") => {
      setToast({ message, tone });
      setTimeout(() => setToast(null), 3500);
    },
    [],
  );

  const loadPlans = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setPlans(PREVIEW_PLANS_LIST);
        setIsPreviewMode(true);
        return;
      }

      const list = await fetchPlans();
      setPlans(list);
      setIsPreviewMode(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load plans";
      setErrorMessage(msg);
      setPlans(PREVIEW_PLANS_LIST);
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
      await loadPlans();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadPlans]);

  // Support /plans?action=add shortcut from Dashboard bottom actions
  useEffect(() => {
    if (searchParams.get("action") === "add") {
      let active = true;
      const openAdd = async () => {
        await Promise.resolve();
        if (!active) return;
        setModalState({ open: true, plan: null });
        router.replace("/plans");
      };
      openAdd();
      return () => {
        active = false;
      };
    }
  }, [searchParams, router]);

  const handleSavePlan = async (
    input: PlanFormInput,
    existingPlan?: MembershipPlan | null,
  ) => {
    try {
      if (isPreviewMode) {
        if (existingPlan) {
          const updated: MembershipPlan = { ...input, id: existingPlan.id };
          setPlans((prev) =>
            prev.map((p) => (p.id === existingPlan.id ? updated : p)),
          );
          showToast("Plan updated successfully!", "success");
        } else {
          const created: MembershipPlan = {
            ...input,
            id: `plan-${Date.now()}`,
          };
          setPlans((prev) => [created, ...prev]);
          showToast("Plan added successfully!", "success");
        }
        return;
      }

      if (existingPlan) {
        await updatePlanApi({ ...input, id: existingPlan.id });
        showToast("Plan updated successfully!", "success");
      } else {
        await createPlan(input);
        showToast("Plan added successfully!", "success");
      }

      const refreshed = await fetchPlans();
      setPlans(refreshed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save plan";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleToggleActive = async (plan: MembershipPlan, nextActive: boolean) => {
    const updatedPlan: MembershipPlan = {
      ...plan,
      isActive: nextActive,
    };

    try {
      if (isPreviewMode) {
        setPlans((prev) =>
          prev.map((p) => (p.id === plan.id ? updatedPlan : p)),
        );
        return;
      }

      await updatePlanApi(updatedPlan);
      const refreshed = await fetchPlans();
      setPlans(refreshed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      showToast(msg, "error");
    }
  };

  const handleDeletePlan = async (plan: MembershipPlan) => {
    try {
      if (isPreviewMode) {
        setPlans((prev) => prev.filter((p) => p.id !== plan.id));
        showToast("Plan removed.", "success");
        return;
      }

      await deletePlanApi(plan.id);
      const refreshed = await fetchPlans();
      setPlans(refreshed);
      showToast("Plan removed.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete plan";
      showToast(msg, "error");
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadPlans();
  };

  return (
    <div className="flex h-full flex-col p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live plans."}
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
            Membership Plans
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your gym subscription tiers
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, plan: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Plan</span>
        </button>
      </div>

      {/* Plans Grid */}
      <div className="mt-8 flex-1">
        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : plans.length === 0 ? (
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50">
            <p className="text-sm text-[var(--muted)]">No plans added yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onToggleActive={handleToggleActive}
                onEdit={(selected) =>
                  setModalState({ open: true, plan: selected })
                }
                onDelete={handleDeletePlan}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Plan Modal */}
      {modalState.open && (
        <PlanFormModal
          plan={modalState.plan}
          onClose={() => setModalState({ open: false, plan: null })}
          onSave={handleSavePlan}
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

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[320px] items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      }
    >
      <PlansPageContent />
    </Suspense>
  );
}
