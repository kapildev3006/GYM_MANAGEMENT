import { ServerRouteGate } from "@/components/auth/server-route-gate";

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ServerRouteGate mode="guest">{children}</ServerRouteGate>;
}
