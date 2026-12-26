"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  CalendarPlus,
  ChevronDown,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { logoutApi } from "@/lib/api";
import { env } from "@/lib/env";
import { formatTimeAgo } from "@/lib/plan-status";
import { disconnectGymSocket } from "@/lib/socket";
import type {
  EventItem,
  NotificationItem,
  SearchEntity,
  SupportMessageItem,
  UserData,
} from "@/types/dashboard";

interface TopBarProps {
  userData: UserData | null;
  events: EventItem[];
  notifications: NotificationItem[];
  supportMessages: SupportMessageItem[];
  searchDirectory: SearchEntity[];
  requiresUpgrade: boolean;
  onOpenMobileMenu: () => void;
  onMarkNotificationRead: (id: string) => void;
  onAddEvent: (title: string, date: string) => Promise<void>;
  onRequireUpgrade: () => void;
}

type OpenMenu = "notifications" | "messages" | "events" | "profile" | null;
type MobileDialog = "search" | "notifications" | "messages" | "events" | null;

export function TopBar({
  userData,
  events,
  notifications,
  supportMessages,
  searchDirectory,
  requiresUpgrade,
  onOpenMobileMenu,
  onMarkNotificationRead,
  onAddEvent,
  onRequireUpgrade,
}: TopBarProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileDialog, setMobileDialog] = useState<MobileDialog>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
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

  const userName = userData?.user?.name || "";
  const userRole = userData?.user?.role === "superadmin" ? "Superadmin" : "Gym Owner";
  const rawImage = (userData?.user?.profileImage || "").replace(/\\/g, "/");
  const profileImage = rawImage
    ? rawImage.startsWith("http")
      ? rawImage
      : `${env.socketUrl}${rawImage.startsWith("/") ? "" : "/"}${rawImage}`
    : "";

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const incomingMessages = supportMessages.filter((m) => !m.isSentByMe);
  const unreadMessages = incomingMessages.filter((m) => !m.isRead).length;

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchDirectory.filter((item) => item.name.toLowerCase().includes(q)).slice(0, 8);
  }, [searchQuery, searchDirectory]);

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate.trim()) return;
    setSavingEvent(true);
    try {
      await onAddEvent(eventTitle.trim(), eventDate.trim());
      setEventTitle("");
      setEventDate("");
      setEventModalOpen(false);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleLogout = async () => {
    await logoutApi();
    window.localStorage.removeItem("token");
    window.localStorage.removeItem("isGymSetup");
    disconnectGymSocket();
    router.push("/login");
  };

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="rounded-lg p-2 text-[var(--foreground)] hover:bg-black/5 lg:hidden dark:hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[18px] font-bold text-[var(--foreground)] sm:text-[24px]">
              Hello{userName ? `, ${userName}` : ""}! 👋
            </h1>
            <p className="hidden truncate text-[14px] text-[var(--muted)] sm:block">
              Here&apos;s what&apos;s happening with your gym today.
            </p>
          </div>
        </div>

        <div ref={actionsRef} className="flex items-center gap-3">
          {/* Desktop Search */}
          <div className="relative hidden xl:block">
            <div className="flex h-[44px] w-[320px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4">
              <Search className="mr-2.5 h-[18px] w-[18px] text-[var(--muted)]/70" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search members..."
                className="w-full bg-transparent text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)]/60 focus:outline-none"
              />
            </div>

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute top-[50px] left-0 z-40 max-h-[250px] w-[320px] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 shadow-lg">
                {filteredSearch.length === 0 ? (
                  <div className="px-4 py-3 text-[13px] text-[var(--muted)]">
                    No results found
                  </div>
                ) : (
                  filteredSearch.map((item) => (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(item.route);
                      }}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span>{item.name}</span>
                      <span className="text-[11px] text-[var(--muted)]">{item.kind}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative hidden sm:block">
            <IconCircleButton
              label="Notifications"
              badgeCount={unreadNotifications}
              onClick={() =>
                setOpenMenu((prev) => (prev === "notifications" ? null : "notifications"))
              }
            >
              <Bell className="h-5 w-5" />
            </IconCircleButton>

            {openMenu === "notifications" && (
              <div className="absolute top-[50px] right-0 z-40 w-[320px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg">
                <div className="border-b border-[var(--border)] px-4 py-3 text-[14px] font-bold">
                  Notifications
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[var(--muted)]">
                      No notifications
                    </div>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          if (requiresUpgrade) {
                            onRequireUpgrade();
                            return;
                          }
                          if (!n.isRead) onMarkNotificationRead(n.id);
                          if (n.targetRoute) router.push(n.targetRoute);
                        }}
                        className={`flex w-full items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 ${
                          n.isRead ? "" : "bg-slate-800/5 dark:bg-[#CFFF50]/5"
                        }`}
                      >
                        <div className="rounded-full bg-slate-800/10 p-2 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                          <Bell className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-[13px] ${
                              n.isRead ? "font-normal" : "font-semibold"
                            }`}
                          >
                            {n.title}
                          </div>
                          <div className="mt-1 text-[11px] text-[var(--muted)]">
                            {formatTimeAgo(n.timestamp)}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/notifications");
                  }}
                  className="block w-full py-3 text-center text-[13px] font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  View All Notifications
                </button>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="relative hidden sm:block">
            <IconCircleButton
              label="Messages"
              badgeCount={unreadMessages}
              onClick={() => setOpenMenu((prev) => (prev === "messages" ? null : "messages"))}
            >
              <Mail className="h-5 w-5" />
            </IconCircleButton>

            {openMenu === "messages" && (
              <div className="absolute top-[50px] right-0 z-40 w-[320px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg">
                <div className="border-b border-[var(--border)] px-4 py-3 text-[14px] font-bold">
                  Messages
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {incomingMessages.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[var(--muted)]">
                      No recent messages
                    </div>
                  ) : (
                    incomingMessages.slice(0, 5).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          if (requiresUpgrade) onRequireUpgrade();
                          else router.push(`/support?messageId=${m.id}`);
                        }}
                        className="flex w-full items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800/15 text-[14px] font-bold text-slate-800 dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
                          {(m.sender[0] || "M").toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold">{m.sender}</span>
                            <span className="text-[11px] text-[var(--muted)]">{m.time}</span>
                          </div>
                          <p className="mt-1 truncate text-[12px] text-[var(--muted)]">
                            {m.content}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/support");
                  }}
                  className="block w-full py-3 text-center text-[13px] font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  Open Support Chat
                </button>
              </div>
            )}
          </div>

          {/* Upcoming Events Calendar */}
          <div className="relative hidden xl:block">
            <IconCircleButton
              label="Upcoming Events"
              badgeCount={events.length}
              onClick={() => setOpenMenu((prev) => (prev === "events" ? null : "events"))}
            >
              <Calendar className="h-5 w-5" />
            </IconCircleButton>

            {openMenu === "events" && (
              <div className="absolute top-[50px] right-0 z-40 w-[320px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg">
                <div className="border-b border-[var(--border)] px-4 py-3 text-[14px] font-bold">
                  Upcoming Events
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {events.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[var(--muted)]">
                      No upcoming events
                    </div>
                  ) : (
                    events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3"
                      >
                        <div className="rounded-full bg-orange-500/10 p-2 text-orange-500">
                          <Calendar className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold">{ev.title}</div>
                          <div className="mt-1 text-[11px] text-[var(--muted)]">{ev.date}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else setEventModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 py-3 text-[13px] font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Event</span>
                </button>
              </div>
            )}
          </div>

          {/* Dark Mode Toggle */}
          <div className="hidden xl:block">
            <IconCircleButton label="Toggle theme" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </IconCircleButton>
          </div>

          {/* Profile Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === "profile" ? null : "profile"))}
              className="relative flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 pr-2 transition-transform duration-150 hover:scale-[1.02]"
            >
              {unreadNotifications + unreadMessages > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-[var(--surface)] sm:hidden" />
              )}
              {profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImage}
                  alt={userName || "Profile"}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800/15 text-[12px] font-bold text-slate-800 dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
                  {(userName[0] || "U").toUpperCase()}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <div className="text-[13px] leading-tight font-bold">
                  {userName || "Gym Owner"}
                </div>
                <div className="text-[11px] leading-tight text-[var(--muted)]">{userRole}</div>
              </div>
              <ChevronDown className="hidden h-4 w-4 text-[var(--muted)] sm:block" />
            </button>

            {openMenu === "profile" && (
              <div className="absolute top-[50px] right-0 z-40 w-56 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setMobileDialog("search");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 xl:hidden dark:hover:bg-white/5"
                >
                  <Search className="h-4 w-4 text-[var(--muted)]" />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setMobileDialog("notifications");
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 sm:hidden dark:hover:bg-white/5"
                >
                  <span className="flex items-center gap-3">
                    <Bell className="h-4 w-4 text-[var(--muted)]" />
                    <span>Notifications</span>
                  </span>
                  {unreadNotifications > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setMobileDialog("messages");
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 sm:hidden dark:hover:bg-white/5"
                >
                  <span className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-[var(--muted)]" />
                    <span>Messages</span>
                  </span>
                  {unreadMessages > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                      {unreadMessages}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setMobileDialog("events");
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 xl:hidden dark:hover:bg-white/5"
                >
                  <span className="flex items-center gap-3">
                    <CalendarPlus className="h-4 w-4 text-[var(--muted)]" />
                    <span>Calendar &amp; Events</span>
                  </span>
                  {events.length > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-800/15 px-1.5 text-[10px] font-bold text-[var(--foreground)] dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
                      {events.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    toggleTheme();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 xl:hidden dark:hover:bg-white/5"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 text-[var(--muted)]" />
                  ) : (
                    <Moon className="h-4 w-4 text-[var(--muted)]" />
                  )}
                  <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                </button>
                <div className="my-1 border-t border-[var(--border)] xl:hidden" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/profile");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <User className="h-4 w-4 text-[var(--muted)]" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/settings");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Settings className="h-4 w-4 text-[var(--muted)]" />
                  <span>Settings</span>
                </button>
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium text-red-500 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Quick Panel Dialogs */}
      {mobileDialog && (
        <div
          onClick={() => setMobileDialog(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h2 className="text-[15px] font-bold text-[var(--foreground)]">
                {mobileDialog === "search"
                  ? "Search"
                  : mobileDialog === "notifications"
                    ? "Notifications"
                    : mobileDialog === "messages"
                      ? "Messages"
                      : "Upcoming Events"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setMobileDialog(null)}
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mobileDialog === "search" && (
              <div className="p-4">
                <div className="flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5">
                  <Search className="mr-2.5 h-4 w-4 text-[var(--muted)]" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search members, trainers, plans..."
                    className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
                  />
                </div>
                <div className="mt-3 max-h-64 overflow-y-auto">
                  {searchQuery.trim().length === 0 ? (
                    <div className="py-6 text-center text-xs text-[var(--muted)]">
                      Type a name to search across your gym
                    </div>
                  ) : filteredSearch.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[var(--muted)]">
                      No results found
                    </div>
                  ) : (
                    filteredSearch.map((item) => (
                      <button
                        key={`${item.kind}-${item.id}`}
                        type="button"
                        onClick={() => {
                          setMobileDialog(null);
                          setSearchQuery("");
                          router.push(item.route);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="ml-2 text-xs text-[var(--muted)]">{item.kind}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {mobileDialog === "notifications" && (
              <>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                      No notifications
                    </div>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setMobileDialog(null);
                          if (requiresUpgrade) {
                            onRequireUpgrade();
                            return;
                          }
                          if (!n.isRead) onMarkNotificationRead(n.id);
                          if (n.targetRoute) router.push(n.targetRoute);
                        }}
                        className={`flex w-full items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5 ${
                          n.isRead ? "" : "bg-slate-800/5 dark:bg-[#CFFF50]/5"
                        }`}
                      >
                        <div className="rounded-full bg-slate-800/10 p-2 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                          <Bell className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={`truncate text-sm ${n.isRead ? "font-normal" : "font-semibold"}`}>
                            {n.title}
                          </div>
                          <div className="mt-1 text-xs text-[var(--muted)]">
                            {formatTimeAgo(n.timestamp)}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDialog(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/notifications");
                  }}
                  className="block w-full border-t border-[var(--border)] py-3 text-center text-sm font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  View All Notifications
                </button>
              </>
            )}

            {mobileDialog === "messages" && (
              <>
                <div className="max-h-72 overflow-y-auto">
                  {incomingMessages.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                      No recent messages
                    </div>
                  ) : (
                    incomingMessages.slice(0, 8).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMobileDialog(null);
                          if (requiresUpgrade) onRequireUpgrade();
                          else router.push(`/support?messageId=${m.id}`);
                        }}
                        className="flex w-full items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3 text-left hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800/15 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
                          {(m.sender[0] || "M").toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{m.sender}</span>
                            <span className="text-xs text-[var(--muted)]">{m.time}</span>
                          </div>
                          <p className="mt-1 truncate text-xs text-[var(--muted)]">{m.content}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDialog(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else router.push("/support");
                  }}
                  className="block w-full border-t border-[var(--border)] py-3 text-center text-sm font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  Open Support Chat
                </button>
              </>
            )}

            {mobileDialog === "events" && (
              <>
                <div className="max-h-72 overflow-y-auto">
                  {events.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                      No upcoming events
                    </div>
                  ) : (
                    events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start gap-3 border-b border-[var(--border)]/60 px-4 py-3"
                      >
                        <div className="rounded-full bg-orange-500/10 p-2 text-orange-500">
                          <Calendar className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold">{ev.title}</div>
                          <div className="mt-1 text-xs text-[var(--muted)]">{ev.date}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDialog(null);
                    if (requiresUpgrade) onRequireUpgrade();
                    else setEventModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 border-t border-[var(--border)] py-3 text-sm font-bold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Event</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add Upcoming Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEvent}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold">Add Upcoming Event</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">Event Title</label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">
                  Date &amp; Time (e.g., Tomorrow, 10:00 AM)
                </label>
                <input
                  type="text"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-lg px-4 py-2 text-sm text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEvent}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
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

function IconCircleButton({
  children,
  badgeCount,
  label,
  onClick,
}: {
  children: React.ReactNode;
  badgeCount?: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="relative rounded-full border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--foreground)] transition-transform duration-150 hover:scale-110"
    >
      {children}
      {(badgeCount ?? 0) > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {badgeCount}
        </span>
      )}
    </button>
  );
}
