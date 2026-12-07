export type SupportTab = "member" | "superadmin";

export interface SupportChatMember {
  id: string;
  name: string;
  email: string;
  imageUrl?: string | null;
  status?: string;
}

export interface SupportMessage {
  id: string;
  senderRole: "gym_owner" | "member" | "superadmin" | string;
  message: string;
  createdAt: string;
  isRead: boolean;
}
