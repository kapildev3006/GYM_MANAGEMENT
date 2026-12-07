"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, MoreVertical, XCircle } from "lucide-react";
import type {
  AttendancePeriodFilter,
  AttendanceRoleFilter,
  DashboardData,
  RevenueTrendPoint,
} from "@/types/dashboard";

const MEMBERSHIP_OPTIONS = ["This Month", "Last Month", "All Time"] as const;
const ATTENDANCE_PERIOD_OPTIONS: AttendancePeriodFilter[] = ["Today", "Yesterday", "This Week"];
const ATTENDANCE_ROLE_OPTIONS: AttendanceRoleFilter[] = ["Member", "Staff", "Trainer"];

export function ChartsRow({ data }: { data: DashboardData }) {
  const [membershipFilter, setMembershipFilter] = useState<string>("This Month");
  const [attendanceFilter, setAttendanceFilter] = useState<AttendancePeriodFilter>("Today");
  const [attendanceRole, setAttendanceRole] = useState<AttendanceRoleFilter>("Member");

  return (
    <div className="flex gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-12 lg:overflow-visible lg:pb-0">
      {/* Revenue Overview (flex 5) */}
      <div className="w-[320px] shrink-0 lg:col-span-5 lg:w-auto">
        <ChartCard
          title="Revenue Overview"
          actionLabel="Last 6 Months"
          filterOptions={["Last 6 Months"]}
          onFilterSelected={() => {}}
          valueSubtitle={`₹${Math.round(data.monthlyRevenue)}`}
          trendSubtitle="This Month"
        >
          <RevenueLineChart trend={data.revenueTrend} />
        </ChartCard>
      </div>

      {/* Membership Status (flex 4) */}
      <div className="w-[320px] shrink-0 lg:col-span-4 lg:w-auto">
        <ChartCard
          title="Membership Status"
          actionLabel={membershipFilter}
          filterOptions={[...MEMBERSHIP_OPTIONS]}
          onFilterSelected={setMembershipFilter}
        >
          <MembershipDonutChart
            activeMembers={data.activeMembers}
            totalMembers={data.totalMembers}
          />
        </ChartCard>
      </div>

      {/* Attendance (flex 3) */}
      <div className="w-[320px] shrink-0 lg:col-span-3 lg:w-auto">
        <ChartCard
          title="Attendance"
          actionLabel={attendanceFilter}
          filterOptions={ATTENDANCE_PERIOD_OPTIONS}
          onFilterSelected={(v) => setAttendanceFilter(v as AttendancePeriodFilter)}
          isActionIcon
          secondaryActionLabel={attendanceRole}
          secondaryFilterOptions={ATTENDANCE_ROLE_OPTIONS}
          onSecondaryFilterSelected={(v) => setAttendanceRole(v as AttendanceRoleFilter)}
        >
          <AttendanceCircularChart
            data={data}
            roleFilter={attendanceRole}
            periodFilter={attendanceFilter}
          />
        </ChartCard>
      </div>
    </div>
  );
}

interface ChartCardProps {
  title: string;
  actionLabel: string;
  filterOptions: string[];
  onFilterSelected: (val: string) => void;
  isActionIcon?: boolean;
  secondaryActionLabel?: string;
  secondaryFilterOptions?: string[];
  onSecondaryFilterSelected?: (val: string) => void;
  valueSubtitle?: string;
  trendSubtitle?: string;
  children: React.ReactNode;
}

function ChartCard({
  title,
  actionLabel,
  filterOptions,
  onFilterSelected,
  isActionIcon = false,
  secondaryActionLabel,
  secondaryFilterOptions,
  onSecondaryFilterSelected,
  valueSubtitle,
  trendSubtitle,
  children,
}: ChartCardProps) {
  return (
    <div className="flex h-[350px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-transform duration-150 hover:scale-[1.02]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate text-[16px] font-bold text-[var(--foreground)]">{title}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {secondaryActionLabel && secondaryFilterOptions && onSecondaryFilterSelected && (
            <FilterMenu
              label={secondaryActionLabel}
              options={secondaryFilterOptions}
              onSelect={onSecondaryFilterSelected}
            />
          )}
          <FilterMenu
            label={actionLabel}
            options={filterOptions}
            onSelect={onFilterSelected}
            iconOnly={isActionIcon}
          />
        </div>
      </div>

      {valueSubtitle && (
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-[24px] font-bold text-[var(--foreground)]">
            {valueSubtitle}
          </span>
          {trendSubtitle && (
            <span className="text-[12px] font-medium text-gray-500 dark:text-gray-400">
              {trendSubtitle}
            </span>
          )}
        </div>
      )}

      <div className="mt-6 min-h-0 flex-1">{children}</div>
    </div>
  );
}

function FilterMenu({
  label,
  options,
  onSelect,
  iconOnly = false,
}: {
  label: string;
  options: string[];
  onSelect: (val: string) => void;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={
          iconOnly
            ? "flex items-center gap-2 text-[12px] text-[var(--muted)]"
            : "flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-[12px] font-medium text-[var(--foreground)]"
        }
      >
        <span>{label}</span>
        {iconOnly ? <MoreVertical className="h-4 w-4" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-1 min-w-[130px] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 shadow-lg">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(opt);
                setOpen(false);
              }}
              className="block w-full px-3 py-1.5 text-left text-[13px] text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

function RevenueLineChart({ trend }: { trend: RevenueTrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const items = trend.length > 0 ? trend : [{ month: "Now", revenue: 0 }];
  const maxRaw = Math.max(...items.map((t) => Number(t.revenue) || 0), 0);
  const maxY = maxRaw > 10000 ? maxRaw * 1.2 : 10000;

  const width = 420;
  const height = 210;
  const padLeft = 46;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = items.map((item, idx) => {
    const x =
      items.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (items.length - 1)) * plotW;
    const ratio = Math.min(1, Math.max(0, (Number(item.revenue) || 0) / maxY));
    const y = padTop + plotH - ratio * plotH;
    return { x, y, ...item };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${
          padTop + plotH
        } Z`
      : "";

  const ticks = [0, 1, 2, 3, 4, 5].map((step) => {
    const val = (maxY / 5) * step;
    const y = padTop + plotH - (step / 5) * plotH;
    const label = val === 0 ? "₹0" : `₹${Math.round(val / 1000)}K`;
    return { y, label };
  });

  const highlightIdx = points.length >= 3 ? points.length - 3 : -1;

  return (
    <div className="relative h-full w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="revenueAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid & Y Labels */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={t.y}
              y2={t.y}
              className="stroke-gray-100 dark:stroke-gray-800"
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

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill="url(#revenueAreaGradient)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#6366F1"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* Points & X Labels */}
        {points.map((pt, idx) => {
          const isHighlighted = idx === highlightIdx || idx === hoveredIdx;
          return (
            <g
              key={`${pt.month}-${idx}`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
              {isHighlighted ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={6}
                  fill="#FFFFFF"
                  stroke="#6366F1"
                  strokeWidth={3}
                />
              ) : (
                <circle cx={pt.x} cy={pt.y} r={3} fill="#6366F1" />
              )}
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-gray-400 text-[11px]"
              >
                {pt.month}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="pointer-events-none absolute top-1 right-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs shadow-sm">
          <span className="font-semibold">{points[hoveredIdx].month}: </span>
          <span className="font-bold text-[#6366F1]">
            ₹{Math.round(points[hoveredIdx].revenue)}
          </span>
        </div>
      )}
    </div>
  );
}

function MembershipDonutChart({
  activeMembers,
  totalMembers,
}: {
  activeMembers: number;
  totalMembers: number;
}) {
  const active = Math.max(0, activeMembers);
  const inactive = Math.max(0, totalMembers - active);
  const safeTotal = totalMembers > 0 ? totalMembers : 1;
  const activePct = (active / safeTotal) * 100;
  const inactivePct = totalMembers > 0 ? (inactive / safeTotal) * 100 : 0;

  const size = 160;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const activeDash = (active / safeTotal) * circumference;
  const inactiveDash = circumference - activeDash;

  return (
    <div className="flex h-full items-center gap-6">
      <div className="relative flex flex-1 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#D1D5DB"
            strokeWidth={strokeWidth}
          />
          {active > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#22C55E"
              strokeWidth={strokeWidth}
              strokeDasharray={`${activeDash} ${inactiveDash}`}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[24px] leading-none font-bold text-[var(--foreground)]">
            {totalMembers}
          </span>
          <span className="mt-1 text-[10px] text-[var(--muted)]">Total Members</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-4">
        <LegendItem
          label="Active"
          value={`${active} (${activePct.toFixed(1)}%)`}
          dotColor="bg-green-500"
        />
        <LegendItem
          label="Inactive"
          value={`${inactive} (${inactivePct.toFixed(1)}%)`}
          dotColor="bg-gray-400"
        />
      </div>
    </div>
  );
}

function LegendItem({
  label,
  value,
  dotColor,
}: {
  label: string;
  value: string;
  dotColor: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
      <div>
        <div className="text-[13px] font-semibold text-[var(--foreground)]">{label}</div>
        <div className="text-[12px] text-[var(--muted)]">{value}</div>
      </div>
    </div>
  );
}

function AttendanceCircularChart({
  data,
  roleFilter,
  periodFilter,
}: {
  data: DashboardData;
  roleFilter: AttendanceRoleFilter;
  periodFilter: AttendancePeriodFilter;
}) {
  const stats = data.attendanceStats?.[roleFilter]?.[periodFilter] ?? {
    present: 0,
    total: 0,
    late: 0,
  };
  const total = stats.total ?? 0;
  const rawPresent = stats.present ?? 0;
  const present = rawPresent > total && total > 0 ? total : rawPresent;
  const absent = total > 0 ? total - present : 0;
  const presentRatio = total > 0 ? present / total : 0;

  const size = 150;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - presentRatio);

  return (
    <div className="flex h-full flex-col items-center justify-between">
      <div className="relative flex flex-1 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-gray-100 dark:stroke-gray-800"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#6366F1"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[30px] leading-none font-bold text-[var(--foreground)]">
            {present} / {total}
          </span>
          <span className="mt-1 text-[12px] text-[var(--muted)]">Present</span>
        </div>
      </div>

      <div className="mt-4 flex w-full items-center justify-evenly">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="h-5 w-5 text-green-500" />
          <div>
            <div className="text-[14px] leading-tight font-bold">{present}</div>
            <div className="text-[10px] text-[var(--muted)]">Present</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <XCircle className="h-5 w-5 text-red-500" />
          <div>
            <div className="text-[14px] leading-tight font-bold">{absent}</div>
            <div className="text-[10px] text-[var(--muted)]">Absent</div>
          </div>
        </div>
      </div>
    </div>
  );
}
