"use client";

import { useCallback, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { verifyEmailApi } from "@/lib/api";
import { OtpInput } from "@/components/auth/otp-input";

interface VerifyEmailViewProps {
  userId?: string;
}

export function VerifyEmailView({ userId = "" }: VerifyEmailViewProps) {
  const router = useRouter();
  const [otpCode, setOtpCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitVerification = useCallback(
    async (codeToVerify: string) => {
      const trimmedUserId = userId.trim();
      if (!trimmedUserId) {
        setErrorMessage(
          "Missing user ID. Please sign up or sign in again to verify your email.",
        );
        return;
      }
      if (codeToVerify.length !== 6) return;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const data = await verifyEmailApi(trimmedUserId, codeToVerify);
        if (data.token) {
          window.localStorage.setItem("token", data.token);
        }
        router.push("/gym-setup");
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Verification failed",
        );
        setOtpCode("");
      } finally {
        setIsLoading(false);
      }
    },
    [router, userId],
  );

  const handleOtpChange = (next: string) => {
    if (errorMessage) {
      setErrorMessage(null);
    }
    setOtpCode(next);
    if (next.length === 6 && !isLoading && userId.trim()) {
      void submitVerification(next);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitVerification(otpCode);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[#F8FAFC] px-4 py-6">
      <div className="flex items-center">
        <Link
          href="/login"
          aria-label="Back to login"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-black transition-colors hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-center py-6">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[480px] rounded-3xl bg-white px-7 py-12 shadow-[0_8px_24px_rgba(0,0,0,0.04)] sm:px-12 sm:py-14"
        >
          <div className="text-center">
            <h1 className="text-[32px] font-extrabold tracking-[-0.5px] text-[#0F172A]">
              Verification Code
            </h1>
            <p className="mt-4 text-base text-[#64748B]">
              We sent a 6-digit code to your email.
            </p>
          </div>

          <div className="mt-10">
            <OtpInput
              value={otpCode}
              disabled={isLoading}
              onChange={handleOtpChange}
            />
          </div>

          {!userId.trim() && !errorMessage && (
            <p className="mt-5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-center text-xs font-medium text-amber-800">
              No verification session found. Open this page from Sign Up or Sign
              In to verify your account.
            </p>
          )}

          {errorMessage && (
            <p className="mt-6 text-center text-sm font-medium text-red-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || otpCode.length < 6}
            className="mt-10 flex h-[56px] w-full items-center justify-center rounded-xl bg-[#0F172A] text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              "Verify Account"
            )}
          </button>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Already verified?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0F172A] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
