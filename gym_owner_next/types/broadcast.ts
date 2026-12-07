export interface BroadcastItem {
  id: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface BroadcastReceipt {
  member: {
    id: string;
    name: string;
    imageUrl?: string | null;
  };
  isRead: boolean;
  readAt?: string | null;
}

export interface BroadcastDetails {
  broadcast: BroadcastItem;
  receipts: BroadcastReceipt[];
}

export interface SendBroadcastInput {
  subject: string;
  message: string;
  memberIds?: string[];
}
