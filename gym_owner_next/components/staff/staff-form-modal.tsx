"use client";

import { useState } from "react";
import { Camera, Download, Eye, Trash2, Upload, User, X } from "lucide-react";
import { deleteMemberFile, uploadMemberFile } from "@/lib/api";
import { toInputDate } from "@/components/members/member-badges";
import { resolveMediaUrl } from "@/components/trainers/trainer-styles";
import type { Staff } from "@/types/staff";

interface StaffFormModalProps {
  staffToEdit?: Staff | null;
  isPreviewMode: boolean;
  onClose: () => void;
  onSave: (staff: Omit<Staff, "id">, existingId?: string) => Promise<void>;
  onNotify: (message: string, tone: "success" | "error" | "warning") => void;
}

const SHIFTS = ["Morning", "Evening", "Night"] as const;

export function StaffFormModal({
  staffToEdit,
  isPreviewMode,
  onClose,
  onSave,
  onNotify,
}: StaffFormModalProps) {
  const [name, setName] = useState(staffToEdit?.name ?? "");
  const [role, setRole] = useState(staffToEdit?.role ?? "");
  const [shift, setShift] = useState(
    SHIFTS.includes((staffToEdit?.shift ?? "") as (typeof SHIFTS)[number])
      ? staffToEdit!.shift
      : "",
  );
  const [email, setEmail] = useState(staffToEdit?.email ?? "");
  const [phone, setPhone] = useState(staffToEdit?.phone ?? "");
  const [dob, setDob] = useState(toInputDate(staffToEdit?.dob));
  const [imageUrl, setImageUrl] = useState<string | null>(staffToEdit?.imageUrl ?? null);
  const [idProofUrl, setIdProofUrl] = useState<string | null>(
    staffToEdit?.idProofUrl ?? null,
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingIdProof, setUploadingIdProof] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confirmRemoveIdProof, setConfirmRemoveIdProof] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      if (isPreviewMode) {
        setImageUrl(URL.createObjectURL(file));
        return;
      }
      const url = await uploadMemberFile(file);
      if (url) {
        if (imageUrl && imageUrl.startsWith("http") && !imageUrl.includes("unsplash.com")) {
          deleteMemberFile(imageUrl).catch(() => {});
        }
        setImageUrl(url);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      onNotify(`Upload failed: ${msg}`, "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleIdProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIdProof(true);
    try {
      if (isPreviewMode) {
        setIdProofUrl(URL.createObjectURL(file));
        return;
      }
      const url = await uploadMemberFile(file);
      if (url) {
        if (idProofUrl && idProofUrl.startsWith("http")) {
          deleteMemberFile(idProofUrl).catch(() => {});
        }
        setIdProofUrl(url);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      onNotify(`Upload failed: ${msg}`, "error");
    } finally {
      setUploadingIdProof(false);
    }
  };

  const handleConfirmRemoveIdProof = async () => {
    setConfirmRemoveIdProof(false);
    const target = idProofUrl;
    if (target && !isPreviewMode && target.startsWith("http")) {
      try {
        await deleteMemberFile(target);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete failed";
        onNotify(`Warning: Failed to delete file from cloud: ${msg}`, "warning");
      }
    }
    setIdProofUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim()) {
      onNotify("Please enter staff name and role.", "warning");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          role: role.trim(),
          shift: shift.trim(),
          phone: phone.trim(),
          email: email.trim(),
          dob: dob ? new Date(dob).toISOString() : null,
          imageUrl,
          idProofUrl,
        },
        staffToEdit?.id,
      );
      onNotify(
        staffToEdit ? "Staff updated successfully!" : "Staff added successfully!",
        "success",
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      onNotify(`Error saving staff: ${msg}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const resolvedPhoto = resolveMediaUrl(imageUrl);
  const resolvedIdProof = resolveMediaUrl(idProofUrl);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[90vh] w-full max-w-[440px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
            <h2 className="text-[20px] font-bold text-[var(--foreground)]">
              {staffToEdit ? "Edit Staff" : "Add New Staff"}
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
            {/* Avatar with bottom-right camera button */}
            <div className="flex justify-center">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (resolvedPhoto) setPreviewUrl(resolvedPhoto);
                  }}
                  className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10"
                >
                  {resolvedPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvedPhoto}
                      alt="Staff photo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-8 w-8 text-slate-800/50 dark:text-[#CFFF50]/60" />
                  )}
                </button>
                <label className="absolute right-0 bottom-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--surface)] bg-slate-800 text-white dark:bg-[#CFFF50] dark:text-black">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  {uploadingPhoto ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                Role (e.g. Front Desk, Cleaning)
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Shift</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full border-b border-[var(--border)] bg-[var(--surface)] py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              >
                <option value="">Select Shift</option>
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">
                  Date of Birth (Optional)
                </label>
                <input
                  type="date"
                  max={toInputDate(new Date().toISOString())}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            {/* ID Proof Uploader */}
            <div className="pt-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--foreground)]">
                  ID Proof (Aadhar/PAN)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingIdProof ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingIdProof}
                    onChange={handleIdProofUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {!resolvedIdProof ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] py-6 text-center text-sm text-[var(--muted)]">
                  No document uploaded
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedIdProof}
                    alt="ID Proof"
                    className="h-[60px] w-[60px] rounded-lg object-cover"
                  />
                  <span className="flex-1 text-sm font-bold text-[var(--foreground)]">
                    ID Proof
                  </span>
                  <button
                    type="button"
                    title="View"
                    onClick={() => setPreviewUrl(resolvedIdProof)}
                    className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Eye className="h-[18px] w-[18px]" />
                  </button>
                  {resolvedIdProof.startsWith("http") && (
                    <a
                      href={resolvedIdProof}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Download"
                      className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Download className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  <button
                    type="button"
                    title="Remove"
                    onClick={() => setConfirmRemoveIdProof(true)}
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
              disabled={saving || uploadingPhoto || uploadingIdProof}
              className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : staffToEdit ? "Update Staff" : "Save Staff"}
            </button>
          </div>
        </form>
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewUrl(null)}
            className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10"
          >
            <X className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-[90vh] max-w-[90vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {confirmRemoveIdProof && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
            <h3 className="text-lg font-bold">Remove ID Proof?</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Are you sure you want to remove this ID proof?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRemoveIdProof(false)}
                className="rounded-lg px-4 py-2 text-sm text-[var(--muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoveIdProof}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
