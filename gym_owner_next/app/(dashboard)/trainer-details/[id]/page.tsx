"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Download,
  Edit3,
  Eye,
  Mail,
  Phone,
  Star,
  User,
  Users,
  X,
} from "lucide-react";
import { fetchMembers, fetchTrainers, updateTrainerApi } from "@/lib/api";
import { PREVIEW_MEMBERS } from "@/lib/preview-members";
import { PREVIEW_TRAINERS_LIST } from "@/lib/preview-trainers";
import { TrainerFormModal } from "@/components/trainers/trainer-form-modal";
import { FullTrainerImageModal } from "@/components/trainers/trainer-details-modal";
import { resolveMediaUrl } from "@/components/trainers/trainer-styles";
import type { Member } from "@/types/member";
import type { Trainer } from "@/types/trainer";

export default function TrainerDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
        </div>
      }
    >
      <TrainerDetailsContent params={params} />
    </Suspense>
  );
}

function TrainerDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: trainerId } = use(params);

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [assignedMembers, setAssignedMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [fullImageOpen, setFullImageOpen] = useState(false);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error" | "warning";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "warning") => {
      setToast({ message, tone });
      setTimeout(() => setToast(null), 3500);
    },
    [],
  );

  const loadDetails = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        const found =
          PREVIEW_TRAINERS_LIST.find((t) => t.id === trainerId) ??
          PREVIEW_TRAINERS_LIST[0] ??
          null;
        setTrainer(found);
        setAssignedMembers(
          found ? PREVIEW_MEMBERS.filter((m) => m.trainerId === found.id) : [],
        );
        setIsPreviewMode(true);
        return;
      }

      const [tList, mList] = await Promise.all([fetchTrainers(), fetchMembers()]);
      const found = tList.find((t) => t.id === trainerId) ?? tList[0] ?? null;
      setTrainer(found);
      setAssignedMembers(found ? mList.filter((m) => m.trainerId === found.id) : []);
      setIsPreviewMode(false);
    } catch {
      const found =
        PREVIEW_TRAINERS_LIST.find((t) => t.id === trainerId) ??
        PREVIEW_TRAINERS_LIST[0] ??
        null;
      setTrainer(found);
      setAssignedMembers(
        found ? PREVIEW_MEMBERS.filter((m) => m.trainerId === found.id) : [],
      );
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
    }
  }, [trainerId]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) await loadDetails();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadDetails]);

  const handleSave = async (payload: Omit<Trainer, "id">, existingId?: string) => {
    if (!existingId) return;
    if (isPreviewMode) {
      setTrainer({ ...payload, id: existingId });
      return;
    }
    const updated = await updateTrainerApi({ ...payload, id: existingId });
    setTrainer(updated);
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
      </div>
    );
  }

  if (!trainer) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center text-sm text-[var(--muted)]">
        No trainers found.
      </div>
    );
  }

  const resolvedPhoto = resolveMediaUrl(trainer.imageUrl);

  return (
    <div className="space-y-6 p-6">
      {/* Back Link */}
      <Link
        href="/trainers"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Trainers</span>
      </Link>

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <div className="flex flex-col items-center gap-8 md:flex-row md:items-start">
          <button
            type="button"
            onClick={() => setFullImageOpen(true)}
            className="flex h-[140px] w-[140px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10"
          >
            {resolvedPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedPhoto}
                alt={trainer.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[60px] font-bold text-slate-800 dark:text-[#CFFF50]">
                {(trainer.name[0] || "?").toUpperCase()}
              </span>
            )}
          </button>

          <div className="flex flex-1 flex-col items-center text-center md:items-start md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-4 md:w-full md:justify-between">
              <h1 className="text-[32px] font-bold text-[var(--foreground)]">
                {trainer.name}
              </h1>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Edit3 className="h-4 w-4" />
                <span>Edit Profile</span>
              </button>
            </div>

            <span className="mt-4 inline-block rounded-full bg-slate-800/10 px-4 py-1.5 text-sm font-bold text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
              {trainer.specialization}
            </span>

            <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm md:justify-start">
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 text-[var(--muted)]" />
                <span>{trainer.email || "No email provided"}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-[var(--muted)]" />
                <span>{trainer.phone || "No phone provided"}</span>
              </span>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-8 md:justify-start">
              <StatBadge
                icon={<Star className="h-5 w-5 text-amber-500" />}
                bgClass="bg-amber-500/10"
                value={`${trainer.rating.toFixed(1)} / 5.0`}
                label="Rating"
              />
              <StatBadge
                icon={<Users className="h-5 w-5 text-blue-500" />}
                bgClass="bg-blue-500/10"
                value={String(trainer.assignedMembers)}
                label="Assigned Members"
              />
              <StatBadge
                icon={<Award className="h-5 w-5 text-purple-500" />}
                bgClass="bg-purple-500/10"
                value={`${trainer.experienceYears} Years`}
                label="Experience"
              />
            </div>
          </div>
        </div>
      </div>

      {/* About & Certifications */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <h2 className="text-[20px] font-bold text-[var(--foreground)]">
          About {trainer.name.split(" ")[0]}
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--foreground)]/70">
          {trainer.about || "No biography provided."}
        </p>

        <h3 className="mt-6 text-[16px] font-bold text-[var(--foreground)]">
          Certifications
        </h3>
        <div className="mt-3">
          {trainer.certificates.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No certificates uploaded.</p>
          ) : (
            <div className="flex flex-wrap gap-4">
              {trainer.certificates.map((cert, idx) => {
                const certSrc = resolveMediaUrl(cert) ?? cert;
                return (
                  <div
                    key={`${cert}-${idx}`}
                    className="w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={certSrc}
                      alt="Certificate"
                      className="h-20 w-full rounded-lg object-cover"
                    />
                    <div className="mt-3 text-[13px] font-bold">Document</div>
                    <div className="mt-3 flex justify-evenly">
                      <button
                        type="button"
                        title="Preview"
                        onClick={() => setDocPreviewUrl(certSrc)}
                        className="rounded-lg p-2 text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                      >
                        <Eye className="h-[18px] w-[18px]" />
                      </button>
                      <a
                        href={certSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Download"
                        className="rounded-lg p-2 text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                      >
                        <Download className="h-[18px] w-[18px]" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Assigned Members */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <h2 className="text-[20px] font-bold text-[var(--foreground)]">
          Assigned Members
        </h2>
        <div className="mt-4">
          {assignedMembers.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No members assigned.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {assignedMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10">
                      {member.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.imageUrl}
                          alt={member.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[var(--foreground)]">
                        {member.name}
                      </div>
                      <div className="truncate text-xs text-slate-800 dark:text-[#CFFF50]">
                        {member.membershipPlan}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {member.phone && (
                      <a
                        href={`tel:${member.phone}`}
                        title={member.phone}
                        className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Phone className="h-[18px] w-[18px]" />
                      </a>
                    )}
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        title={member.email}
                        className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Mail className="h-[18px] w-[18px]" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {editOpen && (
        <TrainerFormModal
          trainerToEdit={trainer}
          isPreviewMode={isPreviewMode}
          onClose={() => setEditOpen(false)}
          onSave={handleSave}
          onNotify={showToast}
        />
      )}

      {fullImageOpen && (
        <FullTrainerImageModal
          trainer={trainer}
          onClose={() => setFullImageOpen(false)}
        />
      )}

      {docPreviewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6"
          onClick={() => setDocPreviewUrl(null)}
        >
          <button
            type="button"
            onClick={() => setDocPreviewUrl(null)}
            className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={docPreviewUrl}
            alt="Certificate preview"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-[70] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.tone === "success"
              ? "bg-green-600"
              : toast.tone === "warning"
                ? "bg-orange-500"
                : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function StatBadge({
  icon,
  bgClass,
  value,
  label,
}: {
  icon: React.ReactNode;
  bgClass: string;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`rounded-full p-2.5 ${bgClass}`}>{icon}</div>
      <div className="text-left">
        <div className="text-[18px] font-bold text-[var(--foreground)]">{value}</div>
        <div className="text-[12px] text-[var(--muted)]">{label}</div>
      </div>
    </div>
  );
}
