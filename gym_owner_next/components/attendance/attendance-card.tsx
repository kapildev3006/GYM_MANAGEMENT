"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import type { AttendanceRecord, AttendanceRole } from "@/types/attendance";

interface AttendanceCardProps {
  personId: string;
  role: AttendanceRole;
  name: string;
  email: string;
  badgeText: string;
  accentColor: string;
  imageUrl?: string | null;
  record?: AttendanceRecord;
  onMark: (
    personId: string,
    role: AttendanceRole,
    status: "Present" | "Absent",
  ) => void;
}

function normalizeHex(hex: string): string {
  const cleaned = hex.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned : "#6366F1";
}

function hexToRgba(hex: string, alpha: number): string {
  const valid = normalizeHex(hex).slice(1);
  const r = Number.parseInt(valid.slice(0, 2), 16);
  const g = Number.parseInt(valid.slice(2, 4), 16);
  const b = Number.parseInt(valid.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatCheckInTime(value?: string | null): string | null {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function AttendanceCard({
  personId,
  role,
  name,
  email,
  badgeText,
  accentColor,
  imageUrl,
  record,
  onMark,
}: AttendanceCardProps) {
  const safeAccent = normalizeHex(accentColor);
  const initial = (name.trim().charAt(0) || "?").toUpperCase();
  const formattedTime = formatCheckInTime(record?.checkInTime);
  const isPresent = record?.status === "Present";
  const isAbsent = record?.status === "Absent";

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      {/* Header: Avatar + Name/Email + Role/Plan Badge */}
      <div className="flex items-center gap-3">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={name}
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
            style={{
              backgroundColor: hexToRgba(safeAccent, 0.12),
              color: safeAccent,
            }}
          >
            {initial}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-[var(--foreground)]">
            {name}
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
            {email || "No email"}
          </p>
        </div>

        <span
          className="max-w-[140px] shrink-0 truncate rounded-full px-3 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: hexToRgba(safeAccent, 0.12),
            color: safeAccent,
          }}
          title={badgeText}
        >
          {badgeText || role}
        </span>
      </div>

      {/* Footer: Check-in time + Present/Absent Segmented Toggle */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="min-w-0 text-[13px] text-[var(--muted)]">
          {formattedTime ? `In at ${formattedTime}` : ""}
        </div>

        <div
          role="group"
          aria-label={`Attendance status for ${name}`}
          className="inline-flex shrink-0 overflow-hidden rounded-full border border-[var(--border)]"
        >
          <button
            type="button"
            aria-pressed={isPresent}
            onClick={() => onMark(personId, role, "Present")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isPresent
                ? "bg-[#166534] text-white"
                : "bg-transparent text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            }`}
          >
            <CheckCircle2
              className={`h-4 w-4 ${
                isPresent ? "text-white" : "text-green-600 dark:text-green-400"
              }`}
            />
            <span>Present</span>
          </button>

          <button
            type="button"
            aria-pressed={isAbsent}
            onClick={() => onMark(personId, role, "Absent")}
            className={`inline-flex items-center gap-1.5 border-l border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isAbsent
                ? "bg-[#991B1B] text-white"
                : "bg-transparent text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            }`}
          >
            <XCircle
              className={`h-4 w-4 ${
                isAbsent ? "text-white" : "text-red-500 dark:text-red-400"
              }`}
            />
            <span>Absent</span>
          </button>
        </div>
      </div>
    </div>
  );
}
