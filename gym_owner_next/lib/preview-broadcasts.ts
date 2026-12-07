import type { BroadcastDetails, BroadcastItem } from "@/types/broadcast";

export function buildPreviewBroadcastsData(): {
  list: BroadcastItem[];
  detailsMap: Record<string, BroadcastDetails>;
} {
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;

  const b1: BroadcastItem = {
    id: "bc-1",
    subject: "Republic Day Holiday & Open Gym Hours",
    message:
      "Dear members, FitZone will operate on special holiday hours (7:00 AM - 12:00 PM) this Friday. Morning group classes remain open!",
    createdAt: new Date(now - 6 * hourMs).toISOString(),
  };

  const b2: BroadcastItem = {
    id: "bc-2",
    subject: "New Whey Isolate Stock & Diet Consultations",
    message:
      "Fresh stock of Whey Isolate has arrived at the front desk. Book your complimentary body composition & diet review with our trainers this week.",
    createdAt: new Date(now - 2 * dayMs).toISOString(),
  };

  return {
    list: [b1, b2],
    detailsMap: {
      "bc-1": {
        broadcast: b1,
        receipts: [
          {
            member: { id: "m1", name: "Aarav Sharma", imageUrl: null },
            isRead: true,
            readAt: new Date(now - 4 * hourMs).toISOString(),
          },
          {
            member: { id: "m2", name: "Priya Verma", imageUrl: null },
            isRead: true,
            readAt: new Date(now - 2 * hourMs).toISOString(),
          },
          {
            member: { id: "m3", name: "Rohan Mehta", imageUrl: null },
            isRead: false,
            readAt: null,
          },
        ],
      },
      "bc-2": {
        broadcast: b2,
        receipts: [
          {
            member: { id: "m1", name: "Aarav Sharma", imageUrl: null },
            isRead: true,
            readAt: new Date(now - 1 * dayMs).toISOString(),
          },
          {
            member: { id: "m2", name: "Priya Verma", imageUrl: null },
            isRead: false,
            readAt: null,
          },
        ],
      },
    },
  };
}
