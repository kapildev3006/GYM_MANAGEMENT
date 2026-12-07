import type { GymInfo } from "@/types/dashboard";

export interface PlanStatus {
  isTrial: boolean;
  hasPlan: boolean;
  currentPlan: string;
  trialDaysRemaining: number;
  planDaysRemaining: number;
  requiresUpgrade: boolean;
}

export function computePlanStatus(gym: GymInfo | null | undefined): PlanStatus {
  if (!gym) {
    return {
      isTrial: false,
      hasPlan: false,
      currentPlan: "",
      trialDaysRemaining: 0,
      planDaysRemaining: 0,
      requiresUpgrade: false,
    };
  }

  const planStr = (gym.subscriptionPlan ?? "").toString().toLowerCase();
  const isTrial =
    gym.trialActive === true ||
    gym.trialActive === "true" ||
    planStr === "trial" ||
    planStr === "free trial";
  const hasPlan =
    planStr.length > 0 &&
    planStr !== "null" &&
    planStr !== "pending" &&
    planStr !== "trial" &&
    planStr !== "free trial";

  let trialDaysRemaining = 0;
  if (isTrial && gym.createdAt) {
    const createdAt = new Date(gym.createdAt).getTime();
    const trialEnd = createdAt + 14 * 24 * 60 * 60 * 1000;
    trialDaysRemaining = Math.max(0, Math.floor((trialEnd - Date.now()) / (24 * 60 * 60 * 1000)));
  }

  let planDaysRemaining = 0;
  if (hasPlan && gym.subscriptionExpiryDate) {
    const expiry = new Date(gym.subscriptionExpiryDate).getTime();
    planDaysRemaining = Math.max(0, Math.floor((expiry - Date.now()) / (24 * 60 * 60 * 1000)));
  } else if (hasPlan) {
    planDaysRemaining = 30;
  }

  const requiresUpgrade =
    (!hasPlan && (!isTrial || trialDaysRemaining <= 0)) ||
    (hasPlan && planDaysRemaining <= 0);

  return {
    isTrial,
    hasPlan,
    currentPlan: planStr,
    trialDaysRemaining,
    planDaysRemaining,
    requiresUpgrade,
  };
}

export function formatTimeAgo(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
