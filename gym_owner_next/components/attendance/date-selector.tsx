"use client";

import { useRef } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface DateSelectorProps {
  selectedDateKey: string;
  minDateKey: string;
  maxDateKey: string;
  onChangeDate: (nextKey: string) => void;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function DateSelector({
  selectedDateKey,
  minDateKey,
  maxDateKey,
  onChangeDate,
}: DateSelectorProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const prevKey = addDaysToKey(selectedDateKey, -1);
  const nextKey = addDaysToKey(selectedDateKey, 1);

  const canGoLeft = prevKey >= minDateKey;
  const canGoRight = nextKey <= maxDateKey;

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.click();
    }
  };

  return (
    <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1">
      <button
        type="button"
        aria-label="Previous day"
        disabled={!canGoLeft}
        onClick={() => canGoLeft && onChangeDate(prevKey)}
        className={`rounded-lg p-2 transition-colors ${
          canGoLeft
            ? "text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            : "cursor-not-allowed text-[var(--muted)]/40"
        }`}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
        >
          <Calendar className="h-4 w-4" />
          <span>{formatDisplayDate(selectedDateKey)}</span>
        </button>

        <input
          ref={inputRef}
          type="date"
          aria-label="Select attendance date"
          value={selectedDateKey}
          min={minDateKey}
          max={maxDateKey}
          onChange={(e) => {
            if (e.target.value) {
              onChangeDate(e.target.value);
            }
          }}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          tabIndex={-1}
        />
      </div>

      <button
        type="button"
        aria-label="Next day"
        disabled={!canGoRight}
        onClick={() => canGoRight && onChangeDate(nextKey)}
        className={`rounded-lg p-2 transition-colors ${
          canGoRight
            ? "text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
            : "cursor-not-allowed text-[var(--muted)]/40"
        }`}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
