"use client";

import { useState } from "react";
import { Camera, Download, Eye, Trash2, Upload, X } from "lucide-react";
import { deleteMemberFile, uploadMemberFile } from "@/lib/api";
import { toInputDate } from "@/components/members/member-badges";
import { resolveMediaUrl } from "./trainer-styles";
import type { Trainer } from "@/types/trainer";

interface TrainerFormModalProps {
  trainerToEdit?: Trainer | null;
  isPreviewMode: boolean;
  onClose: () => void;
  onSave: (trainer: Omit<Trainer, "id">, existingId?: string) => Promise<void>;
  onNotify: (message: string, tone: "success" | "error" | "warning") => void;
}

export function TrainerFormModal({
  trainerToEdit,
  isPreviewMode,
  onClose,
  onSave,
  onNotify,
}: TrainerFormModalProps) {
  const [name, setName] = useState(trainerToEdit?.name ?? "");
  const [specialization, setSpecialization] = useState(trainerToEdit?.specialization ?? "");
  const [email, setEmail] = useState(trainerToEdit?.email ?? "");
  const [dob, setDob] = useState(toInputDate(trainerToEdit?.dob));
  const [phone, setPhone] = useState(trainerToEdit?.phone ?? "");
  const [experienceYears, setExperienceYears] = useState(
    trainerToEdit ? String(trainerToEdit.experienceYears) : "",
  );
  const [about, setAbout] = useState(trainerToEdit?.about ?? "");
  const [rating, setRating] = useState(trainerToEdit?.rating ?? 5.0);
  const [imageUrl, setImageUrl] = useState<string | null>(trainerToEdit?.imageUrl ?? null);
  const [certificates, setCertificates] = useState<string[]>(
    trainerToEdit?.certificates ?? [],
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewCertUrl, setPreviewCertUrl] = useState<string | null>(null);
  const [confirmRemoveCert, setConfirmRemoveCert] = useState<string | null>(null);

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

  const handleCertificateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCert(true);
    try {
      if (isPreviewMode) {
        setCertificates((prev) => [...prev, URL.createObjectURL(file)]);
        return;
      }
      const url = await uploadMemberFile(file);
      if (url) {
        setCertificates((prev) => [...prev, url]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      onNotify(`Upload failed: ${msg}`, "error");
    } finally {
      setUploadingCert(false);
    }
  };

  const handleConfirmRemoveCert = async () => {
    if (!confirmRemoveCert) return;
    const target = confirmRemoveCert;
    setConfirmRemoveCert(null);
    if (!isPreviewMode && target.startsWith("http")) {
      try {
        await deleteMemberFile(target);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete failed";
        onNotify(`Warning: Failed to delete file from cloud: ${msg}`, "warning");
      }
    }
    setCertificates((prev) => prev.filter((c) => c !== target));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !specialization.trim()) {
      onNotify("Please enter trainer name and specialization.", "warning");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          specialization: specialization.trim(),
          assignedMembers: trainerToEdit?.assignedMembers ?? 0,
          rating,
          dob: dob ? new Date(dob).toISOString() : null,
          imageUrl,
          email: email.trim(),
          phone: phone.trim(),
          experienceYears: Number.parseInt(experienceYears, 10) || 0,
          about: about.trim(),
          certificates,
        },
        trainerToEdit?.id,
      );
      onNotify(
        trainerToEdit ? "Trainer updated successfully!" : "Trainer added successfully!",
        "success",
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      onNotify(`Error saving trainer: ${msg}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const resolvedPhoto = resolveMediaUrl(imageUrl);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[90vh] w-full max-w-[440px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
            <h2 className="text-[20px] font-bold text-[var(--foreground)]">
              {trainerToEdit ? "Edit Trainer" : "Add New Trainer"}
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
            {/* Avatar Picker */}
            <div className="flex flex-col items-center">
              <label className="relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-slate-800/10 dark:bg-[#CFFF50]/10">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                {resolvedPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolvedPhoto}
                    alt="Trainer avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-6 w-6 text-slate-800 dark:text-[#CFFF50]" />
                )}
                {uploadingPhoto && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  </div>
                )}
              </label>
              <span className="mt-2 text-xs font-medium text-slate-800 dark:text-[#CFFF50]">
                Upload Photo
              </span>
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
                Specialization (e.g. Yoga, Crossfit)
              </label>
              <input
                type="text"
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  Years Experience
                </label>
                <input
                  type="number"
                  min={0}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                About / Biography
              </label>
              <textarea
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className="w-full resize-none border-b border-[var(--border)] bg-transparent py-2 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
              />
            </div>

            {/* Certificates Uploader */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--foreground)]">Certificates</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-black/5 dark:text-[#CFFF50] dark:hover:bg-white/5">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingCert ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCert}
                    onChange={handleCertificateUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {certificates.length === 0 ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] py-6 text-center text-sm text-[var(--muted)]">
                  No document uploaded
                </div>
              ) : (
                <div className="space-y-2">
                  {certificates.map((cert, idx) => (
                    <div
                      key={`${cert}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveMediaUrl(cert) ?? cert}
                        alt="Certificate"
                        className="h-[60px] w-[60px] rounded-lg object-cover"
                      />
                      <span className="flex-1 text-sm font-bold text-[var(--foreground)]">
                        Certificate
                      </span>
                      <button
                        type="button"
                        title="View"
                        onClick={() => setPreviewCertUrl(resolveMediaUrl(cert) ?? cert)}
                        className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Eye className="h-[18px] w-[18px]" />
                      </button>
                      <a
                        href={resolveMediaUrl(cert) ?? cert}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Download"
                        className="rounded-lg p-2 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Download className="h-[18px] w-[18px]" />
                      </a>
                      <button
                        type="button"
                        title="Remove"
                        onClick={() => setConfirmRemoveCert(cert)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rating Slider */}
            <div className="flex items-center gap-3 pt-1">
              <span className="shrink-0 text-sm text-[var(--foreground)]">Initial Rating:</span>
              <input
                type="range"
                min={1}
                max={5}
                step={0.1}
                value={rating}
                onChange={(e) => setRating(Number.parseFloat(e.target.value))}
                className="flex-1 accent-slate-800 dark:accent-[#CFFF50]"
              />
              <span className="w-8 text-right text-sm font-bold">{rating.toFixed(1)}</span>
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
              disabled={saving || uploadingPhoto || uploadingCert}
              className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
            >
              {saving ? "Saving..." : trainerToEdit ? "Update Trainer" : "Save Trainer"}
            </button>
          </div>
        </form>
      </div>

      {previewCertUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewCertUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewCertUrl(null)}
            className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10"
          >
            <X className="h-7 w-7" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewCertUrl}
            alt="Certificate preview"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {confirmRemoveCert && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
            <h3 className="text-lg font-bold">Remove Certificate?</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Are you sure you want to remove this certificate?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRemoveCert(null)}
                className="rounded-lg px-4 py-2 text-sm text-[var(--muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoveCert}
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
