"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Eye,
  EyeOff,
  Key,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import {
  deleteSuperadminAvatarApi,
  fetchSuperadminProfile,
  updateSuperadminPasswordApi,
  updateSuperadminProfileApi,
  uploadSuperadminAvatarApi,
} from "@/lib/api";
import { PREVIEW_SUPERADMIN_PROFILE } from "@/lib/preview-data";
import {
  AvatarCropModal,
  AvatarLightboxModal,
} from "@/components/profile/avatar-modals";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type { SuperadminProfile } from "@/types/superadmin";

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return "SA";
  const parts = clean.split(/\s+/);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function broadcastProfileUpdate(next: SuperadminProfile) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<SuperadminProfile>("superadmin-profile-updated", {
        detail: next,
      }),
    );
  }
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  icon: "lock" | "key";
  onChange: (value: string) => void;
}

function PasswordField({
  id,
  label,
  value,
  placeholder,
  icon,
  onChange,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = icon === "lock" ? Lock : Key;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
      >
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-10 text-sm text-[var(--foreground)] outline-none focus:border-[#F59E0B]"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<SuperadminProfile>(
    PREVIEW_SUPERADMIN_PROFILE,
  );
  const [fullName, setFullName] = useState(PREVIEW_SUPERADMIN_PROFILE.fullName);
  const [email, setEmail] = useState(PREVIEW_SUPERADMIN_PROFILE.email);
  const [phone, setPhone] = useState(PREVIEW_SUPERADMIN_PROFILE.phone);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [cropSource, setCropSource] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingDetails, setSavingDetails] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const loadProfileData = useCallback(async () => {
    try {
      const liveProfile = await fetchSuperadminProfile();
      setProfile(liveProfile);
      setFullName(liveProfile.fullName);
      setEmail(liveProfile.email);
      setPhone(liveProfile.phone);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setProfile(PREVIEW_SUPERADMIN_PROFILE);
      setFullName(PREVIEW_SUPERADMIN_PROFILE.fullName);
      setEmail(PREVIEW_SUPERADMIN_PROFILE.email);
      setPhone(PREVIEW_SUPERADMIN_PROFILE.phone);
      setIsPreview(true);
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadProfileData();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadProfileData]);

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be smaller than 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCropSource(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCroppedAvatar = async (blob: Blob, previewUrl: string) => {
    let uploadedUrl = previewUrl;
    if (!isPreview) {
      const serverUrl = await uploadSuperadminAvatarApi(blob);
      uploadedUrl = serverUrl || previewUrl;
    }
    const nextProfile: SuperadminProfile = {
      ...profile,
      profileImage: uploadedUrl,
    };
    setProfile(nextProfile);
    broadcastProfileUpdate(nextProfile);
    setCropSource(null);
    showToast(
      isPreview
        ? "Profile picture updated! (Preview Mode)"
        : "Profile picture updated!",
    );
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    try {
      if (!isPreview) {
        await deleteSuperadminAvatarApi();
      }
      const nextProfile: SuperadminProfile = {
        ...profile,
        profileImage: null,
      };
      setProfile(nextProfile);
      broadcastProfileUpdate(nextProfile);
      showToast("Profile picture removed");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to remove profile picture",
      );
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanEmail) {
      showToast("Full name and email address are required.");
      return;
    }

    setSavingDetails(true);
    try {
      let updatedFields: Partial<SuperadminProfile> = {
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
      };
      if (!isPreview) {
        updatedFields = await updateSuperadminProfileApi({
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
        });
      }
      const nextProfile: SuperadminProfile = {
        ...profile,
        ...updatedFields,
      };
      setProfile(nextProfile);
      broadcastProfileUpdate(nextProfile);
      showToast(
        isPreview
          ? "Profile updated successfully! (Preview Mode)"
          : "Profile updated successfully!",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update profile",
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast("Please fill all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match");
      return;
    }

    setUpdatingPassword(true);
    try {
      if (!isPreview) {
        await updateSuperadminPasswordApi({ currentPassword, newPassword });
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(
        isPreview
          ? "Password updated successfully! (Preview Mode)"
          : "Password updated successfully!",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update password",
      );
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  const hasImage = Boolean(profile.profileImage);

  return (
    <StickyScrollPage className="shrink-0 space-y-5 pb-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to manage live profile data."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadProfileData();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Sticky-on-scroll-up Header */}
      <StickyHeaderBar>
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            My Profile
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your personal account details and credentials.
          </p>
        </div>
      </StickyHeaderBar>

      {/* Main Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
        {/* Profile Avatar */}
        <div>
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            Profile Avatar
          </h3>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                if (hasImage) setLightboxOpen(true);
              }}
              aria-label={hasImage ? "View full size avatar" : "User avatar"}
              className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F59E0B] text-2xl font-bold text-white sm:h-20 sm:w-20 ${
                hasImage ? "cursor-pointer hover:opacity-90" : "cursor-default"
              }`}
            >
              {profile.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.profileImage}
                  alt={profile.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{getInitials(profile.fullName)}</span>
              )}
            </button>

            <div className="flex w-full flex-col items-center sm:items-start">
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#161616] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:w-auto dark:bg-[#F59E0B] dark:text-[#161616]"
                >
                  <Upload className="h-4 w-4" />
                  Upload New
                </button>

                {hasImage && (
                  <button
                    type="button"
                    disabled={removingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-500 px-5 text-sm font-semibold text-rose-500 transition-colors hover:bg-rose-500/10 disabled:opacity-50 sm:w-auto"
                  >
                    <Trash2 className="h-4 w-4" />
                    {removingAvatar ? "Removing..." : "Remove"}
                  </button>
                )}
              </div>

              <p className="mt-3 text-center text-xs text-[var(--muted)] sm:text-left">
                Recommended size is 256x256px. Max size 2MB.
              </p>
            </div>
          </div>
        </div>

        <hr className="my-10 border-[var(--border)]" />

        {/* Personal Details */}
        <form onSubmit={handleSaveDetails}>
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            Personal Details
          </h3>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label
                htmlFor="profile-full-name"
                className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  id="profile-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--foreground)] outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--foreground)] outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--foreground)] outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={savingDetails}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#161616] px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#F59E0B] dark:text-[#161616]"
            >
              {savingDetails ? "Saving..." : "Save Personal Details"}
            </button>
          </div>
        </form>

        <hr className="my-10 border-[var(--border)]" />

        {/* Security / Update Password */}
        <form onSubmit={handleUpdatePassword}>
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            Security
          </h3>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Update your password to keep your account secure.
          </p>

          <div className="mt-6">
            <PasswordField
              id="profile-current-password"
              label="Current Password"
              value={currentPassword}
              onChange={setCurrentPassword}
              placeholder="Enter current password"
              icon="lock"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <PasswordField
              id="profile-new-password"
              label="New Password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Enter new password"
              icon="key"
            />
            <PasswordField
              id="profile-confirm-password"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm new password"
              icon="key"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={updatingPassword}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#161616] px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#F59E0B] dark:text-[#161616]"
            >
              {updatingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>

      {cropSource && (
        <AvatarCropModal
          imageSrc={cropSource}
          onSave={handleSaveCroppedAvatar}
          onClose={() => setCropSource(null)}
        />
      )}

      {lightboxOpen && profile.profileImage && (
        <AvatarLightboxModal
          imageSrc={profile.profileImage}
          alt={profile.fullName}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#161616] px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-[#F59E0B] dark:text-[#161616]">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}
