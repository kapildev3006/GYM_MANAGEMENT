import type { SupportChatMember, SupportMessage } from "@/types/support";

export const PREVIEW_SUPPORT_MEMBERS: SupportChatMember[] = [
  {
    id: "m1",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    imageUrl: null,
    status: "Active",
  },
  {
    id: "m2",
    name: "Priya Verma",
    email: "priya.verma@example.com",
    imageUrl: null,
    status: "Active",
  },
  {
    id: "m3",
    name: "Rohan Mehta",
    email: "rohan.mehta@example.com",
    imageUrl: null,
    status: "Active",
  },
];

export function buildPreviewMemberThreads(): Record<string, SupportMessage[]> {
  const now = Date.now();
  const minMs = 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;

  return {
    m1: [
      {
        id: "sm-1",
        senderRole: "member",
        message: "Hi! Can I switch my personal training slot to 6:30 AM from tomorrow?",
        createdAt: new Date(now - 1 * dayMs - 30 * minMs).toISOString(),
        isRead: true,
      },
      {
        id: "sm-2",
        senderRole: "gym_owner",
        message: "Sure Aarav! Coach Arjun is free at 6:30 AM. I have updated your slot.",
        createdAt: new Date(now - 1 * dayMs - 15 * minMs).toISOString(),
        isRead: true,
      },
      {
        id: "sm-3",
        senderRole: "member",
        message: "Awesome, thank you so much!",
        createdAt: new Date(now - 25 * minMs).toISOString(),
        isRead: true,
      },
    ],
    m2: [
      {
        id: "sm-4",
        senderRole: "member",
        message: "I noticed my Gold Plan renewal receipt hasn't arrived on email yet.",
        createdAt: new Date(now - 90 * minMs).toISOString(),
        isRead: false,
      },
    ],
    m3: [
      {
        id: "sm-5",
        senderRole: "member",
        message: "Are locker rentals included in the Silver Plan?",
        createdAt: new Date(now - 2 * dayMs).toISOString(),
        isRead: true,
      },
    ],
  };
}

export function buildPreviewSuperadminMessages(): SupportMessage[] {
  const now = Date.now();
  const minMs = 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "sa-1",
      senderRole: "gym_owner",
      message: "Hello team, could you verify our upgraded FitZone annual billing invoice?",
      createdAt: new Date(now - 1 * dayMs).toISOString(),
      isRead: true,
    },
    {
      id: "sa-2",
      senderRole: "superadmin",
      message: "Hi FitZone! Your annual subscription is active and the GST invoice is available under Billing.",
      createdAt: new Date(now - 40 * minMs).toISOString(),
      isRead: true,
    },
  ];
}
