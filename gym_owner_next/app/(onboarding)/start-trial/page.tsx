"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Rocket } from "lucide-react";
import { subscribePlanApi } from "@/lib/api";

export default function StartTrialPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleStartTrial = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const updatedGym = await subscribePlanApi({
        plan: "trial",
        isTrialActive: true,
      });
      if (!updatedGym.subscriptionPlan && !updatedGym.trialActive) {
        throw new Error("Trial activation was not confirmed. Please retry.");
      }
      window.localStorage.setItem("isGymSetup", "true");
      router.refresh();
      router.push("/dashboard");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to start trial",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-[450px] rounded-3xl border border-gray-200/80 bg-white p-8 text-center shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-12">
        <div className="mx-auto flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#EEF2FF]">
          <Rocket className="h-12 w-12 text-[#6366F1]" />
        </div>

        <h1 className="mt-8 text-[28px] font-black leading-tight text-[#0F172A]">
          Start Your 14-Day Free Trial
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[#64748B]">
          Get full access to all premium features. No credit card required.
          Upgrade anytime.
        </p>

        {errorMessage && (
          <p className="mt-6 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
            {errorMessage}
          </p>
        )}

        <button
          type="button"
          disabled={isLoading}
          onClick={handleStartTrial}
          className="mt-12 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6366F1] py-5 text-lg font-bold text-white transition-colors hover:bg-[#5558E3] disabled:opacity-60"
        >
          {isLoading ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              <span>Start Free Trial Now</span>
              <ArrowRight className="h-5 w-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
