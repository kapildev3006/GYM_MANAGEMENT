"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  ChevronDown,
  DollarSign,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plus,
  Search,
  Server,
  Settings,
  Sun,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { logoutSuperadminApi } from "@/lib/api";
import type {
  SuperadminEvent,
  SuperadminGymSearchItem,
  SuperadminNotification,
  SuperadminProfile,
} from "@/types/superadmin";

interface TopBarProps {
  profile: SuperadminProfile;
  notifications: SuperadminNotification[];
  events: SuperadminEvent[];
  gymsDirectory: SuperadminGymSearchItem[];
  onOpenMobileMenu: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onAddEvent: (
    title: string,
    description: string,
    date: string,
    color: string,
  ) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

type OpenMenu = "notifications" | "messages" | "events" | "profile" | null;

const EVENT_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EF4444"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.slice(0, 2) || "SA").toUpperCase();
}

export function TopBar({
  profile,
  notifications,
  events,
  gymsDirectory,
  onOpenMobileMenu,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onAddEvent,
  onDeleteEvent,
}: TopBarProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventColor, setEventColor] = useState(EVENT_COLORS[0]);
  const [savingEvent, setSavingEvent] = useState(false);

  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const supportNotifications = notifications.filter(
    (n) => !n.isRead && n.type === "support",
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return gymsDirectory
      .filter(
        (g) =>
          g.gymName.toLowerCase().includes(q) ||
          g.ownerName.toLowerCase().includes(q) ||
          (g.email?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 6);
  }, [gymsDirectory, searchQuery]);

  const handleLogout = async () => {
    await logoutSuperadminApi();
    window.localStorage.removeItem("token");
    setOpenMenu(null);
    router.push("/login");
    router.refresh();
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    setSavingEvent(true);
    try {
      await onAddEvent(
        eventTitle.trim(),
        eventDesc.trim(),
        eventDate,
        eventColor,
      );
      setEventTitle("");
      setEventDesc("");
      setEventDate("");
      setEventModalOpen(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const renderNotificationIcon = (
    type: SuperadminNotification["type"],
  ) => {
    switch (type) {
      case "registration":
        return (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
            <UserPlus className="h-3.5 w-3.5" />
          </span>
        );
      case "payment":
        return (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
            <DollarSign className="h-3.5 w-3.5" />
          </span>
        );
      case "support":
        return (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-500/10 text-purple-500">
            <LifeBuoy className="h-3.5 w-3.5" />
          </span>
        );
      default:
        return (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
            <Server className="h-3.5 w-3.5" />
          </span>
        );
    }
  };

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-5 pt-6 pb-3 lg:px-8 lg:pt-8 lg:pb-4">
        {/* Left: Hamburger + Greeting */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--foreground)] lg:text-[22px]">
              Hello{profile.fullName ? `, ${profile.fullName}` : ""}! 👋
            </h1>
            <p className="hidden truncate text-[13px] text-[var(--muted)] md:block">
              Here&apos;s what&apos;s happening on the platform today.
            </p>
          </div>
        </div>

        {/* Right: Search + Icons + Profile */}
        <div ref={actionsRef} className="flex items-center gap-2.5 sm:gap-3">
          {/* Desktop Search */}
          <div className="relative hidden md:block">
            <div className="flex h-10 w-[240px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4">
              <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search gyms, owners..."
                className="w-full bg-transparent text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              />
            </div>

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
                {searchResults.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[var(--muted)]">
                    No matching gyms found
                  </p>
                ) : (
                  searchResults.map((gym) => (
                    <button
                      key={gym.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(`/gyms/${gym.id}`);
                      }}
                      className="flex w-full flex-col px-4 py-2.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span className="text-[13px] font-semibold text-[var(--foreground)]">
                        {gym.gymName}
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">
                        Owner: {gym.ownerName}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu(
                  openMenu === "notifications" ? null : "notifications",
                )
              }
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-transform hover:scale-105 hover:text-[var(--foreground)]"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {unreadNotifications}
                </span>
              )}
            </button>

            {openMenu === "notifications" && (
              <div className="fixed inset-x-3 top-[72px] z-40 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                  <span className="text-sm font-bold text-[var(--foreground)]">
                    Notifications
                  </span>
                  {unreadNotifications > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-medium text-blue-500 hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <p className="border-b border-[var(--border)] px-4 py-1.5 text-[11px] italic text-[var(--muted)]">
                  Note: Notifications are auto-deleted after 2 days.
                </p>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[var(--muted)]">
                      No notifications yet
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkNotificationRead(n.id);
                          setOpenMenu(null);
                          if (n.route) router.push(n.route);
                        }}
                        className="flex w-full items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3 text-left last:border-b-0 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        {renderNotificationIcon(n.type)}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`truncate text-xs ${n.isRead ? "font-normal" : "font-bold"} text-[var(--foreground)]`}
                            >
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--muted)]">
                            {n.message}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Support Messages Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu(openMenu === "messages" ? null : "messages")
              }
              aria-label="Support Messages"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-transform hover:scale-105 hover:text-[var(--foreground)]"
            >
              <Mail className="h-4 w-4" />
              {supportNotifications.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {supportNotifications.length}
                </span>
              )}
            </button>

            {openMenu === "messages" && (
              <div className="fixed inset-x-3 top-[72px] z-40 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-72">
                <div className="border-b border-[var(--border)] px-4 py-3">
                  <span className="text-sm font-bold text-[var(--foreground)]">
                    Support Tickets
                  </span>
                </div>
                <div className="p-3">
                  {supportNotifications.length === 0 ? (
                    <p className="py-3 text-center text-xs text-[var(--muted)]">
                      No unread tickets
                    </p>
                  ) : (
                    supportNotifications.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          router.push("/support");
                        }}
                        className="mb-1 flex w-full flex-col rounded-lg px-2 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span className="text-xs font-bold text-[var(--foreground)]">
                          {item.title}
                        </span>
                        <span className="truncate text-[11px] text-[var(--muted)]">
                          {item.message}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    router.push("/support");
                  }}
                  className="w-full border-t border-[var(--border)] py-2.5 text-center text-xs font-semibold text-blue-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  View all tickets
                </button>
              </div>
            )}
          </div>

          {/* Calendar Dropdown */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() =>
                setOpenMenu(openMenu === "events" ? null : "events")
              }
              aria-label="Calendar"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-transform hover:scale-105 hover:text-[var(--foreground)]"
            >
              <Calendar className="h-4 w-4" />
            </button>

            {openMenu === "events" && (
              <div className="fixed inset-x-3 top-[72px] z-40 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80">
                <div className="border-b border-[var(--border)] px-4 py-3">
                  <span className="text-sm font-bold text-[var(--foreground)]">
                    Upcoming Events
                  </span>
                </div>
                <div className="max-h-64 divide-y divide-[var(--border)] overflow-y-auto">
                  {events.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[var(--muted)]">
                      No upcoming events
                    </p>
                  ) : (
                    events.map((ev) => {
                      const d = new Date(ev.date);
                      const day = Number.isNaN(d.getTime()) ? "—" : d.getDate();
                      const month = Number.isNaN(d.getTime())
                        ? ""
                        : d.toLocaleString("en-US", { month: "short" });
                      return (
                        <div
                          key={ev.id}
                          className="flex items-center gap-3 px-4 py-2.5"
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg text-center"
                            style={{
                              backgroundColor: `${ev.color}1A`,
                              color: ev.color,
                            }}
                          >
                            <span className="text-xs font-bold leading-none">
                              {day}
                            </span>
                            <span className="text-[10px] leading-tight">
                              {month}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-[var(--foreground)]">
                              {ev.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--muted)]">
                              {ev.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void onDeleteEvent(ev.id)}
                            aria-label={`Delete ${ev.title}`}
                            className="p-1 text-red-500 hover:opacity-80"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setEventModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1 border-t border-[var(--border)] py-2.5 text-xs font-bold text-blue-500 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add New Event</span>
                </button>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-transform hover:scale-105 hover:text-[var(--foreground)] md:flex"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu(openMenu === "profile" ? null : "profile")
              }
              className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 transition-colors hover:border-[#F59E0B]/60"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--foreground)] text-[10px] font-bold text-[var(--surface)]">
                {profile.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.profileImage}
                    alt={profile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(profile.fullName)
                )}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-bold leading-tight text-[var(--foreground)]">
                  {profile.fullName}
                </p>
                <p className="text-[10px] leading-tight text-[var(--muted)]">
                  {profile.role}
                </p>
              </div>
              <ChevronDown className="hidden h-3.5 w-3.5 text-[var(--muted)] sm:block" />
            </button>

            {openMenu === "profile" && (
              <div className="absolute right-0 z-40 mt-2 w-48 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 md:hidden dark:hover:bg-white/5"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                  <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    router.push("/profile");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <User className="h-4 w-4" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    router.push("/settings");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </button>
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left text-xs font-medium text-red-500 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Add Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEvent}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold text-[var(--foreground)]">
              Add Platform Event
            </h2>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Event title"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              />
              <input
                type="text"
                value={eventDesc}
                onChange={(e) => setEventDesc(e.target.value)}
                placeholder="Description (optional)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              />
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              />
              <div className="flex items-center gap-2 pt-1">
                {EVENT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEventColor(hex)}
                    aria-label={`Select color ${hex}`}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      eventColor === hex ? "scale-110 ring-2 ring-black dark:ring-white" : ""
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEvent}
                className="rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-bold text-black hover:opacity-90 disabled:opacity-60"
              >
                {savingEvent ? "Saving..." : "Save Event"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
