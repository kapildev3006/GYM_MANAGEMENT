import type { NotificationItem } from "@/types/dashboard";

export function buildPreviewNotifications(): NotificationItem[] {
  const now = Date.now();
  const minMs = 60 * 1000;

  return [
    {
      id: "n1",
      title: "New Member Joined",
      message: "Aarav Sharma enrolled in Pro Annual plan.",
      timestamp: new Date(now - 35 * minMs).toISOString(),
      type: "registration",
      isRead: false,
      targetRoute: "/members",
    },
    {
      id: "n2",
      title: "Low Stock Alert",
      message:
        "Electrolyte Hydration Drink stock is at 6, which is below the minimum stock of 12. Please restock.",
      timestamp: new Date(now - 2 * 60 * minMs).toISOString(),
      type: "Inventory",
      isRead: false,
      targetRoute: "/inventory?highlightId=inv-2",
    },
    {
      id: "n3",
      title: "Pending Payment Reminder",
      message: "Priya Verma has a pending Gold Plan payment of ₹6,500.",
      timestamp: new Date(now - 5 * 60 * minMs).toISOString(),
      type: "Payment",
      isRead: false,
      targetRoute: "/payments?highlightId=pay-2",
    },
    {
      id: "n4",
      title: "Scheduled Maintenance",
      message:
        "Concept2 RowErg Model D quarterly inspection was logged by the maintenance team.",
      timestamp: new Date(now - 14 * 60 * minMs).toISOString(),
      type: "Maintenance",
      isRead: true,
      targetRoute: "/equipment?highlightId=eq-4",
    },
    {
      id: "n5",
      title: "System Update",
      message:
        "Daily attendance logs for FitZone have been backed up automatically.",
      timestamp: new Date(now - 26 * 60 * minMs).toISOString(),
      type: "System",
      isRead: true,
      targetRoute: null,
    },
  ];
}
