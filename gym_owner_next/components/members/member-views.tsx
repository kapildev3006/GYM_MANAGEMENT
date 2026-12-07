"use client";

import { useState } from "react";
import { Edit2, MoreVertical, Trash2 } from "lucide-react";
import {
  PlanBadge,
  StatusBadge,
  formatMemberDate,
  getPlanStyle,
} from "./member-badges";
import type { Member } from "@/types/member";

interface MemberViewProps {
  members: Member[];
  highlightId: string | null;
  onSelectMember: (member: Member) => void;
  onViewImage: (member: Member) => void;
  onEditMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
}

export function MemberListTable({
  members,
  highlightId,
  onSelectMember,
  onViewImage,
  onEditMember,
  onDeleteMember,
}: MemberViewProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          {/* Header */}
          <div className="flex items-center border-b border-[var(--border)] px-6 py-4 text-[12px] font-bold tracking-[1.1px] text-[var(--muted)]">
            <div className="w-12 shrink-0" />
            <div className="flex-[3]">NAME &amp; EMAIL</div>
            <div className="flex-[2]">PHONE</div>
            <div className="flex-[2]">PLAN</div>
            <div className="flex-[2]">STATUS</div>
            <div className="flex-[2]">JOIN DATE</div>
            <div className="w-10 shrink-0" />
          </div>

          {/* Rows */}
          <div className="divide-y divide-[var(--border)]">
            {members.map((member) => {
              const isHighlighted = member.id === highlightId;
              return (
                <div
                  key={member.id}
                  onClick={() => onSelectMember(member)}
                  className={`flex cursor-pointer items-center px-6 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02] ${
                    isHighlighted ? "bg-slate-800/10 dark:bg-[#CFFF50]/10" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewImage(member);
                    }}
                    className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                  >
                    {member.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (member.name[0] || "?").toUpperCase()
                    )}
                  </button>

                  <div className="min-w-0 flex-[3] pr-3">
                    <div className="truncate text-[14px] font-semibold text-[var(--foreground)]">
                      {member.name}
                    </div>
                    <div className="truncate text-[12px] text-[var(--muted)]">
                      {member.email}
                    </div>
                  </div>

                  <div className="flex-[2] truncate pr-2 text-[13px] text-[var(--foreground)]">
                    {member.phone}
                  </div>

                  <div className="flex-[2] pr-2">
                    <PlanBadge plan={member.membershipPlan} />
                  </div>

                  <div className="flex-[2] pr-2">
                    <StatusBadge status={member.status} />
                  </div>

                  <div className="flex-[2] text-[13px] text-[var(--foreground)]/80">
                    {formatMemberDate(member.joinDate, true)}
                  </div>

                  <div
                    className="relative flex w-10 shrink-0 justify-end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) =>
                          prev === member.id ? null : member.id,
                        )
                      }
                      onBlur={() => setTimeout(() => setOpenMenuId(null), 150)}
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <MoreVertical className="h-[18px] w-[18px]" />
                    </button>
                    {openMenuId === member.id && (
                      <div className="absolute top-8 right-0 z-30 w-32 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 shadow-lg">
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setOpenMenuId(null);
                            onEditMember(member);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setOpenMenuId(null);
                            onDeleteMember(member.id);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm text-red-500 hover:bg-red-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MemberCardGrid({
  members,
  highlightId,
  onSelectMember,
  onViewImage,
  onEditMember,
  onDeleteMember,
}: MemberViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
      {members.map((member) => {
        const isHighlighted = member.id === highlightId;
        const planStyle = getPlanStyle(member.membershipPlan);

        return (
          <div
            key={member.id}
            onClick={() => onSelectMember(member)}
            style={{ boxShadow: planStyle.shadowStyle }}
            className={`relative flex h-[360px] cursor-pointer flex-col overflow-hidden rounded-[24px] border bg-[var(--surface)] transition-transform duration-150 hover:scale-[1.03] ${
              isHighlighted
                ? "border-2 border-slate-800/60 bg-slate-800/5 dark:border-[#CFFF50]/60 dark:bg-[#CFFF50]/5"
                : "border-[var(--border)]/50"
            }`}
          >
            {/* Top gradient accent */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${planStyle.accentBgGradient}`}
            />

            {/* Top Section */}
            <div className="relative z-10 flex flex-col items-center p-6 text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewImage(member);
                }}
                className={`rounded-full border-2 p-1 ${planStyle.ringClasses}`}
              >
                <div
                  className={`flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full ${planStyle.avatarBgClasses}`}
                >
                  {member.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.imageUrl}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className={`text-[28px] font-bold ${planStyle.avatarTextClasses}`}>
                      {(member.name[0] || "?").toUpperCase()}
                    </span>
                  )}
                </div>
              </button>

              <h3 className="mt-4 w-full truncate text-[18px] font-bold text-[var(--foreground)]">
                {member.name}
              </h3>
              <p className="mt-1.5 w-full truncate text-[13px] text-[var(--muted)]">
                {member.email}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <PlanBadge plan={member.membershipPlan} />
                <StatusBadge status={member.status} />
              </div>
            </div>

            <div className="mt-auto border-t border-[var(--border)]/60" />

            {/* Bottom Section */}
            <div
              className="flex items-center justify-between px-5 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[var(--muted)]">Join Date</div>
                <div className="truncate text-[13px] font-bold text-[var(--foreground)]">
                  {formatMemberDate(member.joinDate, true)}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => onEditMember(member)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800/10 text-slate-800 hover:bg-slate-800/20 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50] dark:hover:bg-[#CFFF50]/20"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onDeleteMember(member.id)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
