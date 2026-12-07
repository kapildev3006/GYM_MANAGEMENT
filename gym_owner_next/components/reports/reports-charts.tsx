"use client";

import { useState } from "react";
import type {
  ExpenseCategoryBreakdown,
  MonthlyCashFlowPoint,
  ReportsTimeFilter,
} from "@/types/report";

const TIME_OPTIONS: ReportsTimeFilter[] = [
  "3 Months",
  "6 Months",
  "12 Months",
];

const PIE_COLORS = [
  "#3B82F6", // blue
  "#F97316", // orange
  "#A855F7", // purple
  "#EF4444", // red
  "#14B8A6", // teal
  "#6366F1", // indigo
];

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const cx = (curr.x + next.x) / 2;
    d += ` C ${cx.toFixed(2)} ${curr.y.toFixed(2)}, ${cx.toFixed(2)} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return d;
}

export function CashFlowChartCard({
  monthlyData,
  timeFilter,
  onChangeTimeFilter,
}: {
  monthlyData: MonthlyCashFlowPoint[];
  timeFilter: ReportsTimeFilter;
  onChangeTimeFilter: (next: ReportsTimeFilter) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 270;
  const padLeft = 52;
  const padRight = 20;
  const padTop = 16;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  let rawMax = 0;
  for (const d of monthlyData) {
    if (d.revenue > rawMax) rawMax = d.revenue;
    if (d.expense > rawMax) rawMax = d.expense;
  }
  const maxY = rawMax > 0 ? Math.ceil(rawMax * 1.2) : 1000;

  const count = monthlyData.length;
  const xStep = count > 1 ? plotW / (count - 1) : 0;

  const revenuePts = monthlyData.map((d, idx) => ({
    x: count > 1 ? padLeft + idx * xStep : padLeft + plotW / 2,
    y: padTop + plotH - (d.revenue / maxY) * plotH,
    label: d.monthLabel,
    value: d.revenue,
  }));

  const expensePts = monthlyData.map((d, idx) => ({
    x: count > 1 ? padLeft + idx * xStep : padLeft + plotW / 2,
    y: padTop + plotH - (d.expense / maxY) * plotH,
    label: d.monthLabel,
    value: d.expense,
  }));

  const revLine = buildSmoothPath(revenuePts);
  const expLine = buildSmoothPath(expensePts);

  const baselineY = padTop + plotH;
  const revArea =
    revenuePts.length > 0
      ? `${revLine} L ${revenuePts[revenuePts.length - 1].x.toFixed(2)} ${baselineY} L ${revenuePts[0].x.toFixed(2)} ${baselineY} Z`
      : "";
  const expArea =
    expensePts.length > 0
      ? `${expLine} L ${expensePts[expensePts.length - 1].x.toFixed(2)} ${baselineY} L ${expensePts[0].x.toFixed(2)} ${baselineY} Z`
      : "";

  const ticks = [0, 1, 2, 3, 4].map((i) => {
    const val = (maxY / 5) * i;
    const y = padTop + plotH - (val / maxY) * plotH;
    const label =
      val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0);
    return { y, label };
  });

  return (
    <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            Cash Flow
          </h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              Revenue
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
              Expenses
            </span>
          </div>
        </div>

        <select
          aria-label="Cash flow timeframe"
          value={timeFilter}
          onChange={(e) =>
            onChangeTimeFilter(e.target.value as ReportsTimeFilter)
          }
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--foreground)] focus:outline-none"
        >
          {TIME_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="relative mt-6 flex-1 min-h-0">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="cashflowRevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#22C55E" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="cashflowExpGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {ticks.map((t, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={t.y}
                y2={t.y}
                strokeDasharray="5 5"
                className="stroke-gray-200 dark:stroke-gray-700"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={t.y + 4}
                textAnchor="end"
                className="fill-gray-400 text-[11px]"
              >
                {t.label}
              </text>
            </g>
          ))}

          {revArea && <path d={revArea} fill="url(#cashflowRevGrad)" />}
          {expArea && <path d={expArea} fill="url(#cashflowExpGrad)" />}

          {revLine && (
            <path
              d={revLine}
              fill="none"
              stroke="#22C55E"
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}
          {expLine && (
            <path
              d={expLine}
              fill="none"
              stroke="#EF4444"
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}

          {monthlyData.map((d, idx) => {
            const x = revenuePts[idx]?.x ?? padLeft;
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={`${d.monthLabel}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <rect
                  x={x - 20}
                  y={padTop}
                  width={40}
                  height={plotH + 20}
                  fill="transparent"
                />
                {isHovered && (
                  <>
                    <line
                      x1={x}
                      x2={x}
                      y1={padTop}
                      y2={baselineY}
                      strokeDasharray="3 3"
                      className="stroke-gray-400"
                      strokeWidth={1}
                    />
                    <circle
                      cx={x}
                      cy={revenuePts[idx].y}
                      r={5}
                      fill="#22C55E"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                    <circle
                      cx={x}
                      cy={expensePts[idx].y}
                      r={5}
                      fill="#EF4444"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  </>
                )}
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-gray-400 text-[11px]"
                >
                  {d.monthLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && monthlyData[hoveredIdx] && (
          <div className="pointer-events-none absolute right-2 top-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-md">
            <p className="font-bold text-[var(--foreground)]">
              {monthlyData[hoveredIdx].monthLabel}
            </p>
            <p className="mt-0.5 font-semibold text-green-600 dark:text-green-400">
              Revenue: ₹{monthlyData[hoveredIdx].revenue.toFixed(0)}
            </p>
            <p className="font-semibold text-red-500">
              Expense: ₹{monthlyData[hoveredIdx].expense.toFixed(0)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ExpensesBreakdownCard({
  expensesByCategory,
}: {
  expensesByCategory: ExpenseCategoryBreakdown[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const total = expensesByCategory.reduce((sum, e) => sum + e.amount, 0);
  const size = 180;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const slices = expensesByCategory.reduce<
    Array<
      ExpenseCategoryBreakdown & {
        color: string;
        pct: number;
        dash: number;
        offset: number;
      }
    >
  >((acc, entry, idx) => {
    const fraction = total > 0 ? entry.amount / total : 0;
    const dash = Math.max(0, fraction * circumference - 2);
    const prevUsed = acc.reduce((sum, item) => sum + item.pct, 0);
    const offset = -((prevUsed / 100) * circumference);

    acc.push({
      ...entry,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      pct: fraction * 100,
      dash,
      offset,
    });
    return acc;
  }, []);

  const activeSlice =
    activeIndex !== null && slices[activeIndex] ? slices[activeIndex] : null;

  return (
    <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <h2 className="text-lg font-bold text-[var(--foreground)]">
        Expenses Breakdown
      </h2>

      {expensesByCategory.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-sm text-[var(--muted)]">
          No expenses recorded
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col items-center justify-between gap-4 overflow-hidden">
          {/* Donut SVG */}
          <div className="relative flex items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90"
            >
              {slices.map((slice, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <circle
                    key={slice.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isActive ? strokeWidth + 6 : strokeWidth}
                    strokeDasharray={`${slice.dash} ${circumference}`}
                    strokeDashoffset={slice.offset}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <span className="max-w-[96px] truncate text-[11px] font-medium text-[var(--muted)]">
                {activeSlice ? activeSlice.category : "Total Paid"}
              </span>
              <span className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                ₹{(activeSlice ? activeSlice.amount : total).toFixed(0)}
              </span>
            </div>
          </div>

          {/* Category Legend */}
          <div className="w-full space-y-1.5 overflow-y-auto pr-1">
            {slices.map((slice, idx) => (
              <div
                key={slice.category}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors ${
                  activeIndex === idx
                    ? "bg-[var(--foreground)]/5 font-semibold"
                    : ""
                }`}
              >
                <span className="flex items-center gap-2 truncate text-[var(--foreground)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate">{slice.category}</span>
                </span>
                <span className="ml-2 shrink-0 text-[var(--muted)]">
                  ₹{slice.amount.toFixed(0)} ({slice.pct.toFixed(0)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
