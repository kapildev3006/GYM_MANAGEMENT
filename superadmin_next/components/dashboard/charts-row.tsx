"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  MoreVertical,
  XCircle,
} from "lucide-react";
import type {
  RevenueTrendPoint,
  SuperadminDashboardData,
} from "@/types/superadmin";

const TIME_RANGES = [
  "This Week",
  "This Month",
  "Last 3 Months",
  "This Year",
] as const;

export function ChartsRow({ data }: { data: SuperadminDashboardData }) {
  const [revenueRange, setRevenueRange] = useState<string>("This Month");
  const [statusRange, setStatusRange] = useState<string>("This Month");

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-11">
      {/* Revenue Overview (flex 5) */}
      <Link
        href="/finance"
        className="flex h-[350px] flex-col rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02] xl:col-span-5"
      >
        <div
          className="flex items-center justify-between gap-2"
          onClick={(e) => e.preventDefault()}
        >
          <span className="text-base font-bold text-[var(--foreground)]">
            Revenue Overview
          </span>
          <RangeSelect value={revenueRange} onChange={setRevenueRange} />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-2xl font-bold text-[var(--foreground)]">
            ${Math.round(data.mrr).toLocaleString("en-US")}
          </span>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-500">
            <ArrowUp className="h-3.5 w-3.5" />
            15.6%
          </span>
          <span className="text-xs text-[var(--muted)]">from last month</span>
        </div>

        <div className="mt-6 min-h-0 flex-1">
          <RevenueLineChart points={data.revenueTrend} />
        </div>
      </Link>

      {/* Gym Status (flex 3) */}
      <Link
        href="/gyms"
        className="flex h-[350px] flex-col justify-between rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:scale-[1.02] xl:col-span-3"
      >
        <div
          className="flex items-center justify-between gap-2"
          onClick={(e) => e.preventDefault()}
        >
          <span className="text-base font-bold text-[var(--foreground)]">
            Gym Status
          </span>
          <RangeSelect value={statusRange} onChange={setStatusRange} />
        </div>

        <div className="mt-4 flex flex-1 items-center gap-4">
          <GymStatusDonut
            totalGyms={data.totalGyms}
            active={data.gymStatus.active}
            trial={data.gymStatus.trial}
            suspended={data.gymStatus.suspended}
            pending={data.gymStatus.pending}
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <LegendRow
              color="#22C55E"
              label="Active"
              count={data.gymStatus.active}
              total={data.totalGyms}
            />
            <LegendRow
              color="#EF4444"
              label="Suspended"
              count={data.gymStatus.suspended}
              total={data.totalGyms}
            />
            <LegendRow
              color="#F59E0B"
              label="Pending"
              count={data.gymStatus.pending}
              total={data.totalGyms}
            />
            <LegendRow
              color="#3B82F6"
              label="Trial"
              count={data.gymStatus.trial}
              total={data.totalGyms}
            />
          </div>
        </div>
      </Link>

      {/* Platform Health (flex 3) */}
      <div className="flex h-[350px] flex-col justify-between rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] p-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] xl:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            Platform Health
          </h2>
          <MoreVertical className="h-4 w-4 text-[var(--muted)]" />
        </div>

        <div className="my-4 flex flex-1 items-center justify-center">
          <UptimeDonut uptime={data.platformHealth.uptime} />
        </div>

        <div className="flex items-center justify-around pt-2">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-sm font-bold text-[var(--foreground)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>{data.platformHealth.uptime}%</span>
            </div>
            <p className="text-[11px] text-[var(--muted)]">Uptime</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-sm font-bold text-[var(--foreground)]">
              <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
              <span>{data.platformHealth.warnings}</span>
            </div>
            <p className="text-[11px] text-[var(--muted)]">Warnings</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-sm font-bold text-[var(--foreground)]">
              <XCircle className="h-3.5 w-3.5 text-red-500" />
              <span>{data.platformHealth.errors}</span>
            </div>
            <p className="text-[11px] text-[var(--muted)]">Errors</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Select time range"
        className="appearance-none rounded-full border border-[var(--border)] bg-[var(--background)] py-1.5 pl-3 pr-7 text-xs font-medium text-[var(--foreground)] focus:outline-none"
      >
        {TIME_RANGES.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
    </div>
  );
}

function RevenueLineChart({ points }: { points: RevenueTrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safePoints =
    points.length > 0 ? points : [{ month: "Jun", revenue: 0 }];

  const width = 420;
  const height = 185;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 26;

  const maxRevenue = Math.max(...safePoints.map((p) => p.revenue), 100) * 1.15;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const coords = safePoints.map((p, idx) => {
    const x =
      safePoints.length === 1
        ? padL + innerW / 2
        : padL + (idx / (safePoints.length - 1)) * innerW;
    const y = padT + innerH - (p.revenue / maxRevenue) * innerH;
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padT + innerH} L ${coords[0].x} ${padT + innerH} Z`;

  return (
    <div className="relative h-full w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id="saRevArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6B46C1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6B46C1" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.33, 0.66, 1].map((step) => {
          const y = padT + innerH * (1 - step);
          const tickVal = Math.round(maxRevenue * step);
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
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[var(--muted)] text-[10px]"
              >
                {tickVal === 0 ? "$0" : `$${Math.round(tickVal / 1000)}K`}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#saRevArea)" />
        <path
          d={linePath}
          fill="none"
          stroke="#6B46C1"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, idx) => (
          <g key={pt.month + idx}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx || idx === coords.length - 1 ? 4.5 : 3}
              fill="#6B46C1"
              stroke="var(--surface)"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
            <text
              x={pt.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-[var(--muted)] text-[10px]"
            >
              {pt.month}
            </text>
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && coords[hoveredIdx] && (
        <div
          className="pointer-events-none absolute -top-1 rounded-lg bg-[var(--foreground)] px-2.5 py-1 text-[11px] font-semibold text-[var(--surface)] shadow"
          style={{
            left: `${(coords[hoveredIdx].x / width) * 100}%`,
            transform: "translateX(-50%)",
          }}
        >
          {coords[hoveredIdx].month}: $
          {Math.round(coords[hoveredIdx].revenue).toLocaleString("en-US")}
        </div>
      )}
    </div>
  );
}

function GymStatusDonut({
  totalGyms,
  active,
  trial,
  suspended,
  pending,
}: {
  totalGyms: number;
  active: number;
  trial: number;
  suspended: number;
  pending: number;
}) {
  const segments = [
    { value: active, color: "#22C55E" },
    { value: suspended, color: "#EF4444" },
    { value: pending, color: "#F59E0B" },
    { value: trial, color: "#3B82F6" },
  ];
  const sum = Math.max(
    segments.reduce((acc, s) => acc + s.value, 0),
    1,
  );
  const r = 46;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative flex h-[130px] w-[130px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        {segments.map((seg, i) => {
          const dash = (seg.value / sum) * circ;
          const currentOffset = offset;
          offset += dash;
          if (dash <= 0) return null;
          return (
            <circle
              key={i}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${Math.max(dash - 3, 1)} ${circ}`}
              strokeDashoffset={-currentOffset}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-[var(--foreground)]">
          {totalGyms}
        </span>
        <span className="text-[10px] text-[var(--muted)]">Total Gyms</span>
      </div>
    </div>
  );
}

function LegendRow({
  color,
  label,
  count,
  total,
}: {
  color: string;
  label: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? ((count / total) * 100).toFixed(1) : "0.0";
  return (
    <div className="flex items-start gap-2">
      <span
        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <div className="min-w-0">
        <p className="text-[13px] font-bold leading-tight text-[var(--foreground)]">
          {label}
        </p>
        <p className="text-xs text-[var(--muted)]">
          {count} <span className="opacity-70">({pct}%)</span>
        </p>
      </div>
    </div>
  );
}

function UptimeDonut({ uptime }: { uptime: number }) {
  const clamped = Math.min(Math.max(uptime, 0), 100);
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dash = (clamped / 100) * circ;

  return (
    <div className="relative flex h-[145px] w-[145px] items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth="16"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#22C55E"
          strokeWidth="16"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold text-[var(--foreground)]">
          {clamped}%
        </span>
        <span className="text-xs text-[var(--muted)]">Uptime</span>
        <span className="text-[10px] text-[var(--muted)] opacity-80">
          Running smooth
        </span>
      </div>
    </div>
  );
}
