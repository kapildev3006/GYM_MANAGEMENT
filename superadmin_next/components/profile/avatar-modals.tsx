"use client";

import { useRef, useState, type PointerEvent } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";

interface AvatarCropModalProps {
  imageSrc: string;
  onSave: (blob: Blob, previewUrl: string) => Promise<void>;
  onClose: () => void;
}

const CROP_VIEWPORT_SIZE = 240;
const EXPORT_SIZE = 256;

export function AvatarCropModal({
  imageSrc,
  onSave,
  onClose,
}: AvatarCropModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    setOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleSave = async () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    setSaving(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);

      // Cover-fit image into CROP_VIEWPORT_SIZE, then apply user scale and offset
      const baseScale = Math.max(
        CROP_VIEWPORT_SIZE / img.naturalWidth,
        CROP_VIEWPORT_SIZE / img.naturalHeight,
      );
      const ratio = EXPORT_SIZE / CROP_VIEWPORT_SIZE;
      const drawW = img.naturalWidth * baseScale * scale * ratio;
      const drawH = img.naturalHeight * baseScale * scale * ratio;
      const drawX = EXPORT_SIZE / 2 + offset.x * ratio - drawW / 2;
      const drawY = EXPORT_SIZE / 2 + offset.y * ratio - drawH / 2;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Failed to export image"))),
          "image/png",
        );
      });
      const previewUrl = canvas.toDataURL("image/png");
      await onSave(blob, previewUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save cropped avatar",
      );
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-[400px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4">
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            Adjust Avatar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crop dialog"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative mx-auto h-[240px] w-[240px] cursor-grab overflow-hidden rounded-2xl border border-[var(--border)] bg-black/90 active:cursor-grabbing select-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Avatar crop preview"
            draggable={false}
            style={{
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            }}
            className="pointer-events-none absolute left-1/2 top-1/2 max-h-none max-w-none min-h-full min-w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
        </div>

        <div className="mt-5 flex items-center gap-3">
          <ZoomOut className="h-4 w-4 text-[var(--muted)]" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            aria-label="Zoom avatar"
            className="h-1.5 w-full cursor-pointer accent-[#F59E0B]"
          />
          <ZoomIn className="h-4 w-4 text-[var(--muted)]" />
        </div>

        {error && (
          <p className="mt-3 text-xs font-medium text-rose-500">{error}</p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center justify-center rounded-xl bg-[#161616] px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#F59E0B] dark:text-[#161616]"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface AvatarLightboxModalProps {
  imageSrc: string;
  alt: string;
  onClose: () => void;
}

export function AvatarLightboxModal({
  imageSrc,
  alt,
  onClose,
}: AvatarLightboxModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[85vh] max-w-[90vw]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
        >
          <X className="h-5 w-5" />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={alt}
          className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl"
        />
      </div>
    </div>
  );
}
