"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

export function ChangePasswordModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit(currentPassword, newPassword);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="w-full max-w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3
            id="change-password-title"
            className="text-xl font-bold text-[var(--foreground)]"
          >
            Change Password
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--muted)] hover:bg-[var(--foreground)]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Updating..." : "Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Setup2FAModal({
  qrCodeUrl,
  onClose,
  onVerify,
}: {
  qrCodeUrl: string;
  onClose: () => void;
  onVerify: (code: string) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setError(null);
    setVerifying(true);
    try {
      await onVerify(trimmed);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-2fa-title"
    >
      <div className="w-full max-w-[460px] rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xl">
        <h3
          id="setup-2fa-title"
          className="text-center text-2xl font-bold text-[var(--foreground)]"
        >
          Setup Two-Factor Authentication
        </h3>
        <p className="mt-2 text-center text-sm text-[var(--muted)]">
          Scan this QR code with your authenticator app.
        </p>

        <div className="mx-auto mt-6 flex h-[220px] w-[220px] items-center justify-center rounded-2xl bg-white p-3 shadow-inner">
          {qrCodeUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrCodeUrl}
              alt="2FA Authenticator QR Code"
              className="h-[196px] w-[196px] object-contain"
            />
          ) : (
            <span className="text-xs text-red-500">QR unavailable</span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-bold text-[var(--foreground)]">
              Verification Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={verifying}
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying}
              className="rounded-xl bg-[#111111] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {verifying ? "Verifying..." : "Verify & Enable"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Disable2FAModal({
  onClose,
  onDisable,
}: {
  onClose: () => void;
  onDisable: (method: "password" | "otp", code: string) => Promise<void>;
}) {
  const [method, setMethod] = useState<"password" | "otp">("password");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      setError("Please enter your verification credential.");
      return;
    }

    setError(null);
    setVerifying(true);
    try {
      await onDisable(method, value);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to disable 2FA.",
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disable-2fa-title"
    >
      <div className="w-full max-w-[460px] rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xl">
        <h3
          id="disable-2fa-title"
          className="text-center text-2xl font-bold text-[var(--foreground)]"
        >
          Disable Two-Factor Authentication
        </h3>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Please verify your identity to disable 2FA.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <input
                type="radio"
                name="disable-2fa-method"
                checked={method === "password"}
                onChange={() => {
                  setMethod("password");
                  setValue("");
                }}
                className="h-4 w-4 accent-[#E43A15]"
              />
              <span>Account Password</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <input
                type="radio"
                name="disable-2fa-method"
                checked={method === "otp"}
                onChange={() => {
                  setMethod("otp");
                  setValue("");
                }}
                className="h-4 w-4 accent-[#E43A15]"
              />
              <span>Authenticator App</span>
            </label>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-[var(--foreground)]">
              {method === "password" ? "Password" : "Verification Code"}
            </label>
            <input
              type={method === "password" ? "password" : "text"}
              inputMode={method === "password" ? "text" : "numeric"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={
                method === "password"
                  ? "Enter your password"
                  : "Enter 6-digit code"
              }
              className="w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={verifying}
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying}
              className="rounded-xl bg-[#111111] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {verifying ? "Disabling..." : "Verify & Disable"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
