import type { AttendanceRecord } from "@/types/attendance";

export function buildPreviewAttendanceForDate(
  dateStr: string,
): AttendanceRecord[] {
  const isoDay = `${dateStr}T00:00:00.000Z`;
  return [
    {
      id: `att-${dateStr}-m1`,
      personId: "m1",
      role: "Member",
      date: isoDay,
      checkInTime: `${dateStr}T06:45:00`,
      status: "Present",
    },
    {
      id: `att-${dateStr}-m2`,
      personId: "m2",
      role: "Member",
      date: isoDay,
      checkInTime: null,
      status: "Absent",
    },
    {
      id: `att-${dateStr}-s1`,
      personId: "s1",
      role: "Staff",
      date: isoDay,
      checkInTime: `${dateStr}T06:10:00`,
      status: "Present",
    },
    {
      id: `att-${dateStr}-t1`,
      personId: "t1",
      role: "Trainer",
      date: isoDay,
      checkInTime: `${dateStr}T07:05:00`,
      status: "Present",
    },
  ];
}
