export type ExpenseCategory =
  | "Rent"
  | "Equipment"
  | "Salary"
  | "Utilities"
  | "Marketing";

export type ExpenseStatus = "Paid" | "Pending";

export type ExpenseFilterOption =
  | "All Time"
  | "This Month"
  | "This Week"
  | "Custom";

export interface ExpenseRecord {
  id: string;
  title: string;
  amount: number;
  date: string;
  createdAt?: string;
  category: ExpenseCategory | string;
  status: ExpenseStatus;
}

export type ExpenseFormInput = Omit<ExpenseRecord, "id" | "createdAt">;
