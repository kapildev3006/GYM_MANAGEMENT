"use client";

import { useState, type FormEvent } from "react";
import { ShieldAlert, ShieldCheck, X } from "lucide-react";

interface SetupTwoFactorModalProps {
  qrCodeUrl: string;
  secret: string;
  onVerify: (code: string) => Promise<void>;
  onClose: () => void;
}

export function SetupTwoFactorModal({
  qrCodeUrl,
  secret,
  onVerify,
  onClose,
}: SetupTwoFactorModalProps) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError("Enter a valid 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onVerify(cleaned);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid verification code",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold text-[var(--foreground)]">
              Setup Two-Factor Auth
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <p className="text-sm text-[var(--muted)]">
            Scan this QR code with your Authenticator App (Google Authenticator,
            Authy, etc.):
          </p>

          <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-white p-4">
            {qrCodeUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrCodeUrl}
                alt="2FA QR Code"
                className="h-44 w-44 object-contain"
              />
            ) : (
              <p className="py-12 text-xs text-slate-500">
                QR code unavailable
              </p>
            )}
          </div>

          {secret && (
            <div className="rounded-lg border border-[var(--border)] bg-black/[0.02] px-3 py-2 text-center dark:bg-white/[0.03]">
              <p className="text-[11px] font-medium text-[var(--muted)]">
                Manual setup key
              </p>
              <p className="mt-0.5 select-all font-mono text-xs font-semibold text-[var(--foreground)]">
                {secret}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="twofa-setup-code"
              className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
            >
              6-Digit Code
            </label>
            <input
              id="twofa-setup-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError(null);
              }}
              placeholder="123456"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.25em] text-[var(--foreground)] outline-none focus:border-[#F59E0B]"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-500">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-[#161616] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#F59E0B] dark:text-[#161616]"
            >
              {submitting ? "Verifying..." : "Verify & Enable"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DisableTwoFactorModalProps {
  onDisable: (method: "password" | "otp", code: string) => Promise<void>;
  onClose: () => void;
}

export function DisableTwoFactorModal({
  onDisable,
  onClose,
}: DisableTwoFactorModalProps) {
  const [method, setMethod] = useState<"password" | "otp">("password");
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(
        method === "password"
          ? "Please enter your account password."
          : "Please enter the 6-digit authenticator code.",
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onDisable(method, trimmed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Verification failed. Could not disable 2FA.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            <h2 className="text-base font-bold text-[var(--foreground)]">
              Disable 2FA
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <p className="text-sm text-[var(--muted)]">
            Are you sure you want to disable Two-Factor Authentication? This
            will make your account less secure.
          </p>

          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--foreground)]">
              Verification Method
            </p>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-sm text-[var(--foreground)]">
                <input
                  type="radio"
                  name="disable-method"
                  checked={method === "password"}
                  onChange={() => {
                    setMethod("password");
                    setValue("");
                    setError(null);
                  }}
                  className="accent-[#F59E0B]"
                />
                <span>Account Password</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-sm text-[var(--foreground)]">
                <input
                  type="radio"
                  name="disable-method"
                  checked={method === "otp"}
                  onChange={() => {
                    setMethod("otp");
                    setValue("");
                    setError(null);
                  }}
                  className="accent-[#F59E0B]"
                />
                <span>Authenticator App</span>
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="twofa-disable-input"
              className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
            >
              {method === "password" ? "Password" : "6-Digit Code"}
            </label>
            <input
              id="twofa-disable-input"
              type={method === "password" ? "password" : "text"}
              inputMode={method === "otp" ? "numeric" : undefined}
              maxLength={method === "otp" ? 6 : undefined}
              value={value}
              onChange={(e) => {
                const next =
                  method === "otp"
                    ? e.target.value.replace(/\D/g, "").slice(0, 6)
                    : e.target.value;
                setValue(next);
                if (error) setError(null);
              }}
              placeholder={
                method === "password" ? "Enter your password" : "123456"
              }
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-rose-500"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-500">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:bg-rose-700 disabled:opacity-50"
            >
              {submitting ? "Disabling..." : "Disable"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
