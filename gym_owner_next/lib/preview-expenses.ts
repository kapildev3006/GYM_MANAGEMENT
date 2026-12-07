import type { ExpenseRecord } from "@/types/expense";

export function buildPreviewExpenses(): ExpenseRecord[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "exp-1",
      title: "Gym Floor Monthly Rent",
      amount: 45000,
      date: new Date(now - 1 * dayMs).toISOString(),
      createdAt: new Date(now - 1 * dayMs).toISOString(),
      category: "Rent",
      status: "Paid",
    },
    {
      id: "exp-2",
      title: "Commercial Electricity Bill",
      amount: 8400,
      date: new Date(now - 2 * dayMs).toISOString(),
      createdAt: new Date(now - 2 * dayMs).toISOString(),
      category: "Utilities",
      status: "Pending",
    },
    {
      id: "exp-3",
      title: "Trainer & Staff Monthly Payroll",
      amount: 62000,
      date: new Date(now - 4 * dayMs).toISOString(),
      createdAt: new Date(now - 4 * dayMs).toISOString(),
      category: "Salary",
      status: "Paid",
    },
    {
      id: "exp-4",
      title: "Treadmill Belt Replacement",
      amount: 6200,
      date: new Date(now - 6 * dayMs).toISOString(),
      createdAt: new Date(now - 6 * dayMs).toISOString(),
      category: "Equipment",
      status: "Pending",
    },
    {
      id: "exp-5",
      title: "Instagram Local Ad Campaign",
      amount: 3500,
      date: new Date(now - 11 * dayMs).toISOString(),
      createdAt: new Date(now - 11 * dayMs).toISOString(),
      category: "Marketing",
      status: "Paid",
    },
  ];
}
