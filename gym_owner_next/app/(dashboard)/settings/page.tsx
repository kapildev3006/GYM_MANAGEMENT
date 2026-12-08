"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Lock, Monitor, RefreshCw, Smartphone, Trash2 } from "lucide-react";
import {
  disable2FAApi,
  fetchActiveSessionsApi,
  fetchCurrentUserStrict,
  fetchVapidPublicKeyApi,
  revokeSessionApi,
  setup2FAApi,
  subscribePushApi,
  unsubscribePushApi,
  updatePasswordApi,
  updateUserSettingsApi,
  verify2FASetupApi,
  type ActiveSessionItem,
} from "@/lib/api";
import { PREVIEW_USER } from "@/lib/preview-data";
import {
  ChangePasswordModal,
  Disable2FAModal,
  Setup2FAModal,
} from "@/components/settings/security-modals";
import type { UserSettings } from "@/types/dashboard";

const PREVIEW_QR_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/><rect x="16" y="16" width="52" height="52" fill="none" stroke="#111" stroke-width="8"/><rect x="30" y="30" width="24" height="24" fill="#111"/><rect x="132" y="16" width="52" height="52" fill="none" stroke="#111" stroke-width="8"/><rect x="146" y="30" width="24" height="24" fill="#111"/><rect x="16" y="132" width="52" height="52" fill="none" stroke="#111" stroke-width="8"/><rect x="30" y="146" width="24" height="24" fill="#111"/><rect x="84" y="24" width="12" height="12" fill="#111"/><rect x="108" y="36" width="12" height="24" fill="#111"/><rect x="84" y="64" width="24" height="12" fill="#111"/><rect x="24" y="84" width="24" height="12" fill="#111"/><rect x="64" y="96" width="36" height="12" fill="#111"/><rect x="116" y="84" width="16" height="28" fill="#111"/><rect x="148" y="92" width="24" height="16" fill="#111"/><rect x="84" y="128" width="24" height="24" fill="#111"/><rect x="124" y="132" width="16" height="16" fill="#111"/><rect x="152" y="144" width="28" height="28" fill="#111"/></svg>',
  );

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function SettingSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked
          ? "bg-slate-800 dark:bg-[#CFFF50]"
          : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform dark:bg-slate-900 ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>({
    emailNotifications: true,
    pushNotifications: false,
    twoFactorEnabled: false,
  });
  const [isGoogleAuth, setIsGoogleAuth] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [setupQrUrl, setSetupQrUrl] = useState<string | null>(null);
  const [initializing2FA, setInitializing2FA] = useState(false);
  const [showDisable2FA, setShowDisable2FA] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback((message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const [data, activeSessions] = await Promise.all([
        fetchCurrentUserStrict(),
        fetchActiveSessionsApi().catch(() => []),
      ]);

      const s = data.user.settings ?? {};
      setSettings({
        ...s,
        emailNotifications: s.emailNotifications !== false,
        pushNotifications: Boolean(s.pushNotifications),
        twoFactorEnabled: Boolean(s.twoFactorEnabled),
      });
      setIsGoogleAuth(data.user.authProvider === "google");
      setSessions(activeSessions);
      setIsPreviewMode(false);
      setErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load settings";
      const isNoToken =
        msg === "NO_TOKEN" || msg.includes("401") || msg.includes("Not authorized");
      setErrorMessage(isNoToken ? null : msg);
      const s = PREVIEW_USER.user.settings ?? {};
      setSettings({
        emailNotifications: s.emailNotifications !== false,
        pushNotifications: Boolean(s.pushNotifications),
        twoFactorEnabled: Boolean(s.twoFactorEnabled),
      });
      setIsGoogleAuth(PREVIEW_USER.user.authProvider === "google");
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
      await loadSettings();
    };
    init();
    return () => {
      active = false;
    };
  }, [loadSettings]);

  const handleToggleSetting = async (
    key: "emailNotifications" | "pushNotifications",
    value: boolean,
  ) => {
    const nextSettings: UserSettings = { ...settings, [key]: value };

    if (key === "pushNotifications" && !isPreviewMode) {
      try {
        if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
          throw new Error("Push notifications are not supported in this browser");
        }
        const registration = await navigator.serviceWorker.ready;
        if (value) {
          const vapidKey = await fetchVapidPublicKeyApi();
          const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidKey),
          });
          await subscribePushApi(subscription.toJSON());
        } else {
          const subscription = await registration.pushManager.getSubscription();
          if (subscription) {
            await unsubscribePushApi(subscription.endpoint);
            await subscription.unsubscribe();
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Push setup error";
        showToast(`Setup Error: ${msg}`, "error");
        return;
      }
    }

    const previous = settings;
    setSettings(nextSettings);

    try {
      if (!isPreviewMode) {
        await updateUserSettingsApi(nextSettings);
      }
      if (key === "emailNotifications") {
        showToast(
          value
            ? "Email notifications enabled successfully"
            : "Email notifications disabled successfully",
          "success",
        );
      } else {
        showToast(
          value
            ? "Push notifications enabled successfully"
            : "Push notifications disabled successfully",
          "success",
        );
      }
    } catch (err) {
      setSettings(previous);
      const msg =
        err instanceof Error ? err.message : "Failed to update setting";
      showToast(`Failed to update setting: ${msg}`, "error");
    }
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    if (!isPreviewMode) {
      await updatePasswordApi(currentPassword, newPassword);
    }
    showToast("Password updated successfully", "success");
  };

  const handleEnable2FA = async () => {
    if (isPreviewMode) {
      setSetupQrUrl(PREVIEW_QR_DATA_URL);
      return;
    }

    setInitializing2FA(true);
    try {
      const res = await setup2FAApi("app");
      if (!res.qrCodeUrl) {
        throw new Error("No QR code returned from server");
      }
      setSetupQrUrl(res.qrCodeUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to setup 2FA";
      showToast(msg, "error");
    } finally {
      setInitializing2FA(false);
    }
  };

  const handleVerify2FA = async (code: string) => {
    if (!isPreviewMode) {
      await verify2FASetupApi(code);
    }
    setSettings((prev) => ({ ...prev, twoFactorEnabled: true }));
    showToast("2FA Enabled Successfully!", "success");
  };

  const handleDisable2FA = async (
    method: "password" | "otp",
    code: string,
  ) => {
    if (!isPreviewMode) {
      await disable2FAApi(method, code);
    }
    setSettings((prev) => ({ ...prev, twoFactorEnabled: false }));
    showToast("2FA Disabled Successfully!", "success");
  };

  const handleRetryLive = async () => {
    setLoading(true);
    setErrorMessage(null);
    await loadSettings();
  };

  const emailNotifications = settings.emailNotifications !== false;
  const pushNotifications = Boolean(settings.pushNotifications);
  const twoFactorEnabled = Boolean(settings.twoFactorEnabled);

  return (
    <div className="flex h-full flex-col overflow-y-auto p-6">
      {isPreviewMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            {errorMessage
              ? `Live API unavailable (${errorMessage}) — showing UI preview data.`
              : "UI Preview Mode — sign in or set a JWT in localStorage ('token') to persist live settings."}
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

      {/* Header */}
      <div>
        <h1 className="text-[24px] font-bold text-[var(--foreground)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Manage your gym preferences and configurations
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[280px] flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[#6366F1]" />
        </div>
      ) : (
        <div className="mt-8 max-w-4xl space-y-6 pb-8">
          {/* Notifications Section */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Bell className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                Notifications
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)]/60 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="flex items-center justify-between gap-4 px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    Email Notifications
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    Receive daily summaries and alerts via email
                  </p>
                </div>
                <SettingSwitch
                  checked={emailNotifications}
                  label="Email Notifications"
                  onChange={(val) =>
                    void handleToggleSetting("emailNotifications", val)
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4 px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    Push Notifications
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    Get real-time alerts on your device
                  </p>
                </div>
                <SettingSwitch
                  checked={pushNotifications}
                  label="Push Notifications"
                  onChange={(val) =>
                    void handleToggleSetting("pushNotifications", val)
                  }
                />
              </div>
            </div>
          </section>

          {/* Security Section */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Lock className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                Security
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)]/60 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              {!isGoogleAuth && (
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      Change Password
                    </p>
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      Update your account password
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowChangePassword(true)}
                    className="rounded-xl bg-[var(--foreground)]/[0.08] px-4 py-2 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)]/15"
                  >
                    Update
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    Two-Factor Authentication
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <button
                  type="button"
                  disabled={initializing2FA}
                  onClick={() => {
                    if (twoFactorEnabled) {
                      setShowDisable2FA(true);
                    } else {
                      void handleEnable2FA();
                    }
                  }}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 ${
                    twoFactorEnabled
                      ? "bg-red-600 text-white"
                      : "bg-slate-800 text-white dark:bg-[#CFFF50] dark:text-black"
                  }`}
                >
                  {initializing2FA
                    ? "Loading..."
                    : twoFactorEnabled
                      ? "Disable"
                      : "Enable"}
                </button>
              </div>
            </div>
          </section>

          {!isPreviewMode && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Monitor className="h-5 w-5 text-slate-800 dark:text-[#CFFF50]" />
                  <h2 className="text-lg font-bold text-[var(--foreground)]">
                    Active Sessions
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={sessionsLoading}
                  onClick={async () => {
                    setSessionsLoading(true);
                    try {
                      setSessions(await fetchActiveSessionsApi());
                    } catch {
                      showToast("Failed to refresh sessions", "error");
                    } finally {
                      setSessionsLoading(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${sessionsLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>

              <div className="divide-y divide-[var(--border)]/60 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                {sessions.length === 0 ? (
                  <p className="px-6 py-8 text-center text-sm text-[var(--muted)]">
                    No active sessions found.
                  </p>
                ) : (
                  sessions.map((session) => {
                    const mobile = /mobile|android|iphone|ipad/i.test(
                      session.userAgent,
                    );
                    const Icon = mobile ? Smartphone : Monitor;
                    const busy = revokingId === session.id;
                    return (
                      <div
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--foreground)]">
                              {session.userAgent}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--muted)]">
                              IP: {session.ipAddress}
                              {session.lastActive
                                ? ` • ${new Date(session.lastActive).toLocaleString()}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setRevokingId(session.id);
                            const prev = sessions;
                            setSessions((list) =>
                              list.filter((item) => item.id !== session.id),
                            );
                            try {
                              await revokeSessionApi(session.id);
                              showToast("Session revoked", "success");
                            } catch {
                              setSessions(prev);
                              showToast("Failed to revoke session", "error");
                            } finally {
                              setRevokingId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {busy ? "Revoking..." : "Revoke"}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modals */}
      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          onSubmit={handleChangePassword}
        />
      )}

      {setupQrUrl && (
        <Setup2FAModal
          qrCodeUrl={setupQrUrl}
          onClose={() => setSetupQrUrl(null)}
          onVerify={handleVerify2FA}
        />
      )}

      {showDisable2FA && (
        <Disable2FAModal
          onClose={() => setShowDisable2FA(false)}
          onDisable={handleDisable2FA}
        />
      )}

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
