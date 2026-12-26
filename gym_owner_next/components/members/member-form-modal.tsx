"use client";

import { useState } from "react";
import {
  Activity,
  Calendar,
  CalendarClock,
  CalendarDays,
  Camera,
  CreditCard,
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import { deleteMemberFile, uploadMemberFile } from "@/lib/api";
import { getCloudinaryDownloadUrl, toInputDate } from "./member-badges";
import type { Member, PlanOption, TrainerOption } from "@/types/member";

interface MemberFormModalProps {
  memberToEdit?: Member | null;
  plans: PlanOption[];
  trainers: TrainerOption[];
  isPreviewMode: boolean;
  onClose: () => void;
  onSave: (member: Omit<Member, "id">, existingId?: string) => Promise<void>;
  onNotify: (message: string, tone: "success" | "error" | "warning") => void;
}

export function MemberFormModal({
  memberToEdit,
  plans,
  trainers,
  isPreviewMode,
  onClose,
  onSave,
  onNotify,
}: MemberFormModalProps) {
  const defaultPlan =
    memberToEdit?.membershipPlan || plans[0]?.name || "Pro Annual";

  const [name, setName] = useState(memberToEdit?.name ?? "");
  const [email, setEmail] = useState(memberToEdit?.email ?? "");
  const [phone, setPhone] = useState(memberToEdit?.phone ?? "");
  const [dob, setDob] = useState(toInputDate(memberToEdit?.dob));
  const [address, setAddress] = useState(memberToEdit?.address ?? "");
  const [membershipPlan, setMembershipPlan] = useState(defaultPlan);
  const [status, setStatus] = useState(memberToEdit?.status ?? "Active");
  const [trainerId, setTrainerId] = useState(memberToEdit?.trainerId ?? "");
  const [joinDate, setJoinDate] = useState(
    () =>
      toInputDate(memberToEdit?.joinDate) || toInputDate(new Date().toISOString()),
  );
  const [expiryDate, setExpiryDate] = useState(
    () =>
      toInputDate(memberToEdit?.expiryDate) ||
      toInputDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()),
  );

  const [imageUrl, setImageUrl] = useState<string | null>(
    memberToEdit?.imageUrl ?? null,
  );
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [documentUrl, setDocumentUrl] = useState<string | null>(
    memberToEdit?.documentUrl ?? null,
  );
  const [newDocumentFile, setNewDocumentFile] = useState<File | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const planNames = Array.from(
    new Set([
      ...plans.map((p) => p.name).filter(Boolean),
      ...(membershipPlan ? [membershipPlan] : []),
    ]),
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewImageFile(file);
    setImageUrl(URL.createObjectURL(file));
  };

  const handleDocumentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewDocumentFile(file);
    setDocumentUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !dob) {
      onNotify(
        "Please fill all required fields including Date of Birth.",
        "warning",
      );
      return;
    }

    setSaving(true);
    try {
      let finalImageUrl = imageUrl;
      let finalDocUrl = documentUrl;

      if (!isPreviewMode) {
        if (newImageFile) {
          const uploaded = await uploadMemberFile(newImageFile);
          if (uploaded) {
            if (
              memberToEdit?.imageUrl &&
              memberToEdit.imageUrl.startsWith("http") &&
              !memberToEdit.imageUrl.includes("unsplash.com")
            ) {
              deleteMemberFile(memberToEdit.imageUrl).catch(() => { });
            }
            finalImageUrl = uploaded;
          }
        }

        if (newDocumentFile) {
          const uploaded = await uploadMemberFile(newDocumentFile);
          if (uploaded) {
            if (
              memberToEdit?.documentUrl &&
              memberToEdit.documentUrl.startsWith("http")
            ) {
              deleteMemberFile(memberToEdit.documentUrl).catch(() => { });
            }
            finalDocUrl = uploaded;
          }
        }
      }

      await onSave(
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          membershipPlan,
          status,
          joinDate: new Date(joinDate).toISOString(),
          expiryDate: new Date(expiryDate).toISOString(),
          totalCheckIns: memberToEdit?.totalCheckIns ?? 0,
          imageUrl: finalImageUrl,
          dob: new Date(dob).toISOString(),
          address: address.trim(),
          documentUrl: finalDocUrl,
          trainerId: trainerId || null,
        },
        memberToEdit?.id,
      );

      onNotify(
        memberToEdit
          ? "Member updated successfully!"
          : "Member added successfully!",
        "success",
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      onNotify(`Error saving member: ${msg}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[90vh] w-full max-w-[600px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
            <h2 className="text-[20px] font-bold text-[var(--foreground)]">
              {memberToEdit ? "Edit Member" : "Add New Member"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Avatar Uploader */}
            <div className="flex flex-col items-center">
              <label className="group relative flex h-[100px] w-[100px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-slate-800/40 bg-slate-800/10 dark:border-[#CFFF50]/50 dark:bg-[#CFFF50]/10">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="Member preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-8 w-8 text-slate-800 dark:text-[#CFFF50]" />
                )}
              </label>
              <span className="mt-2 text-[12px] font-medium text-slate-800 dark:text-[#CFFF50]">
                {imageUrl ? "Click Photo to Change" : "Upload Photo"}
              </span>
            </div>

            {/* Name & Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper label="Full Name" icon={<User className="h-4 w-4" />}>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
              <FieldWrapper label="Email Address" icon={<Mail className="h-4 w-4" />}>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
            </div>

            {/* Phone & DOB */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper label="Phone Number" icon={<Phone className="h-4 w-4" />}>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
              <FieldWrapper
                label="Date of Birth (Required)"
                icon={<CalendarDays className="h-4 w-4" />}
              >
                <input
                  type="date"
                  required
                  max={toInputDate(new Date().toISOString())}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
            </div>

            {/* Address */}
            <FieldWrapper label="Address" icon={<MapPin className="h-4 w-4" />}>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, City"
                className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
              />
            </FieldWrapper>

            {/* Plan & Status */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="Membership Plan"
                icon={<CreditCard className="h-4 w-4" />}
              >
                <select
                  value={membershipPlan}
                  onChange={(e) => setMembershipPlan(e.target.value)}
                  className="w-full bg-[var(--surface)] text-sm text-[var(--foreground)] focus:outline-none"
                >
                  {planNames.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </FieldWrapper>

              <FieldWrapper label="Status" icon={<Activity className="h-4 w-4" />}>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-[var(--surface)] text-sm text-[var(--foreground)] focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Expired">Expired</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </FieldWrapper>
            </div>

            {/* Assign Trainer */}
            <FieldWrapper
              label="Assign Trainer (Optional)"
              icon={<Users className="h-4 w-4" />}
            >
              <select
                value={trainerId}
                onChange={(e) => setTrainerId(e.target.value)}
                className="w-full bg-[var(--surface)] text-sm text-[var(--foreground)] focus:outline-none"
              >
                <option value="">No Trainer</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </FieldWrapper>

            {/* Join Date & Expiry Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper label="Join Date" icon={<Calendar className="h-4 w-4" />}>
                <input
                  type="date"
                  value={joinDate}
                  onChange={(e) => setJoinDate(e.target.value)}
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
              <FieldWrapper
                label="Expiry Date"
                icon={<CalendarClock className="h-4 w-4" />}
              >
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
              </FieldWrapper>
            </div>

            {/* ID Document */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--foreground)]">
                  ID Document
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5">
                  <Upload className="h-4 w-4" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleDocumentSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {!documentUrl ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] py-6 text-center text-sm text-[var(--muted)]">
                  No document uploaded
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={documentUrl}
                    alt="ID Document"
                    className="h-[60px] w-[60px] rounded-lg object-cover"
                  />
                  <span className="flex-1 text-sm font-bold text-[var(--foreground)]">
                    ID Document
                  </span>
                  <button
                    type="button"
                    title="View"
                    onClick={() => setDocPreviewOpen(true)}
                    className="rounded-lg p-2 text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Eye className="h-[18px] w-[18px]" />
                  </button>
                  {!newDocumentFile && documentUrl.startsWith("http") && (
                    <a
                      href={getCloudinaryDownloadUrl(documentUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Download"
                      className="rounded-lg p-2 text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Download className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  <button
                    type="button"
                    title="Remove"
                    onClick={() => {
                      setDocumentUrl(null);
                      setNewDocumentFile(null);
                    }}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-[18px] w-[18px]" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving
                ? "Saving..."
                : memberToEdit
                  ? "Update Member"
                  : "Save Member"}
            </button>
          </div>
        </form>
      </div>

      {docPreviewOpen && documentUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDocPreviewOpen(false)}
        >
          <button
            type="button"
            onClick={() => setDocPreviewOpen(false)}
            className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10"
          >
            <X className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={documentUrl}
            alt="ID Document Full View"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

function FieldWrapper({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
        {label}
      </label>
      <div className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] px-3 py-2.5 focus-within:border-[#6366F1]">
        <span className="shrink-0 text-[var(--muted)]">{icon}</span>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
