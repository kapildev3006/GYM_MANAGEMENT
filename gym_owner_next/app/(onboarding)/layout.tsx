import { ServerRouteGate } from "@/components/auth/server-route-gate";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ServerRouteGate mode="onboarding">{children}</ServerRouteGate>;
}
