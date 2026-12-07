"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import {
  createEvent,
  fetchCurrentUser,
  fetchEvents,
  fetchNotifications,
  fetchSearchDirectory,
  markNotificationRead,
} from "@/lib/api";
import { computePlanStatus } from "@/lib/plan-status";
import { PREVIEW_EVENTS, PREVIEW_NOTIFICATIONS, PREVIEW_USER } from "@/lib/preview-data";
import type { EventItem, NotificationItem, SearchEntity, UserData } from "@/types/dashboard";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchDirectory, setSearchDirectory] = useState<SearchEntity[]>([]);

  useEffect(() => {
    let active = true;
    const loadShellData = async () => {
      const token = window.localStorage.getItem("token");
      if (!token) {
        if (!active) return;
        setUserData(PREVIEW_USER);
        setEvents(PREVIEW_EVENTS);
        setNotifications(PREVIEW_NOTIFICATIONS);
        return;
      }

      const [user, evs, notifs, dir] = await Promise.all([
        fetchCurrentUser().catch(() => null),
        fetchEvents().catch(() => []),
        fetchNotifications().catch(() => []),
        fetchSearchDirectory().catch(() => []),
      ]);
      if (!active) return;
      setUserData(user ?? PREVIEW_USER);
      setEvents(evs);
      setNotifications(notifs);
      setSearchDirectory(dir);
    };
    loadShellData();
    return () => {
      active = false;
    };
  }, []);

  const planStatus = computePlanStatus(userData?.gym);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await markNotificationRead(id).catch(() => {});
  };

  const handleAddEvent = async (title: string, date: string) => {
    const created = await createEvent(title, date).catch(() => null);
    setEvents((prev) => [
      ...prev,
      created ?? { id: String(Date.now()), title, date },
    ]);
  };

  return (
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
  );
}
