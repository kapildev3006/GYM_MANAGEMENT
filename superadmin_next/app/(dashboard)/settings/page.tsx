"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Monitor,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  disable2FAApi,
  fetchActiveSessionsApi,
  fetchSuperadminProfile,
  revokeSessionApi,
  setup2FAApi,
  updateSuperadminSettingsApi,
  verify2FASetupApi,
} from "@/lib/api";
import {
  PREVIEW_ACTIVE_SESSIONS,
  PREVIEW_SUPERADMIN_SETTINGS,
} from "@/lib/preview-data";
import {
  StickyHeaderBar,
  StickyScrollPage,
} from "@/components/layout/sticky-page-header";
import {
  DisableTwoFactorModal,
  SetupTwoFactorModal,
} from "@/components/settings/two-factor-modals";
import type {
  ActiveSessionItem,
  SuperadminSettings,
  TwoFactorSetupResponse,
} from "@/types/superadmin";

type SettingsTab = "notifications" | "security";

interface AlertToggleOption {
  key: keyof Pick<
    SuperadminSettings,
    "systemAlerts" | "newGymSignups" | "paymentReceived" | "paymentFailures"
  >;
  title: string;
  subtitle: string;
}

const ALERT_OPTIONS: AlertToggleOption[] = [
  {
    key: "systemAlerts",
    title: "System Alerts",
    subtitle: "Important system updates and maintenance",
  },
  {
    key: "newGymSignups",
    title: "New Gym Signups",
    subtitle: "Get notified when a new gym registers",
  },
  {
    key: "paymentReceived",
    title: "Payment Received",
    subtitle: "Alerts for successful subscription payments",
  },
  {
    key: "paymentFailures",
    title: "Payment Failures",
    subtitle: "Immediate alert on failed transactions",
  },
];

const PREVIEW_QR_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
      <rect width="120" height="120" fill="#ffffff"/>
      <rect x="10" y="10" width="32" height="32" stroke="#161616" stroke-width="6"/>
      <rect x="20" y="20" width="12" height="12" fill="#161616"/>
      <rect x="78" y="10" width="32" height="32" stroke="#161616" stroke-width="6"/>
      <rect x="88" y="20" width="12" height="12" fill="#161616"/>
      <rect x="10" y="78" width="32" height="32" stroke="#161616" stroke-width="6"/>
      <rect x="20" y="88" width="12" height="12" fill="#161616"/>
      <rect x="52" y="14" width="8" height="8" fill="#161616"/>
      <rect x="62" y="24" width="8" height="8" fill="#161616"/>
      <rect x="52" y="42" width="16" height="8" fill="#161616"/>
      <rect x="14" y="54" width="16" height="8" fill="#161616"/>
      <rect x="42" y="56" width="14" height="14" fill="#F59E0B"/>
      <rect x="64" y="58" width="16" height="8" fill="#161616"/>
      <rect x="88" y="54" width="18" height="10" fill="#161616"/>
      <rect x="54" y="78" width="10" height="16" fill="#161616"/>
      <rect x="72" y="82" width="18" height="10" fill="#161616"/>
      <rect x="96" y="78" width="12" height="28" fill="#161616"/>
      <rect x="64" y="100" width="22" height="10" fill="#161616"/>
    </svg>`,
  );

function formatLastActive(iso?: string | null): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isMobileAgent(ua: string): boolean {
  const lower = ua.toLowerCase();
  return (
    lower.includes("mobile") ||
    lower.includes("android") ||
    lower.includes("iphone") ||
    lower.includes("ipad")
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  ariaLabel,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        checked
          ? "bg-[#161616] dark:bg-[#F59E0B]"
          : "bg-slate-300 dark:bg-slate-700"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("notifications");
  const [settings, setSettings] = useState<SuperadminSettings>(
    PREVIEW_SUPERADMIN_SETTINGS,
  );
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [toggling2FA, setToggling2FA] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [isPreview, setIsPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(
    null,
  );
  const [showDisableModal, setShowDisableModal] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const loadSettingsData = useCallback(async () => {
    try {
      const [profile, activeSessions] = await Promise.all([
        fetchSuperadminProfile(),
        fetchActiveSessionsApi().catch(() => []),
      ]);
      setSettings(profile.settings ?? PREVIEW_SUPERADMIN_SETTINGS);
      setSessions(activeSessions);
      setIsPreview(false);
      setErrorMessage(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setSettings(PREVIEW_SUPERADMIN_SETTINGS);
      setSessions(PREVIEW_ACTIVE_SESSIONS);
      setIsPreview(true);
      setErrorMessage(msg === "NO_TOKEN" ? null : msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await loadSettingsData();
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadSettingsData]);

  const handleRefreshSessions = async () => {
    setSessionsLoading(true);
    try {
      if (isPreview) {
        setSessions(PREVIEW_ACTIVE_SESSIONS);
      } else {
        const list = await fetchActiveSessionsApi();
        setSessions(list);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to refresh sessions",
      );
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      if (isPreview) {
        showToast("Preferences saved successfully! (Preview Mode)");
      } else {
        const updated = await updateSuperadminSettingsApi({
          pushNotifications: settings.pushNotifications,
          systemAlerts: settings.systemAlerts,
          newGymSignups: settings.newGymSignups,
          paymentReceived: settings.paymentReceived,
          paymentFailures: settings.paymentFailures,
        });
        setSettings(updated);
        showToast("Preferences saved successfully!");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save preferences",
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleToggle2FA = async (next: boolean) => {
    if (next) {
      setToggling2FA(true);
      try {
        if (isPreview) {
          setSetupData({
            qrCodeUrl: PREVIEW_QR_SVG,
            secret: "JBSW Y3DP EHPK 3PXP",
          });
        } else {
          const data = await setup2FAApi();
          setSetupData(data);
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to initiate 2FA setup",
        );
      } finally {
        setToggling2FA(false);
      }
    } else {
      setShowDisableModal(true);
    }
  };

  const handleVerifySetup = async (code: string) => {
    if (!isPreview) {
      await verify2FASetupApi(code);
    }
    setSettings((prev) => ({ ...prev, twoFactorEnabled: true }));
    setSetupData(null);
    showToast("Two-Factor Authentication enabled!");
  };

  const handleDisable2FA = async (
    method: "password" | "otp",
    code: string,
  ) => {
    if (!isPreview) {
      await disable2FAApi(method, code);
    }
    setSettings((prev) => ({ ...prev, twoFactorEnabled: false }));
    setShowDisableModal(false);
    showToast("Two-Factor Authentication disabled");
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    const snapshot = sessions;
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    try {
      if (!isPreview) {
        await revokeSessionApi(sessionId);
      }
      showToast("Session revoked");
    } catch (err) {
      setSessions(snapshot);
      showToast(
        err instanceof Error ? err.message : "Failed to revoke session",
      );
    } finally {
      setRevokingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-[#F59E0B] dark:border-gray-700" />
      </div>
    );
  }

  return (
    <StickyScrollPage className="shrink-0 space-y-5 pb-6">
      {isPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI Preview Mode.`
              : "UI Preview Mode — sign in via /login or set a Superadmin JWT in localStorage ('token') to manage live settings."}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadSettingsData();
            }}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2.5 py-1 font-semibold hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Live API
          </button>
        </div>
      )}

      {/* Sticky-on-scroll-up Header + Tabs */}
      <StickyHeaderBar className="pb-0">
        <div className="border-b border-[var(--border)]">
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            Platform Settings
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your notification preferences and security settings
          </p>

          <div className="mt-5 flex gap-6">
            {(
              [
                { id: "notifications", label: "Notifications", icon: Bell },
                { id: "security", label: "Security", icon: Shield },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-bold transition-colors ${
                    selected
                      ? "border-[#161616] text-[var(--foreground)] dark:border-[#F59E0B]"
                      : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </StickyHeaderBar>

      {/* Tab Content */}
      {activeTab === "notifications" ? (
        <div className="max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            Notification Preferences
          </h3>

          <div className="mt-6 flex items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Push Notifications
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Receive real-time alerts across your dashboard
              </p>
            </div>
            <ToggleSwitch
              checked={settings.pushNotifications}
              onChange={(next) =>
                setSettings((prev) => ({ ...prev, pushNotifications: next }))
              }
              ariaLabel="Push Notifications"
            />
          </div>

          {settings.pushNotifications && (
            <div className="mt-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Alert Categories
              </p>

              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                {ALERT_OPTIONS.map((option) => (
                  <div
                    key={option.key}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {option.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {option.subtitle}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings[option.key]}
                      onChange={(next) =>
                        setSettings((prev) => ({
                          ...prev,
                          [option.key]: next,
                        }))
                      }
                      ariaLabel={option.title}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => void handleSavePreferences()}
              disabled={savingPrefs}
              className="inline-flex items-center justify-center rounded-xl bg-[#161616] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#F59E0B] dark:text-[#161616]"
            >
              {savingPrefs ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl space-y-6">
          {/* Two-Factor Authentication Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
            <h3 className="text-lg font-bold text-[var(--foreground)]">
              Security Settings
            </h3>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Two-Factor Authentication
                  </p>
                  {settings.twoFactorEnabled && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Enabled
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {settings.twoFactorEnabled
                    ? "Enabled — Protected via Authenticator App"
                    : "Add an extra layer of security using an Authenticator App"}
                </p>
              </div>
              <ToggleSwitch
                checked={settings.twoFactorEnabled}
                disabled={toggling2FA}
                onChange={(next) => void handleToggle2FA(next)}
                ariaLabel="Two-Factor Authentication"
              />
            </div>
          </div>

          {/* Active Sessions Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--foreground)]">
                  Active Sessions
                </h3>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Devices currently signed in to your Superadmin account
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRefreshSessions()}
                disabled={sessionsLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${sessionsLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            {sessions.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] py-10 text-center text-sm text-[var(--muted)]">
                No active sessions found.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                {sessions.map((session) => {
                  const mobile = isMobileAgent(session.userAgent);
                  const DeviceIcon = mobile ? Smartphone : Monitor;
                  const revoking = revokingId === session.id;
                  return (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                          <DeviceIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                            {session.userAgent || "Unknown Device"}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--muted)]">
                            IP: {session.ipAddress || "Unknown IP"} &bull; Last
                            active: {formatLastActive(session.lastActive)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={revoking}
                        onClick={() => void handleRevokeSession(session.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {revoking ? "Revoking..." : "Revoke"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {setupData && (
        <SetupTwoFactorModal
          qrCodeUrl={setupData.qrCodeUrl}
          secret={setupData.secret}
          onVerify={handleVerifySetup}
          onClose={() => setSetupData(null)}
        />
      )}

      {showDisableModal && (
        <DisableTwoFactorModal
          onDisable={handleDisable2FA}
          onClose={() => setShowDisableModal(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#161616] px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-[#F59E0B] dark:text-[#161616]">
          {toast}
        </div>
      )}
    </StickyScrollPage>
  );
}
