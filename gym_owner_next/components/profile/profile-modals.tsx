"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CheckCircle2, ImageIcon, Trash2, Upload, X } from "lucide-react";
import type { GymInfo, UserProfile } from "@/types/dashboard";

export function EditAvatarModal({
  currentUrl,
  userName,
  onClose,
  onSaveFile,
  onRemove,
}: {
  currentUrl: string;
  userName: string;
  onClose: () => void;
  onSaveFile: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const displaySrc = previewUrl || currentUrl;
  const canRemove =
    Boolean(currentUrl) && !currentUrl.includes("unsplash.com");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-avatar-title"
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3
            id="edit-avatar-title"
            className="text-xl font-bold text-[var(--foreground)]"
          >
            Edit Avatar
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--foreground)]/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-xs text-[var(--muted)]">
          Upload a square profile image for your account avatar.
        </p>

        <div className="mx-auto mt-5 flex h-[200px] w-[200px] items-center justify-center overflow-hidden rounded-full border-2 border-slate-800 dark:border-[#CFFF50]">
          {displaySrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displaySrc}
              alt={userName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-800/15 text-[72px] font-bold text-slate-800 dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
              {(userName.charAt(0) || "U").toUpperCase()}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--foreground)]/[0.08] px-4 py-2 text-xs font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/15">
            <Upload className="h-4 w-4" />
            <span>Upload New Image</span>
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {canRemove && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onRemove();
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500 px-3.5 py-2 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              <span>Remove</span>
            </button>
          )}
        </div>

        <div className="mt-7 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--foreground)]/5"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!selectedFile) {
                onClose();
                return;
              }
              setBusy(true);
              try {
                await onSaveFile(selectedFile);
                onClose();
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-xl bg-slate-800 px-5 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
          >
            {busy ? "Saving..." : "Save Avatar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditPersonalModal({
  user,
  onClose,
  onSave,
}: {
  user: UserProfile;
  onClose: () => void;
  onSave: (name: string, phone: string) => Promise<void>;
}) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);

  const roleLabel = user.role === "superadmin" ? "Superadmin" : "Gym Owner";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(name.trim(), phone.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-personal-title"
    >
      <div className="w-full max-w-[500px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3
            id="edit-personal-title"
            className="text-xl font-bold text-[var(--foreground)]"
          >
            Edit Personal Information
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--foreground)]/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Email Address
            </label>
            <input
              type="email"
              value={user.email ?? ""}
              disabled
              readOnly
              className="w-full rounded-lg border border-[var(--border)]/60 bg-[var(--foreground)]/[0.05] px-3.5 py-2.5 text-sm text-[var(--muted)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Role
            </label>
            <input
              type="text"
              value={roleLabel}
              disabled
              readOnly
              className="w-full rounded-lg border border-[var(--border)]/60 bg-[var(--foreground)]/[0.05] px-3.5 py-2.5 text-sm text-[var(--muted)]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--foreground)]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-800 px-5 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditGymModal({
  gym,
  logoSrc,
  onClose,
  onSave,
}: {
  gym: GymInfo;
  logoSrc: string;
  onClose: () => void;
  onSave: (payload: {
    gymName: string;
    address: string;
    contactPhone: string;
    logoFile?: File | null;
  }) => Promise<void>;
}) {
  const [gymName, setGymName] = useState(gym.name ?? "");
  const [address, setAddress] = useState(gym.address ?? "");
  const [contactPhone, setContactPhone] = useState(gym.contactPhone ?? "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        gymName: gymName.trim(),
        address: address.trim(),
        contactPhone: contactPhone.trim(),
        logoFile,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-gym-title"
    >
      <div className="max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3
            id="edit-gym-title"
            className="text-xl font-bold text-[var(--foreground)]"
          >
            Edit Gym Information
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--foreground)]/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Gym Name
            </label>
            <input
              type="text"
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Phone Number
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <p className="mb-3 text-sm font-bold text-[var(--foreground)]">
              Gym Logo
            </p>
            <div className="flex items-center gap-4">
              <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--foreground)]/[0.06]">
                {logoFile ? (
                  <CheckCircle2 className="h-6 w-6 text-green-500" />
                ) : logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt="Gym logo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-[var(--muted)]" />
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-800/10 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-800/15 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50] dark:hover:bg-[#CFFF50]/25">
                <Upload className="h-4 w-4" />
                <span>{logoFile ? logoFile.name : "Change Logo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setLogoFile(file);
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--foreground)]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-800 px-5 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FullScreenLogoModal({
  src,
  onClose,
}: {
  src: string;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close image preview"
        onClick={onClose}
        className="absolute right-6 top-6 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
      >
        <X className="h-6 w-6" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Gym logo preview"
        className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
