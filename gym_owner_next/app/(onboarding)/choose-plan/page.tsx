"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  Crown,
  Dumbbell,
  Gem,
  Zap,
} from "lucide-react";

type BillingCycle = "monthly" | "quarterly" | "annually";

interface PlanConfig {
  id: string;
  title: string;
  subtitle: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  primaryColor: string;
  basePrice: number;
  originalPrice?: number;
  savePercent?: number;
  isPopular: boolean;
  features: string[];
}

const BILLING_OPTIONS: Array<{
  value: BillingCycle;
  label: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { value: "monthly", label: "Monthly", icon: Calendar },
  { value: "quarterly", label: "Quarterly", icon: CalendarDays },
  { value: "annually", label: "Annually", icon: CalendarRange },
];

const PLANS: PlanConfig[] = [
  {
    id: "basic",
    title: "Basic",
    subtitle: "Perfect for small gyms getting started",
    icon: Dumbbell,
    primaryColor: "#6366F1",
    basePrice: 999,
    isPopular: false,
    features: [
      "Up to 200 Members",
      "Up to 5 Trainers",
      "1 Branch",
      "Reception & Attendance",
      "Payment Management",
      "Basic Reports",
      "Email Support",
    ],
  },
  {
    id: "pro",
    title: "Pro",
    subtitle: "Best for growing gyms and fitness centers",
    icon: Crown,
    primaryColor: "#16A34A",
    basePrice: 2499,
    originalPrice: 2997,
    savePercent: 17,
    isPopular: true,
    features: [
      "Up to 1,000 Members",
      "Up to 20 Trainers",
      "5 Branches",
      "Everything in Basic",
      "Inventory Management",
      "Advanced Reports",
      "Priority Support",
      "SMS & Email Notifications",
    ],
  },
  {
    id: "enterprise",
    title: "Enterprise",
    subtitle: "For large gyms and multi-branch chains",
    icon: Gem,
    primaryColor: "#D97706",
    basePrice: 3999,
    originalPrice: 4999,
    savePercent: 20,
    isPopular: false,
    features: [
      "Unlimited Members",
      "Unlimited Trainers",
      "Unlimited Branches",
      "Everything in Pro",
      "Advanced Analytics",
      "Custom Roles & Permissions",
      "API Access",
      "Dedicated Support",
    ],
  },
];

function formatCurrency(amount: number): string {
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function getBillingPricing(plan: PlanConfig, billingCycle: BillingCycle) {
  let displayPrice = plan.basePrice;
  let displayOriginalPrice = plan.originalPrice;
  let billingSubtext = "Billed every month";

  if (billingCycle === "quarterly") {
    displayPrice = Math.round(plan.basePrice * 0.9);
    if (plan.originalPrice !== undefined) {
      displayOriginalPrice = Math.round(plan.originalPrice * 0.9);
    }
    billingSubtext = `Billed every 3 months (₹${displayPrice * 3} total)`;
  } else if (billingCycle === "annually") {
    displayPrice = Math.round(plan.basePrice * 0.85);
    if (plan.originalPrice !== undefined) {
      displayOriginalPrice = Math.round(plan.originalPrice * 0.85);
    }
    billingSubtext = `Billed annually (₹${displayPrice * 12} total)`;
  }

  return { displayPrice, displayOriginalPrice, billingSubtext };
}

export default function ChoosePlanPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] px-6 py-16">
      <div className="mx-auto flex max-w-[1140px] flex-col items-center">
        {/* Top Badge */}
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-4 py-1.5 text-xs font-bold tracking-[0.5px] text-[#6366F1]">
          <Zap className="h-3.5 w-3.5" />
          <span>UPGRADE PLAN</span>
        </div>

        <h1 className="mt-6 text-center text-3xl font-black tracking-tight text-[#0F172A] sm:text-[40px] sm:leading-tight">
          Choose the perfect plan for your gym
        </h1>

        <p className="mt-3 max-w-xl text-center text-base text-[#64748B]">
          Upgrade your subscription to unlock premium features and scale your
          business.
        </p>

        {/* Billing Cycle Toggle */}
        <div className="mt-12 inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-gray-200/80 bg-white p-1 shadow-[0_4px_10px_rgba(0,0,0,0.02)]">
          {BILLING_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = billingCycle === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setBillingCycle(option.value)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm transition-all ${
                  isSelected
                    ? "bg-[#0F172A] font-bold text-white shadow-[0_2px_8px_rgba(0,0,0,0.1)]"
                    : "font-semibold text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        {/* Plan Cards */}
        <div className="mt-16 flex w-full flex-wrap items-start justify-center gap-6">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const { displayPrice, displayOriginalPrice, billingSubtext } =
              getBillingPricing(plan, billingCycle);

            return (
              <div
                key={plan.id}
                className="relative w-full max-w-[340px] overflow-hidden rounded-3xl bg-white"
                style={{
                  borderWidth: plan.isPopular ? 2 : 1,
                  borderStyle: "solid",
                  borderColor: plan.isPopular
                    ? plan.primaryColor
                    : "rgba(148, 163, 184, 0.25)",
                  boxShadow: plan.isPopular
                    ? `0 15px 30px ${plan.primaryColor}26`
                    : "0 15px 30px rgba(0, 0, 0, 0.03)",
                }}
              >
                {/* Decorative Wave Circle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -right-12 h-[250px] w-[250px] rounded-full"
                  style={{ backgroundColor: `${plan.primaryColor}14` }}
                />

                {plan.isPopular ? (
                  <div
                    className="w-full py-2 text-center text-xs font-bold text-white"
                    style={{ backgroundColor: plan.primaryColor }}
                  >
                    Most Popular
                  </div>
                ) : (
                  <div className="h-8" />
                )}

                <div
                  className={`relative z-10 px-8 pb-8 ${plan.isPopular ? "pt-6" : "pt-0"}`}
                >
                  {/* Card Header */}
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${plan.primaryColor}26` }}
                    >
                      <Icon
                        className="h-7 w-7"
                        style={{ color: plan.primaryColor }}
                      />
                    </div>
                    <div>
                      <h2 className="text-[22px] font-bold text-[#0F172A]">
                        {plan.title}
                      </h2>
                      <p className="mt-1 text-[13px] leading-snug text-[#64748B]">
                        {plan.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="mt-8">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[40px] font-black leading-none tracking-[-1px] text-[#0F172A]">
                        ₹{formatCurrency(displayPrice)}
                      </span>
                      <span className="text-sm font-semibold text-[#6366F1]">
                        /month
                      </span>
                    </div>

                    {displayOriginalPrice !== undefined &&
                      plan.savePercent !== undefined && (
                        <div className="mt-2 flex items-center gap-3 text-sm">
                          <span className="font-semibold text-[#94A3B8] line-through">
                            ₹{formatCurrency(displayOriginalPrice)}
                          </span>
                          <span
                            className="font-bold"
                            style={{ color: plan.primaryColor }}
                          >
                            Save {plan.savePercent}%
                          </span>
                        </div>
                      )}

                    <p className="mt-2 text-xs text-[#64748B]">
                      {billingSubtext}
                    </p>
                  </div>

                  {/* Features */}
                  <ul className="mt-8 space-y-4">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: plan.primaryColor }}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span className="text-[13px] font-medium text-[#475569]">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <Link
                    href={`/payment?plan=${plan.id}&billing=${billingCycle}`}
                    className="mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-xl text-base font-bold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: plan.primaryColor }}
                  >
                    <span>Choose Plan</span>
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
