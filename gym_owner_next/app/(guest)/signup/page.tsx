"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { googleLoginApi, signupApi } from "@/lib/api";
import {
  GoogleAuthButton,
  type GoogleUserPayload,
} from "@/components/auth/google-auth-button";

export default function SignupPage() {
  const router = useRouter();
  const appName = "FitZone";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscurePassword, setObscurePassword] = useState(true);

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setProfileImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setErrorMessage("Please fill all fields");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const data = await signupApi({
        name: trimmedName,
        email: trimmedEmail,
        password,
        profileImage,
      });

      if (data.requiresEmailVerification && data.userId) {
        router.push(`/verify-email/${data.userId}`);
        return;
      }

      if (data.authenticated || data.token) {
        window.localStorage.removeItem("token");
        window.localStorage.setItem("isGymSetup", "false");
        router.push("/gym-setup");
        return;
      }

      setErrorMessage(data.message || "Signup completed. Please log in.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleProfile = async (profile: GoogleUserPayload) => {
    setIsLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const response = await googleLoginApi(profile);
      if (response.isSuspended) {
        if (response.suspensionId) {
          router.push(`/suspended/${response.suspensionId}`);
          return;
        }
        setErrorMessage(
          response.message || "Your account is currently suspended.",
        );
        return;
      }
      if (response.authenticated || response.token) {
        window.localStorage.removeItem("token");
        const needsSetup = Boolean(response.isNewUser);
        window.localStorage.setItem("isGymSetup", needsSetup ? "false" : "true");
        router.push(needsSetup ? "/gym-setup" : "/dashboard");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Google Sign-Up failed.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <form
        onSubmit={handleSignup}
        className="w-full max-w-[400px] rounded-3xl border border-gray-200/80 bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.05)]"
      >
        {/* Profile Image Picker */}
        <div className="flex justify-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImagePick}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload profile photo"
            className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#6366F1]/50 bg-[#EEF2FF] transition-transform hover:scale-105"
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Selected profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera className="h-8 w-8 text-[#6366F1]" />
            )}
          </button>
        </div>

        <h1 className="mt-6 text-center text-2xl font-bold text-[#0F172A]">
          Create Your Account
        </h1>
        <p className="mt-2 text-center text-sm text-[#64748B]">
          Join {appName} and manage your gym like a pro.
        </p>

        {/* Input Fields */}
        <div className="mt-8 space-y-4">
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-black/50" />
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-11 pr-4 text-sm text-black/85 placeholder:text-black/40 focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-black/50" />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-11 pr-4 text-sm text-black/85 placeholder:text-black/40 focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-black/50" />
            <input
              type={obscurePassword ? "password" : "text"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-11 pr-11 text-sm text-black/85 placeholder:text-black/40 focus:border-[#6366F1] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setObscurePassword((prev) => !prev)}
              aria-label={obscurePassword ? "Show password" : "Hide password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-black/50 hover:text-black"
            >
              {obscurePassword ? (
                <EyeOff className="h-[18px] w-[18px]" />
              ) : (
                <Eye className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <p className="mt-4 text-center text-sm font-medium text-red-600">
            {errorMessage}
          </p>
        )}

        {infoMessage && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
            {infoMessage}
          </p>
        )}

        {/* Primary Sign Up Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="mt-8 flex h-[52px] w-full items-center justify-center rounded-xl bg-[#CFFF50] text-base font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isLoading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
          ) : (
            "Sign Up"
          )}
        </button>

        {/* Divider */}
        <div className="my-4 flex items-center gap-4">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs font-medium text-black/55">OR</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Google Sign Up Button */}
        <GoogleAuthButton
          disabled={isLoading}
          className="h-12"
          onGoogleProfile={handleGoogleProfile}
          onError={(msg) => setErrorMessage(msg)}
        />

        {/* Log In Link */}
        <p className="mt-4 text-center text-sm text-black/55">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-[#6366F1] hover:underline"
          >
            Log In
          </Link>
        </p>
      </form>
    </div>
  );
}
