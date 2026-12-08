"use client";

import { Suspense, useEffect, useState } from "react";
import { X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import {
  createSuperadminEvent,
  deleteSuperadminEvent,
  fetchSuperadminEvents,
  fetchSuperadminGymsSearch,
  fetchSuperadminNotifications,
  fetchSuperadminProfile,
  markAllSuperadminNotificationsRead,
  markSuperadminNotificationRead,
} from "@/lib/api";
import {
  PREVIEW_EVENTS,
  PREVIEW_GYM_SEARCH,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_SUPERADMIN_PROFILE,
} from "@/lib/preview-data";
import type {
  SuperadminEvent,
  SuperadminGymSearchItem,
  SuperadminNotification,
  SuperadminProfile,
} from "@/types/superadmin";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<SuperadminProfile>(
    PREVIEW_SUPERADMIN_PROFILE,
  );
  const [notifications, setNotifications] = useState<SuperadminNotification[]>(
    PREVIEW_NOTIFICATIONS,
  );
  const [events, setEvents] = useState<SuperadminEvent[]>(PREVIEW_EVENTS);
  const [gymsDirectory, setGymsDirectory] =
    useState<SuperadminGymSearchItem[]>(PREVIEW_GYM_SEARCH);

  useEffect(() => {
    let active = true;
    const loadShellData = async () => {
      const token = window.localStorage.getItem("token");
      if (!token) return;

      const [prof, notifs, evs, gyms] = await Promise.all([
        fetchSuperadminProfile().catch(() => null),
        fetchSuperadminNotifications().catch(() => null),
        fetchSuperadminEvents().catch(() => null),
        fetchSuperadminGymsSearch().catch(() => null),
      ]);
      if (!active) return;
      if (prof) setProfile(prof);
      if (notifs) setNotifications(notifs);
      if (evs) setEvents(evs);
      if (gyms) setGymsDirectory(gyms);
    };

    void loadShellData();
    const handleProfileUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<SuperadminProfile>;
      if (customEvent.detail) {
        setProfile(customEvent.detail);
      }
    };
    window.addEventListener("superadmin-profile-updated", handleProfileUpdated);
    return () => {
      active = false;
      window.removeEventListener(
        "superadmin-profile-updated",
        handleProfileUpdated,
      );
    };
  }, []);

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    await markSuperadminNotificationRead(id).catch(() => {});
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await markAllSuperadminNotificationsRead().catch(() => {});
  };

  const handleAddEvent = async (
    title: string,
    description: string,
    date: string,
    color: string,
  ) => {
    const token = window.localStorage.getItem("token");
    if (!token) {
      setEvents((prev) => [
        ...prev,
        { id: `local-${Date.now()}`, title, description, date, color },
      ]);
      return;
    }
    const created = await createSuperadminEvent(
      title,
      description,
      date,
      color,
    );
    setEvents((prev) => [...prev, created]);
  };

  const handleDeleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await deleteSuperadminEvent(id).catch(() => {});
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      {/* Desktop & Tablet Sidebar */}
      <div className="hidden h-full md:block">
        <Suspense
          fallback={<div className="h-full w-20 shrink-0 bg-[#161616] lg:w-[260px]" />}
        >
          <Sidebar compact />
        </Suspense>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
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
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          profile={profile}
          notifications={notifications}
          events={events}
          gymsDirectory={gymsDirectory}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onMarkNotificationRead={(id) => void handleMarkRead(id)}
          onMarkAllNotificationsRead={() => void handleMarkAllRead()}
          onAddEvent={handleAddEvent}
          onDeleteEvent={handleDeleteEvent}
        />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
