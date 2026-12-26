"use client";

import { useCallback, useState, type ComponentType } from "react";
import {
  DollarSign,
  Download,
  FileSpreadsheet,
  PieChart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { fetchSuperadminReportData } from "@/lib/api";
import { PREVIEW_FINANCE_DATA, PREVIEW_GYMS_LIST } from "@/lib/preview-data";
import {
  StickyHeaderBar,
  StickyScrollPage,
  StickyTableHeader,
} from "@/components/layout/sticky-page-header";

const DATE_RANGES = [
  "Last 7 Days",
  "Last 30 Days",
  "This Month",
  "Last Month",
  "This Year",
] as const;

interface ReportConfig {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  iconClass: string;
  bgClass: string;
}

const REPORT_TYPES: ReportConfig[] = [
  {
    title: "Financial Summary",
    description: "Aggregated MRR, payouts, and platform fees.",
    icon: DollarSign,
    iconClass: "text-emerald-500",
    bgClass: "bg-emerald-500/10",
  },
  {
    title: "Gym Growth & Signups",
    description: "Onboarding metrics and new gym registrations.",
    icon: TrendingUp,
    iconClass: "text-[#3B82F6]",
    bgClass: "bg-[#3B82F6]/10",
  },
  {
    title: "Subscription Plan Churn",
    description: "Downgrades, cancellations, and upgrade statistics.",
    icon: PieChart,
    iconClass: "text-orange-500",
    bgClass: "bg-orange-500/10",
  },
  {
    title: "Payouts & Settlements",
    description: "Detailed breakdown of payouts sent to gym owners.",
    icon: Wallet,
    iconClass: "text-[#4338CA] dark:text-indigo-400",
    bgClass: "bg-[#4338CA]/10",
  },
];

interface GeneratedReportRow {
  id: string;
  name: string;
  type: string;
  date: string;
  size: string;
  filename: string;
  csvContent: string;
}

function getPreviewReportRows(type: string): Array<Record<string, unknown>> {
  if (type === "Financial Summary" || type === "Payouts & Settlements") {
    return PREVIEW_FINANCE_DATA.transactions.map((t) => ({
      Date: t.date,
      Gym: t.gymName,
      Amount: t.amount,
      Method: t.paymentMethod,
      Status: t.status,
    }));
  }

  return PREVIEW_GYMS_LIST.map((g) => ({
    Date: g.registeredAt.slice(0, 10),
    Name: g.gymName,
    Status: g.status,
    Plan: g.plan,
    Contact: g.phone,
  }));
}

function getTypePillClass(type: string): string {
  switch (type) {
    case "Financial":
      return "bg-emerald-500/10 text-emerald-500";
    case "Gym":
      return "bg-blue-500/10 text-[#3B82F6]";
    case "Subscription":
      return "bg-orange-500/10 text-orange-500";
    case "Payouts":
      return "bg-indigo-500/10 text-[#4338CA] dark:text-indigo-400";
    default:
      return "bg-gray-500/10 text-gray-500";
  }
}

function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function buildGeneratedReport(
  title: string,
  selectedRange: string,
  rows: Array<Record<string, unknown>>,
): GeneratedReportRow {
  const keys = Object.keys(rows[0]);
  const csvLines = [
    keys.join(","),
    ...rows.map((row) =>
      keys
        .map((k) => `"${String(row[k] ?? "").replace(/"/g, '""')}"`)
        .join(","),
    ),
  ];
  const csvContent = csvLines.join("\n");
  const byteSize = new TextEncoder().encode(csvContent).length;
  const now = new Date();
  const stamp = now.getTime();
  const filename = `${title.replace(/\s+/g, "_").toLowerCase()}_${stamp}.csv`;

  return {
    id: `${stamp}`,
    name: `${title} - ${selectedRange}`,
    type: title.split(" ")[0] ?? title,
    date: now.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }),
    size: `${(byteSize / 1024).toFixed(1)} KB`,
    filename,
    csvContent,
  };
}

export default function ReportsPage() {
  const [selectedRange, setSelectedRange] = useState<string>("Last 30 Days");
  const [generatingTitle, setGeneratingTitle] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<GeneratedReportRow[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const handleGenerateCsv = async (title: string) => {
    setGeneratingTitle(title);
    try {
      let rows: Array<Record<string, unknown>>;
      let usedPreview = false;
      try {
        rows = await fetchSuperadminReportData(title, selectedRange);
      } catch {
        rows = getPreviewReportRows(title);
        usedPreview = true;
      }

      if (rows.length === 0) {
        showToast(`No data found for ${title} in ${selectedRange}`);
        return;
      }

      const newEntry = buildGeneratedReport(title, selectedRange, rows);
      triggerCsvDownload(newEntry.filename, newEntry.csvContent);

      setRecentReports((prev) => [newEntry, ...prev].slice(0, 10));
      showToast(
        usedPreview
          ? `Downloaded ${title} (Preview Data)`
          : `Downloaded ${title} successfully`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Error generating report",
      );
    } finally {
      setGeneratingTitle(null);
    }
  };

  return (
    <StickyScrollPage className="shrink-0 space-y-6 pb-6">
      {/* Sticky-on-scroll-up Header */}
      <StickyHeaderBar>
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            Reports
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Generate and download platform data reports.
          </p>
        </div>
      </StickyHeaderBar>

      {/* Generate Reports Section */}
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            Generate Reports
          </h3>

          <select
            value={selectedRange}
            onChange={(e) => setSelectedRange(e.target.value)}
            aria-label="Select report date range"
            className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--foreground)] focus:outline-none"
          >
            {DATE_RANGES.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {REPORT_TYPES.map((report) => {
            const Icon = report.icon;
            const busy = generatingTitle === report.title;
            return (
              <div
                key={report.title}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-transform duration-200 hover:scale-[1.01]"
              >
                <div className="flex items-start gap-4">
                  <div className={`rounded-xl p-3 ${report.bgClass}`}>
                    <Icon className={`h-6 w-6 ${report.iconClass}`} />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[var(--foreground)]">
                      {report.title}
                    </h4>
                    <p className="mt-1 text-[13px] text-[var(--muted)]">
                      {report.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGenerateCsv(report.title)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#161616] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#F59E0B] dark:text-black"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>{busy ? "Generating..." : "Generate CSV"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Reports */}
      <div className="space-y-6 pt-2">
        <h3 className="text-lg font-bold text-[var(--foreground)]">
          Recent Reports
        </h3>

        {recentReports.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
            No reports generated yet.
          </div>
        ) : (
          <>
            {/* Desktop Table (Sticky Column Header + Page Scroll) */}
            <div className="hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
              <StickyTableHeader className="grid grid-cols-12 rounded-t-2xl border-b border-[var(--border)] bg-[var(--background)] px-6 py-4 text-xs font-bold tracking-wider text-[var(--foreground)] uppercase">
                <div className="col-span-4">Report Name</div>
                <div className="col-span-2">Type</div>
                <div className="col-span-2">Date Generated</div>
                <div className="col-span-2">File Size</div>
                <div className="col-span-2 text-right">Actions</div>
              </StickyTableHeader>
              <div className="divide-y divide-[var(--border)]">
                {recentReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="grid grid-cols-12 items-center px-6 py-4 text-sm"
                  >
                    <div className="col-span-4 truncate pr-2 font-semibold text-[var(--foreground)]">
                      {rep.name}
                    </div>
                    <div className="col-span-2">
                      <span
                        className={`rounded-xl px-2.5 py-1 text-xs font-bold ${getTypePillClass(rep.type)}`}
                      >
                        {rep.type}
                      </span>
                    </div>
                    <div className="col-span-2 text-[var(--muted)]">
                      {rep.date}
                    </div>
                    <div className="col-span-2 text-[var(--muted)]">
                      {rep.size}
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          triggerCsvDownload(rep.filename, rep.csvContent)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 lg:hidden">
              {recentReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[var(--foreground)]">
                      {rep.name}
                    </p>
                    <span
                      className={`shrink-0 rounded-xl px-2 py-1 text-xs font-bold ${getTypePillClass(rep.type)}`}
                    >
                      {rep.type}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <div>
                      <p className="text-[10px] font-bold text-[var(--muted)]">
                        DATE
                      </p>
                      <p className="mt-0.5 text-[var(--foreground)]">
                        {rep.date}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[var(--muted)]">
                        SIZE
                      </p>
                      <p className="mt-0.5 text-[var(--foreground)]">
                        {rep.size}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerCsvDownload(rep.filename, rep.csvContent)
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl bg-[#161616] px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-[#F59E0B] dark:text-black">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}
