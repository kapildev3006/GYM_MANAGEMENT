"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dumbbell } from "lucide-react";

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=60&w=1200&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=60&w=1200&auto=format&fit=crop",
] as const;

export default function LandingPage() {
  const appName = "FitZone";
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    for (const src of BACKGROUND_IMAGES) {
      const img = new window.Image();
      img.src = src;
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % BACKGROUND_IMAGES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B0F19]">
      {/* Rotating Background Carousel */}
      {BACKGROUND_IMAGES.map((src, idx) => (
        <div
          key={src}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-[1200ms] ease-in-out ${
            idx === currentImageIndex ? "opacity-100" : "opacity-0"
          }`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}

      {/* Dark Overlay for Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/70"
      />

      {/* Foreground Content */}
      <div className="relative z-10 flex min-h-screen w-full flex-col">
        {/* Top Navigation Bar */}
        <header className="flex w-full items-center justify-between px-4 py-6 sm:px-12">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF]">
              <Dumbbell className="h-8 w-8 text-[#6366F1]" />
            </div>
            <span className="hidden text-2xl font-bold text-white sm:inline">
              {appName}
            </span>
          </div>

          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-semibold text-white/75 transition-colors hover:text-white"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-[#6366F1] px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-[#5558E3] sm:px-6 sm:py-3.5 sm:text-sm"
            >
              Get Started
            </Link>
          </nav>
        </header>

        {/* Hero Section */}
        <main className="flex flex-1 items-center justify-center px-6 py-16 sm:py-24">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <h1 className="text-4xl font-bold leading-[1.1] tracking-[-1px] text-white sm:text-[56px]">
              The Ultimate Operating System
              <br />
              for Modern Gyms
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
              Manage members, track payments, and automate your operations all
              from one powerful dashboard.
            </p>

            <Link
              href="/signup"
              className="mt-12 inline-flex items-center justify-center rounded-full bg-[#6366F1] px-12 py-4 text-lg font-bold text-white transition-colors hover:bg-[#5558E3] sm:py-5"
            >
              Start Your Free Trial
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
