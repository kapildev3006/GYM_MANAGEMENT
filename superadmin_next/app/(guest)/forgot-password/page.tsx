"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Lock, Mail } from "lucide-react";
import {
  forgotSuperadminPasswordApi,
  resetSuperadminPasswordApi,
} from "@/lib/api";

export default function SuperadminForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await forgotSuperadminPasswordApi(email.trim());
      setInfoMessage("Password reset code sent to your email.");
      setStep("reset");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to send reset code.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || newPassword.length < 6) {
      setErrorMessage("Enter the 6-digit code and a password of 6+ characters.");
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await resetSuperadminPasswordApi({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      router.push("/login");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reset password.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#0B0F19] px-4 py-10">
      <div className="w-full max-w-[440px] rounded-3xl border border-white/10 bg-[#161616] p-8 text-white shadow-2xl sm:p-10">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-semibold text-white/60 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Login</span>
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-white">
          {step === "request" ? "Forgot Password" : "Reset Password"}
        </h1>
        <p className="mt-1.5 text-sm text-white/60">
          {step === "request"
            ? "Enter your Superadmin email to receive a reset code."
            : `Enter the verification code sent to ${email}.`}
        </p>

        {errorMessage && (
          <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {errorMessage}
          </div>
        )}
        {infoMessage && (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            {infoMessage}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequestCode} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="reset-email"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gymcrm.com"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F59E0B] text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? "Sending..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="reset-code"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                Verification Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="reset-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="reset-new-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-[#F59E0B] text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
