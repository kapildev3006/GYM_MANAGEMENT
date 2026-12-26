import { redirect } from "next/navigation";
import { serverLoadSuperadminShell } from "@/lib/server-api";

export type SuperadminRouteGateMode = "guest" | "dashboard";

export async function enforceSuperadminRoute(mode: SuperadminRouteGateMode) {
  const shell = await serverLoadSuperadminShell();

  if (mode === "guest") {
    if (shell.authStatus === "authenticated" && shell.profile) {
      redirect("/dashboard");
    }
    return { status: "ok" as const, shell };
  }

  if (
    shell.authStatus === "unauthenticated" ||
    shell.authStatus === "unauthorized"
  ) {
    redirect("/login");
  }

  if (shell.authStatus === "error" || !shell.profile) {
    return {
      status: "error" as const,
      message:
        shell.errorMessage ||
        "Unable to verify your Superadmin session with the backend.",
      shell,
    };
  }

  return { status: "ok" as const, shell };
}
