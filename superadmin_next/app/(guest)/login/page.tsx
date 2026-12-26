"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import {
  loginSuperadminApi,
  sendSuperadminFallback2FAApi,
  verifySuperadmin2FAApi,
} from "@/lib/api";

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=60&w=1200&auto=format&fit=crop",
] as const;

export default function SuperadminLoginPage() {
  const router = useRouter();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscurePassword, setObscurePassword] = useState(true);

  const [is2FAStep, setIs2FAStep] = useState(false);
  const [userIdFor2FA, setUserIdFor2FA] = useState<string | null>(null);
  const [twoFactorMethod, setTwoFactorMethod] = useState<string>("app");
  const [otpCode, setOtpCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % BACKGROUND_IMAGES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const response = await loginSuperadminApi(email.trim(), password);

      if (response.requires2FA) {
        setIs2FAStep(true);
        setUserIdFor2FA(response.userId ?? null);
        setTwoFactorMethod(response.method ?? "app");
        setInfoMessage(
          response.method === "email"
            ? "A 6-digit verification code was sent to your email."
            : "Enter the 6-digit code from your authenticator app.",
        );
        return;
      }

      window.localStorage.removeItem("token");
      router.refresh();
      router.push("/dashboard");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid email or password.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userIdFor2FA || otpCode.trim().length < 6) {
      setErrorMessage("Please enter the 6-digit verification code.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await verifySuperadmin2FAApi(userIdFor2FA, otpCode.trim());
      window.localStorage.removeItem("token");
      router.refresh();
      router.push("/dashboard");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendFallbackEmail = async () => {
    if (!userIdFor2FA) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await sendSuperadminFallback2FAApi(userIdFor2FA);
      setInfoMessage(res.message || "Verification code sent to your email.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to send verification code.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0B0F19] px-4 py-10">
      {BACKGROUND_IMAGES.map((src, idx) => (
        <div
          key={src}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-[1200ms] ${
            idx === currentImageIndex ? "opacity-35" : "opacity-0"
          }`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B0F19]/90 via-[#111827]/80 to-black/90"
      />

      <div className="relative z-10 w-full max-w-[440px] rounded-3xl border border-white/10 bg-[#161616]/95 p-8 text-white shadow-2xl backdrop-blur-md sm:p-10">
        <div className="text-center">
          <div className="text-2xl font-black tracking-tight">
            <span>GYM </span>
            <span className="text-[#F59E0B]">X</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold tracking-[1.4px] text-white/50 uppercase">
            Super Admin Portal
          </p>
        </div>

        <h1 className="mt-7 text-center text-2xl font-bold text-white">
          {is2FAStep ? "Two-Factor Verification" : "Admin Sign In"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-white/60">
          {is2FAStep
            ? `Verify using your ${twoFactorMethod === "email" ? "email" : "authenticator app"} code.`
            : "Sign in with your Superadmin credentials."}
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

        {!is2FAStep ? (
          <form onSubmit={handleLoginSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="superadmin-email"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="superadmin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gymcrm.com"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-4 pl-10 text-sm text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="superadmin-password"
                  className="text-xs font-semibold text-white/70"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#F59E0B] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="superadmin-password"
                  type={obscurePassword ? "password" : "text"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-11 pl-10 text-sm text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={obscurePassword ? "Show password" : "Hide password"}
                  onClick={() => setObscurePassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                >
                  {obscurePassword ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-[#F59E0B] text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handle2FASubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="superadmin-otp"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                6-Digit Verification Code
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="superadmin-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="000000"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pr-4 pl-10 text-center text-base font-bold tracking-[6px] text-white placeholder:text-white/30 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F59E0B] text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
              ) : (
                "Verify & Continue"
              )}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleSendFallbackEmail}
                disabled={isLoading}
                className="font-medium text-[#F59E0B] hover:underline disabled:opacity-50"
              >
                Send code to email instead
              </button>
              <button
                type="button"
                onClick={() => {
                  setIs2FAStep(false);
                  setOtpCode("");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className="text-white/60 hover:text-white"
              >
                Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
