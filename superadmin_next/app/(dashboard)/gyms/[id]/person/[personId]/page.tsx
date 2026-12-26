"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileQuestion,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  User,
  X,
} from "lucide-react";
import { fetchPersonDetails } from "@/lib/api";
import type { SuperadminPersonDetails } from "@/types/superadmin";

function formatDisplayDate(raw?: string | null): string {
  if (!raw) return "Unknown";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getDownloadUrl(url: string): string {
  if (url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/fl_attachment/");
  }
  return url;
}

function PersonDetailsContent() {
  const params = useParams<{ id: string; personId: string }>();
  const searchParams = useSearchParams();

  const gymId = decodeURIComponent(params.id ?? "");
  const personId = decodeURIComponent(params.personId ?? "");
  const roleParam = searchParams.get("role") || "Member";
  const fallbackName = searchParams.get("name") || "Profile";

  const [person, setPerson] = useState<SuperadminPersonDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadPerson = useCallback(async () => {
    if (!personId) {
      setLoading(false);
      return;
    }
    try {
      const data = await fetchPersonDetails(roleParam, personId);
      setPerson(data);
      setErrorMessage(null);
    } catch (err) {
      setPerson(null);
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load person profile",
      );
    } finally {
      setLoading(false);
    }
  }, [personId, roleParam]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadPerson();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadPerson]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  if (!person) {
    return (
      <div className="space-y-4">
        <Link
          href={`/gyms/${encodeURIComponent(gymId)}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--foreground)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Gym Profile</span>
        </Link>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-base font-bold text-[var(--foreground)]">
            {errorMessage || `${fallbackName} profile not found`}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadPerson();
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-bold text-black hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const isMember = roleParam.toLowerCase() === "member";
  const isActive = person.status.toLowerCase() === "active";

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/gyms/${encodeURIComponent(gymId)}`}
          aria-label="Back to Gym Profile"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:bg-black/5 dark:hover:bg-white/5"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">
          {roleParam} Profile
        </h2>
      </div>

      {/* Main Profile Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={() => {
              if (person.imageUrl) setPreviewUrl(person.imageUrl);
            }}
            className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#F59E0B] bg-[#F59E0B]/10 text-[#F59E0B] ${
              person.imageUrl ? "cursor-pointer" : "cursor-default"
            }`}
          >
            {person.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={person.imageUrl}
                alt={person.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-11 w-11" />
            )}
          </button>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h3 className="text-2xl font-bold text-[var(--foreground)]">
              {person.name}
            </h3>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--muted)] sm:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                <span>{person.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                <span>{person.phone}</span>
              </span>
            </div>

            <div className="mt-4 flex justify-center sm:justify-start">
              <span
                className={`rounded-xl px-3 py-1 text-xs font-bold ${
                  isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-red-500/10 text-red-500"
                }`}
              >
                {person.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Info + ID Document + Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          {/* Account Information */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
            <h3 className="text-base font-bold text-[var(--foreground)]">
              Account Information
            </h3>
            <div className="mt-5 divide-y divide-[var(--border)]">
              <div className="flex items-center justify-between gap-3 py-3.5">
                <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                  <Calendar className="h-4 w-4 text-[#F59E0B]" />
                  <span>Joined</span>
                </span>
                <span className="text-sm font-bold text-[var(--foreground)]">
                  {formatDisplayDate(person.joinDate)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-3.5">
                <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                  <MapPin className="h-4 w-4 text-[#F59E0B]" />
                  <span>Address</span>
                </span>
                <span className="max-w-[180px] truncate text-right text-sm font-bold text-[var(--foreground)]">
                  {person.address}
                </span>
              </div>

              {isMember ? (
                <>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                      <CreditCard className="h-4 w-4 text-[#F59E0B]" />
                      <span>Membership Plan</span>
                    </span>
                    <span className="text-sm font-bold text-[var(--foreground)]">
                      {person.membershipPlan || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3.5">
                    <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                      <Activity className="h-4 w-4 text-[#F59E0B]" />
                      <span>Total Visits</span>
                    </span>
                    <span className="text-sm font-bold text-[var(--foreground)]">
                      {person.totalCheckIns ?? 0}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                      <Clock className="h-4 w-4 text-[#F59E0B]" />
                      <span>Shift Hours</span>
                    </span>
                    <span className="text-sm font-bold text-[var(--foreground)]">
                      {person.shift || "Morning (6AM - 2PM)"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3.5">
                    <span className="inline-flex items-center gap-2 text-sm text-[var(--muted)]">
                      <Award className="h-4 w-4 text-[#F59E0B]" />
                      <span>
                        {person.specialization ? "Specialty" : "Role"}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-[var(--foreground)]">
                      {person.specialization || person.role || roleParam}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ID Document */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)]">
            <h3 className="text-base font-bold text-[var(--foreground)]">
              ID Document
            </h3>
            {person.documentUrl ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border)] p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B]/10 text-[#F59E0B]">
                  <FileText className="h-6 w-6" />
                </div>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)]">
                  ID Document
                </span>
                <button
                  type="button"
                  title="View document"
                  onClick={() => setPreviewUrl(person.documentUrl ?? null)}
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--foreground)] dark:hover:bg-white/5"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <a
                  href={getDownloadUrl(person.documentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download document"
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--foreground)] dark:hover:bg-white/5"
                >
                  <Download className="h-4 w-4" />
                </a>
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-6 text-center">
                <FileQuestion className="h-8 w-8 text-[var(--muted)]" />
                <p className="mt-2 text-xs text-[var(--muted)]">
                  ID Document not uploaded
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Account Summary Card */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03)] lg:col-span-2">
          <h3 className="text-base font-bold text-[var(--foreground)]">
            Profile Summary
          </h3>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs font-semibold text-[var(--muted)]">
                Account Role
              </p>
              <p className="mt-1 text-base font-bold text-[var(--foreground)]">
                {person.role || roleParam}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs font-semibold text-[var(--muted)]">
                Verification Status
              </p>
              <p className="mt-1 text-base font-bold text-[var(--foreground)]">
                {person.documentUrl ? "Document Uploaded" : "No ID Document"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs font-semibold text-[var(--muted)]">
                Contact Email
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[var(--foreground)]">
                {person.email}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs font-semibold text-[var(--muted)]">
                Contact Phone
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                {person.phone}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Image / Document Lightbox */}
      {previewUrl && (
        <div
          onClick={() => setPreviewUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[85vh] max-w-3xl overflow-hidden rounded-2xl bg-[#111]"
          >
            <button
              type="button"
              aria-label="Close preview"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Preview"
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function PersonDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
        </div>
      }
    >
      <PersonDetailsContent />
    </Suspense>
  );
}
