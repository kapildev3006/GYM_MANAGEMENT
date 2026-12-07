"use client";

import { useState } from "react";
import { CreditCard, Edit2, MoreHorizontal, Trash2 } from "lucide-react";
import { resolveMediaUrl } from "@/components/trainers/trainer-styles";
import { RoleBadge, getRoleStyle } from "./staff-styles";
import type { Staff } from "@/types/staff";

interface StaffViewProps {
  staffList: Staff[];
  onSelectStaff: (staff: Staff) => void;
  onViewImage: (staff: Staff) => void;
  onViewIdProof: (url: string) => void;
  onEditStaff: (staff: Staff) => void;
  onDeleteStaff: (id: string) => void;
}

export function StaffListTable({
  staffList,
  onSelectStaff,
  onViewImage,
  onViewIdProof,
  onEditStaff,
  onDeleteStaff,
}: StaffViewProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          <div className="flex items-center border-b border-[var(--border)] px-6 py-4 text-[12px] font-bold tracking-wider text-[var(--muted)]">
            <div className="flex-[2]">NAME</div>
            <div className="flex-[2]">ROLE</div>
            <div className="flex-[2]">SHIFT</div>
            <div className="flex-[3]">CONTACT</div>
            <div className="w-12 shrink-0" />
          </div>

          <div className="divide-y divide-[var(--border)]">
            {staffList.map((staff) => {
              const resolvedPhoto = resolveMediaUrl(staff.imageUrl);
              return (
                <div
                  key={staff.id}
                  onClick={() => onSelectStaff(staff)}
                  className="flex cursor-pointer items-center px-6 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                >
                  {/* Name & Avatar */}
                  <div className="flex min-w-0 flex-[2] items-center gap-4 pr-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewImage(staff);
                      }}
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 font-bold text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                    >
                      {resolvedPhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolvedPhoto}
                          alt={staff.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        (staff.name[0] || "?").toUpperCase()
                      )}
                    </button>
                    <span className="truncate font-bold text-[var(--foreground)]">
                      {staff.name}
                    </span>
                  </div>

                  {/* Role */}
                  <div className="flex-[2] pr-3">
                    <RoleBadge role={staff.role} />
                  </div>

                  {/* Shift */}
                  <div className="flex-[2] truncate pr-3 text-sm text-[var(--foreground)]">
                    {staff.shift}
                  </div>

                  {/* Contact */}
                  <div className="min-w-0 flex-[3] pr-2">
                    {staff.phone && (
                      <div className="truncate text-[13px] text-[var(--foreground)]">
                        {staff.phone}
                      </div>
                    )}
                    {staff.email && (
                      <div className="truncate text-[12px] text-[var(--muted)]">
                        {staff.email}
                      </div>
                    )}
                    {staff.idProofUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewIdProof(staff.idProofUrl!);
                        }}
                        className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold text-blue-500 hover:underline"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>View ID Proof</span>
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div
                    className="relative flex w-12 shrink-0 justify-end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === staff.id ? null : staff.id))
                      }
                      onBlur={() => setTimeout(() => setOpenMenuId(null), 150)}
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                    {openMenuId === staff.id && (
                      <div className="absolute top-8 right-0 z-30 w-32 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 shadow-lg">
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setOpenMenuId(null);
                            onEditStaff(staff);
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
                            onDeleteStaff(staff.id);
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

export function StaffCardGrid({
  staffList,
  onSelectStaff,
  onViewImage,
  onViewIdProof,
  onEditStaff,
  onDeleteStaff,
}: StaffViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
      {staffList.map((staff) => {
        const roleStyle = getRoleStyle(staff.role);
        const resolvedPhoto = resolveMediaUrl(staff.imageUrl);

        return (
          <div
            key={staff.id}
            onClick={() => onSelectStaff(staff)}
            style={{ boxShadow: roleStyle.shadowStyle }}
            className="relative flex h-[340px] cursor-pointer flex-col overflow-hidden rounded-[24px] border border-[var(--border)]/50 bg-[var(--surface)] transition-transform duration-150 hover:scale-[1.02]"
          >
            {/* Top gradient accent */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${roleStyle.gradientClasses}`}
            />

            {/* Profile Info */}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pt-4 text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewImage(staff);
                }}
                className={`rounded-full border-2 p-1 ${roleStyle.ringClasses}`}
              >
                <div
                  className={`flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full ${roleStyle.avatarBgClasses}`}
                >
                  {resolvedPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvedPhoto}
                      alt={staff.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className={`text-[28px] font-bold ${roleStyle.avatarTextClasses}`}>
                      {(staff.name[0] || "?").toUpperCase()}
                    </span>
                  )}
                </div>
              </button>

              <h3 className="mt-4 w-full truncate text-[18px] font-bold text-[var(--foreground)]">
                {staff.name}
              </h3>
              {staff.phone && (
                <p className="mt-1.5 w-full truncate text-[13px] text-[var(--foreground)]/80">
                  {staff.phone}
                </p>
              )}
              {staff.email && (
                <p className="w-full truncate text-[12px] text-[var(--muted)]">
                  {staff.email}
                </p>
              )}
              <div className="mt-3 max-w-full">
                <RoleBadge role={staff.role} />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/60" />

            {/* Bottom Section */}
            <div
              className="flex items-center justify-between px-5 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[var(--muted)]">Shift</div>
                <div className="truncate text-[14px] font-bold text-[var(--foreground)]">
                  {staff.shift || "N/A"}
                </div>
                {staff.idProofUrl && (
                  <button
                    type="button"
                    onClick={() => onViewIdProof(staff.idProofUrl!)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-blue-500 hover:underline"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>ID Proof</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => onEditStaff(staff)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800/10 text-slate-800 hover:bg-slate-800/20 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50] dark:hover:bg-[#CFFF50]/20"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onDeleteStaff(staff.id)}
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
