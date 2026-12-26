"use client";

import { logoutApi } from "@/lib/api";
import { disconnectGymSocket } from "@/lib/socket";

const AUTH_BROADCAST_CHANNEL = "fitzone_auth";
const LOGOUT_EVENT_KEY = "fitzone:logout_ts";

const AUTH_STORAGE_KEYS = [
  "token",
  "isGymSetup",
  "rememberMe",
  "user",
  "gym",
  "userData",
] as const;

type LogoutStartingListener = () => void;
const logoutListeners = new Set<LogoutStartingListener>();

export function subscribeLogoutStarting(
  listener: LogoutStartingListener,
): () => void {
  logoutListeners.add(listener);
  return () => {
    logoutListeners.delete(listener);
  };
}

function notifyLogoutStarting() {
  for (const listener of logoutListeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber errors during logout teardown
    }
  }
}

/**
 * Clears client-side authentication tokens, cached user flags, session storage,
 * and disconnects active real-time sockets. Does not touch HttpOnly cookies directly.
 */
export function clearClientAuthState(): void {
  if (typeof window === "undefined") return;

  for (const key of AUTH_STORAGE_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }

  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage access errors
  }

  disconnectGymSocket();
}

export function broadcastLogoutAcrossTabs(): void {
  if (typeof window === "undefined") return;

  if (typeof window.BroadcastChannel !== "undefined") {
    try {
      const channel = new window.BroadcastChannel(AUTH_BROADCAST_CHANNEL);
      channel.postMessage({ type: "LOGOUT" });
      channel.close();
    } catch {
      // Ignore BroadcastChannel failures
    }
  }

  try {
    window.localStorage.setItem(LOGOUT_EVENT_KEY, String(Date.now()));
    window.localStorage.removeItem(LOGOUT_EVENT_KEY);
  } catch {
    // Ignore storage fallback errors
  }
}

/**
 * Performs a full authenticated logout: notifies listeners to unmount protected
 * UI, revokes the backend session and clears the HttpOnly cookie via `/api/auth/logout`,
 * clears client storage/sockets, broadcasts to sibling tabs, and executes a
 * history-replacing full browser navigation to `/login`.
 */
export async function performClientLogout(
  redirectTo = "/login",
): Promise<void> {
  notifyLogoutStarting();
  await logoutApi();
  clearClientAuthState();
  broadcastLogoutAcrossTabs();

  if (typeof window !== "undefined") {
    window.location.replace(redirectTo);
  }
}

export { AUTH_BROADCAST_CHANNEL, LOGOUT_EVENT_KEY };
