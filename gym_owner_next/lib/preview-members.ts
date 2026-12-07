import type { Member, PlanOption, TrainerOption } from "@/types/member";

export const PREVIEW_PLANS: PlanOption[] = [
  { id: "p1", name: "Pro Annual", price: 12000, duration: "12 Months" },
  { id: "p2", name: "Gold Plan", price: 6500, duration: "6 Months" },
  { id: "p3", name: "Silver Plan", price: 2500, duration: "3 Months" },
  { id: "p4", name: "Student Monthly", price: 1200, duration: "1 Month" },
];

export const PREVIEW_TRAINERS: TrainerOption[] = [
  { id: "t1", name: "Arjun Malhotra", specialization: "Strength & Conditioning" },
  { id: "t2", name: "Meera Kapoor", specialization: "Yoga & Mobility" },
  { id: "t3", name: "Kabir Verma", specialization: "HIIT & Functional" },
];

export const PREVIEW_MEMBERS: Member[] = [
  {
    id: "m1",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    membershipPlan: "Pro Annual",
    status: "Active",
    joinDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    expiryDate: new Date(Date.now() + 320 * 24 * 60 * 60 * 1000).toISOString(),
    totalCheckIns: 34,
    dob: "1996-05-14T00:00:00.000Z",
    address: "42 MG Road, Bengaluru",
    trainerId: "t1",
  },
  {
    id: "m2",
    name: "Priya Verma",
    email: "priya.verma@example.com",
    phone: "+91 98111 22334",
    membershipPlan: "Gold Plan",
    status: "Active",
    joinDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    expiryDate: new Date(Date.now() + 160 * 24 * 60 * 60 * 1000).toISOString(),
    totalCheckIns: 18,
    dob: "1998-09-22T00:00:00.000Z",
    address: "18 Indiranagar, Bengaluru",
    trainerId: "t2",
  },
  {
    id: "m3",
    name: "Rohan Patel",
    email: "rohan.patel@example.com",
    phone: "+91 97234 55667",
    membershipPlan: "Silver Plan",
    status: "Expiring Soon",
    joinDate: new Date(Date.now() - 85 * 24 * 60 * 60 * 1000).toISOString(),
    expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    totalCheckIns: 41,
    dob: "1994-11-03T00:00:00.000Z",
    address: "7 Koramangala, Bengaluru",
    trainerId: "t3",
  },
  {
    id: "m4",
    name: "Neha Gupta",
    email: "neha.gupta@example.com",
    phone: "+91 99001 88776",
    membershipPlan: "Student Monthly",
    status: "Expired",
    joinDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    expiryDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    totalCheckIns: 12,
    dob: "2002-02-19T00:00:00.000Z",
    address: "12 HSR Layout, Bengaluru",
    trainerId: null,
  },
];
