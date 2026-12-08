import { Suspense } from "react";
import { MembersClient } from "@/components/members/members-client";
import { serverLoadMembersBundle } from "@/lib/server-api";

async function MembersServer() {
  const bundle = await serverLoadMembersBundle();
  return (
    <MembersClient
      initialMode={bundle.mode}
      initialMembers={bundle.members}
      initialPlans={bundle.plans}
      initialTrainers={bundle.trainers}
      initialError={bundle.errorMessage}
    />
  );
}

export default function MembersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
        </div>
      }
    >
      <MembersServer />
    </Suspense>
  );
}
