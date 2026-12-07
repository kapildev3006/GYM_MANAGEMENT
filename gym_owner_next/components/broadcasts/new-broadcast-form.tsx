"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Send } from "lucide-react";
import type { Member } from "@/types/member";
import type { SendBroadcastInput } from "@/types/broadcast";

interface NewBroadcastFormProps {
  members: Member[];
  sending: boolean;
  onBack: () => void;
  onSend: (input: SendBroadcastInput) => Promise<void>;
}

export function NewBroadcastForm({
  members,
  sending,
  onBack,
  onSend,
}: NewBroadcastFormProps) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectAll, setSelectAll] = useState(true);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === "Active"),
    [members],
  );

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedSubject || !trimmedMessage) {
      setError("Please fill out both subject and message.");
      return;
    }

    if (!selectAll && selectedMemberIds.length === 0) {
      setError(
        'Please select at least one member or choose "Send to all active members".',
      );
      return;
    }

    setError(null);
    try {
      await onSend({
        subject: trimmedSubject,
        message: trimmedMessage,
        ...(selectAll ? {} : { memberIds: selectedMemberIds }),
      });
      setSubject("");
      setMessage("");
      setSelectAll(true);
      setSelectedMemberIds([]);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Failed to send broadcast: ${err.message}`
          : "Failed to send broadcast.",
      );
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <button
        type="button"
        aria-label="Back to broadcasts list"
        onClick={onBack}
        className="mb-4 rounded-lg p-1.5 text-[var(--foreground)] hover:bg-[var(--foreground)]/10 lg:hidden"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <h2 className="text-[28px] font-bold text-[var(--foreground)]">
        Send New Broadcast
      </h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Send a notification to all active gym members
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        {error && (
          <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm font-bold text-[var(--foreground)]">
            Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Gym closure on holidays"
            className="w-full rounded-lg border border-[var(--border)] bg-transparent px-4 py-3 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-bold text-[var(--foreground)]">
            Message
          </label>
          <textarea
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Enter your broadcast message here..."
            className="w-full rounded-lg border border-[var(--border)] bg-transparent px-4 py-3 text-sm text-[var(--foreground)] focus:border-[#6366F1] focus:outline-none"
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-bold text-[var(--foreground)]">
            Recipients
          </p>

          {activeMembers.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No active members available.
            </p>
          ) : (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={selectAll}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSelectAll(checked);
                    if (checked) setSelectedMemberIds([]);
                  }}
                  className="h-4 w-4 rounded border-[var(--border)] accent-slate-800 dark:accent-[#CFFF50]"
                />
                <span>
                  Send to all active members ({activeMembers.length})
                </span>
              </label>

              {!selectAll && (
                <div className="max-h-[250px] divide-y divide-[var(--border)]/50 overflow-y-auto rounded-lg border border-[var(--border)]">
                  {activeMembers.map((member) => {
                    const checked = selectedMemberIds.includes(member.id);
                    return (
                      <label
                        key={member.id}
                        className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 hover:bg-[var(--foreground)]/[0.03]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {member.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={member.imageUrl}
                              alt={member.name}
                              className="h-8 w-8 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800/15 text-xs font-bold text-slate-800 dark:bg-[#CFFF50]/20 dark:text-[#CFFF50]">
                              {(member.name.charAt(0) || "?").toUpperCase()}
                            </div>
                          )}
                          <span className="truncate text-sm text-[var(--foreground)]">
                            {member.name}
                          </span>
                        </div>

                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMember(member.id)}
                          className="h-4 w-4 shrink-0 rounded border-[var(--border)] accent-slate-800 dark:accent-[#CFFF50]"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-800 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#CFFF50] dark:text-black"
        >
          {sending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Send className="h-[18px] w-[18px]" />
          )}
          <span>{sending ? "Sending..." : "Send Broadcast"}</span>
        </button>

        {error === null && sending === false && (
          <div className="hidden items-center gap-2 text-xs text-green-600">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        )}
      </form>
    </div>
  );
}
