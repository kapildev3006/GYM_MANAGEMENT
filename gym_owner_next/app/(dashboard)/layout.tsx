import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { enforceRouteGate } from "@/lib/route-guard";

async function DashboardLayoutServer({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await enforceRouteGate("dashboard");

  if (result.status === "error") {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#0A0A0A] px-4 text-center text-white">
        <h1 className="text-lg font-bold">Session Verification Unavailable</h1>
        <p className="max-w-md text-sm text-white/70">{result.message}</p>
        <a
          href="/login"
          className="rounded-lg bg-[#CFFF50] px-4 py-2 text-sm font-bold text-black hover:opacity-90"
        >
          Return to Login
        </a>
      </div>
    );
  }

  const { shell } = result;
  const shellKey = [
    shell.userData?.user?._id ?? "anon",
    shell.userData?.gym?.subscriptionPlan ?? "none",
    String(shell.userData?.gym?.trialActive ?? false),
    shell.userData?.gym?.subscriptionExpiryDate ?? "none",
  ].join("|");

  return (
    <DashboardShell
      key={shellKey}
      initialAuthStatus={shell.authStatus}
      initialUserData={shell.userData}
      initialEvents={shell.events}
      initialNotifications={shell.notifications}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<div className="h-screen w-full bg-[var(--background)]" />}
    >
      <DashboardLayoutServer>{children}</DashboardLayoutServer>
    </Suspense>
  );
}
