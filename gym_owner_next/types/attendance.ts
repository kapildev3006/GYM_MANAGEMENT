export type AttendanceTab = "Members" | "Staff" | "Trainers";

export type AttendanceRole = "Member" | "Staff" | "Trainer";

export type AttendanceStatus = "Present" | "Absent" | "Late";

export interface AttendanceRecord {
  id: string;
  personId: string;
  role?: AttendanceRole;
  date: string;
  checkInTime?: string | null;
  status: AttendanceStatus;
}
