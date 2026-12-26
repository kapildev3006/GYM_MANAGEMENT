export type MemberStatus = "Active" | "Expiring Soon" | "Expired" | "Suspended";

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  membershipPlan: string;
  status: MemberStatus | string;
  joinDate: string;
  expiryDate: string;
  totalCheckIns: number;
  imageUrl?: string | null;
  dob?: string | null;
  address: string;
  documentUrl?: string | null;
  trainerId?: string | null;
}

export interface PlanOption {
  id: string;
  name: string;
  price?: number;
  duration?: string;
}

export interface TrainerOption {
  id: string;
  name: string;
  specialization?: string;
}
