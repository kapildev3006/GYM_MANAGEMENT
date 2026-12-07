"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Info, RefreshCw, Search } from "lucide-react";
import {
  fetchAttendance,
  fetchMembers,
  fetchPlans,
  fetchStaff,
  fetchTrainers,
  markAttendanceApi,
} from "@/lib/api";
import { PREVIEW_MEMBERS } from "@/lib/preview-members";
import { PREVIEW_STAFF_LIST } from "@/lib/preview-staff";
import { PREVIEW_TRAINERS_LIST } from "@/lib/preview-trainers";
import { PREVIEW_PLANS_LIST } from "@/lib/preview-plans";
import { buildPreviewAttendanceForDate } from "@/lib/preview-attendance";
import { AttendanceCard } from "@/components/attendance/attendance-card";
import {
  addDaysToKey,
  DateSelector,
} from "@/components/attendance/date-selector";
import type { Member } from "@/types/member";
import type { Staff } from "@/types/staff";
import type { Trainer } from "@/types/trainer";
import type { MembershipPlan } from "@/types/plan";
import type {
  AttendanceRecord,
  AttendanceRole,
  AttendanceTab,
} from "@/types/attendance";

const TABS: AttendanceTab[] = ["Members", "Staff", "Trainers"];

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isoToLocalDateKey(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return toLocalDateKey(dt);
}

export default function AttendancePage() {
  const [selectedTab, setSelectedTab] = useState<AttendanceTab>("Members");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDateKey, setSelectedDateKey] = useState<string>("");
  const [todayDateKey, setTodayDateKey] = useState<string>("");

  const [members, setMembers] = useState<Member[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [previewStore, setPreviewStore] = useState<
    Record<string, AttendanceRecord[]>
  >({});

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async (dateKey: string) => {
    try {
      const token = window.localStorage.getItem("token");
      if (!token) {
        setMembers(PREVIEW_MEMBERS);
        setStaffList(PREVIEW_STAFF_LIST);
        setTrainers(PREVIEW_TRAINERS_LIST);
        setPlans(PREVIEW_PLANS_LIST);
        setRecords(buildPreviewAttendanceForDate(dateKey));
        setPreviewStore({ [dateKey]: buildPreviewAttendanceForDate(dateKey) });
        setIsPreviewMode(true);
        return;
      }

      const [mList, sList, tList, pList, attList] = await Promise.all([
        fetchMembers(),
        fetchStaff(),
        fetchTrainers(),
        fetchPlans(),
        fetchAttendance(dateKey),
      ]);
      setMembers(mList);
      setStaffList(sList);
      setTrainers(tList);
      setPlans(pList);
      setRecords(attList);
      setIsPreviewMode(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load attendance";
      setErrorMessage(msg);
      setMembers(PREVIEW_MEMBERS);
      setStaffList(PREVIEW_STAFF_LIST);
      setTrainers(PREVIEW_TRAINERS_LIST);
      setPlans(PREVIEW_PLANS_LIST);
      const previewList = buildPreviewAttendanceForDate(dateKey);
      setRecords(previewList);
      setPreviewStore({ [dateKey]: previewList });
      setIsPreviewMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      const todayKey = toLocalDateKey(new Date());
      setTodayDateKey(todayKey);
      setSelectedDateKey(todayKey);
      await loadAll(todayKey);
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const handleDateChange = async (nextKey: string) => {
    setSelectedDateKey(nextKey);
    if (isPreviewMode) {
      const existing =
        previewStore[nextKey] ?? buildPreviewAttendanceForDate(nextKey);
      setPreviewStore((prev) => ({ ...prev, [nextKey]: existing }));
      setRecords(existing);
      return;
    }

    try {
      const list = await fetchAttendance(nextKey);
      setRecords(list);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load date records";
      showToast(msg, "error");
    }
  };

  const handleMarkAttendance = async (
    personId: string,
    role: AttendanceRole,
    status: "Present" | "Absent",
  ) => {
    if (!selectedDateKey) return;

    const prevRecords = records;
    const nowIso = new Date().toISOString();
    const dayIso = `${selectedDateKey}T00:00:00.000Z`;
    const existingIndex = records.findIndex((r) => r.personId === personId);
    const nextRecords = [...records];

    if (existingIndex >= 0) {
      nextRecords[existingIndex] = {
        ...nextRecords[existingIndex],
        role,
        status,
        checkInTime:
          status === "Present"
            ? nextRecords[existingIndex].checkInTime || nowIso
            : null,
      };
    } else {
      nextRecords.push({
        id: `temp-${Date.now()}`,
        personId,
        role,
        date: dayIso,
        checkInTime: status === "Present" ? nowIso : null,
        status,
      });
    }

    setRecords(nextRecords);

    if (isPreviewMode) {
      setPreviewStore((prev) => ({
        ...prev,
        [selectedDateKey]: nextRecords,
      }));
      return;
    }

    try {
      const saved = await markAttendanceApi({
        personId,
        role,
        date: selectedDateKey,
        status,
      });
      setRecords((current) =>
        current.map((r) => (r.personId === personId ? saved : r)),
      );
    } catch (err) {
      setRecords(prevRecords);
      const msg =
        err instanceof Error ? err.message : "Failed to update attendance";
      showToast(msg, "error");
    }
  };

  const handleRetryLive = async () => {
    if (!selectedDateKey) return;
    setLoading(true);
    setErrorMessage(null);
    await loadAll(selectedDateKey);
  };

  // Retroactive limit matches Flutter _DateSelector: up to 2 days before today,
  // also respecting earliest member join date when later than 2 days ago.
  const minDateKey = useMemo(() => {
    if (!todayDateKey) return "";
    const twoDaysAgo = addDaysToKey(todayDateKey, -2);
    if (members.length === 0) return twoDaysAgo;
    let earliestJoin = "2020-01-01";
    const joinKeys = members
      .map((m) => isoToLocalDateKey(m.joinDate))
      .filter(Boolean);
    if (joinKeys.length > 0) {
      earliestJoin = joinKeys.reduce((min, cur) => (cur < min ? cur : min));
    }
    return earliestJoin < twoDaysAgo ? twoDaysAgo : earliestJoin;
  }, [todayDateKey, members]);

  const planColorByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of plans) {
      map.set(p.name, p.colorHex);
    }
    return map;
  }, [plans]);

  const recordByPersonId = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      map.set(r.personId, r);
    }
    return map;
  }, [records]);

  const query = searchQuery.trim().toLowerCase();

  const filteredMembers = useMemo(
    () =>
      members.filter((m) => {
        const matchesSearch = m.name.toLowerCase().includes(query);
        if (!selectedDateKey) return matchesSearch;
        const joinKey = isoToLocalDateKey(m.joinDate);
        const joinedBeforeOrOnDate = !joinKey || joinKey <= selectedDateKey;
        return matchesSearch && joinedBeforeOrOnDate;
      }),
    [members, query, selectedDateKey],
  );

  const filteredStaff = useMemo(
    () => staffList.filter((s) => s.name.toLowerCase().includes(query)),
    [staffList, query],
  );

  const filteredTrainers = useMemo(
    () => trainers.filter((t) => t.name.toLowerCase().includes(query)),
    [trainers, query],
  );

  return (
    <div className="flex h-full flex-col p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live attendance."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium transition-colors hover:bg-amber-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Title & Retroactive Notice */}
      <div>
        <h1 className="text-[24px] font-bold text-[var(--foreground)]">
          Attendance
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Track daily check-ins for your gym
        </p>

        <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-medium text-orange-700 dark:text-orange-400">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>
            Note: Attendance records can only be modified up to 2 days
            retroactively.
          </span>
        </div>
      </div>

      {/* Controls: Search + Role Tabs + Date Selector */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-11 w-full items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 sm:w-[300px]">
            <Search className="mr-2.5 h-[18px] w-[18px] text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name..."
              className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Attendance category"
            className="inline-flex h-11 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            {TABS.map((tab, idx) => {
              const isSelected = selectedTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedTab(tab)}
                  className={`px-4 text-sm font-medium transition-colors ${
                    idx > 0 ? "border-l border-[var(--border)]" : ""
                  } ${
                    isSelected
                      ? "bg-slate-800 text-white dark:bg-[#CFFF50] dark:font-semibold dark:text-black"
                      : "text-[var(--foreground)] hover:bg-[var(--foreground)]/5"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {selectedDateKey && todayDateKey && (
          <DateSelector
            selectedDateKey={selectedDateKey}
            minDateKey={minDateKey}
            maxDateKey={todayDateKey}
            onChangeDate={handleDateChange}
          />
        )}
      </div>

      {/* Attendance Cards Surface */}
      <div className="mt-4 flex-1 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        {loading ? (
          <div className="flex h-full min-h-[280px] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
          </div>
        ) : selectedTab === "Members" ? (
          filteredMembers.length === 0 ? (
            <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-[var(--muted)]">
              No members found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMembers.map((member) => (
                <AttendanceCard
                  key={member.id}
                  personId={member.id}
                  role="Member"
                  name={member.name}
                  email={member.email}
                  badgeText={member.membershipPlan}
                  accentColor={
                    planColorByName.get(member.membershipPlan) ?? "#6366F1"
                  }
                  record={recordByPersonId.get(member.id)}
                  onMark={handleMarkAttendance}
                />
              ))}
            </div>
          )
        ) : selectedTab === "Staff" ? (
          filteredStaff.length === 0 ? (
            <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-[var(--muted)]">
              No staff found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredStaff.map((staff) => (
                <AttendanceCard
                  key={staff.id}
                  personId={staff.id}
                  role="Staff"
                  name={staff.name}
                  email={staff.email}
                  badgeText={staff.role}
                  accentColor="#3B82F6"
                  imageUrl={staff.imageUrl}
                  record={recordByPersonId.get(staff.id)}
                  onMark={handleMarkAttendance}
                />
              ))}
            </div>
          )
        ) : filteredTrainers.length === 0 ? (
          <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-[var(--muted)]">
            No trainers found.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTrainers.map((trainer) => (
              <AttendanceCard
                key={trainer.id}
                personId={trainer.id}
                role="Trainer"
                name={trainer.name}
                email={trainer.email}
                badgeText={trainer.specialization}
                accentColor="#F97316"
                imageUrl={trainer.imageUrl}
                record={recordByPersonId.get(trainer.id)}
                onMark={handleMarkAttendance}
              />
            ))}
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.tone === "success" ? "bg-[#10B981]" : "bg-red-500"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
