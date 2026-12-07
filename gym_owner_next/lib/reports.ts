import type { ExpenseRecord } from "@/types/expense";
import type { Member } from "@/types/member";
import type { PaymentRecord } from "@/types/payment";
import type {
  ExpenseCategoryBreakdown,
  MonthlyCashFlowPoint,
  ReportsSummary,
  ReportsTimeFilter,
} from "@/types/report";

export function buildReportsSummary({
  payments,
  expenses,
  members,
  timeFilter,
  referenceNowMs,
}: {
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  members: Member[];
  timeFilter: ReportsTimeFilter;
  referenceNowMs: number;
}): ReportsSummary {
  const monthsToFetch =
    timeFilter === "3 Months" ? 3 : timeFilter === "12 Months" ? 12 : 6;

  const refDate = referenceNowMs ? new Date(referenceNowMs) : new Date(0);
  const cutoffDate = new Date(
    refDate.getFullYear(),
    refDate.getMonth() - monthsToFetch + 1,
    1,
  );

  let totalRevenue = 0;
  let totalExpenses = 0;
  const categoryMap = new Map<string, number>();
  const recentRevenues: PaymentRecord[] = [];
  const recentExpenses: ExpenseRecord[] = [];

  for (const p of payments) {
    const dt = new Date(p.date);
    if (
      p.status === "Completed" &&
      !Number.isNaN(dt.getTime()) &&
      dt >= cutoffDate
    ) {
      totalRevenue += p.amount;
      recentRevenues.push(p);
    }
  }

  for (const e of expenses) {
    const dt = new Date(e.date);
    if (
      e.status === "Paid" &&
      !Number.isNaN(dt.getTime()) &&
      dt >= cutoffDate
    ) {
      totalExpenses += e.amount;
      categoryMap.set(
        e.category,
        (categoryMap.get(e.category) ?? 0) + e.amount,
      );
      recentExpenses.push(e);
    }
  }

  recentRevenues.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  recentExpenses.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const activeMembersList = members.filter((m) => m.status === "Active");

  const monthlyData: MonthlyCashFlowPoint[] = [];
  for (let i = monthsToFetch - 1; i >= 0; i--) {
    const targetMonth = new Date(
      refDate.getFullYear(),
      refDate.getMonth() - i,
      1,
    );
    const monthLabel = targetMonth.toLocaleDateString("en-US", {
      month: "short",
    });

    let revenue = 0;
    let expense = 0;

    for (const p of payments) {
      const dt = new Date(p.date);
      if (
        p.status === "Completed" &&
        dt.getFullYear() === targetMonth.getFullYear() &&
        dt.getMonth() === targetMonth.getMonth()
      ) {
        revenue += p.amount;
      }
    }

    for (const e of expenses) {
      const dt = new Date(e.date);
      if (
        e.status === "Paid" &&
        dt.getFullYear() === targetMonth.getFullYear() &&
        dt.getMonth() === targetMonth.getMonth()
      ) {
        expense += e.amount;
      }
    }

    monthlyData.push({ monthLabel, revenue, expense });
  }

  const expensesByCategory: ExpenseCategoryBreakdown[] = Array.from(
    categoryMap.entries(),
  )
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
    activeMembersCount: activeMembersList.length,
    monthlyData,
    expensesByCategory,
    recentRevenues,
    recentExpenses,
    activeMembersList,
  };
}
