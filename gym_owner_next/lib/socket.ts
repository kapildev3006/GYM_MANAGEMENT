"use client";

import { io, type Socket } from "socket.io-client";
import { env } from "@/lib/env";

let socketInstance: Socket | null = null;
const joinedRooms = new Set<string>();
const joinedSuspensionRooms = new Set<string>();

export type GymSocketEventName =
  | "account_suspended"
  | "account_reactivated"
  | "new_notification"
  | "new_member_support_message"
  | "new_suspension_message"
  | "member_updated"
  | "new_payment"
  | "attendance_updated"
  | "subscription_updated";

function emitWindowSocketEvent(name: GymSocketEventName, payload: unknown) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("gym-socket-event", {
      detail: { name, payload },
    }),
  );
}

/**
 * Returns the shared Socket.IO client connected to `env.socketUrl`.
 * Listeners broadcast normalized `gym-socket-event` CustomEvents across the app.
 */
export function getGymSocket(): Socket | null {
  if (typeof window === "undefined") return null;

  if (!socketInstance) {
    socketInstance = io(env.socketUrl, {
      transports: ["websocket", "polling"],
      autoConnect: false,
      reconnection: true,
    });

    socketInstance.on("connect", () => {
      for (const room of joinedRooms) {
        socketInstance?.emit("join", room);
      }
      for (const suspId of joinedSuspensionRooms) {
        socketInstance?.emit("join_suspension", suspId);
      }
    });

    const forwardedEvents: GymSocketEventName[] = [
      "account_suspended",
      "account_reactivated",
      "new_notification",
      "new_member_support_message",
      "new_suspension_message",
      "member_updated",
      "new_payment",
      "attendance_updated",
      "subscription_updated",
    ];

    for (const eventName of forwardedEvents) {
      socketInstance.on(eventName, (payload: unknown) => {
        emitWindowSocketEvent(eventName, payload);
      });
    }
  }

  return socketInstance;
}

export function connectGymRooms(rooms: Array<string | undefined | null>) {
  const socket = getGymSocket();
  if (!socket) return;

  for (const raw of rooms) {
    const room = raw?.trim();
    if (!room) continue;
    joinedRooms.add(room);
    if (socket.connected) {
      socket.emit("join", room);
    }
  }

  if (!socket.connected) {
    socket.connect();
  }
}

export function joinSuspensionSocketRoom(suspensionId: string) {
  const trimmed = suspensionId.trim();
  if (!trimmed) return;
  const socket = getGymSocket();
  if (!socket) return;

  joinedSuspensionRooms.add(trimmed);
  if (socket.connected) {
    socket.emit("join_suspension", trimmed);
  } else {
    socket.connect();
  }
}

export function disconnectGymSocket() {
  joinedRooms.clear();
  joinedSuspensionRooms.clear();
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export function subscribeGymSocketEvent(
  handler: (name: GymSocketEventName, payload: unknown) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const listener = (event: Event) => {
    const custom = event as CustomEvent<{
      name: GymSocketEventName;
      payload: unknown;
    }>;
    if (custom.detail?.name) {
      handler(custom.detail.name, custom.detail.payload);
    }
  };

  window.addEventListener("gym-socket-event", listener);
  return () => {
    window.removeEventListener("gym-socket-event", listener);
  };
}
