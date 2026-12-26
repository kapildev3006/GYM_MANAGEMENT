import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { enforceSuperadminRoute } from "@/lib/route-guard";

async function SuperadminDashboardLayoutServer({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await enforceSuperadminRoute("dashboard");

  if (result.status === "error") {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#0A0A0A] px-4 text-center text-white">
        <h1 className="text-lg font-bold">Session Verification Unavailable</h1>
        <p className="max-w-md text-sm text-white/70">{result.message}</p>
        <a
          href="/login"
          className="rounded-lg bg-[#F59E0B] px-4 py-2 text-sm font-bold text-black hover:opacity-90"
        >
          Return to Login
        </a>
      </div>
    );
  }

  const { shell } = result;

  return (
    <DashboardShell
      key={shell.profile?.id ?? "superadmin"}
      initialProfile={shell.profile}
      initialNotifications={shell.notifications}
      initialEvents={shell.events}
      initialGymsDirectory={shell.gymsDirectory}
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
      <SuperadminDashboardLayoutServer>{children}</SuperadminDashboardLayoutServer>
    </Suspense>
  );
}
