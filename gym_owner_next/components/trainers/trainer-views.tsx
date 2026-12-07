"use client";

import { Edit2, Star, Trash2 } from "lucide-react";
import {
  SpecializationBadge,
  getSpecializationStyle,
  resolveMediaUrl,
} from "./trainer-styles";
import type { Trainer } from "@/types/trainer";

interface TrainerViewProps {
  trainers: Trainer[];
  onSelectTrainer: (trainer: Trainer) => void;
  onViewImage: (trainer: Trainer) => void;
  onEditTrainer: (trainer: Trainer) => void;
  onDeleteTrainer: (id: string) => void;
}

export function TrainerListTable({
  trainers,
  onSelectTrainer,
  onEditTrainer,
  onDeleteTrainer,
}: TrainerViewProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          <div className="flex items-center border-b border-[var(--border)] px-6 py-4 text-[12px] font-bold text-[var(--muted)]">
            <div className="flex-[2]">NAME</div>
            <div className="flex-[2]">SPECIALIZATION</div>
            <div className="flex-[2]">EXPERIENCE &amp; RATING</div>
            <div className="flex-[3]">CONTACT</div>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {trainers.map((trainer) => {
              const resolvedPhoto = resolveMediaUrl(trainer.imageUrl);
              return (
                <div
                  key={trainer.id}
                  onClick={() => onSelectTrainer(trainer)}
                  className="flex cursor-pointer items-center px-6 py-4 transition-transform duration-150 hover:scale-[1.01] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                >
                  {/* Name & Avatar */}
                  <div className="flex min-w-0 flex-[2] items-center gap-3 pr-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 font-bold text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]">
                      {resolvedPhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolvedPhoto}
                          alt={trainer.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        (trainer.name[0] || "?").toUpperCase()
                      )}
                    </div>
                    <span className="truncate font-bold text-[var(--foreground)]">
                      {trainer.name}
                    </span>
                  </div>

                  {/* Specialization */}
                  <div className="flex-[2] pr-3">
                    <SpecializationBadge specialization={trainer.specialization} />
                  </div>

                  {/* Experience & Rating */}
                  <div className="flex-[2] pr-3">
                    <div className="truncate text-sm text-[var(--foreground)]">
                      {trainer.experienceYears} Years Exp.
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{trainer.rating.toFixed(1)}</span>
                    </div>
                  </div>

                  {/* Contact & Actions */}
                  <div
                    className="flex min-w-0 flex-[3] items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="min-w-0 flex-1">
                      {trainer.phone && (
                        <div className="truncate text-[13px] text-[var(--foreground)]">
                          {trainer.phone}
                        </div>
                      )}
                      {trainer.email && (
                        <div className="truncate text-[12px] text-[var(--muted)]">
                          {trainer.email}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => onEditTrainer(trainer)}
                        className="rounded-lg p-2 text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5"
                      >
                        <Edit2 className="h-[18px] w-[18px]" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => onDeleteTrainer(trainer.id)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    </div>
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

export function TrainerCardGrid({
  trainers,
  onSelectTrainer,
  onViewImage,
  onEditTrainer,
  onDeleteTrainer,
}: TrainerViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
      {trainers.map((trainer) => {
        const specStyle = getSpecializationStyle(trainer.specialization);
        const resolvedPhoto = resolveMediaUrl(trainer.imageUrl);

        return (
          <div
            key={trainer.id}
            onClick={() => onSelectTrainer(trainer)}
            style={{ boxShadow: specStyle.shadowStyle }}
            className="relative flex h-[320px] cursor-pointer flex-col overflow-hidden rounded-[24px] border border-[var(--border)]/50 bg-[var(--surface)] transition-transform duration-150 hover:scale-[1.03]"
          >
            {/* Top gradient accent */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${specStyle.gradientClasses}`}
            />

            {/* Rating Pill */}
            <div className="relative z-10 px-5 pt-5">
              <div className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 px-2 py-1 text-amber-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-[12px] font-bold">{trainer.rating.toFixed(1)}</span>
              </div>
            </div>

            {/* Profile Info */}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewImage(trainer);
                }}
                className={`rounded-full border-2 p-1 ${specStyle.ringClasses}`}
              >
                <div
                  className={`flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full ${specStyle.avatarBgClasses}`}
                >
                  {resolvedPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvedPhoto}
                      alt={trainer.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className={`text-[28px] font-bold ${specStyle.avatarTextClasses}`}>
                      {(trainer.name[0] || "?").toUpperCase()}
                    </span>
                  )}
                </div>
              </button>

              <h3 className="mt-4 w-full truncate text-[18px] font-bold text-[var(--foreground)]">
                {trainer.name}
              </h3>
              <div className="mt-2 max-w-full">
                <SpecializationBadge specialization={trainer.specialization} />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/60" />

            {/* Bottom Section */}
            <div
              className="flex items-center justify-between px-5 py-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[var(--muted)]">Assigned Members</div>
                <div className="text-[14px] font-bold text-[var(--foreground)]">
                  {trainer.assignedMembers}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => onEditTrainer(trainer)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800/10 text-slate-800 hover:bg-slate-800/20 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50] dark:hover:bg-[#CFFF50]/20"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onDeleteTrainer(trainer.id)}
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
