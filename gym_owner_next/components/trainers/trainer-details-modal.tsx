"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  CalendarDays,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Phone,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { formatMemberDate } from "@/components/members/member-badges";
import { resolveMediaUrl } from "./trainer-styles";
import type { Trainer } from "@/types/trainer";

interface TrainerDetailsModalProps {
  trainer: Trainer;
  onClose: () => void;
  onEdit: () => void;
  onRemoveCertificate: (trainer: Trainer, certUrl: string) => Promise<void>;
}

export function TrainerDetailsModal({
  trainer,
  onClose,
  onEdit,
  onRemoveCertificate,
}: TrainerDetailsModalProps) {
  const [previewCertUrl, setPreviewCertUrl] = useState<string | null>(null);
  const [confirmRemoveCert, setConfirmRemoveCert] = useState<string | null>(null);
  const resolvedPhoto = resolveMediaUrl(trainer.imageUrl);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-bold text-[var(--foreground)]">
              Trainer Details
            </h2>
            <div className="flex items-center gap-1">
              <Link
                href={`/trainer-details/${trainer.id}`}
                title="Full Profile"
                className="rounded-lg p-2 text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <ExternalLink className="h-[18px] w-[18px]" />
              </Link>
              <button
                type="button"
                title="Edit Trainer"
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

          <div className="mt-6 flex flex-col items-center text-center">
            <div className="flex h-[100px] w-[100px] items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10">
              {resolvedPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolvedPhoto}
                  alt={trainer.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-slate-800 dark:text-[#CFFF50]" />
              )}
            </div>
            <h3 className="mt-4 text-[22px] font-bold text-[var(--foreground)]">
              {trainer.name}
            </h3>
            {trainer.email && (
              <p className="mt-1 text-sm text-[var(--muted)]">{trainer.email}</p>
            )}
          </div>

          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={trainer.phone || "N/A"}
              />
              <InfoItem
                icon={<Star className="h-4 w-4" />}
                label="Rating"
                value={trainer.rating.toFixed(1)}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<Award className="h-4 w-4" />}
                label="Specialization"
                value={trainer.specialization}
              />
              <InfoItem
                icon={<Clock className="h-4 w-4" />}
                label="Experience"
                value={`${trainer.experienceYears} Years`}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                icon={<CalendarDays className="h-4 w-4" />}
                label="Date of Birth"
                value={formatMemberDate(trainer.dob, false)}
              />
            </div>
          </div>

          {trainer.certificates.length > 0 && (
            <>
              <div className="my-6 border-t border-[var(--border)]" />
              <div>
                <h4 className="mb-3 text-sm font-bold text-[var(--foreground)]">
                  Certificates
                </h4>
                <div className="space-y-2">
                  {trainer.certificates.map((certUrl, idx) => (
                    <div
                      key={`${certUrl}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-2"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
                        <FileText className="h-5 w-5" />
                      </div>
                      <span className="flex-1 text-sm font-bold text-[var(--foreground)]">
                        Certificate
                      </span>
                      <button
                        type="button"
                        title="View"
                        onClick={() => setPreviewCertUrl(resolveMediaUrl(certUrl) ?? certUrl)}
                        className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Eye className="h-[18px] w-[18px]" />
                      </button>
                      <a
                        href={resolveMediaUrl(certUrl) ?? certUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Download"
                        className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Download className="h-[18px] w-[18px]" />
                      </a>
                      <button
                        type="button"
                        title="Remove"
                        onClick={() => setConfirmRemoveCert(certUrl)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {previewCertUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewCertUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewCertUrl(null)}
            className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10"
          >
            <X className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewCertUrl}
            alt="Certificate preview"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {confirmRemoveCert && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
            <h3 className="text-lg font-bold">Remove Certificate?</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Are you sure you want to remove this certificate?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRemoveCert(null)}
                className="rounded-lg px-4 py-2 text-sm text-[var(--muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmRemoveCert;
                  setConfirmRemoveCert(null);
                  await onRemoveCertificate(trainer, target);
                }}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10"
              >
                Remove
              </button>
            </div>
          </div>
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
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-slate-800/10 p-2 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-[var(--muted)]">{label}</div>
        <div className="truncate text-[14px] font-bold text-[var(--foreground)]">{value}</div>
      </div>
    </div>
  );
}

export function FullTrainerImageModal({
  trainer,
  onClose,
}: {
  trainer: Trainer;
  onClose: () => void;
}) {
  const resolved = resolveMediaUrl(trainer.imageUrl);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div className="flex h-[240px] w-[240px] items-center justify-center overflow-hidden rounded-full bg-slate-800 dark:bg-[#CFFF50]">
        {resolved ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={resolved} alt={trainer.name} className="h-full w-full object-cover" />
        ) : (
          <span className="text-[100px] font-bold text-white dark:text-black">
            {(trainer.name[0] || "?").toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
}
