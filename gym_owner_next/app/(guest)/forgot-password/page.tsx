"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { forgotPasswordApi, resetPasswordApi } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [obscurePassword, setObscurePassword] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      setErrorMessage(null);
      setSuccessMessage(null);
      return;
    }
    router.push("/login");
  };

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const message = await forgotPasswordApi(trimmedEmail);
      setStep(2);
      setSuccessMessage(message);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to send reset code",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedCode = code.trim();
    if (!trimmedCode || !newPassword) {
      setErrorMessage("Please enter both the reset code and your new password.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const message = await resetPasswordApi(
        trimmedEmail,
        trimmedCode,
        newPassword,
      );
      setSuccessMessage(message);
      setIsRedirecting(true);
      redirectTimerRef.current = window.setTimeout(() => {
        router.push("/login");
      }, 1200);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reset password",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[#F8FAFC] px-4 py-6">
      {/* Top Bar Back Button */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={handleBack}
          aria-label={step === 2 ? "Back to email step" : "Back to login"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-black transition-colors hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      </div>

      {/* Centered Card */}
      <div className="flex flex-1 items-center justify-center py-6">
        <form
          onSubmit={step === 1 ? handleRequestCode : handleResetPassword}
          className="w-full max-w-[400px] rounded-2xl bg-white p-8 shadow-[0_8px_24px_rgba(0,0,0,0.05)] sm:p-10"
        >
          <h1 className="text-[28px] font-bold tracking-[-0.5px] text-black">
            {step === 1 ? "Forgot Password?" : "Reset Password"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-black/55">
            {step === 1
              ? "Enter your email address and we will send you a code to reset your password."
              : `We sent a 6-digit code to ${email.trim()}. Enter it below along with your new password.`}
          </p>

          <div className="mt-8 space-y-4">
            {step === 1 ? (
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-2 block text-sm font-semibold text-black/85"
                >
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm text-black placeholder:text-gray-400 focus:border-2 focus:border-black focus:outline-none"
                />
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="reset-code"
                    className="mb-2 block text-sm font-semibold text-black/85"
                  >
                    Reset Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm text-black placeholder:text-gray-400 focus:border-2 focus:border-black focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-password"
                    className="mb-2 block text-sm font-semibold text-black/85"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={obscurePassword ? "password" : "text"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-gray-300 bg-white py-3.5 pl-4 pr-11 text-sm text-black placeholder:text-gray-400 focus:border-2 focus:border-black focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setObscurePassword((prev) => !prev)}
                      aria-label={
                        obscurePassword ? "Show password" : "Hide password"
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-black/55 hover:text-black"
                    >
                      {obscurePassword ? (
                        <EyeOff className="h-[18px] w-[18px]" />
                      ) : (
                        <Eye className="h-[18px] w-[18px]" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {successMessage && (
            <p className="mt-5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700">
              {successMessage}
            </p>
          )}

          {errorMessage && (
            <p className="mt-5 text-sm font-medium text-red-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || isRedirecting}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-xl bg-[#CFFF50] text-base font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isLoading ? (
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
            ) : step === 1 ? (
              "Send Code"
            ) : (
              "Reset Password"
            )}
          </button>

          <p className="mt-6 text-center text-sm text-gray-600">
            Remember your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-black hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
