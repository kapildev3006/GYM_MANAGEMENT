"use client";

import { useState } from "react";
import {
  Activity,
  AlertOctagon,
  Armchair,
  Boxes,
  CheckCircle,
  Dumbbell,
  Flame,
  HeartPulse,
  MapPin,
  MoreVertical,
  Pencil,
  Settings,
  Trash2,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type {
  Equipment,
  EquipmentStatus,
  EquipmentStatusFilter,
} from "@/types/equipment";

interface EquipmentStatCardsProps {
  totalMachines: number;
  activeCount: number;
  maintenanceCount: number;
  repairCount: number;
  selectedStatus: EquipmentStatusFilter;
  onSelectStatus: (status: EquipmentStatusFilter) => void;
}

export function EquipmentStatCards({
  totalMachines,
  activeCount,
  maintenanceCount,
  repairCount,
  selectedStatus,
  onSelectStatus,
}: EquipmentStatCardsProps) {
  const cards: Array<{
    title: string;
    value: string;
    Icon: LucideIcon;
    iconBg: string;
    activeRing: string;
    filterKey: EquipmentStatusFilter;
  }> = [
    {
      title: "Total Machines",
      value: String(totalMachines),
      Icon: Dumbbell,
      iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      activeRing: "bg-blue-500/10 border-2 border-blue-500/50",
      filterKey: "All",
    },
    {
      title: "Active",
      value: String(activeCount),
      Icon: CheckCircle,
      iconBg: "bg-green-500/10 text-green-600 dark:text-green-400",
      activeRing: "bg-green-500/10 border-2 border-green-500/50",
      filterKey: "Active",
    },
    {
      title: "Under Maintenance",
      value: String(maintenanceCount),
      Icon: Wrench,
      iconBg: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      activeRing: "bg-orange-500/10 border-2 border-orange-500/50",
      filterKey: "Under Maintenance",
    },
    {
      title: "Under Repair",
      value: String(repairCount),
      Icon: AlertOctagon,
      iconBg: "bg-red-500/10 text-red-600 dark:text-red-400",
      activeRing: "bg-red-500/10 border-2 border-red-500/50",
      filterKey: "Under Repair",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        const isSelected = selectedStatus === card.filterKey;
        return (
          <button
            key={card.title}
            type="button"
            onClick={() => onSelectStatus(card.filterKey)}
            className={`flex flex-col items-start gap-3 rounded-2xl p-5 text-left transition-all sm:flex-row sm:items-center sm:gap-4 sm:p-6 ${
              isSelected
                ? card.activeRing
                : "border border-[var(--border)] bg-[var(--surface)] shadow-sm hover:border-[var(--foreground)]/20"
            }`}
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconBg}`}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--muted)]">
                {card.title}
              </p>
              <p className="mt-1 truncate text-xl font-bold text-[var(--foreground)] sm:text-2xl">
                {card.value}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function getTypeIcon(type: string): LucideIcon {
  switch (type) {
    case "Cardio":
      return Activity;
    case "Strength":
      return Armchair;
    case "Free Weights":
      return Dumbbell;
    case "Functional Training":
      return Flame;
    case "Accessories":
      return Boxes;
    case "Recovery Equipment":
      return HeartPulse;
    default:
      return Settings;
  }
}

function StatusBadge({ status }: { status: EquipmentStatus }) {
  const colorClass =
    status === "Active"
      ? "bg-green-500/10 text-green-700 dark:bg-green-500/20 dark:text-green-300 dark:border dark:border-green-500/40"
      : status === "Under Maintenance"
        ? "bg-orange-500/10 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 dark:border dark:border-orange-500/40"
        : status === "Under Repair" || status === "Damaged"
          ? "bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-300 dark:border dark:border-red-500/40"
          : "bg-blue-500/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 dark:border dark:border-blue-500/40";

  return (
    <span
      className={`inline-block rounded-full px-3 py-1.5 text-xs font-bold ${colorClass}`}
    >
      {status}
    </span>
  );
}

function ActionMenu({
  item,
  openId,
  setOpenId,
  onEdit,
  onDelete,
}: {
  item: Equipment;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
}) {
  const isOpen = openId === item.id;
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Actions for ${item.machineName}`}
        onClick={() => setOpenId(isOpen ? null : item.id)}
        className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--foreground)]/10 hover:text-[var(--foreground)]"
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onEdit(item);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenId(null);
              onDelete(item);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function EquipmentList({
  items,
  highlightId,
  onEdit,
  onDelete,
}: {
  items: Equipment[];
  highlightId: string | null;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 text-sm text-[var(--muted)]">
        No equipment found.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="min-w-[800px] divide-y divide-[var(--border)]/60">
          {items.map((item) => {
            const Icon = getTypeIcon(item.equipmentType);
            const isHighlighted = highlightId === item.id;

            return (
              <div
                key={item.id}
                className={`grid grid-cols-[56px_minmax(200px,2fr)_minmax(120px,1fr)_minmax(120px,1fr)_minmax(140px,1fr)_40px] items-center gap-4 p-4 transition-colors ${
                  isHighlighted
                    ? "bg-slate-800/10 dark:bg-[#CFFF50]/10"
                    : ""
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {item.machineName}
                  </p>
                  <p className="mt-1 flex items-center gap-1 truncate text-xs text-[var(--muted)]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted)]">Type</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--foreground)]">
                    {item.equipmentType}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted)]">Brand</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--foreground)]">
                    {item.brand}
                  </p>
                </div>

                <div>
                  <StatusBadge status={item.status} />
                </div>

                <ActionMenu
                  item={item}
                  openId={openMenuId}
                  setOpenId={setOpenMenuId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-4 lg:hidden">
        {items.map((item) => {
          const Icon = getTypeIcon(item.equipmentType);
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/15 dark:text-[#CFFF50]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[var(--foreground)]">
                    {item.machineName}
                  </p>
                  <p className="mt-1 flex items-center gap-1 truncate text-xs text-[var(--muted)]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </p>
                </div>
                <ActionMenu
                  item={item}
                  openId={openMenuId}
                  setOpenId={setOpenMenuId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--muted)]">Type</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                    {item.equipmentType}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--muted)]">Brand</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                    {item.brand}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
