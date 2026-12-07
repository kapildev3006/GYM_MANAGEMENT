import type { PaymentRecord } from "@/types/payment";

export function buildPreviewPayments(): PaymentRecord[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "pay-1",
      memberId: "m1",
      amount: 12000,
      currency: "₹",
      date: new Date(now - 1 * dayMs).toISOString(),
      createdAt: new Date(now - 1 * dayMs).toISOString(),
      paymentMethod: "UPI",
      status: "Completed",
      description: "Pro Annual membership renewal",
    },
    {
      id: "pay-2",
      memberId: "m2",
      amount: 6500,
      currency: "₹",
      date: new Date(now - 2 * dayMs).toISOString(),
      createdAt: new Date(now - 2 * dayMs).toISOString(),
      paymentMethod: "Card",
      status: "Pending",
      description: "Gold Plan installment",
    },
    {
      id: "pay-3",
      memberId: "m3",
      amount: 2500,
      currency: "₹",
      date: new Date(now - 5 * dayMs).toISOString(),
      createdAt: new Date(now - 5 * dayMs).toISOString(),
      paymentMethod: "Cash",
      status: "Completed",
      description: "Silver Plan membership",
    },
    {
      id: "pay-4",
      memberId: "m4",
      amount: 1200,
      currency: "₹",
      date: new Date(now - 12 * dayMs).toISOString(),
      createdAt: new Date(now - 12 * dayMs).toISOString(),
      paymentMethod: "UPI",
      status: "Failed",
      description: "Student Monthly renewal attempt",
    },
  ];
}
