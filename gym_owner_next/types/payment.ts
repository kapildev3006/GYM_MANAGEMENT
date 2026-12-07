export type PaymentMethod = "Cash" | "Card" | "UPI" | "Bank Transfer";

export type PaymentStatus = "Completed" | "Pending" | "Failed";

export type PaymentFilterOption =
  | "All Time"
  | "This Month"
  | "This Week"
  | "Custom";

export interface PaymentRecord {
  id: string;
  memberId: string;
  amount: number;
  currency: string;
  date: string;
  createdAt?: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  description?: string;
}

export type PaymentFormInput = Omit<PaymentRecord, "id" | "createdAt">;
