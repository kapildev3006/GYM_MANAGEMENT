"use client";

export interface PlanStyle {
  badgeClasses: string;
  accentBgGradient: string;
  ringClasses: string;
  avatarBgClasses: string;
  avatarTextClasses: string;
  shadowStyle: string;
}

export function getPlanStyle(plan: string): PlanStyle {
  if (plan.includes("Gold") || plan.includes("Annual")) {
    return {
      badgeClasses:
        "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      accentBgGradient: "from-amber-500/15 to-transparent",
      ringClasses: "border-amber-500/30",
      avatarBgClasses: "bg-amber-500/10",
      avatarTextClasses: "text-amber-600 dark:text-amber-400",
      shadowStyle: "0 10px 24px rgba(245, 158, 11, 0.08)",
    };
  }
  if (plan.includes("Pro")) {
    return {
      badgeClasses:
        "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400",
      accentBgGradient: "from-purple-500/15 to-transparent",
      ringClasses: "border-purple-500/30",
      avatarBgClasses: "bg-purple-500/10",
      avatarTextClasses: "text-purple-600 dark:text-purple-400",
      shadowStyle: "0 10px 24px rgba(168, 85, 247, 0.08)",
    };
  }
  if (plan.includes("Student") || plan.includes("Silver")) {
    return {
      badgeClasses:
        "border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300",
      accentBgGradient: "from-slate-500/15 to-transparent",
      ringClasses: "border-slate-500/30",
      avatarBgClasses: "bg-slate-500/10",
      avatarTextClasses: "text-slate-600 dark:text-slate-300",
      shadowStyle: "0 10px 24px rgba(100, 116, 139, 0.08)",
    };
  }
  return {
    badgeClasses:
      "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    accentBgGradient: "from-blue-500/15 to-transparent",
    ringClasses: "border-blue-500/30",
    avatarBgClasses: "bg-blue-500/10",
    avatarTextClasses: "text-blue-600 dark:text-blue-400",
    shadowStyle: "0 10px 24px rgba(59, 130, 246, 0.08)",
  };
}

export function PlanBadge({ plan }: { plan: string }) {
  const style = getPlanStyle(plan);
  return (
    <span
      className={`inline-block rounded-md border px-2.5 py-1 text-[11px] font-bold ${style.badgeClasses}`}
    >
      {plan || "Plan"}
    </span>
  );
}

export function StatusBadge({
  status,
  roundedFull = false,
}: {
  status: string;
  roundedFull?: boolean;
}) {
  const lower = status.toLowerCase();
  const classes =
    lower === "active"
      ? "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400"
      : lower === "suspended"
        ? "border-rose-600/40 bg-rose-600/15 text-rose-600 dark:text-rose-400"
        : lower === "expired"
          ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400";

  return (
    <span
      className={`inline-block border px-2.5 py-1 text-[11px] font-bold ${
        roundedFull ? "rounded-full" : "rounded-md"
      } ${classes}`}
    >
      {status}
    </span>
  );
}

export function formatMemberDate(iso?: string | null, shortMonth = true): string {
  if (!iso) return "N/A";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: shortMonth ? "2-digit" : "numeric",
    year: "numeric",
  });
}

export function toInputDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getCloudinaryDownloadUrl(url: string): string {
  if (url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/fl_attachment/");
  }
  return url;
}
