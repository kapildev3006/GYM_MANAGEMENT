"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, Plus, RefreshCw, Search } from "lucide-react";
import {
  createTrainer,
  deleteMemberFile,
  deleteTrainerApi,
  fetchTrainers,
  updateTrainerApi,
} from "@/lib/api";
import { PREVIEW_TRAINERS_LIST } from "@/lib/preview-trainers";
import { TrainerFormModal } from "@/components/trainers/trainer-form-modal";
import {
  FullTrainerImageModal,
  TrainerDetailsModal,
} from "@/components/trainers/trainer-details-modal";
import {
  TrainerCardGrid,
  TrainerListTable,
} from "@/components/trainers/trainer-views";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import type { Trainer } from "@/types/trainer";

export default function TrainersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[400px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
        </div>
      }
    >
      <TrainersPageContent />
    </Suspense>
  );
}

function TrainersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const actionParam = searchParams.get("action");

  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isListView, setIsListView] = useState(true);

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    trainer?: Trainer | null;
  }>({ open: false, trainer: null });
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [fullImageTrainer, setFullImageTrainer] = useState<Trainer | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error" | "warning";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "warning") => {
      setToast({ message, tone });
      setTimeout(() => setToast(null), 3500);
    },
    [],
  );

  const fetchAll = useCallback(async () => {
    try {
      const list = await fetchTrainers();
      setTrainers(list);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load trainers";
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
      setTrainers(PREVIEW_TRAINERS_LIST);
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
      const savedView = window.localStorage.getItem("isTrainerListView");
      if (savedView === "false") {
        setIsListView(false);
      }
      await fetchAll();
    };
    init();
    return () => {
      active = false;
    };
  }, [fetchAll]);

  useEffect(() => {
    if (actionParam !== "add") return;
    let active = true;
    const openFromQuery = async () => {
      await Promise.resolve();
      if (!active) return;
      setFormModalState({ open: true, trainer: null });
      router.replace("/trainers");
    };
    openFromQuery();
    return () => {
      active = false;
    };
  }, [actionParam, router]);

  const handleToggleView = (listMode: boolean) => {
    setIsListView(listMode);
    window.localStorage.setItem("isTrainerListView", String(listMode));
  };

  const filteredTrainers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trainers;
    return trainers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.specialization.toLowerCase().includes(q),
    );
  }, [trainers, searchQuery]);

  const handleSaveTrainer = async (
    payload: Omit<Trainer, "id">,
    existingId?: string,
  ) => {
    if (isPreviewMode) {
      if (existingId) {
        setTrainers((prev) =>
          prev.map((t) => (t.id === existingId ? { ...payload, id: existingId } : t)),
        );
      } else {
        setTrainers((prev) => [{ ...payload, id: `t-${Date.now()}` }, ...prev]);
      }
      return;
    }

    if (existingId) {
      await updateTrainerApi({ ...payload, id: existingId });
    } else {
      await createTrainer(payload);
    }
    const updated = await fetchTrainers();
    setTrainers(updated);
  };

  const handleDeleteTrainer = async (id: string) => {
    if (isPreviewMode) {
      setTrainers((prev) => prev.filter((t) => t.id !== id));
      showToast("Trainer removed", "success");
      return;
    }
    try {
      await deleteTrainerApi(id);
      const updated = await fetchTrainers();
      setTrainers(updated);
      showToast("Trainer removed", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete trainer";
      showToast(msg, "error");
    }
  };

  const handleRemoveCertificate = async (trainer: Trainer, certUrl: string) => {
    if (!isPreviewMode && certUrl.startsWith("http")) {
      try {
        await deleteMemberFile(certUrl);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Delete failed";
        showToast(`Warning: Failed to delete file from cloud: ${msg}`, "warning");
      }
    }

    const updatedTrainer: Trainer = {
      ...trainer,
      certificates: trainer.certificates.filter((c) => c !== certUrl),
    };

    if (isPreviewMode) {
      setTrainers((prev) =>
        prev.map((t) => (t.id === trainer.id ? updatedTrainer : t)),
      );
    } else {
      await updateTrainerApi(updatedTrainer);
      const updated = await fetchTrainers();
      setTrainers(updated);
    }
    setSelectedTrainer(null);
    showToast("Certificate removed.", "success");
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await fetchAll();
  };

  return (
    <StickyScrollPage className="shrink-0 p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to load live trainers."}
          </span>
          <button
            type="button"
            onClick={handleRetryLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-2.5 py-1 font-semibold hover:bg-amber-500/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Live API</span>
          </button>
        </div>
      )}

      <StickyHeaderBar className="space-y-5">
        <div>
          <h1 className="text-[24px] font-bold text-[var(--foreground)]">Trainers</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Manage your gym trainers</p>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-4">
        <div className="flex h-12 flex-1 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 lg:w-[300px] lg:flex-none">
          <Search className="mr-2.5 h-5 w-5 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search trainers..."
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <div className="hidden lg:flex lg:flex-1" />

        <div className="hidden h-12 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:flex">
          <button
            type="button"
            aria-label="List view"
            onClick={() => handleToggleView(true)}
            className={`flex h-12 w-12 items-center justify-center transition-colors ${
              isListView
                ? "bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                : "text-[var(--muted)]"
            }`}
          >
            <List className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => handleToggleView(false)}
            className={`flex h-12 w-12 items-center justify-center border-l border-[var(--border)] transition-colors ${
              !isListView
                ? "bg-slate-800/10 text-slate-800 dark:bg-[#CFFF50]/10 dark:text-[#CFFF50]"
                : "text-[var(--muted)]"
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFormModalState({ open: true, trainer: null })}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-slate-800 px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#CFFF50] dark:text-black"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>Add Trainer</span>
        </button>
        </div>
      </StickyHeaderBar>

      {/* Content */}
      <div className="mt-3">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-gray-700 dark:border-t-[#CFFF50]" />
          </div>
        ) : filteredTrainers.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-[var(--muted)]">
            No trainers found
          </div>
        ) : (
          <>
            <div className="lg:hidden">
              <TrainerCardGrid
                trainers={filteredTrainers}
                onSelectTrainer={setSelectedTrainer}
                onViewImage={setFullImageTrainer}
                onEditTrainer={(t) => setFormModalState({ open: true, trainer: t })}
                onDeleteTrainer={handleDeleteTrainer}
              />
            </div>

            <div className="hidden lg:block">
              {isListView ? (
                <TrainerListTable
                  trainers={filteredTrainers}
                  onSelectTrainer={setSelectedTrainer}
                  onViewImage={setFullImageTrainer}
                  onEditTrainer={(t) => setFormModalState({ open: true, trainer: t })}
                  onDeleteTrainer={handleDeleteTrainer}
                />
              ) : (
                <TrainerCardGrid
                  trainers={filteredTrainers}
                  onSelectTrainer={setSelectedTrainer}
                  onViewImage={setFullImageTrainer}
                  onEditTrainer={(t) => setFormModalState({ open: true, trainer: t })}
                  onDeleteTrainer={handleDeleteTrainer}
                />
              )}
            </div>
          </>
        )}
      </div>

      {formModalState.open && (
        <TrainerFormModal
          trainerToEdit={formModalState.trainer}
          isPreviewMode={isPreviewMode}
          onClose={() => setFormModalState({ open: false, trainer: null })}
          onSave={handleSaveTrainer}
          onNotify={showToast}
        />
      )}

      {selectedTrainer && (
        <TrainerDetailsModal
          trainer={selectedTrainer}
          onClose={() => setSelectedTrainer(null)}
          onEdit={() => {
            const target = selectedTrainer;
            setSelectedTrainer(null);
            setFormModalState({ open: true, trainer: target });
          }}
          onRemoveCertificate={handleRemoveCertificate}
        />
      )}

      {fullImageTrainer && (
        <FullTrainerImageModal
          trainer={fullImageTrainer}
          onClose={() => setFullImageTrainer(null)}
        />
      )}

      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-[70] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.tone === "success"
              ? "bg-green-600"
              : toast.tone === "warning"
                ? "bg-orange-500"
                : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      )}
    </StickyScrollPage>
  );
}
