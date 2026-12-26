"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, MoreVertical, type LucideIcon } from "lucide-react";

export interface RowActionItem {
  label: string;
  onClick: () => void;
  destructive?: boolean;
  icon?: LucideIcon;
}

/**
 * Portal-rendered action menu popover positioned cleanly from the trigger
 * coordinates so opening it never clips or stretches scroll/table containers.
 */
export function RowActionMenu({
  actions,
  ariaLabel = "Row actions",
  horizontal = false,
  widthClass = "w-36",
}: {
  actions: RowActionItem[];
  ariaLabel?: string;
  horizontal?: boolean;
  widthClass?: string;
}) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleClose = () => setOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const menuWidth = widthClass === "w-40" ? 160 : widthClass === "w-32" ? 128 : 144;
    const estimatedHeight = actions.length * 38 + 12;
    const openUpwards = window.innerHeight - rect.bottom < estimatedHeight + 12;

    const top = openUpwards
      ? Math.max(8, rect.top - estimatedHeight - 6)
      : rect.bottom + 6;
    const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));

    setCoords({ top, left });
    setOpen(true);
  };

  const TriggerIcon = horizontal ? MoreHorizontal : MoreVertical;

  return (
    <div
      className="flex shrink-0 justify-end"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={toggleMenu}
        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
      >
        <TriggerIcon className="h-[18px] w-[18px]" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{ top: coords.top, left: coords.left }}
            className={`fixed z-[80] ${widthClass} rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xl`}
          >
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    action.onClick();
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    action.destructive
                      ? "text-red-500 hover:bg-red-500/10"
                      : "text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
