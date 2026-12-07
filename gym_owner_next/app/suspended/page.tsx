"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SuspendedView } from "@/components/auth/suspended-view";

function SuspendedFromQuery() {
  const searchParams = useSearchParams();
  const suspensionId = searchParams.get("suspensionId") ?? "";
  return <SuspendedView suspensionId={suspensionId} />;
}

export default function SuspendedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#0A0A0A]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/20 border-t-[#CFFF50]" />
        </div>
      }
    >
      <SuspendedFromQuery />
    </Suspense>
  );
}
