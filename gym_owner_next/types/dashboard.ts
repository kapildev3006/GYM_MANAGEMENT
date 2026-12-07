export interface RevenueTrendPoint {
  month: string;
  revenue: number;
}

export interface MemberGrowthPoint {
  month: string;
  newMembers: number;
}

export interface RecentMember {
  _id?: string;
  name?: string;
  membershipPlan?: string;
  status?: string;
  joinDate?: string;
  imageUrl?: string;
}

export interface UpcomingRenewal {
  _id?: string;
  name?: string;
  membershipPlan?: string;
  expiryDate?: string;
}

export interface RecentTransaction {
  _id?: string;
  amount?: number;
  date?: string;
  status?: string;
  description?: string;
  memberId?: { _id?: string; name?: string } | string | null;
}

export type AttendanceRoleFilter = "Member" | "Staff" | "Trainer";
export type AttendancePeriodFilter = "Today" | "Yesterday" | "This Week";

export interface AttendanceBucket {
  present: number;
  total: number;
  late: number;
}

export type AttendanceStats = Record<
  AttendanceRoleFilter,
  Record<AttendancePeriodFilter, AttendanceBucket>
>;

export interface DashboardData {
  totalMembers: number;
  activeMembers: number;
  totalTrainers: number;
  monthlyRevenue: number;
  revenueTrend: RevenueTrendPoint[];
  memberGrowth: MemberGrowthPoint[];
  recentMembers: RecentMember[];
  upcomingRenewals: UpcomingRenewal[];
  recentTransactions: RecentTransaction[];
  attendanceStats: AttendanceStats;
}

export interface GymInfo {
  _id?: string;
  name?: string;
  address?: string;
  contactPhone?: string;
  logo?: string;
  subscriptionPlan?: string;
  subscriptionExpiryDate?: string;
  trialActive?: boolean | string;
  createdAt?: string;
}

export interface UserSettings {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  twoFactorEnabled?: boolean;
  [key: string]: unknown;
}

export interface UserProfile {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  authProvider?: string;
  profileImage?: string;
  suspensionId?: string | null;
  settings?: UserSettings;
}

export interface UserData {
  user: UserProfile;
  gym: GymInfo | null;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type?: string;
  isRead: boolean;
  targetRoute?: string | null;
}

export interface SupportMessageItem {
  id: string;
  sender: string;
  content: string;
  time: string;
  isRead: boolean;
  isSentByMe: boolean;
}

export interface SearchEntity {
  id: string;
  name: string;
  kind: "Member" | "Trainer" | "Staff";
  route: string;
}
