"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

function VerifyEmailFromQuery() {
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId") ?? "";
  return <VerifyEmailView userId={userId} />;
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900" />
        </div>
      }
    >
      <VerifyEmailFromQuery />
    </Suspense>
  );
}
