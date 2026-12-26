export interface SuperadminSettings {
  pushNotifications: boolean;
  systemAlerts: boolean;
  newGymSignups: boolean;
  paymentReceived: boolean;
  paymentFailures: boolean;
  twoFactorEnabled: boolean;
}

export interface TwoFactorSetupResponse {
  qrCodeUrl: string;
  secret: string;
}

export interface ActiveSessionItem {
  id: string;
  userAgent: string;
  ipAddress: string;
  lastActive: string | null;
}

export interface SuperadminProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  profileImage?: string | null;
  createdBy?: string | null;
  settings?: SuperadminSettings;
}

export interface SuperadminNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  type: "registration" | "payment" | "system" | "support";
  route?: string | null;
}

export interface SuperadminEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  color: string;
}

export interface SuperadminGymSearchItem {
  id: string;
  gymName: string;
  ownerName: string;
  email?: string;
}

export interface SuperadminGymRow {
  id: string;
  initials: string;
  gymName: string;
  location: string;
  ownerName: string;
  email: string;
  phone: string;
  imageUrl?: string | null;
  userStatus?: string;
  plan: string;
  status: string;
  activeMembers: number;
  revenue: string;
  registeredAt: string;
}

export interface GymMemberSummary {
  id: string;
  name: string;
  plan: string;
  date: string;
  status: string;
  imageUrl?: string | null;
}

export interface GymStaffSummary {
  id: string;
  name: string;
  role: string;
  email: string;
  status: string;
  imageUrl?: string | null;
}

export interface GymActivityItem {
  id: string;
  title: string;
  date: string;
  icon: "userPlus" | "creditCard" | "users" | string;
}

export interface SuperadminGymDetails {
  id: string;
  gymName: string;
  location: string;
  ownerName: string;
  email: string;
  phone: string;
  imageUrl?: string | null;
  userStatus: string;
  plan: string;
  status: string;
  registeredAt: string;
  stats: {
    totalMembers: number;
    monthlyRevenue: string;
    growth: string;
  };
  members: GymMemberSummary[];
  trainers: GymStaffSummary[];
  staff: GymStaffSummary[];
  recentActivity: GymActivityItem[];
}

export interface SuperadminPersonDetails {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: string;
  imageUrl?: string | null;
  documentUrl?: string | null;
  joinDate?: string | null;
  membershipPlan?: string | null;
  totalCheckIns?: number;
  specialization?: string | null;
  role?: string | null;
  shift?: string | null;
}

export interface SuperadminPlan {
  id: string;
  name: string;
  price: string;
  discountPrice: string;
  isDiscountActive: boolean;
  description: string;
  features: string[];
  isPopular: boolean;
  isActive: boolean;
  isTrialActive: boolean;
  trialDays: number;
}

export interface FinancePaymentRow {
  id: string;
  gymName: string;
  ownerName?: string;
  plan: string;
  amount: number;
  date: string;
  status: string;
  paymentMethod?: string;
}

export interface FinanceInvoiceRow {
  id: string;
  gymName: string;
  ownerName: string;
  ownerEmail?: string;
  plan?: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: string;
}

export interface FinanceTransactionRow {
  id: string;
  gymName: string;
  amount: number;
  date: string;
  paymentMethod: string;
  type: string;
  status: string;
}

export interface SuperadminFinanceData {
  recentPayments: FinancePaymentRow[];
  invoices: FinanceInvoiceRow[];
  transactions: FinanceTransactionRow[];
}

export type SupportTicketStatus = "open" | "inProgress" | "resolved";

export interface SupportChatMessage {
  id: string;
  senderName: string;
  message: string;
  timestamp: string;
  isFromAdmin: boolean;
  isRead: boolean;
}

export interface SupportTicket {
  id: string;
  gymOwnerName: string;
  gymName: string;
  gymId?: string | null;
  issueType: string;
  status: SupportTicketStatus;
  messages: SupportChatMessage[];
}

export interface BroadcastGymOwner {
  id: string;
  ownerName: string;
  gymName: string;
  status: string;
}

export interface BroadcastHistoryItem {
  id: string;
  subject: string;
  message: string;
  sentAt: string;
  recipients: string[];
}

export interface BroadcastStatusItem {
  userId: string;
  ownerName: string;
  gymName: string;
  isRead: boolean;
  readAt?: string | null;
}

export interface RevenueTrendPoint {
  month: string;
  revenue: number;
}

export interface GymStatusCounts {
  active: number;
  trial: number;
  suspended: number;
  pending: number;
}

export interface PlatformHealth {
  uptime: number;
  warnings: number;
  errors: number;
}

export interface RecentGymRow {
  id?: string;
  name: string;
  plan: string;
  status: string;
  date: string;
}

export interface RecentInvoiceRow {
  id: string;
  gymName: string;
  ownerName: string;
  amount: number;
  status: string;
}

export interface ActivityFeedRow {
  title: string;
  desc: string;
  time: string;
  type: "gym" | "payment" | string;
  gymId?: string | null;
}

export interface PlanDistribution {
  basic: number;
  pro: number;
  enterprise: number;
}

export interface SuperadminDashboardData {
  totalGyms: number;
  activeGyms: number;
  totalUsers: number;
  mrr: number;
  costs: number;
  profit: number;
  renewals: number;
  gymStatus: GymStatusCounts;
  revenueTrend: RevenueTrendPoint[];
  platformHealth: PlatformHealth;
  planDistribution: PlanDistribution;
  signups: number[];
  recentGyms: RecentGymRow[];
  recentInvoices: RecentInvoiceRow[];
  activities: ActivityFeedRow[];
}
