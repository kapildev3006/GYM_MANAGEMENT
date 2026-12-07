export interface MembershipPlan {
  id: string;
  name: string;
  price: number;
  discountPrice?: number;
  duration: string;
  features: string[];
  colorHex: string;
  currencySymbol: string;
  isActive: boolean;
}

export type PlanFormInput = Omit<MembershipPlan, "id">;
