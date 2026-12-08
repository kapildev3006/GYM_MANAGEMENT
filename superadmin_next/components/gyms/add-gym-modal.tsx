"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { SuperadminGymRow } from "@/types/superadmin";

interface AddGymModalProps {
  isOpen: boolean;
  isPreview: boolean;
  onClose: () => void;
  onAddPreviewGym: (gym: SuperadminGymRow) => void;
  onNotify: (message: string) => void;
}

export function AddGymModal({
  isOpen,
  isPreview,
  onClose,
  onAddPreviewGym,
  onNotify,
}: AddGymModalProps) {
  const [gymName, setGymName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("Basic");
  const [status, setStatus] = useState("Pending");

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanGymName = gymName.trim() || "New Gym";
    const cleanOwner = ownerName.trim() || "New Owner";

    if (isPreview) {
      const initials = cleanGymName.slice(0, 2).toUpperCase() || "G";
      onAddPreviewGym({
        id: `preview-${Date.now()}`,
        initials,
        gymName: cleanGymName,
        location: location.trim() || "Unknown",
        ownerName: cleanOwner,
        email: email.trim() || "email@example.com",
        phone: "—",
        plan,
        status,
        activeMembers: 0,
        revenue: "$0",
        registeredAt: new Date().toISOString(),
      });
      onNotify(`Added "${cleanGymName}" in UI Preview Mode.`);
    } else {
      onNotify("Adding gyms directly to database is not implemented yet.");
    }

    setGymName("");
    setOwnerName("");
    setLocation("");
    setEmail("");
    setPlan("Basic");
    setStatus("Pending");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[430px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            Add Gym Owner
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Gym Name
            </label>
            <input
              type="text"
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              placeholder="e.g., Iron Temple Fitness"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Owner Name
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g., John Doe"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Location (City, State)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Mumbai, MH"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@gym.com"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Subscription Plan
              </label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              >
                <option value="Basic">Basic</option>
                <option value="Pro">Pro</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                Account Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--foreground)] focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#161616] px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
          >
            Add Owner
          </button>
        </div>
      </form>
    </div>
  );
}
