"use client";

import { Ban, CheckCircle2, Edit2, Trash2 } from "lucide-react";
import { StickyTableHeader } from "@/components/layout/sticky-page-header";
import { RowActionMenu } from "@/components/ui/row-action-menu";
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
  onToggleSuspension: (member: Member) => void;
  onDeleteMember: (id: string) => void;
}

export function MemberListTable({
  members,
  highlightId,
  onSelectMember,
  onViewImage,
  onEditMember,
  onToggleSuspension,
  onDeleteMember,
}: MemberViewProps) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      {/* Header */}
      <StickyTableHeader className="flex items-center rounded-t-2xl border-b border-[var(--border)] bg-[var(--surface)]/95 px-6 py-4 text-[12px] font-bold tracking-[1.1px] text-[var(--muted)] backdrop-blur-sm">
        <div className="w-12 shrink-0" />
        <div className="min-w-0 flex-[3] pr-3">NAME &amp; EMAIL</div>
        <div className="min-w-0 flex-[2] pr-2">PHONE</div>
        <div className="min-w-0 flex-[2] pr-2">PLAN</div>
        <div className="min-w-0 flex-[2] pr-2">STATUS</div>
        <div className="min-w-0 flex-[2]">JOIN DATE</div>
        <div className="w-10 shrink-0" />
      </StickyTableHeader>

      {/* Rows */}
      <div className="divide-y divide-[var(--border)] rounded-b-2xl">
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

              <div className="min-w-0 flex-[2] truncate pr-2 text-[13px] text-[var(--foreground)]">
                {member.phone}
              </div>

              <div className="min-w-0 flex-[2] pr-2">
                <PlanBadge plan={member.membershipPlan} />
              </div>

              <div className="min-w-0 flex-[2] pr-2">
                <StatusBadge status={member.status} />
              </div>

              <div className="min-w-0 flex-[2] text-[13px] text-[var(--foreground)]/80">
                {formatMemberDate(member.joinDate, true)}
              </div>

              <div className="flex w-10 shrink-0 justify-end">
                <RowActionMenu
                  ariaLabel={`Actions for ${member.name}`}
                  widthClass="w-44"
                  actions={[
                    { label: "Edit", onClick: () => onEditMember(member) },
                    {
                      label:
                        member.status === "Suspended"
                          ? "Revoke Suspension"
                          : "Suspend Account",
                      icon:
                        member.status === "Suspended" ? CheckCircle2 : Ban,
                      onClick: () => onToggleSuspension(member),
                    },
                    {
                      label: "Delete",
                      destructive: true,
                      onClick: () => onDeleteMember(member.id),
                    },
                  ]}
                />
              </div>
            </div>
          );
        })}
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
  onToggleSuspension,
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
                  title={
                    member.status === "Suspended"
                      ? "Revoke Suspension"
                      : "Suspend Account"
                  }
                  onClick={() => onToggleSuspension(member)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    member.status === "Suspended"
                      ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400"
                  }`}
                >
                  {member.status === "Suspended" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Ban className="h-4 w-4" />
                  )}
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
