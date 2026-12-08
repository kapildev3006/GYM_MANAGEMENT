"use client";

import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import type {
  PlanDistribution,
  RevenueTrendPoint,
} from "@/types/superadmin";

type TimeRange = "1W" | "1M" | "3M" | "1Y" | "6M";
const TIME_RANGES: TimeRange[] = ["1W", "1M", "3M", "1Y", "6M"];

interface PointItem {
  label: string;
  value: number;
}

function buildRevenueSeries(
  range: TimeRange,
  mrr: number,
  trend: RevenueTrendPoint[],
): PointItem[] {
  const peak = Math.max(mrr, 0);

  if (range === "1W") {
    const weekly = peak / 4;
    const ratios = [0.5, 0.7, 0.9, 0.6, 0.8, 1.0, 0.85];
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return labels.map((label, i) => ({ label, value: weekly * ratios[i] }));
  }

  if (range === "1M") {
    const ratios = [0.4, 0.7, 0.9, 1.0];
    return ["Week 1", "Week 2", "Week 3", "Week 4"].map((label, i) => ({
      label,
      value: peak * ratios[i],
    }));
  }

  if (range === "3M") {
    const ratios = [0.6, 0.85, 1.0];
    return ["Mar", "Apr", "May"].map((label, i) => ({
      label,
      value: peak * ratios[i],
    }));
  }

  if (range === "6M") {
    if (trend.length === 6) {
      return trend.map((item) => ({ label: item.month, value: item.revenue }));
    }
    const ratios = [0.23, 0.49, 0.79, 0.47, 1.0, 0.58];
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((label, i) => ({
      label,
      value: peak * ratios[i],
    }));
  }

  const ratios = [
    0.2, 0.25, 0.3, 0.35, 0.45, 0.6, 0.75, 0.5, 0.65, 0.85, 1.0, 0.9,
  ];
  const labels = [
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
  ];
  return labels.map((label, i) => ({ label, value: peak * ratios[i] }));
}

export function AnalyticsRevenueCard({
  mrr,
  revenueTrend,
  onNotify,
}: {
  mrr: number;
  revenueTrend: RevenueTrendPoint[];
  onNotify: (msg: string) => void;
}) {
  const [range, setRange] = useState<TimeRange>("6M");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(
    () => buildRevenueSeries(range, mrr, revenueTrend),
    [range, mrr, revenueTrend],
  );

  const { totalStr, avgStr, growth, isPositive } = useMemo(() => {
    const total = series.reduce((sum, pt) => sum + pt.value, 0);
    const avg = series.length > 0 ? total / series.length : 0;

    let pctStr = "+0.0%";
    let pos = true;
    if (series.length >= 2) {
      const first = series[0].value;
      const last = series[series.length - 1].value;
      if (first === 0 && last === 0) {
        pctStr = "+0.0%";
      } else if (first === 0) {
        pctStr = "+100.0%";
      } else {
        const pct = ((last - first) / first) * 100;
        pos = pct >= 0;
        pctStr = `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
      }
    }

    return {
      totalStr: `$${(total / 1000).toFixed(1)}K`,
      avgStr: `$${(avg / 1000).toFixed(1)}K`,
      growth: pctStr,
      isPositive: pos,
    };
  }, [series]);

  const handleExport = () => {
    const rows = [
      ["Period", "Revenue"],
      ...series.map((pt) => [pt.label, String(Math.round(pt.value))]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `analytics-revenue-${range.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${range} revenue series.`);
  };

  const width = 560;
  const height = 210;
  const padL = 44;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxVal = Math.max(...series.map((p) => p.value), 100) * 1.18;

  const coords = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? padL + innerW / 2
        : padL + (idx / (series.length - 1)) * innerW;
    const y = padT + innerH - (pt.value / maxVal) * innerH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padT + innerH} L ${coords[0].x} ${padT + innerH} Z`;

  return (
    <div className="flex h-[400px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-[var(--foreground)]">
          Revenue Overview
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {TIME_RANGES.map((item) => {
              const selected = range === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={`rounded-md px-2.5 py-1 text-[13px] transition-colors ${
                    selected
                      ? "bg-[var(--border)] font-semibold text-[var(--foreground)]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="ml-2 inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Line Chart */}
      <div className="relative mt-6 min-h-0 flex-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="analyticsRevArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.33, 0.66, 1].map((step) => {
            const y = padT + innerH * (1 - step);
            const tick = Math.round(maxVal * step);
            return (
              <g key={step}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-[var(--border)]"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[var(--muted)] text-[11px]"
                >
                  {tick === 0 ? "$0" : `$${Math.round(tick / 1000)}K`}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#analyticsRevArea)" />
          <path
            d={linePath}
            fill="none"
            stroke="#3B82F6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {coords.map((pt, idx) => (
            <g key={`${pt.label}-${idx}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 5.5 : 3.5}
                fill="#3B82F6"
                fillOpacity={hoveredIdx === idx ? 1 : 0}
                stroke="var(--surface)"
                strokeWidth="2"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={14}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-[var(--muted)] text-[11px]"
              >
                {pt.label}
              </text>
            </g>
          ))}
        </svg>

        {hoveredIdx !== null && coords[hoveredIdx] && (
          <div
            className="pointer-events-none absolute -top-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs shadow-lg"
            style={{
              left: `${(coords[hoveredIdx].x / width) * 100}%`,
              transform: "translateX(-50%)",
            }}
          >
            <p className="font-semibold text-[var(--foreground)]">
              {coords[hoveredIdx].label} 2026
            </p>
            <p className="text-[var(--muted)]">
              Revenue{" "}
              <span className="font-bold text-[var(--foreground)]">
                ${Math.round(coords[hoveredIdx].value).toLocaleString("en-US")}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Stat Chips */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]">
          <span className="text-[var(--muted)]">Total</span>
          <span className="font-bold text-[var(--foreground)]">{totalStr}</span>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]">
          <span className="text-[var(--muted)]">Growth</span>
          <span
            className={`font-bold ${
              isPositive ? "text-emerald-500" : "text-red-500"
            }`}
          >
            {growth}
          </span>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[13px]">
          <span className="text-[var(--muted)]">Avg</span>
          <span className="font-bold text-[var(--foreground)]">{avgStr}</span>
        </div>
      </div>
    </div>
  );
}

export function PlanDistributionCard({
  distribution,
}: {
  distribution: PlanDistribution;
}) {
  const { basic, pro, enterprise } = distribution;
  const sum = Math.max(basic + pro + enterprise, 1);

  const slices = [
    { label: "Pro", count: pro, color: "#16A34A" },
    { label: "Enterprise", count: enterprise, color: "#4338CA" },
    { label: "Basic", count: basic, color: "#F59E0B" },
  ];

  const r = 56;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex h-[400px] flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div>
        <h3 className="text-base font-bold text-[var(--foreground)]">
          Plan Distribution
        </h3>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Subscribers by plan type
        </p>
      </div>

      <div className="relative mx-auto flex h-[190px] w-[190px] items-center justify-center">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          {slices.map((slice) => {
            const dash = (slice.count / sum) * circ;
            const currentOffset = offset;
            offset += dash;
            if (dash <= 0) return null;
            return (
              <circle
                key={slice.label}
                cx="75"
                cy="75"
                r={r}
                fill="none"
                stroke={slice.color}
                strokeWidth="26"
                strokeDasharray={`${Math.max(dash - 3, 1)} ${circ}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-[var(--foreground)]">
            {basic + pro + enterprise}
          </span>
          <span className="text-[11px] text-[var(--muted)]">Subscribers</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        {[
          { label: "Basic", count: basic, color: "#F59E0B" },
          { label: "Pro", count: pro, color: "#16A34A" },
          { label: "Enterprise", count: enterprise, color: "#4338CA" },
        ].map((item) => (
          <div key={item.label} className="inline-flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs font-medium text-[var(--foreground)]">
              {item.label} ({Math.round((item.count / sum) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NewSignupsChartCard({ signups }: { signups: number[] }) {
  const safeSignups =
    signups.length === 6 ? signups : [0, 0, 0, 0, 0, 0];
  const maxVal = Math.max(...safeSignups, 10) * 1.25;

  return (
    <div className="flex h-[350px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div>
        <h3 className="text-base font-bold text-[var(--foreground)]">
          New Gym Signups
        </h3>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Weekly breakdown of new gym onboardings
        </p>
      </div>

      <div className="mt-8 flex min-h-0 flex-1 items-end justify-around gap-4 border-b border-[var(--border)] px-2 pb-2">
        {safeSignups.map((count, idx) => {
          const pct = Math.max((count / maxVal) * 100, count > 0 ? 6 : 2);
          return (
            <div
              key={idx}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
            >
              <span className="text-xs font-bold text-[var(--foreground)] opacity-75 transition-opacity group-hover:opacity-100">
                {count}
              </span>
              <div className="flex w-full max-w-[36px] flex-1 items-end justify-center">
                <div
                  className="w-6 rounded-t-md bg-[#3B82F6] transition-all duration-300 group-hover:bg-[#2563EB]"
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="pt-1 text-xs text-[var(--muted)]">
                Week {idx + 1}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
