"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { ProtectedSessionGuard } from "@/components/auth/protected-session-guard";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import {
  AuthSessionError,
  createEvent,
  fetchCurrentUserStrict,
  fetchEvents,
  fetchNotifications,
  fetchSearchDirectory,
  markNotificationRead,
} from "@/lib/api";
import { clearClientAuthState, performClientLogout } from "@/lib/auth-client";
import { computePlanStatus } from "@/lib/plan-status";
import {
  connectGymRooms,
  subscribeGymSocketEvent,
} from "@/lib/socket";
import type { EventItem, NotificationItem, SearchEntity, UserData } from "@/types/dashboard";

interface DashboardShellProps {
  children: React.ReactNode;
  initialAuthStatus?: "authenticated" | "unauthenticated" | "unauthorized" | "error";
  initialUserData?: UserData | null;
  initialEvents?: EventItem[];
  initialNotifications?: NotificationItem[];
}

export function DashboardShell({
  children,
  initialAuthStatus = "unauthenticated",
  initialUserData = null,
  initialEvents = [],
  initialNotifications = [],
}: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(initialUserData);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initialNotifications,
  );
  const [searchDirectory, setSearchDirectory] = useState<SearchEntity[]>([]);

  const handleSessionRevalidated = useCallback((freshUser: UserData) => {
    setUserData(freshUser);
    connectGymRooms([freshUser.user?._id, freshUser.gym?._id]);
  }, []);

  useEffect(() => {
    let active = true;
    const loadShellData = async () => {
      if (initialAuthStatus === "unauthorized") {
        setUserData(null);
        setEvents([]);
        setNotifications([]);
        setSearchDirectory([]);
        await performClientLogout("/login");
        return;
      }

      if (initialAuthStatus === "authenticated" && initialUserData) {
        connectGymRooms([initialUserData.user?._id, initialUserData.gym?._id]);
        const [freshUser, dir] = await Promise.all([
          fetchCurrentUserStrict().catch((err) => {
            if (err instanceof AuthSessionError) {
              if (err.status === 403 && err.isSuspended) {
                clearClientAuthState();
                window.location.replace(
                  err.suspensionId
                    ? `/suspended/${err.suspensionId}`
                    : "/login",
                );
              } else if (err.status === 401 || err.status === 403) {
                void performClientLogout("/login");
              }
            }
            return null;
          }),
          fetchSearchDirectory().catch(() => []),
        ]);
        if (!active) return;
        if (freshUser) {
          setUserData(freshUser);
          connectGymRooms([freshUser.user?._id, freshUser.gym?._id]);
        }
        setSearchDirectory(dir);
        return;
      }

      // Check for a pre-existing legacy localStorage token to auto-sync into httpOnly cookie
      const legacyToken = window.localStorage.getItem("token");
      if (!legacyToken) {
        return;
      }

      let user: UserData | null = null;
      try {
        user = await fetchCurrentUserStrict();
      } catch (err) {
        if (!active) return;
        if (err instanceof AuthSessionError) {
          if (err.status === 403 && err.isSuspended) {
            clearClientAuthState();
            window.location.replace(
              err.suspensionId
                ? `/suspended/${err.suspensionId}`
                : "/login",
            );
            return;
          }
          if (err.status === 401) {
            await performClientLogout("/login");
            return;
          }
        }
      }

      if (!active) return;
      if (!user) {
        await performClientLogout("/login");
        return;
      }

      window.localStorage.removeItem("token");
      if (user.user?.role !== "superadmin" && !user.gym) {
        window.localStorage.setItem("isGymSetup", "false");
        router.replace("/gym-setup");
        return;
      }
      window.localStorage.setItem("isGymSetup", "true");
      connectGymRooms([user.user?._id, user.gym?._id]);

      const [evs, notifs, dir] = await Promise.all([
        fetchEvents().catch(() => []),
        fetchNotifications().catch(() => []),
        fetchSearchDirectory().catch(() => []),
      ]);
      if (!active) return;
      setUserData(user);
      setEvents(evs);
      setNotifications(notifs);
      setSearchDirectory(dir);
    };
    void loadShellData();

    const unsubscribe = subscribeGymSocketEvent((name, payload) => {
      if (!active) return;
      if (name === "account_suspended") {
        const data = (payload ?? {}) as { suspensionId?: string };
        setUserData(null);
        clearClientAuthState();
        window.location.replace(
          data.suspensionId
            ? `/suspended/${data.suspensionId}`
            : "/login",
        );
      } else if (name === "new_notification") {
        const raw = (payload ?? {}) as {
          _id?: string;
          id?: string;
          title?: string;
          message?: string;
          type?: string;
          createdAt?: string;
          route?: string | null;
          targetRoute?: string | null;
        };
        const incoming: NotificationItem = {
          id: raw._id || raw.id || `notif-${Date.now()}`,
          title: raw.title || "Notification",
          message: raw.message || "",
          timestamp: raw.createdAt || new Date().toISOString(),
          type: raw.type || "System",
          isRead: false,
          targetRoute: raw.targetRoute ?? raw.route ?? null,
        };
        setNotifications((prev) =>
          prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev],
        );
      } else if (name === "subscription_updated") {
        void fetchCurrentUserStrict()
          .then((freshUser) => {
            if (active && freshUser) {
              setUserData(freshUser);
              router.refresh();
            }
          })
          .catch(() => { });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [
    initialAuthStatus,
    initialUserData,
    router,
  ]);

  const planStatus = computePlanStatus(userData?.gym);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (
      userData &&
      userData.user?.role !== "superadmin" &&
      planStatus.requiresUpgrade &&
      pathname !== "/dashboard"
    ) {
      router.replace("/dashboard");
    }
  }, [userData, planStatus.requiresUpgrade, pathname, router]);

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await markNotificationRead(id).catch(() => { });
  };

  const handleAddEvent = async (title: string, date: string) => {
    const created = await createEvent(title, date).catch(() => null);
    setEvents((prev) => [
      ...prev,
      created ?? { id: String(Date.now()), title, date },
    ]);
  };

  return (
    <ProtectedSessionGuard onSessionRevalidated={handleSessionRevalidated}>
      <div className="flex h-screen overflow-hidden bg-[var(--background)]">
        {/* Desktop Sidebar */}
        <div className="hidden h-full lg:block">
          <Suspense fallback={<div className="h-full w-[260px] shrink-0 bg-[#161616]" />}>
            <Sidebar
              appName="FitZone"
              unreadNotifications={unreadNotifications}
              planStatus={planStatus}
              onUpgradeClick={() => setUpgradeDialogOpen(true)}
            />
          </Suspense>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-4 right-3 z-20 rounded-full p-1 text-white/70 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
              <Sidebar
                appName="FitZone"
                unreadNotifications={unreadNotifications}
                planStatus={planStatus}
                onUpgradeClick={() => setUpgradeDialogOpen(true)}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TopBar
            userData={userData}
            events={events}
            notifications={notifications}
            supportMessages={[]}
            searchDirectory={searchDirectory}
            requiresUpgrade={planStatus.requiresUpgrade}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onMarkNotificationRead={handleMarkRead}
            onAddEvent={handleAddEvent}
            onRequireUpgrade={() => setUpgradeDialogOpen(true)}
          />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>

        {/* Upgrade Required Dialog */}
        {upgradeDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#161616] p-6 text-white shadow-xl">
              <h2 className="text-lg font-bold">Upgrade Required</h2>
              <p className="mt-2 text-sm text-white/70">
                Your trial has ended. Please upgrade your plan to access this feature.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUpgradeDialogOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm text-white/60 hover:bg-white/5"
                >
                  Cancel
                </button>
                <Link
                  href="/choose-plan"
                  onClick={() => setUpgradeDialogOpen(false)}
                  className="rounded-lg bg-[#CFFF50] px-4 py-2 text-sm font-bold text-black hover:opacity-90"
                >
                  Upgrade Plan
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedSessionGuard>
  );
}
