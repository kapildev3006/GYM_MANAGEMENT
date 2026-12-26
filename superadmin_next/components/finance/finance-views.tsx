"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Printer,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { HighlightedText } from "@/components/gyms/highlighted-text";
import {
  StickyHeaderBar,
  StickyTableHeader,
} from "@/components/layout/sticky-page-header";
import type {
  FinanceInvoiceRow,
  FinancePaymentRow,
  FinanceTransactionRow,
} from "@/types/superadmin";

function StatusPill({ status }: { status: string }) {
  let cls = "bg-gray-500/10 text-gray-500";
  if (status === "Completed" || status === "Success" || status === "Paid") {
    cls = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  } else if (status === "Pending") {
    cls = "bg-orange-500/10 text-orange-500";
  } else if (status === "Failed" || status === "Overdue") {
    cls = "bg-red-500/10 text-red-500";
  } else if (status === "Refunded") {
    cls = "bg-purple-500/10 text-purple-500";
  }

  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${cls}`}
    >
      {status}
    </span>
  );
}

function downloadCsvFile(filename: string, headers: string[], rows: string[][]) {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function SummaryCard({
  label,
  value,
  subtext,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  subtext: string;
  icon: ReactNode;
  tone?: "default" | "green" | "amber" | "red";
}) {
  const iconTone =
    tone === "green"
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : tone === "amber"
        ? "bg-[#F59E0B]/15 text-[#F59E0B]"
        : tone === "red"
          ? "bg-red-500/10 text-red-500"
          : "bg-[var(--foreground)]/10 text-[var(--foreground)]";

  return (
    <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--muted)]">{label}</p>
        <p className="mt-1 font-mono text-xl font-bold text-[var(--foreground)]">
          {value}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
          {subtext}
        </p>
      </div>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
      >
        {icon}
      </span>
    </div>
  );
}

interface ToolbarProps {
  searchQuery: string;
  searchPlaceholder: string;
  selectedStatus: string;
  statusOptions: string[];
  extraFilter?: ReactNode;
  onSearchChange: (next: string) => void;
  onStatusChange: (next: string) => void;
  onExportCsv: () => void;
}

function FinanceToolbar({
  searchQuery,
  searchPlaceholder,
  selectedStatus,
  statusOptions,
  extraFilter,
  onSearchChange,
  onStatusChange,
  onExportCsv,
}: ToolbarProps) {
  return (
    <div className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-[280px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[#F59E0B]"
          />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--foreground)] focus:outline-none"
        >
          {statusOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt === "All" ? "Status: All" : opt}
            </option>
          ))}
        </select>

        {extraFilter}
      </div>

      <button
        type="button"
        onClick={onExportCsv}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#161616] px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
      >
        <Download className="h-4 w-4" />
        <span>Export CSV</span>
      </button>
    </div>
  );
}

function FinanceTableShell({
  headerSlot,
  summaryCards,
  toolbar,
  headerRow,
  isEmpty,
  emptyLabel = "No results found.",
  desktopRows,
  mobileCards,
}: {
  headerSlot?: ReactNode;
  summaryCards?: ReactNode;
  toolbar: ReactNode;
  headerRow: ReactNode;
  isEmpty: boolean;
  emptyLabel?: string;
  desktopRows: ReactNode;
  mobileCards: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <StickyHeaderBar className="space-y-4">
        {headerSlot}
        {toolbar}
      </StickyHeaderBar>

      {summaryCards && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {summaryCards}
        </div>
      )}

      {/* Desktop Table (Sticky Column Header + Page Scroll) */}
      <div className="hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <StickyTableHeader className="grid grid-cols-12 rounded-t-2xl border-b border-[var(--border)] bg-[var(--background)] px-6 py-4 text-xs font-bold tracking-wider text-[var(--foreground)]">
          {headerRow}
        </StickyTableHeader>
        {isEmpty ? (
          <p className="p-8 text-center text-sm text-[var(--muted)]">
            {emptyLabel}
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">{desktopRows}</div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 lg:hidden">
        {isEmpty ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            {emptyLabel}
          </p>
        ) : (
          mobileCards
        )}
      </div>
    </div>
  );
}

export function PaymentsTabView({
  payments,
  headerSlot,
  onNotify,
}: {
  payments: FinancePaymentRow[];
  headerSlot?: ReactNode;
  onNotify: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const stats = useMemo(() => {
    const completed = payments.filter((p) => p.status === "Completed");
    const attention = payments.filter(
      (p) => p.status === "Pending" || p.status === "Failed",
    );
    const totalCollected = completed.reduce((sum, p) => sum + p.amount, 0);
    return {
      totalCollected,
      completedCount: completed.length,
      attentionCount: attention.length,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (
        selectedStatus !== "All" &&
        p.status.toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.gymName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.ownerName?.toLowerCase().includes(q) ?? false) ||
        p.plan.toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery, selectedStatus]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-payments.csv",
      ["Payment ID", "Gym Name", "Owner", "Plan", "Amount", "Date", "Status"],
      filtered.map((p) => [
        p.id,
        p.gymName,
        p.ownerName || "—",
        p.plan,
        `$${p.amount}`,
        p.date,
        p.status,
      ]),
    );
    onNotify(`Exported ${filtered.length} payment records.`);
  };

  return (
    <FinanceTableShell
      headerSlot={headerSlot}
      summaryCards={
        <>
          <SummaryCard
            label="Collected Subscription Fees"
            value={`$${stats.totalCollected.toLocaleString("en-US")}`}
            subtext="Completed gym owner plan payments"
            icon={<Wallet className="h-5 w-5" />}
            tone="green"
          />
          <SummaryCard
            label="Successful Charges"
            value={`${stats.completedCount}`}
            subtext={`Out of ${payments.length} subscription records`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="amber"
          />
          <SummaryCard
            label="Pending / Failed"
            value={`${stats.attentionCount}`}
            subtext="Requires billing follow-up"
            icon={<Clock className="h-5 w-5" />}
            tone={stats.attentionCount > 0 ? "red" : "default"}
          />
        </>
      }
      toolbar={
        <FinanceToolbar
          searchQuery={searchQuery}
          searchPlaceholder="Search gym, owner, plan, or payment ID..."
          selectedStatus={selectedStatus}
          statusOptions={["All", "Completed", "Pending", "Failed", "Refunded"]}
          onSearchChange={setSearchQuery}
          onStatusChange={setSelectedStatus}
          onExportCsv={handleExport}
        />
      }
      headerRow={
        <>
          <div className="col-span-2">PAYMENT ID</div>
          <div className="col-span-3">GYM &amp; OWNER</div>
          <div className="col-span-2">PLAN</div>
          <div className="col-span-2">AMOUNT</div>
          <div className="col-span-2">DATE</div>
          <div className="col-span-1">STATUS</div>
        </>
      }
      isEmpty={filtered.length === 0}
      emptyLabel="No gym owner subscription payments recorded yet."
      desktopRows={filtered.map((p) => (
        <div
          key={p.id}
          className="grid grid-cols-12 items-center px-6 py-4 text-sm"
        >
          <div className="col-span-2 truncate pr-2 font-medium text-[#4F46E5]">
            <HighlightedText text={p.id} query={searchQuery} />
          </div>
          <div className="col-span-3 min-w-0 pr-2">
            <HighlightedText
              text={p.gymName}
              query={searchQuery}
              className="block truncate font-bold text-[var(--foreground)]"
            />
            {p.ownerName && (
              <p className="truncate text-xs text-[var(--muted)]">
                Owner: {p.ownerName}
              </p>
            )}
          </div>
          <div className="col-span-2 truncate pr-2 text-[var(--foreground)]">
            {p.plan}
          </div>
          <div className="col-span-2 font-bold text-[var(--foreground)]">
            ${p.amount.toLocaleString("en-US")}
          </div>
          <div className="col-span-2 text-[13px] text-[var(--muted)]">
            {p.date}
          </div>
          <div className="col-span-1">
            <StatusPill status={p.status} />
          </div>
        </div>
      ))}
      mobileCards={filtered.map((p) => (
        <div
          key={p.id}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <HighlightedText
              text={p.id}
              query={searchQuery}
              className="text-[13px] font-medium text-[#4F46E5]"
            />
            <StatusPill status={p.status} />
          </div>
          <HighlightedText
            text={p.gymName}
            query={searchQuery}
            className="mt-2 block text-base font-bold text-[var(--foreground)]"
          />
          {p.ownerName && (
            <p className="text-xs text-[var(--muted)]">
              Owner: {p.ownerName}
            </p>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div>
              <p className="text-[10px] font-bold text-[var(--muted)]">PLAN</p>
              <p className="mt-1 truncate text-[13px] font-semibold text-[var(--foreground)]">
                {p.plan}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[var(--muted)]">
                AMOUNT
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--foreground)]">
                ${p.amount.toLocaleString("en-US")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-[var(--muted)]">DATE</p>
              <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                {p.date}
              </p>
            </div>
          </div>
        </div>
      ))}
    />
  );
}

export function InvoicesTabView({
  invoices,
  headerSlot,
  onNotify,
}: {
  invoices: FinanceInvoiceRow[];
  headerSlot?: ReactNode;
  onNotify: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [previewInvoice, setPreviewInvoice] =
    useState<FinanceInvoiceRow | null>(null);

  const stats = useMemo(() => {
    const paid = invoices.filter((i) => i.status === "Paid");
    const unpaid = invoices.filter(
      (i) => i.status === "Pending" || i.status === "Overdue",
    );
    const totalBilled = invoices.reduce((sum, i) => sum + i.amount, 0);
    return {
      totalBilled,
      paidCount: paid.length,
      unpaidCount: unpaid.length,
    };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (
        selectedStatus !== "All" &&
        inv.status.toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        inv.gymName.toLowerCase().includes(q) ||
        inv.ownerName.toLowerCase().includes(q) ||
        inv.id.toLowerCase().includes(q)
      );
    });
  }, [invoices, searchQuery, selectedStatus]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-invoices.csv",
      [
        "Invoice ID",
        "Gym",
        "Owner",
        "Plan",
        "Amount",
        "Issue Date",
        "Due Date",
        "Status",
      ],
      filtered.map((inv) => [
        inv.id,
        inv.gymName,
        inv.ownerName,
        inv.plan || "Subscription",
        `$${inv.amount}`,
        inv.issueDate,
        inv.dueDate,
        inv.status,
      ]),
    );
    onNotify(`Exported ${filtered.length} invoices.`);
  };

  const handleDownloadInvoice = (inv: FinanceInvoiceRow) => {
    downloadCsvFile(
      `${inv.id.toLowerCase()}.csv`,
      [
        "Invoice ID",
        "Gym",
        "Owner",
        "Plan",
        "Amount",
        "Issue Date",
        "Due Date",
        "Status",
      ],
      [
        [
          inv.id,
          inv.gymName,
          inv.ownerName,
          inv.plan || "Subscription",
          `$${inv.amount}`,
          inv.issueDate,
          inv.dueDate,
          inv.status,
        ],
      ],
    );
    onNotify(`Downloaded receipt for ${inv.id}.`);
  };

  return (
    <>
      <FinanceTableShell
        headerSlot={headerSlot}
        summaryCards={
          <>
            <SummaryCard
              label="Total Subscription Billed"
              value={`$${stats.totalBilled.toLocaleString("en-US")}`}
              subtext="Platform plan invoices across gyms"
              icon={<FileText className="h-5 w-5" />}
              tone="amber"
            />
            <SummaryCard
              label="Paid Invoices"
              value={`${stats.paidCount}`}
              subtext="Active paid gym subscriptions"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="green"
            />
            <SummaryCard
              label="Pending / Overdue"
              value={`${stats.unpaidCount}`}
              subtext="Trial, pending, or expired gyms"
              icon={<Clock className="h-5 w-5" />}
              tone={stats.unpaidCount > 0 ? "red" : "default"}
            />
          </>
        }
        toolbar={
          <FinanceToolbar
            searchQuery={searchQuery}
            searchPlaceholder="Search invoice ID, gym, or owner..."
            selectedStatus={selectedStatus}
            statusOptions={["All", "Paid", "Pending", "Overdue"]}
            onSearchChange={setSearchQuery}
            onStatusChange={setSelectedStatus}
            onExportCsv={handleExport}
          />
        }
        headerRow={
          <>
            <div className="col-span-2">INVOICE ID</div>
            <div className="col-span-3">GYM &amp; OWNER</div>
            <div className="col-span-1">AMOUNT</div>
            <div className="col-span-2">ISSUE DATE</div>
            <div className="col-span-2">DUE DATE</div>
            <div className="col-span-1">STATUS</div>
            <div className="col-span-1 text-right">ACTIONS</div>
          </>
        }
        isEmpty={filtered.length === 0}
        emptyLabel="No gym subscription invoices found."
        desktopRows={filtered.map((inv) => (
          <div
            key={inv.id}
            className="grid grid-cols-12 items-center px-6 py-4 text-sm"
          >
            <div className="col-span-2 truncate pr-2 font-semibold text-[#4F46E5]">
              <HighlightedText text={inv.id} query={searchQuery} />
            </div>
            <div className="col-span-3 min-w-0 pr-2">
              <HighlightedText
                text={inv.gymName}
                query={searchQuery}
                className="block truncate font-semibold text-[var(--foreground)]"
              />
              <p className="truncate text-xs text-[var(--muted)]">
                {inv.ownerName}
                {inv.plan ? ` • ${inv.plan}` : ""}
              </p>
            </div>
            <div className="col-span-1 font-semibold text-[var(--foreground)]">
              ${inv.amount}
            </div>
            <div className="col-span-2 text-[var(--foreground)]">
              {inv.issueDate}
            </div>
            <div className="col-span-2 text-[var(--foreground)]">
              {inv.dueDate}
            </div>
            <div className="col-span-1">
              <StatusPill status={inv.status} />
            </div>
            <div className="col-span-1 flex justify-end gap-1">
              <button
                type="button"
                onClick={() => setPreviewInvoice(inv)}
                title="Preview Invoice"
                aria-label={`Preview ${inv.id}`}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--foreground)] dark:hover:bg-white/5"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDownloadInvoice(inv)}
                title="Download CSV Receipt"
                aria-label={`Download ${inv.id}`}
                className="rounded-lg p-1.5 text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        mobileCards={filtered.map((inv) => (
          <div
            key={inv.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#4F46E5]">
                {inv.id}
              </span>
              <StatusPill status={inv.status} />
            </div>
            <p className="mt-2 text-base font-bold text-[var(--foreground)]">
              {inv.gymName}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {inv.ownerName}
              {inv.plan ? ` • ${inv.plan}` : ""}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div>
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  AMOUNT
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                  ${inv.amount}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  ISSUE DATE
                </p>
                <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                  {inv.issueDate}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  DUE DATE
                </p>
                <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                  {inv.dueDate}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPreviewInvoice(inv)}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Eye className="h-4 w-4" />
                <span>View Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadInvoice(inv)}
                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Download className="h-4 w-4" />
                <span>Receipt CSV</span>
              </button>
            </div>
          </div>
        ))}
      />

      {/* Invoice Preview Modal */}
      {previewInvoice && (
        <div
          onClick={() => setPreviewInvoice(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#F59E0B] uppercase">
                  Platform Subscription Invoice
                </p>
                <h3 className="mt-1 text-xl font-bold text-[var(--foreground)]">
                  {previewInvoice.id}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close invoice preview"
                onClick={() => setPreviewInvoice(null)}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[var(--muted)]">Billed To</p>
                <p className="mt-1 font-bold text-[var(--foreground)]">
                  {previewInvoice.gymName}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {previewInvoice.ownerName}
                </p>
                {previewInvoice.ownerEmail && (
                  <p className="text-xs text-[var(--muted)]">
                    {previewInvoice.ownerEmail}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs text-[var(--muted)]">Status</p>
                <div className="mt-1">
                  <StatusPill status={previewInvoice.status} />
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Issued: {previewInvoice.issueDate}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Due: {previewInvoice.dueDate}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--foreground)]">
                  {previewInvoice.plan || "Platform Subscription"}
                </span>
                <span className="font-mono text-base font-bold text-[var(--foreground)]">
                  ${previewInvoice.amount.toLocaleString("en-US")}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDownloadInvoice(previewInvoice);
                  setPreviewInvoice(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#161616] px-4 py-2 text-xs font-bold text-white hover:opacity-90 dark:bg-[#F59E0B] dark:text-black"
              >
                <Download className="h-4 w-4" />
                <span>Download Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function TransactionsTabView({
  transactions,
  headerSlot,
  onNotify,
}: {
  transactions: FinanceTransactionRow[];
  headerSlot?: ReactNode;
  onNotify: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedType, setSelectedType] = useState("All");

  const stats = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    transactions.forEach((trx) => {
      const isOutflow = trx.type === "Refund" || trx.type === "Expense";
      if (isOutflow) outflows += trx.amount;
      else if (trx.status === "Success") inflows += trx.amount;
    });
    return {
      inflows,
      outflows,
      net: inflows - outflows,
    };
  }, [transactions]);

  const typeOptions = useMemo(() => {
    const unique = Array.from(new Set(transactions.map((t) => t.type))).filter(
      Boolean,
    );
    return ["All", ...unique];
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((trx) => {
      if (
        selectedStatus !== "All" &&
        trx.status.toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedType !== "All" &&
        trx.type.toLowerCase() !== selectedType.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        trx.gymName.toLowerCase().includes(q) ||
        trx.id.toLowerCase().includes(q) ||
        trx.paymentMethod.toLowerCase().includes(q) ||
        trx.type.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, selectedStatus, selectedType]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-transactions.csv",
      ["Transaction ID", "Gym", "Amount", "Date", "Method", "Type", "Status"],
      filtered.map((trx) => {
        const isOutflow = trx.type === "Refund" || trx.type === "Expense";
        return [
          trx.id,
          trx.gymName,
          `${isOutflow ? "-" : "+"}$${trx.amount}`,
          trx.date,
          trx.paymentMethod,
          trx.type,
          trx.status,
        ];
      }),
    );
    onNotify(`Exported ${filtered.length} transactions.`);
  };

  return (
    <FinanceTableShell
      headerSlot={headerSlot}
      summaryCards={
        <>
          <SummaryCard
            label="Gross Subscription Inflows"
            value={`+$${stats.inflows.toLocaleString("en-US")}`}
            subtext="Gym owner subscription purchases"
            icon={<ArrowDownLeft className="h-5 w-5" />}
            tone="green"
          />
          <SummaryCard
            label="Refunds / Failed"
            value={`-$${stats.outflows.toLocaleString("en-US")}`}
            subtext="Refunded subscription charges"
            icon={<ArrowUpRight className="h-5 w-5" />}
            tone="red"
          />
          <SummaryCard
            label="Net Ledger Volume"
            value={`${stats.net < 0 ? "-" : ""}$${Math.abs(stats.net).toLocaleString("en-US")}`}
            subtext={`${transactions.length} total ledger entries`}
            icon={<Wallet className="h-5 w-5" />}
            tone="amber"
          />
        </>
      }
      toolbar={
        <FinanceToolbar
          searchQuery={searchQuery}
          searchPlaceholder="Search ID, gym, method, or type..."
          selectedStatus={selectedStatus}
          statusOptions={["All", "Success", "Pending", "Failed"]}
          extraFilter={
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="Filter by transaction type"
              className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--foreground)] focus:outline-none"
            >
              {typeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "All" ? "Type: All" : opt}
                </option>
              ))}
            </select>
          }
          onSearchChange={setSearchQuery}
          onStatusChange={setSelectedStatus}
          onExportCsv={handleExport}
        />
      }
      headerRow={
        <>
          <div className="col-span-2">TRANSACTION ID</div>
          <div className="col-span-2">GYM</div>
          <div className="col-span-1">AMOUNT</div>
          <div className="col-span-2">DATE</div>
          <div className="col-span-2">METHOD / CATEGORY</div>
          <div className="col-span-2">TYPE</div>
          <div className="col-span-1">STATUS</div>
        </>
      }
      isEmpty={filtered.length === 0}
      emptyLabel="No ledger transactions found."
      desktopRows={filtered.map((trx) => {
        const isOutflow = trx.type === "Refund" || trx.type === "Expense";
        return (
          <div
            key={trx.id}
            className="grid grid-cols-12 items-center px-6 py-4 text-sm"
          >
            <div className="col-span-2 truncate pr-2 font-semibold text-[var(--foreground)]">
              <HighlightedText text={trx.id} query={searchQuery} />
            </div>
            <div className="col-span-2 truncate pr-2 font-semibold text-[var(--foreground)]">
              <HighlightedText text={trx.gymName} query={searchQuery} />
            </div>
            <div
              className={`col-span-1 font-mono font-semibold ${
                isOutflow
                  ? "text-red-500"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {isOutflow ? "-" : "+"}${trx.amount.toLocaleString("en-US")}
            </div>
            <div className="col-span-2 text-[var(--foreground)]">
              {trx.date}
            </div>
            <div className="col-span-2 flex items-center gap-1.5 text-[var(--foreground)]">
              {trx.paymentMethod.toLowerCase().includes("card") ? (
                <CreditCard className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              ) : (
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              )}
              <span className="truncate">{trx.paymentMethod}</span>
            </div>
            <div className="col-span-2">
              <span
                className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                  isOutflow
                    ? "bg-red-500/10 text-red-500"
                    : trx.type === "Subscription"
                      ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                      : "bg-blue-500/10 text-blue-500"
                }`}
              >
                {trx.type}
              </span>
            </div>
            <div className="col-span-1">
              <StatusPill status={trx.status} />
            </div>
          </div>
        );
      })}
      mobileCards={filtered.map((trx) => {
        const isOutflow = trx.type === "Refund" || trx.type === "Expense";
        return (
          <div
            key={trx.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#4F46E5]">
                {trx.id}
              </span>
              <StatusPill status={trx.status} />
            </div>
            <p className="mt-2 text-base font-bold text-[var(--foreground)]">
              {trx.gymName}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div>
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  TYPE &amp; METHOD
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--foreground)]">
                  <span className="truncate">{trx.type}</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  AMOUNT
                </p>
                <p
                  className={`mt-1 font-mono text-sm font-semibold ${
                    isOutflow
                      ? "text-red-500"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {isOutflow ? "-" : "+"}${trx.amount.toLocaleString("en-US")}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-[var(--muted)]">
                  DATE
                </p>
                <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                  {trx.date}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    />
  );
}
