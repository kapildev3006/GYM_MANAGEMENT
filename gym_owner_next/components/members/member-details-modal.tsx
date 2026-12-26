"use client";

import { useState } from "react";
import {
  Activity,
  Ban,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileQuestion,
  FileText,
  Mail,
  MapPin,
  Phone,
  User,
  X,
} from "lucide-react";
import {
  PlanBadge,
  StatusBadge,
  formatMemberDate,
  getCloudinaryDownloadUrl,
} from "./member-badges";
import type { Member, TrainerOption } from "@/types/member";

interface MemberDetailsModalProps {
  member: Member;
  trainers: TrainerOption[];
  onClose: () => void;
  onEdit: () => void;
  onToggleSuspension: (member: Member) => Promise<void> | void;
  onViewImage: (member: Member) => void;
}

export function MemberDetailsModal({
  member,
  trainers,
  onClose,
  onEdit,
  onToggleSuspension,
  onViewImage,
}: MemberDetailsModalProps) {
  const [docLightboxOpen, setDocLightboxOpen] = useState(false);
  const [suspensionBusy, setSuspensionBusy] = useState(false);
  const isSuspended = member.status === "Suspended";

  const handleSuspensionAction = async () => {
    if (suspensionBusy) return;
    setSuspensionBusy(true);
    try {
      await onToggleSuspension(member);
    } finally {
      setSuspensionBusy(false);
    }
  };

  const trainerName = member.trainerId
    ? trainers.find((t) => t.id === member.trainerId)?.name || "Unknown"
    : "None";

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-bold text-[var(--foreground)]">
              Member Details
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Edit Member"
                onClick={onEdit}
                className="rounded-lg p-2 text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Edit3 className="h-5 w-5" />
              </button>
              <button
                type="button"
                title="Close"
                onClick={onClose}
                className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Profile Avatar & Name */}
          <div className="mt-6 flex flex-col items-center">
            <button
              type="button"
              onClick={() => onViewImage(member)}
              className="flex h-[100px] w-[100px] items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10"
            >
              {member.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={member.imageUrl}
                  alt={member.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-slate-800 dark:text-[#CFFF50]" />
              )}
            </button>
            <h3 className="mt-4 text-[22px] font-bold text-[var(--foreground)]">
              {member.name}
            </h3>
            <div className="mt-3">
              <button
                type="button"
                disabled={suspensionBusy}
                onClick={() => void handleSuspensionAction()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:opacity-60 ${
                  isSuspended
                    ? "bg-emerald-600 text-white hover:opacity-90"
                    : "border border-red-500 text-red-500 hover:bg-red-500/10"
                }`}
              >
                {isSuspended ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {suspensionBusy ? "Updating..." : "Revoke Suspension"}
                    </span>
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4" />
                    <span>
                      {suspensionBusy ? "Updating..." : "Suspend Account"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Info Grid */}
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<Mail className="h-4 w-4" />}
                label="Email"
                value={
                  <span className="break-all text-[14px] font-bold">
                    {member.email}
                  </span>
                }
              />
              <InfoItem
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={
                  <span className="text-[14px] font-bold">
                    {member.phone || "N/A"}
                  </span>
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<CalendarDays className="h-4 w-4" />}
                label="Date of Birth"
                value={
                  <span className="text-[14px] font-bold">
                    {formatMemberDate(member.dob, false)}
                  </span>
                }
              />
              <InfoItem
                icon={<MapPin className="h-4 w-4" />}
                label="Address"
                value={
                  <span className="text-[14px] font-bold">
                    {member.address || "N/A"}
                  </span>
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<User className="h-4 w-4" />}
                label="Trainer"
                value={<span className="text-[14px] font-bold">{trainerName}</span>}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<CreditCard className="h-4 w-4" />}
                label="Plan"
                value={<PlanBadge plan={member.membershipPlan} />}
              />
              <InfoItem
                icon={<Activity className="h-4 w-4" />}
                label="Status"
                value={<StatusBadge status={member.status} roundedFull />}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<Calendar className="h-4 w-4" />}
                label="Join Date"
                value={
                  <span className="text-[14px] font-bold">
                    {formatMemberDate(member.joinDate, false)}
                  </span>
                }
              />
              <InfoItem
                icon={<CalendarClock className="h-4 w-4" />}
                label="Expiry Date"
                value={
                  <span className="text-[14px] font-bold">
                    {formatMemberDate(member.expiryDate, false)}
                  </span>
                }
              />
            </div>
          </div>

          <div className="my-6 border-t border-[var(--border)]" />

          {/* ID Document */}
          <div>
            <h4 className="mb-3 text-sm font-bold text-[var(--foreground)]">
              ID Document
            </h4>
            {member.documentUrl ? (
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-2">
                <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-lg bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
                  <FileText className="h-7 w-7" />
                </div>
                <span className="flex-1 text-sm font-bold text-[var(--foreground)]">
                  ID Document
                </span>
                <button
                  type="button"
                  title="View"
                  onClick={() => setDocLightboxOpen(true)}
                  className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Eye className="h-[18px] w-[18px]" />
                </button>
                <a
                  href={getCloudinaryDownloadUrl(member.documentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download"
                  className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Download className="h-[18px] w-[18px]" />
                </a>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/50 p-6 text-center">
                <FileQuestion className="h-8 w-8 text-gray-400" />
                <p className="mt-3 text-sm text-gray-400">
                  ID Document not uploaded
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {docLightboxOpen && member.documentUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDocLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setDocLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10"
          >
            <X className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={member.documentUrl}
            alt="ID Document"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-slate-800/10 p-2 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-[var(--muted)]">{label}</div>
        <div className="mt-0.5 text-[var(--foreground)]">{value}</div>
      </div>
    </div>
  );
}

export function FullMemberImageModal({
  member,
  onClose,
}: {
  member: Member;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div className="flex h-[280px] w-[280px] items-center justify-center overflow-hidden rounded-full bg-slate-800 dark:bg-[#CFFF50]">
        {member.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.imageUrl}
            alt={member.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-[100px] font-bold text-white dark:text-black">
            {(member.name[0] || "?").toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
}
