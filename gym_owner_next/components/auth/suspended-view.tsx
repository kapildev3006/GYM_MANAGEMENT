"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, LogOut, Send } from "lucide-react";
import {
  fetchPublicSuspensionMessages,
  logoutApi,
  sendPublicSuspensionMessage,
} from "@/lib/api";
import {
  joinSuspensionSocketRoom,
  subscribeGymSocketEvent,
} from "@/lib/socket";
import type { SupportMessage } from "@/types/support";

interface SuspendedViewProps {
  suspensionId?: string;
}

export function SuspendedView({ suspensionId = "" }: SuspendedViewProps) {
  const router = useRouter();
  const trimmedId = suspensionId.trim();

  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(trimmedId));
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isReactivated, setIsReactivated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef(false);

  const loadMessages = useCallback(
    async (silent = false) => {
      try {
        const list = await fetchPublicSuspensionMessages(trimmedId);
        if (initialLoadedRef.current) {
          const newlyReactivated = list.some(
            (msg) =>
              !knownIdsRef.current.has(msg.id) &&
              msg.senderRole === "superadmin" &&
              msg.message.toLowerCase().includes("reactivated"),
          );
          if (newlyReactivated) {
            setIsReactivated(true);
          }
        }
        knownIdsRef.current = new Set(list.map((m) => m.id));
        initialLoadedRef.current = true;
        setMessages(list);
        if (!silent) {
          setErrorMessage(null);
        }
      } catch (err) {
        if (!silent) {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load messages",
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [trimmedId],
  );

  useEffect(() => {
    if (!trimmedId) return;

    let active = true;
    const run = async (silent: boolean) => {
      if (!active) return;
      await loadMessages(silent);
    };

    void run(false);
    joinSuspensionSocketRoom(trimmedId);
    const unsub = subscribeGymSocketEvent((name) => {
      if (!active) return;
      if (name === "new_suspension_message") {
        void run(true);
      } else if (name === "account_reactivated") {
        setIsReactivated(true);
      }
    });
    const interval = window.setInterval(() => {
      void run(true);
    }, 4000);

    return () => {
      active = false;
      unsub();
      window.clearInterval(interval);
    };
  }, [loadMessages, trimmedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleExitToLogin = async () => {
    await logoutApi();
    window.localStorage.removeItem("token");
    router.push("/login");
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = messageText.trim();
    if (!text || isSending) return;

    if (!trimmedId) {
      setErrorMessage(
        "Missing Suspension ID. Please sign in again to reach support.",
      );
      return;
    }

    setMessageText("");
    setIsSending(true);
    setErrorMessage(null);

    try {
      const created = await sendPublicSuspensionMessage(trimmedId, text);
      knownIdsRef.current.add(created.id);
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      );
    } catch (err) {
      setMessageText(text);
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to send message",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#0A0A0A] text-white">
      {/* Header AppBar */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#161616] px-4 sm:px-6">
        <div className="w-10" aria-hidden="true" />
        <h1 className="text-lg font-semibold text-white">Account Suspended</h1>
        <button
          type="button"
          onClick={handleExitToLogin}
          title="Back to Login"
          aria-label="Log out to login page"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex min-h-0 w-full max-w-[600px] flex-1 flex-col items-center p-6">
        <AlertTriangle className="h-16 w-16 shrink-0 text-red-400" />
        <h2 className="mt-4 text-center text-2xl font-bold text-white">
          Your account has been suspended.
        </h2>
        <p className="mt-2 font-mono text-sm text-gray-400 sm:text-base">
          Suspension ID: {trimmedId || "Unavailable"}
        </p>
        <p className="mt-5 text-center text-sm text-white/70">
          Please contact support below to resolve this issue.
        </p>

        {/* Chat Container */}
        <section className="mt-6 flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#161616]">
          <div className="flex-1 overflow-y-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {isLoading ? (
              <div className="flex h-full items-center justify-center">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/25 border-t-[#CFFF50]" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <p className="text-sm text-white/60">
                  {trimmedId
                    ? "No messages yet. Send a message below to appeal or ask about this suspension."
                    : "Open this page from your login suspension notice to view and reply to support messages."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((msg) => {
                  const isSuperadmin = msg.senderRole === "superadmin";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isSuperadmin ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-xl border px-4 py-3 ${
                          isSuperadmin
                            ? "border-white/10 bg-[#2A2A2A] text-white"
                            : "border-[#CFFF50]/50 bg-[#CFFF50]/20 text-[#CFFF50]"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">
                          {msg.message}
                        </p>
                        <p
                          className={`mt-1 text-[10px] text-white/55 ${
                            isSuperadmin ? "text-left" : "text-right"
                          }`}
                        >
                          {isSuperadmin ? "Superadmin Support" : "You"}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {errorMessage && (
            <p className="border-t border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-300">
              {errorMessage}
            </p>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-3 border-t border-white/10 p-4"
          >
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              disabled={isSending || !trimmedId}
              placeholder="Type a message..."
              className="flex-1 rounded-lg bg-[#2A2A2A] px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-1 focus:ring-[#CFFF50] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSending || !messageText.trim() || !trimmedId}
              aria-label="Send message"
              className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-lg bg-[#CFFF50] text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </section>
      </main>

      {/* Account Reactivated Modal */}
      {isReactivated && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#161616] p-6 text-white shadow-2xl">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#CFFF50]" />
              <h3 className="text-lg font-bold">Account Reactivated</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Good news! Your account has been reactivated. Please log in again
              to continue.
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={handleExitToLogin}
                className="rounded-lg bg-[#CFFF50] px-4 py-2.5 text-sm font-bold text-black transition-opacity hover:opacity-90"
              >
                Go to Login
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
