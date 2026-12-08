"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2 } from "lucide-react";
import { setupGymApi } from "@/lib/api";

export default function GymSetupPage() {
  const router = useRouter();
  const appName = "FitZone";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  const handlePickLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (logoPreviewUrl) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveLogo = () => {
    if (logoPreviewUrl) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    setLogoFile(null);
    setLogoPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedAddress = address.trim();
    const trimmedPhone = contactPhone.trim();

    if (!trimmedName || !trimmedAddress || !trimmedPhone) {
      setErrorMessage("Please fill out all fields.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await setupGymApi({
        name: trimmedName,
        address: trimmedAddress,
        contactPhone: trimmedPhone,
        logo: logoFile,
      });
      window.localStorage.setItem("isGymSetup", "true");
      router.push("/start-trial");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to setup gym",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[500px] rounded-3xl border border-gray-200/80 bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-10"
      >
        <h1 className="text-center text-2xl font-bold text-[#0F172A]">
          Tell us about your gym
        </h1>
        <p className="mt-2 text-center text-sm text-[#64748B]">
          Let&apos;s set up your workspace in {appName}.
        </p>

        {/* Gym Logo Upload */}
        <div className="mt-8 flex flex-col items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePickLogo}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload gym logo"
            className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-[#F8FAFC] transition-transform hover:scale-105"
          >
            {logoPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoPreviewUrl}
                alt="Selected gym logo"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="h-7 w-7 text-black/40" />
            )}
          </button>

          <div className="mt-3">
            {logoPreviewUrl ? (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove Logo</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-bold text-[#6366F1] hover:underline"
              >
                Upload Gym Logo
              </button>
            )}
          </div>
        </div>

        {/* Form Fields */}
        <div className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="gym-name"
              className="mb-1.5 block text-xs font-semibold text-black/60"
            >
              Gym Name
            </label>
            <input
              id="gym-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., IronPeak Fitness"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] px-4 py-3.5 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gym-address"
              className="mb-1.5 block text-xs font-semibold text-black/60"
            >
              Business Address
            </label>
            <input
              id="gym-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, City, State"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] px-4 py-3.5 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gym-phone"
              className="mb-1.5 block text-xs font-semibold text-black/60"
            >
              Contact Phone
            </label>
            <input
              id="gym-phone"
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-gray-200 bg-[#F8FAFC] px-4 py-3.5 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
            />
          </div>
        </div>

        {errorMessage && (
          <p className="mt-4 text-center text-sm font-medium text-red-600">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="mt-8 flex h-[52px] w-full items-center justify-center rounded-xl bg-[#CFFF50] text-base font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isLoading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
          ) : (
            "Continue"
          )}
        </button>
      </form>
    </div>
  );
}
