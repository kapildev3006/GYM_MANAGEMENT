import { Suspense } from "react";
import { enforceSuperadminRoute } from "@/lib/route-guard";

async function GuestGateInner({ children }: { children: React.ReactNode }) {
  await enforceSuperadminRoute("guest");
  return <>{children}</>;
}

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/20 border-t-[#F59E0B]" />
        </div>
      }
    >
      <GuestGateInner>{children}</GuestGateInner>
    </Suspense>
  );
}
