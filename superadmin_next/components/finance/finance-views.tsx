"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Building2, CreditCard, Download, Search } from "lucide-react";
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

interface ToolbarProps {
  searchQuery: string;
  searchPlaceholder: string;
  selectedStatus: string;
  statusOptions: string[];
  onSearchChange: (next: string) => void;
  onStatusChange: (next: string) => void;
  onExportCsv: () => void;
}

function FinanceToolbar({
  searchQuery,
  searchPlaceholder,
  selectedStatus,
  statusOptions,
  onSearchChange,
  onStatusChange,
  onExportCsv,
}: ToolbarProps) {
  return (
    <div className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-[300px]">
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
  toolbar,
  headerRow,
  isEmpty,
  desktopRows,
  mobileCards,
}: {
  headerSlot?: ReactNode;
  toolbar: ReactNode;
  headerRow: ReactNode;
  isEmpty: boolean;
  desktopRows: ReactNode;
  mobileCards: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <StickyHeaderBar className="space-y-4">
        {headerSlot}
        {toolbar}
      </StickyHeaderBar>

      {/* Desktop Table (Sticky Column Header + Page Scroll) */}
      <div className="hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <StickyTableHeader className="grid grid-cols-12 rounded-t-2xl border-b border-[var(--border)] bg-[var(--background)] px-6 py-4 text-xs font-bold tracking-wider text-[var(--foreground)]">
          {headerRow}
        </StickyTableHeader>
        {isEmpty ? (
          <p className="p-8 text-center text-sm text-[var(--muted)]">
            No results found.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">{desktopRows}</div>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 lg:hidden">
        {isEmpty ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            No results found.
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (selectedStatus !== "All" && p.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        p.gymName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery, selectedStatus]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-payments.csv",
      ["Payment ID", "Gym Name", "Plan", "Amount", "Date", "Status"],
      filtered.map((p) => [
        p.id,
        p.gymName,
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
      toolbar={
        <FinanceToolbar
          searchQuery={searchQuery}
          searchPlaceholder="Search payments..."
          selectedStatus={selectedStatus}
          statusOptions={["All", "Completed", "Failed", "Refunded"]}
          onSearchChange={setSearchQuery}
          onStatusChange={setSelectedStatus}
          onExportCsv={handleExport}
        />
      }
      headerRow={
        <>
          <div className="col-span-2">PAYMENT ID</div>
          <div className="col-span-3">GYM NAME</div>
          <div className="col-span-2">PLAN</div>
          <div className="col-span-2">AMOUNT</div>
          <div className="col-span-2">DATE</div>
          <div className="col-span-1">STATUS</div>
        </>
      }
      isEmpty={filtered.length === 0}
      desktopRows={filtered.map((p) => (
        <div
          key={p.id}
          className="grid grid-cols-12 items-center px-6 py-4 text-sm"
        >
          <div className="col-span-2 truncate pr-2 font-medium text-[#4F46E5]">
            <HighlightedText text={p.id} query={searchQuery} />
          </div>
          <div className="col-span-3 truncate pr-2 font-bold text-[var(--foreground)]">
            <HighlightedText text={p.gymName} query={searchQuery} />
          </div>
          <div className="col-span-2 truncate pr-2 text-[var(--foreground)]">
            {p.plan}
          </div>
          <div className="col-span-2 font-bold text-[var(--foreground)]">
            ${p.amount}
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
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div>
              <p className="text-[10px] font-bold text-[var(--muted)]">PLAN</p>
              <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                {p.plan}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[var(--muted)]">
                AMOUNT
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--foreground)]">
                ${p.amount}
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (selectedStatus !== "All" && inv.status !== selectedStatus) {
        return false;
      }
      if (!q) return true;
      return (
        inv.gymName.toLowerCase().includes(q) ||
        inv.id.toLowerCase().includes(q)
      );
    });
  }, [invoices, searchQuery, selectedStatus]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-invoices.csv",
      ["Invoice ID", "Gym", "Owner", "Amount", "Issue Date", "Due Date", "Status"],
      filtered.map((inv) => [
        inv.id,
        inv.gymName,
        inv.ownerName,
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
      ["Invoice ID", "Gym", "Owner", "Amount", "Issue Date", "Due Date", "Status"],
      [
        [
          inv.id,
          inv.gymName,
          inv.ownerName,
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
    <FinanceTableShell
      headerSlot={headerSlot}
      toolbar={
        <FinanceToolbar
          searchQuery={searchQuery}
          searchPlaceholder="Search invoices..."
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
          <div className="col-span-3">GYM</div>
          <div className="col-span-1">AMOUNT</div>
          <div className="col-span-2">ISSUE DATE</div>
          <div className="col-span-2">DUE DATE</div>
          <div className="col-span-1">STATUS</div>
          <div className="col-span-1 text-right" />
        </>
      }
      isEmpty={filtered.length === 0}
      desktopRows={filtered.map((inv) => (
        <div
          key={inv.id}
          className="grid grid-cols-12 items-center px-6 py-4 text-sm"
        >
          <div className="col-span-2 truncate pr-2 font-semibold text-[var(--foreground)]">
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
          <div className="col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => handleDownloadInvoice(inv)}
              title="Download PDF / Receipt"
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
          <p className="text-xs text-[var(--muted)]">{inv.ownerName}</p>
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
          <button
            type="button"
            onClick={() => handleDownloadInvoice(inv)}
            className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Download className="h-4 w-4" />
            <span>Download Receipt</span>
          </button>
        </div>
      ))}
    />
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((trx) => {
      if (selectedStatus !== "All" && trx.status !== selectedStatus) {
        return false;
      }
      if (!q) return true;
      return (
        trx.gymName.toLowerCase().includes(q) ||
        trx.id.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, selectedStatus]);

  const handleExport = () => {
    downloadCsvFile(
      "platform-transactions.csv",
      ["Transaction ID", "Gym", "Amount", "Date", "Method", "Type", "Status"],
      filtered.map((trx) => [
        trx.id,
        trx.gymName,
        `${trx.type === "Refund" ? "-" : ""}$${trx.amount}`,
        trx.date,
        trx.paymentMethod,
        trx.type,
        trx.status,
      ]),
    );
    onNotify(`Exported ${filtered.length} transactions.`);
  };

  return (
    <FinanceTableShell
      headerSlot={headerSlot}
      toolbar={
        <FinanceToolbar
          searchQuery={searchQuery}
          searchPlaceholder="Search transactions..."
          selectedStatus={selectedStatus}
          statusOptions={["All", "Success", "Pending", "Failed"]}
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
          <div className="col-span-2">METHOD</div>
          <div className="col-span-2">TYPE</div>
          <div className="col-span-1">STATUS</div>
        </>
      }
      isEmpty={filtered.length === 0}
      desktopRows={filtered.map((trx) => (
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
            className={`col-span-1 font-semibold ${
              trx.type === "Refund"
                ? "text-red-500"
                : "text-[var(--foreground)]"
            }`}
          >
            {trx.type === "Refund" ? "-" : ""}${trx.amount}
          </div>
          <div className="col-span-2 text-[var(--foreground)]">{trx.date}</div>
          <div className="col-span-2 flex items-center gap-1.5 text-[var(--foreground)]">
            {trx.paymentMethod === "Credit Card" ? (
              <CreditCard className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
            ) : (
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
            )}
            <span className="truncate">{trx.paymentMethod}</span>
          </div>
          <div className="col-span-2 text-[var(--foreground)]">{trx.type}</div>
          <div className="col-span-1">
            <StatusPill status={trx.status} />
          </div>
        </div>
      ))}
      mobileCards={filtered.map((trx) => (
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
                <span>{trx.type}</span>
                {trx.paymentMethod === "Credit Card" ? (
                  <CreditCard className="h-3 w-3 text-[var(--muted)]" />
                ) : (
                  <Building2 className="h-3 w-3 text-[var(--muted)]" />
                )}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[var(--muted)]">
                AMOUNT
              </p>
              <p
                className={`mt-1 text-sm font-semibold ${
                  trx.type === "Refund"
                    ? "text-red-500"
                    : "text-[var(--foreground)]"
                }`}
              >
                {trx.type === "Refund" ? "-" : ""}${trx.amount}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-[var(--muted)]">DATE</p>
              <p className="mt-1 text-[13px] font-semibold text-[var(--foreground)]">
                {trx.date}
              </p>
            </div>
          </div>
        </div>
      ))}
    />
  );
}
