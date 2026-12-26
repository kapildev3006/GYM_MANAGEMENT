import { Suspense } from "react";
import { ProtectedSessionGuard } from "@/components/auth/protected-session-guard";
import { enforceRouteGate, type RouteGateMode } from "@/lib/route-guard";

async function RouteGateInner({
  mode,
  children,
}: {
  mode: RouteGateMode;
  children: React.ReactNode;
}) {
  await enforceRouteGate(mode);
  if (mode === "onboarding") {
    return <ProtectedSessionGuard>{children}</ProtectedSessionGuard>;
  }
  return <>{children}</>;
}

/**
 * Wraps dynamic server-side auth & stage verification inside a Suspense boundary
 * to satisfy Next.js Cache Components while guarding every route cleanly.
 */
export function ServerRouteGate({
  mode,
  children,
  fallback,
}: {
  mode: RouteGateMode;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        fallback ?? (
          <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC]">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900" />
          </div>
        )
      }
    >
      <RouteGateInner mode={mode}>{children}</RouteGateInner>
    </Suspense>
  );
}
