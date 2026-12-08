"use client";

import { Suspense, use } from "react";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

function VerifyEmailWithParams({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = use(params);
  return <VerifyEmailView userId={userId} />;
}

export default function VerifyEmailUserPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900" />
        </div>
      }
    >
      <VerifyEmailWithParams params={params} />
    </Suspense>
  );
}
