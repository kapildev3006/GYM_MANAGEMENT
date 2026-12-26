import { ArrowRight, CheckCircle2 } from "lucide-react";

export default function SuccessPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="flex w-full max-w-[400px] flex-col items-center rounded-3xl border border-gray-200/80 bg-white p-10 text-center shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex h-[104px] w-[104px] items-center justify-center rounded-full bg-[#DCFCE7]">
          <CheckCircle2 className="h-16 w-16 text-[#16A34A]" />
        </div>

        <h1 className="mt-8 text-[28px] font-bold leading-tight text-[#0F172A]">
          Payment Successful!
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[#64748B]">
          Your subscription is now active. You are all set to start managing
          your gym.
        </p>

        {/* Full navigation clears stale Next.js router/prefetch cache so sidebar & guarded routes unlock immediately */}
        <a
          href="/dashboard"
          className="mt-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#6366F1] px-12 py-4 text-base font-bold text-white transition-colors hover:bg-[#5558E3]"
        >
          <span>Go to Dashboard</span>
          <ArrowRight className="h-5 w-5" />
        </a>
      </div>
    </div>
  );
}
