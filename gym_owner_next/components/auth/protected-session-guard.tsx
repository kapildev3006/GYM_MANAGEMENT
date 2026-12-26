"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AuthSessionError, fetchCurrentUserStrict } from "@/lib/api";
import {
  AUTH_BROADCAST_CHANNEL,
  clearClientAuthState,
  LOGOUT_EVENT_KEY,
  subscribeLogoutStarting,
} from "@/lib/auth-client";
import type { UserData } from "@/types/dashboard";

interface ProtectedSessionGuardProps {
  children: React.ReactNode;
  onSessionRevalidated?: (userData: UserData) => void;
}

type GuardState = "verified" | "checking" | "redirecting";

function SessionGuardOverlay({ label }: { label: string }) {
  return (
    <div
      data-session-guard={label}
      className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--background)] px-4 text-center"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-900 dark:border-white/20 dark:border-t-[#CFFF50]" />
      <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
    </div>
  );
}

/**
 * Unmounts protected UI and revalidates the HttpOnly session with `no-store`
 * whenever a protected route is restored from browser back/forward cache
 * (`pageshow.persisted`), visited via back/forward navigation, or invalidated in another tab.
 */
export function ProtectedSessionGuard({
  children,
  onSessionRevalidated,
}: ProtectedSessionGuardProps) {
  const [guardState, setGuardState] = useState<GuardState>("verified");
  const isRedirectingRef = useRef(false);
  const revalidatingRef = useRef(false);

  const redirectTo = useCallback((target: string) => {
    if (isRedirectingRef.current) return;
    isRedirectingRef.current = true;
    setGuardState("redirecting");
    clearClientAuthState();
    if (typeof window !== "undefined") {
      window.location.replace(target);
    }
  }, []);

  const revalidateSession = useCallback(
    async (hideUntilVerified: boolean) => {
      if (isRedirectingRef.current || revalidatingRef.current) return;
      revalidatingRef.current = true;

      if (hideUntilVerified) {
        setGuardState("checking");
      }

      try {
        const freshUser = await fetchCurrentUserStrict();
        if (isRedirectingRef.current) return;
        setGuardState("verified");
        onSessionRevalidated?.(freshUser);
      } catch (err) {
        if (err instanceof AuthSessionError) {
          if (err.status === 403 && err.isSuspended) {
            redirectTo(
              err.suspensionId ? `/suspended/${err.suspensionId}` : "/login",
            );
            return;
          }
          if (err.status === 401 || err.status === 403) {
            redirectTo("/login");
            return;
          }
        }
        // If unverified after bfcache restore, never keep cached sensitive UI visible
        redirectTo("/login");
      } finally {
        revalidatingRef.current = false;
      }
    },
    [onSessionRevalidated, redirectTo],
  );

  useEffect(() => {
    const unsubscribeLogout = subscribeLogoutStarting(() => {
      isRedirectingRef.current = true;
      setGuardState("redirecting");
    });

    const handlePageShow = (event: PageTransitionEvent) => {
      const navEntry = performance
        .getEntriesByType("navigation")
        .at(0) as PerformanceNavigationTiming | undefined;
      if (event.persisted || navEntry?.type === "back_forward") {
        void revalidateSession(true);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void revalidateSession(false);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === LOGOUT_EVENT_KEY && event.newValue) {
        redirectTo("/login");
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof window.BroadcastChannel !== "undefined") {
      try {
        channel = new window.BroadcastChannel(AUTH_BROADCAST_CHANNEL);
        channel.onmessage = (msg: MessageEvent<{ type?: string }>) => {
          if (msg.data?.type === "LOGOUT") {
            redirectTo("/login");
          }
        };
      } catch {
        channel = null;
      }
    }

    const navEntry = performance
      .getEntriesByType("navigation")
      .at(0) as PerformanceNavigationTiming | undefined;
    if (navEntry?.type === "back_forward") {
      const timer = window.setTimeout(() => {
        void revalidateSession(true);
      }, 0);
      window.addEventListener("pageshow", handlePageShow);
      window.addEventListener("focus", handleVisibilityOrFocus);
      document.addEventListener("visibilitychange", handleVisibilityOrFocus);
      window.addEventListener("storage", handleStorage);
      return () => {
        window.clearTimeout(timer);
        unsubscribeLogout();
        window.removeEventListener("pageshow", handlePageShow);
        window.removeEventListener("focus", handleVisibilityOrFocus);
        document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
        window.removeEventListener("storage", handleStorage);
        channel?.close();
      };
    }

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("storage", handleStorage);

    return () => {
      unsubscribeLogout();
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }, [redirectTo, revalidateSession]);

  if (guardState !== "verified") {
    return (
      <SessionGuardOverlay
        label={
          guardState === "redirecting"
            ? "Session ended. Redirecting to login..."
            : "Verifying session..."
        }
      />
    );
  }

  return <>{children}</>;
}
