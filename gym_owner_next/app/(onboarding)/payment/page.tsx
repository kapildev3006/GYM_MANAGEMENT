"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  ExternalLink,
  Lock,
  QrCode,
} from "lucide-react";
import { subscribePlanApi } from "@/lib/api";

type PaymentMethod = "card" | "upi";

const BASE_PRICES: Record<string, number> = {
  basic: 999,
  starter: 999,
  pro: 2499,
  enterprise: 3999,
};

function formatPrice(amount: number): string {
  return `₹${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

function capitalize(value: string): string {
  if (!value) return "Pro";
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawPlan = (searchParams.get("plan") ?? "pro").toLowerCase();
  const plan = rawPlan in BASE_PRICES ? rawPlan : "pro";
  const billing = searchParams.get("billing") ?? "monthly";

  const baseMonthly = BASE_PRICES[plan] ?? 2499;
  let totalAmount = baseMonthly;
  if (billing === "quarterly") {
    totalAmount = Math.round(baseMonthly * 0.9) * 3;
  } else if (billing === "annually") {
    totalAmount = Math.round(baseMonthly * 0.85) * 12;
  }
  const formattedPrice = formatPrice(totalAmount);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("card");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [upiId, setUpiId] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const updatedGym = await subscribePlanApi({
        plan,
        billingCycle: billing,
        isTrialActive: false,
        paymentMethod: selectedMethod === "upi" ? "UPI" : "Credit Card",
      });
      const confirmedPlan = String(updatedGym.subscriptionPlan ?? "").trim().toLowerCase();
      if (!confirmedPlan || confirmedPlan === "null" || confirmedPlan === "pending") {
        throw new Error("Subscription was not confirmed. Please retry.");
      }
      window.localStorage.setItem("isGymSetup", "true");
      router.refresh();
      router.push("/success");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Payment failed. Please retry.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <form
        onSubmit={handleCheckout}
        className="w-full max-w-[500px] rounded-3xl border border-gray-200/80 bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:p-10"
      >
        {/* Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/choose-plan"
              aria-label="Back to choose plan"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-black/70 transition-colors hover:bg-black/5 hover:text-black"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-bold text-[#0F172A]">Checkout</h1>
          </div>

          <span className="rounded-xl bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#6366F1] sm:text-sm">
            {capitalize(plan)} Plan
          </span>
        </div>

        {/* Summary Box */}
        <div className="mt-8 flex items-center justify-between rounded-2xl border border-gray-200/80 bg-[#F8FAFC] p-6">
          <div>
            <p className="text-base text-[#64748B]">Total Due Today</p>
            <p className="mt-0.5 text-xs capitalize text-[#94A3B8]">
              {billing} billing
            </p>
          </div>
          <p className="text-[32px] font-bold tracking-tight text-[#0F172A]">
            {formattedPrice}
          </p>
        </div>

        {/* Payment Method */}
        <div className="mt-8">
          <p className="text-sm font-bold text-[#0F172A]">Payment Method</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSelectedMethod("card")}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-3 transition-colors ${
                selectedMethod === "card"
                  ? "border-[#6366F1] bg-[#EEF2FF] text-[#6366F1]"
                  : "border-gray-200/80 bg-[#F8FAFC] text-black/55 hover:text-black/80"
              }`}
            >
              <CreditCard className="h-6 w-6" />
              <span
                className={`text-xs ${selectedMethod === "card" ? "font-bold" : "font-medium"}`}
              >
                Credit Card
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMethod("upi")}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-3 transition-colors ${
                selectedMethod === "upi"
                  ? "border-[#6366F1] bg-[#EEF2FF] text-[#6366F1]"
                  : "border-gray-200/80 bg-[#F8FAFC] text-black/55 hover:text-black/80"
              }`}
            >
              <QrCode className="h-6 w-6" />
              <span
                className={`text-xs ${selectedMethod === "upi" ? "font-bold" : "font-medium"}`}
              >
                UPI / QR
              </span>
            </button>
          </div>
        </div>

        {/* Dynamic Method Form */}
        {selectedMethod === "card" ? (
          <div className="mt-6 space-y-3">
            <div>
              <label
                htmlFor="card-name"
                className="mb-1.5 block text-xs font-semibold text-black/60"
              >
                Name on Card
              </label>
              <input
                id="card-name"
                type="text"
                autoComplete="cc-name"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="John Doe"
                className="w-full rounded-xl border border-gray-200/80 bg-[#F8FAFC] px-4 py-3 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="card-number"
                className="mb-1.5 block text-xs font-semibold text-black/60"
              >
                Card Number
              </label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-black/50" />
                <input
                  id="card-number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4242 4242 4242 4242"
                  className="w-full rounded-xl border border-gray-200/80 bg-[#F8FAFC] py-3 pl-11 pr-4 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="card-expiry"
                  className="mb-1.5 block text-xs font-semibold text-black/60"
                >
                  MM/YY
                </label>
                <input
                  id="card-expiry"
                  type="text"
                  autoComplete="cc-exp"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="12/28"
                  className="w-full rounded-xl border border-gray-200/80 bg-[#F8FAFC] px-4 py-3 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="card-cvc"
                  className="mb-1.5 block text-xs font-semibold text-black/60"
                >
                  CVC
                </label>
                <input
                  id="card-cvc"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value)}
                  placeholder="123"
                  className="w-full rounded-xl border border-gray-200/80 bg-[#F8FAFC] px-4 py-3 text-sm text-black/85 placeholder:text-black/35 focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-xl border border-gray-200/80 bg-[#F8FAFC] p-6 text-center">
            <QrCode className="h-16 w-16 text-black/55" />
            <p className="mt-4 text-sm text-black/80">
              Scan this QR code with any UPI app to pay
            </p>
            <span className="my-5 text-xs font-bold text-black/35">OR</span>
            <input
              type="text"
              aria-label="Enter UPI ID"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="Enter UPI ID (e.g. username@upi)"
              className="w-full rounded-xl border border-gray-200/80 bg-white px-4 py-3 text-sm text-black/85 placeholder:text-black/40 focus:border-[#6366F1] focus:outline-none"
            />
          </div>
        )}

        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-center text-sm font-medium text-red-600">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isProcessing}
          className="mt-8 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#6366F1] text-base font-bold text-white transition-colors hover:bg-[#5558E3] disabled:opacity-60"
        >
          {isProcessing ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : selectedMethod === "card" ? (
            <>
              <Lock className="h-4 w-4" />
              <span>Pay {formattedPrice} Securely</span>
            </>
          ) : (
            <>
              <ExternalLink className="h-4 w-4" />
              <span>Continue to Pay</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#6366F1]" />
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
