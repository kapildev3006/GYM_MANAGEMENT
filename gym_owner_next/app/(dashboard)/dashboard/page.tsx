import { Suspense } from "react";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { serverLoadDashboardData } from "@/lib/server-api";

async function DashboardServer() {
  const result = await serverLoadDashboardData();
  return (
    <DashboardClient
      initialMode={result.mode}
      initialData={result.data}
      initialError={result.errorMessage}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
        </div>
      }
    >
      <DashboardServer />
    </Suspense>
  );
}
