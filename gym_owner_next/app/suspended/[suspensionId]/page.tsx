"use client";

import { Suspense, use } from "react";
import { SuspendedView } from "@/components/auth/suspended-view";

function SuspendedWithParams({
  params,
}: {
  params: Promise<{ suspensionId: string }>;
}) {
  const { suspensionId } = use(params);
  return <SuspendedView suspensionId={suspensionId} />;
}

export default function SuspendedDetailPage({
  params,
}: {
  params: Promise<{ suspensionId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#0A0A0A]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/20 border-t-[#CFFF50]" />
        </div>
      }
    >
      <SuspendedWithParams params={params} />
    </Suspense>
  );
}
