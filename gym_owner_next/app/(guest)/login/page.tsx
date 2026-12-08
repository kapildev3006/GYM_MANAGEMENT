"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Eye, EyeOff } from "lucide-react";
import {
  fetchCurrentUser,
  googleLoginApi,
  loginApi,
  sendFallback2FAApi,
  verify2FALoginApi,
} from "@/lib/api";
import {
  GoogleAuthButton,
  type GoogleUserPayload,
} from "@/components/auth/google-auth-button";
import { OtpInput } from "@/components/auth/otp-input";

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1576678927484-cc907957088c?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1593079831268-3381b0c4239a?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=60&w=1200&auto=format&fit=crop",
] as const;

const MOBILE_BG_IMAGE =
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=60&w=800&auto=format&fit=crop";

const SOCIAL_AVATARS = [
  "https://i.pravatar.cc/150?img=11",
  "https://i.pravatar.cc/150?img=12",
  "https://i.pravatar.cc/150?img=13",
  "https://i.pravatar.cc/150?img=14",
];

export default function LoginPage() {
  const router = useRouter();
  const appName = "FitZone";

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [obscurePassword, setObscurePassword] = useState(true);

  const [show2FA, setShow2FA] = useState(false);
  const [twoFactorUserId, setTwoFactorUserId] = useState<string | null>(null);
  const [twoFactorMethod, setTwoFactorMethod] = useState<string | null>(null);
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

  const handleAuthSuccess = async (isNewUser?: boolean) => {
    window.localStorage.removeItem("token");
    if (rememberMe) {
      window.localStorage.setItem("rememberMe", "true");
    } else {
      window.localStorage.removeItem("rememberMe");
    }

    let needsSetup = isNewUser;
    if (needsSetup === undefined) {
      const me = await fetchCurrentUser().catch(() => null);
      needsSetup = me ? !me.gym : false;
    }

    window.localStorage.setItem("isGymSetup", needsSetup ? "false" : "true");
    router.push(needsSetup ? "/gym-setup" : "/dashboard");
  };

  const handleSuspendedResponse = (
    suspensionId: string | undefined,
    fallbackMessage?: string,
  ) => {
    if (suspensionId) {
      router.push(`/suspended/${suspensionId}`);
      return;
    }
    setErrorMessage(
      fallbackMessage ||
        "Your gym account is suspended. Please contact platform support.",
    );
  };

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
      const response = await loginApi(email.trim(), password);

      if (response.isSuspended) {
        handleSuspendedResponse(response.suspensionId, response.message);
        return;
      }

      if (response.requiresEmailVerification) {
        if (response.userId) {
          router.push(`/verify-email/${response.userId}`);
          return;
        }
        setInfoMessage(
          response.message || "Please verify your email address to continue.",
        );
        return;
      }

      if (response.requires2FA && response.userId) {
        setShow2FA(true);
        setTwoFactorUserId(response.userId);
        setTwoFactorMethod(response.method ?? "app");
        return;
      }

      if (response.authenticated || response.token) {
        await handleAuthSuccess(response.isNewUser);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to sign in.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async (e: FormEvent) => {
    e.preventDefault();
    if (!twoFactorUserId || otpCode.length < 6) {
      setErrorMessage("Please enter the 6-digit verification code.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const response = await verify2FALoginApi(twoFactorUserId, otpCode);

      if (response.isSuspended) {
        handleSuspendedResponse(response.suspensionId, response.message);
        return;
      }

      if (response.authenticated || response.token) {
        await handleAuthSuccess(response.isNewUser);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendBackupOtp = async () => {
    if (!twoFactorUserId) return;
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const msg = await sendFallback2FAApi(twoFactorUserId);
      setInfoMessage(msg);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not send backup OTP.",
      );
    }
  };

  const handleGoogleProfile = async (profile: GoogleUserPayload) => {
    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const response = await googleLoginApi(profile);
      if (response.isSuspended) {
        handleSuspendedResponse(response.suspensionId, response.message);
        return;
      }
      if (response.authenticated || response.token) {
        await handleAuthSuccess(response.isNewUser);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Google Sign-In failed.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-white text-black">
      {/* Left Side — Branding & Rotating Gym Carousel (Desktop >= 900px / lg) */}
      <div className="relative hidden overflow-hidden bg-black lg:flex lg:w-[45.45%]">
        {BACKGROUND_IMAGES.map((url, idx) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={url}
            src={url}
            alt="Gym interior"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              idx === currentImageIndex ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {/* Dark Scrim Overlay */}
        <div className="absolute inset-0 bg-black/75" />

        {/* Branding Content */}
        <div className="relative z-10 flex h-full w-full flex-col justify-between p-12">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#CFFF50]/10">
              <Dumbbell className="h-8 w-8 text-[#CFFF50]" />
            </div>
            <div>
              <p className="text-[28px] leading-tight font-bold text-white">
                {appName}
              </p>
              <p className="text-xs font-semibold tracking-[2px] text-white/55 uppercase">
                GYM MANAGEMENT
              </p>
            </div>
          </div>

          {/* Marketing Headline */}
          <div>
            <h2 className="text-[48px] leading-[1.1] font-bold tracking-[-1px] text-white">
              Elevate your
              <br />
              gym management
              <br />
              experience.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/70">
              Streamline operations, boost member engagement, and grow your
              revenue with {appName}&apos;s all-in-one platform.
            </p>
          </div>

          {/* Social Proof Avatar Stack */}
          <div className="flex items-center gap-4">
            <div className="flex -space-x-3">
              {SOCIAL_AVATARS.map((avatarUrl, idx) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={avatarUrl}
                  src={avatarUrl}
                  alt={`Gym owner ${idx + 1}`}
                  className="h-9 w-9 rounded-full border-2 border-[#161616] object-cover"
                />
              ))}
            </div>
            <span className="text-sm font-medium text-white/55">
              Trusted by 2,000+ gym owners
            </span>
          </div>
        </div>
      </div>

      {/* Right Side — Login Form */}
      <div className="relative flex flex-1 items-center justify-center bg-white lg:bg-white">
        {/* Mobile Background Image + Dark Filter */}
        <div className="absolute inset-0 lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MOBILE_BG_IMAGE}
            alt="Gym backdrop"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-black/55" />
        </div>

        {/* Form Card */}
        <div className="relative z-10 mx-4 w-full max-w-[400px] rounded-2xl bg-white/90 p-8 shadow-xl backdrop-blur-sm lg:mx-0 lg:rounded-none lg:bg-transparent lg:p-8 lg:shadow-none lg:backdrop-blur-none">
          <div className="text-center lg:text-left">
            <h1 className="text-[32px] font-bold tracking-[-0.5px] text-black">
              Welcome back
            </h1>
            <p className="mt-2 text-base text-gray-600">
              Please enter your details to sign in.
            </p>
          </div>

          <form
            onSubmit={show2FA ? handleVerify2FA : handleLoginSubmit}
            className="mt-10"
          >
            {show2FA ? (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-semibold text-black/85">
                    Enter 2FA Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShow2FA(false);
                      setOtpCode("");
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    className="text-xs font-semibold text-gray-600 hover:text-black"
                  >
                    Back to login
                  </button>
                </div>

                <OtpInput
                  value={otpCode}
                  disabled={isLoading}
                  onChange={setOtpCode}
                />

                {twoFactorMethod === "app" && (
                  <button
                    type="button"
                    onClick={() => void handleSendBackupOtp()}
                    className="mt-3 text-xs font-semibold text-gray-600 underline hover:text-black"
                  >
                    Can&apos;t access app? Send backup code to email
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {/* Email */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-black/85">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm text-black placeholder:text-gray-400 focus:border-2 focus:border-black focus:outline-none"
                    required
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-black/85">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={obscurePassword ? "password" : "text"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-gray-300 bg-white py-3.5 pl-4 pr-12 text-sm text-black placeholder:text-gray-400 focus:border-2 focus:border-black focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      aria-label={
                        obscurePassword ? "Show password" : "Hide password"
                      }
                      onClick={() => setObscurePassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    >
                      {obscurePassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember & Forgot Password */}
                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-black">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 accent-black"
                    />
                    <span>Remember for 30 days</span>
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-sm font-semibold text-black hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>
            )}

            {errorMessage && (
              <p className="mt-4 text-sm font-medium text-red-600">
                {errorMessage}
              </p>
            )}

            {infoMessage && (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                {infoMessage}
              </p>
            )}

            {/* Primary Sign In / Verify Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="mt-7 flex h-[52px] w-full items-center justify-center rounded-xl bg-[#CFFF50] text-base font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? (
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
              ) : show2FA ? (
                "Verify 2FA"
              ) : (
                "Sign In"
              )}
            </button>

            {/* OR Divider */}
            <div className="my-4 flex items-center gap-4">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs font-medium text-black/55">OR</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            {/* Google Sign In Button */}
            <GoogleAuthButton
              disabled={isLoading}
              onGoogleProfile={handleGoogleProfile}
              onError={(msg) => setErrorMessage(msg)}
            />

            {/* Sign Up Prompt */}
            <p className="mt-8 text-center text-sm text-gray-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-semibold text-black hover:underline"
              >
                Sign up
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
