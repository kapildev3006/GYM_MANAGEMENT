import type { ExpenseRecord } from "@/types/expense";
import type { Member } from "@/types/member";
import type { PaymentRecord } from "@/types/payment";

export type ReportsTimeFilter = "3 Months" | "6 Months" | "12 Months";

export interface MonthlyCashFlowPoint {
  monthLabel: string;
  revenue: number;
  expense: number;
}

export interface ExpenseCategoryBreakdown {
  category: string;
  amount: number;
}

export interface ReportsSummary {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  activeMembersCount: number;
  monthlyData: MonthlyCashFlowPoint[];
  expensesByCategory: ExpenseCategoryBreakdown[];
  recentRevenues: PaymentRecord[];
  recentExpenses: ExpenseRecord[];
  activeMembersList: Member[];
}
