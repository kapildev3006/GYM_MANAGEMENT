"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Camera,
  CreditCard,
  MapPin,
  Pencil,
  RefreshCw,
  User,
} from "lucide-react";
import { env } from "@/lib/env";
import {
  deleteMemberFile,
  deleteProfileImageApi,
  fetchCurrentUserStrict,
  updateProfileApi,
  uploadGymLogoApi,
  uploadProfileImageApi,
} from "@/lib/api";
import { PREVIEW_USER } from "@/lib/preview-data";
import {
  EditAvatarModal,
  EditGymModal,
  EditPersonalModal,
  FullScreenLogoModal,
} from "@/components/profile/profile-modals";
import type { UserData } from "@/types/dashboard";

function resolveAssetUrl(raw?: string): string {
  const cleaned = (raw ?? "").replaceAll("\\", "/").trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("http") || cleaned.startsWith("blob:") || cleaned.startsWith("data:")) {
    return cleaned;
  }
  return cleaned.startsWith("/")
    ? `${env.socketUrl}${cleaned}`
    : `${env.socketUrl}/${cleaned}`;
}

function formatEstablishedDate(iso?: string): string {
  if (!iso) return "Not provided";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Not provided";
  return dt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:gap-4">
      <span className="text-sm font-medium text-[var(--muted)]">{label}</span>
      <span className="text-sm font-medium text-[var(--foreground)] sm:col-span-2">
        {value}
      </span>
    </div>
  );
}

const PREVIEW_PROFILE_DATA: UserData = {
  user: {
    ...PREVIEW_USER.user,
    email: "owner@fitzonegym.com",
    phone: "+91 98200 11223",
  },
  gym: {
    ...PREVIEW_USER.gym,
    address: "204 Linking Road, Bandra West, Mumbai",
    contactPhone: "+91 22 4090 5511",
  },
};

export default function ProfilePage() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showPersonalModal, setShowPersonalModal] = useState(false);
  const [showGymModal, setShowGymModal] = useState(false);
  const [fullLogoSrc, setFullLogoSrc] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setUserData(PREVIEW_PROFILE_DATA);
        setIsPreviewMode(true);
        return;
      }

      const data = await fetchCurrentUserStrict();
      setUserData(data);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load profile";
      setErrorMessage(msg);
      setUserData(PREVIEW_PROFILE_DATA);
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      await loadProfile();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadProfile]);

  const handleSavePersonal = async (name: string, phone: string) => {
    try {
      if (isPreviewMode) {
        setUserData((prev) =>
          prev
            ? {
                ...prev,
                user: { ...prev.user, name, phone },
              }
            : prev,
        );
        showToast("Personal Information updated!", "success");
        return;
      }

      const updated = await updateProfileApi({ name, phone });
      setUserData(updated);
      showToast("Personal Information updated!", "success");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to update personal information";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleSaveGym = async ({
    gymName,
    address,
    contactPhone,
    logoFile,
  }: {
    gymName: string;
    address: string;
    contactPhone: string;
    logoFile?: File | null;
  }) => {
    try {
      if (isPreviewMode) {
        const localLogoUrl = logoFile
          ? URL.createObjectURL(logoFile)
          : userData?.gym?.logo;
        setUserData((prev) =>
          prev
            ? {
                ...prev,
                gym: prev.gym
                  ? {
                      ...prev.gym,
                      name: gymName,
                      address,
                      contactPhone,
                      logo: localLogoUrl,
                    }
                  : null,
              }
            : prev,
        );
        showToast("Gym Information updated!", "success");
        return;
      }

      await updateProfileApi({ gymName, address, contactPhone });
      if (logoFile) {
        await uploadGymLogoApi(logoFile);
      }
      const refreshed = await fetchCurrentUserStrict();
      setUserData(refreshed);
      showToast("Gym Information updated!", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to update gym information";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleSaveAvatarFile = async (file: File) => {
    const oldUrl = resolveAssetUrl(userData?.user.profileImage);
    try {
      if (isPreviewMode) {
        const objectUrl = URL.createObjectURL(file);
        setUserData((prev) =>
          prev
            ? {
                ...prev,
                user: { ...prev.user, profileImage: objectUrl },
              }
            : prev,
        );
        showToast("Avatar updated successfully.", "success");
        return;
      }

      await uploadProfileImageApi(file);
      if (oldUrl.startsWith("http") && !oldUrl.includes("unsplash.com")) {
        await deleteMemberFile(oldUrl).catch(() => {});
      }
      const refreshed = await fetchCurrentUserStrict();
      setUserData(refreshed);
      showToast("Avatar updated successfully.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload avatar";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleRemoveAvatar = async () => {
    const oldUrl = resolveAssetUrl(userData?.user.profileImage);
    try {
      if (isPreviewMode) {
        setUserData((prev) =>
          prev
            ? {
                ...prev,
                user: { ...prev.user, profileImage: "" },
              }
            : prev,
        );
        showToast("Avatar removed successfully.", "success");
        return;
      }

      await deleteProfileImageApi();
      if (oldUrl.startsWith("http") && !oldUrl.includes("unsplash.com")) {
        await deleteMemberFile(oldUrl).catch(() => {});
      }
      const refreshed = await fetchCurrentUserStrict();
      setUserData(refreshed);
      showToast("Avatar removed successfully.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to remove avatar";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadProfile();
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center p-6">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center p-6 text-sm text-[var(--muted)]">
        User data not available
      </div>
    );
  }

  const { user, gym } = userData;
  const userName = user.name || "Not provided";
  const email = user.email || "Not provided";
  const userPhone = user.phone || "Not provided";
  const role = user.role === "superadmin" ? "Superadmin" : "Gym Owner";
  const profileImageUrl = resolveAssetUrl(user.profileImage);

  const gymName = gym?.name || "Not provided";
  const address = gym?.address || "Not provided";
  const gymPhone = gym?.contactPhone || "Not provided";
  const gymLogoUrl = resolveAssetUrl(gym?.logo);
  const plan = (gym?.subscriptionPlan || "FREE").toString().toUpperCase();
  const establishedDate = formatEstablishedDate(gym?.createdAt);

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to manage live profile data."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium transition-colors hover:bg-amber-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Header Profile Card */}
      <div className="flex flex-wrap items-center gap-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <button
          type="button"
          aria-label="Edit profile avatar"
          onClick={() => setShowAvatarModal(true)}
          className="group relative shrink-0"
        >
          <div className="flex h-[100px] w-[100px] items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/15">
            {profileImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profileImageUrl}
                alt={userName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[40px] font-bold text-slate-800 dark:text-[#CFFF50]">
                {(userName.charAt(0) || "U").toUpperCase()}
              </span>
            )}
          </div>

          <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[var(--surface)] bg-slate-800 text-white transition-transform group-hover:scale-105 dark:bg-[#CFFF50] dark:text-black">
            <Camera className="h-3.5 w-3.5" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-bold text-[var(--foreground)]">
            {userName}
          </h1>
          <p className="mt-1 text-base font-medium text-slate-800 dark:text-[#CFFF50]">
            {role} • {gymName}
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-[var(--muted)]">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{address}</span>
          </p>
        </div>
      </div>

      {/* Two Column Content Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column (2/3 width) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Personal Information Card */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
                <h2 className="text-lg font-bold text-[var(--foreground)]">
                  Personal Information
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowPersonalModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-[var(--foreground)]/5 dark:text-[#CFFF50]"
              >
                <Pencil className="h-4 w-4" />
                <span>Edit</span>
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <InfoRow label="Full Name" value={userName} />
              <InfoRow label="Email Address" value={email} />
              <InfoRow label="Phone Number" value={userPhone} />
              <InfoRow label="Role" value={role} />
            </div>
          </section>

          {/* Gym Information Card or Setup Prompt */}
          {!gym ? (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-500/40 bg-red-500/10 p-6">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <h2 className="text-lg font-bold">Gym Setup Required</h2>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground)]">
                  You have not completed your gym setup. Please provide your gym
                  details to unlock all features.
                </p>
              </div>
              <Link
                href="/settings"
                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Setup Gym Now
              </Link>
            </section>
          ) : (
            <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
                  <h2 className="text-lg font-bold text-[var(--foreground)]">
                    Gym Information
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGymModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-[var(--foreground)]/5 dark:text-[#CFFF50]"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              </div>

              {gymLogoUrl && (
                <button
                  type="button"
                  onClick={() => setFullLogoSrc(gymLogoUrl)}
                  className="mt-5 block h-20 w-20 overflow-hidden rounded-xl border border-[var(--border)] transition-transform hover:scale-105"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={gymLogoUrl}
                    alt={gymName}
                    className="h-full w-full object-cover"
                  />
                </button>
              )}

              <div className="mt-6 space-y-4">
                <InfoRow label="Gym Name" value={gymName} />
                <InfoRow label="Address" value={address} />
                <InfoRow label="Contact Phone" value={gymPhone} />
                <InfoRow label="Established Date" value={establishedDate} />
              </div>
            </section>
          )}
        </div>

        {/* Right Column (1/3 width): Subscription */}
        <div>
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex items-center gap-2.5">
              <CreditCard className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                Subscription
              </h2>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-800/20 bg-slate-800/5 p-4 dark:border-[#CFFF50]/30 dark:bg-[#CFFF50]/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--foreground)]">
                  Current Plan
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-white dark:bg-[#CFFF50] dark:text-black">
                  {plan}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                {plan === "FREE"
                  ? "You are on the free tier. Upgrade to unlock advanced analytics and unlimited members."
                  : `You are enjoying all premium features on the ${plan} plan.`}
              </p>

              <Link
                href="/plans"
                className="mt-4 block w-full rounded-xl bg-slate-800 py-2.5 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
              >
                Upgrade to Pro
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Modals */}
      {showAvatarModal && (
        <EditAvatarModal
          currentUrl={profileImageUrl}
          userName={userName}
          onClose={() => setShowAvatarModal(false)}
          onSaveFile={handleSaveAvatarFile}
          onRemove={handleRemoveAvatar}
        />
      )}

      {showPersonalModal && (
        <EditPersonalModal
          user={user}
          onClose={() => setShowPersonalModal(false)}
          onSave={handleSavePersonal}
        />
      )}

      {showGymModal && gym && (
        <EditGymModal
          gym={gym}
          logoSrc={gymLogoUrl}
          onClose={() => setShowGymModal(false)}
          onSave={handleSaveGym}
        />
      )}

      {fullLogoSrc && (
        <FullScreenLogoModal
          src={fullLogoSrc}
          onClose={() => setFullLogoSrc(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.tone === "success" ? "bg-[#10B981]" : "bg-red-500"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
