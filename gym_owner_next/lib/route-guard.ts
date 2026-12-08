import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { computePlanStatus } from "@/lib/plan-status";
import { serverLoadShellData } from "@/lib/server-api";
import type { GymInfo } from "@/types/dashboard";

export type RouteGateMode = "guest" | "onboarding" | "dashboard";

function hasCompletedTrialOrPlanSelection(
  gym: GymInfo | null | undefined,
): boolean {
  if (!gym) return false;
  const trialActive = gym.trialActive === true || gym.trialActive === "true";
  const planStr = (gym.subscriptionPlan ?? "").toString().trim().toLowerCase();
  const hasAssignedPlan =
    planStr.length > 0 && planStr !== "null" && planStr !== "pending";
  return trialActive || hasAssignedPlan || Boolean(gym.subscriptionExpiryDate);
}

/**
 * Server-side route guard that verifies the caller's session against the
 * backend and prevents URL bypasses across guest, onboarding, and dashboard routes.
 */
export async function enforceRouteGate(mode: RouteGateMode) {
  const [shell, headerStore] = await Promise.all([
    serverLoadShellData(),
    headers(),
  ]);
  const pathname = headerStore.get("x-pathname") || "";

  if (shell.isSuspended) {
    redirect(shell.suspensionId ? `/suspended/${shell.suspensionId}` : "/login");
  }

  if (mode === "guest") {
    if (shell.authStatus === "authenticated" && shell.userData) {
      const isSuperadmin = shell.userData.user?.role === "superadmin";
      if (!isSuperadmin && !shell.userData.gym) {
        redirect("/gym-setup");
      }
      redirect("/dashboard");
    }
    return { status: "ok" as const, shell };
  }

  if (
    shell.authStatus === "unauthenticated" ||
    shell.authStatus === "unauthorized"
  ) {
    redirect("/login");
  }

  if (shell.authStatus === "error" || !shell.userData) {
    if (mode === "onboarding") {
      redirect("/login");
    }
    return {
      status: "error" as const,
      message: "Unable to verify your session with the backend server.",
      shell,
    };
  }

  const isSuperadmin = shell.userData.user?.role === "superadmin";
  const gym = shell.userData.gym;
  const hasGym = Boolean(gym);
  const planStatus = computePlanStatus(gym);
  const hasSelectedPlanOrTrial = hasCompletedTrialOrPlanSelection(gym);

  if (mode === "onboarding") {
    if (isSuperadmin) {
      redirect("/dashboard");
    }

    if (pathname === "/gym-setup") {
      if (hasGym) {
        redirect(hasSelectedPlanOrTrial ? "/dashboard" : "/start-trial");
      }
      return { status: "ok" as const, shell };
    }

    if (!hasGym) {
      redirect("/gym-setup");
    }

    if (pathname === "/start-trial" && hasSelectedPlanOrTrial) {
      redirect("/dashboard");
    }

    if (pathname === "/success" && planStatus.requiresUpgrade) {
      redirect("/choose-plan");
    }

    return { status: "ok" as const, shell };
  }

  // Dashboard protection
  if (!isSuperadmin && !hasGym) {
    redirect("/gym-setup");
  }

  if (
    !isSuperadmin &&
    planStatus.requiresUpgrade &&
    pathname &&
    pathname !== "/dashboard"
  ) {
    redirect("/dashboard");
  }

  return { status: "ok" as const, shell };
}
