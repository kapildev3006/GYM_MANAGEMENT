import type { DashboardData, EventItem, NotificationItem, UserData } from "@/types/dashboard";

export const PREVIEW_USER: UserData = {
  user: {
    name: "Gym Owner",
    role: "gym_owner",
    settings: { pushNotifications: true },
  },
  gym: {
    name: "FitZone",
    trialActive: true,
    subscriptionPlan: "Trial",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
};

export const PREVIEW_DASHBOARD_DATA: DashboardData = {
  totalMembers: 148,
  activeMembers: 124,
  totalTrainers: 12,
  monthlyRevenue: 84500,
  revenueTrend: [
    { month: "Jul", revenue: 42000 },
    { month: "Aug", revenue: 51500 },
    { month: "Sep", revenue: 48000 },
    { month: "Oct", revenue: 64000 },
    { month: "Nov", revenue: 72500 },
    { month: "Dec", revenue: 84500 },
  ],
  memberGrowth: [
    { month: "Jul", newMembers: 14 },
    { month: "Aug", newMembers: 19 },
    { month: "Sep", newMembers: 16 },
    { month: "Oct", newMembers: 24 },
    { month: "Nov", newMembers: 28 },
    { month: "Dec", newMembers: 32 },
  ],
  recentMembers: [
    {
      _id: "m1",
      name: "Aarav Sharma",
      membershipPlan: "Pro Annual",
      status: "Active",
      joinDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "m2",
      name: "Priya Verma",
      membershipPlan: "Gold Plan",
      status: "Active",
      joinDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "m3",
      name: "Rohan Patel",
      membershipPlan: "Silver Plan",
      status: "Inactive",
      joinDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "m4",
      name: "Neha Gupta",
      membershipPlan: "Basic Monthly",
      status: "Active",
      joinDate: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
  recentTransactions: [
    {
      _id: "t1",
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      memberId: { name: "Aarav Sharma" },
      description: "Pro Annual Membership",
      amount: 12000,
      status: "Completed",
    },
    {
      _id: "t2",
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      memberId: { name: "Priya Verma" },
      description: "Gold Plan Renewal",
      amount: 6500,
      status: "Completed",
    },
    {
      _id: "t3",
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      memberId: { name: "Karan Mehta" },
      description: "Personal Training",
      amount: 4000,
      status: "Pending",
    },
    {
      _id: "t4",
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      memberId: { name: "Rohan Patel" },
      description: "Silver Plan",
      amount: 2500,
      status: "Failed",
    },
  ],
  upcomingRenewals: [
    {
      _id: "r1",
      name: "Ananya Singh",
      membershipPlan: "Gold Plan",
      expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "r2",
      name: "Vikram Joshi",
      membershipPlan: "Pro Annual",
      expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: "r3",
      name: "Sneha Nair",
      membershipPlan: "Silver Plan",
      expiryDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
  attendanceStats: {
    Member: {
      Today: { present: 86, total: 124, late: 4 },
      Yesterday: { present: 92, total: 124, late: 6 },
      "This Week": { present: 112, total: 124, late: 9 },
    },
    Staff: {
      Today: { present: 7, total: 8, late: 1 },
      Yesterday: { present: 8, total: 8, late: 0 },
      "This Week": { present: 8, total: 8, late: 2 },
    },
    Trainer: {
      Today: { present: 10, total: 12, late: 1 },
      Yesterday: { present: 11, total: 12, late: 0 },
      "This Week": { present: 12, total: 12, late: 1 },
    },
  },
};

export const PREVIEW_EVENTS: EventItem[] = [
  { id: "e1", title: "Morning HIIT Bootcamp", date: "Tomorrow, 7:00 AM" },
  { id: "e2", title: "Monthly Trainer Review", date: "Friday, 4:00 PM" },
];

export const PREVIEW_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "New Member Joined",
    message: "Aarav Sharma enrolled in Pro Annual plan.",
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    isRead: false,
    targetRoute: "/members",
  },
];
