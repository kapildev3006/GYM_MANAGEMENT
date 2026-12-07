"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, MessageSquare, Search, User } from "lucide-react";
import type { SupportChatMember } from "@/types/support";

interface MemberSupportPanelProps {
  members: SupportChatMember[];
  activeMemberId: string | null;
  onOpenChat: (member: SupportChatMember) => void;
}

export function MemberSupportPanel({
  members,
  activeMemberId,
  onOpenChat,
}: MemberSupportPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
  }, [members, searchQuery]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-6 py-4">
        <div className="flex w-full items-center rounded-xl border border-[var(--border)] bg-[var(--background)]/60 px-3.5 py-2 sm:w-[320px]">
          <Search className="mr-2.5 h-4 w-4 shrink-0 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tickets by member name or email..."
            className="w-full bg-transparent text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <span className="rounded-full bg-[var(--foreground)]/[0.06] px-3 py-1 text-xs font-medium text-[var(--muted)]">
          {filteredMembers.length}{" "}
          {filteredMembers.length === 1 ? "Ticket" : "Tickets"}
        </span>
      </div>

      {/* Table / Card List */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {filteredMembers.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center p-8 text-center text-sm text-[var(--muted)]">
            {members.length === 0
              ? "No members have messaged yet."
              : "No matching tickets found."}
          </div>
        ) : (
          <>
            {/* Desktop Ticket Table */}
            <div className="hidden md:block">
              <div className="grid grid-cols-[minmax(220px,2fr)_minmax(130px,1fr)_minmax(110px,1fr)_140px] items-center gap-4 border-b border-[var(--border)] bg-[var(--foreground)]/[0.02] px-6 py-3 text-xs font-bold text-[var(--muted)]">
                <span>Member</span>
                <span>Channel</span>
                <span>Status</span>
                <span className="text-right">Action</span>
              </div>

              <div className="divide-y divide-[var(--border)]/60">
                {filteredMembers.map((member) => {
                  const isActive = activeMemberId === member.id;
                  return (
                    <div
                      key={member.id}
                      onClick={() => onOpenChat(member)}
                      className={`grid cursor-pointer grid-cols-[minmax(220px,2fr)_minmax(130px,1fr)_minmax(110px,1fr)_140px] items-center gap-4 px-6 py-4 transition-colors hover:bg-[var(--foreground)]/[0.03] ${
                        isActive
                          ? "bg-slate-800/[0.06] dark:bg-[#CFFF50]/10"
                          : ""
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative shrink-0">
                          {member.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={member.imageUrl}
                              alt={member.name}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800/10 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                              <User className="h-4 w-4" />
                            </div>
                          )}
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-emerald-500"
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--foreground)]">
                            {member.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                          <MessageSquare className="h-3.5 w-3.5" />
                          Direct Chat
                        </span>
                      </div>

                      <div>
                        <span className="inline-block rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {member.status || "Open"}
                        </span>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenChat(member);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
                        >
                          <span>Open Chat</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Ticket Cards */}
            <div className="space-y-3 p-4 md:hidden">
              {filteredMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onOpenChat(member)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:bg-[var(--foreground)]/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {member.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--foreground)]">
                        {member.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#CFFF50] dark:text-black">
                    Chat
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
