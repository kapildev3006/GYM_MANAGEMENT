"use client";

import { useState } from "react";
import { env } from "@/lib/env";

export interface GoogleUserPayload {
  name: string;
  email: string;
  profileImage?: string;
  googleId: string;
}

interface GoogleAuthButtonProps {
  disabled?: boolean;
  label?: string;
  className?: string;
  onClick?: () => void;
  onGoogleProfile?: (profile: GoogleUserPayload) => Promise<void> | void;
  onError?: (message: string) => void;
}

interface TokenClientResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleAccountsApi {
  oauth2?: {
    initTokenClient: (config: {
      client_id: string;
      scope: string;
      callback: (resp: TokenClientResponse) => void;
      error_callback?: (err: { message?: string; type?: string }) => void;
    }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
  };
}

function loadGoogleGsiScript(): Promise<GoogleAccountsApi> {
  const win = window as unknown as {
    google?: { accounts?: GoogleAccountsApi };
  };
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve(win.google.accounts);
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    const finish = () => {
      if (win.google?.accounts?.oauth2) {
        resolve(win.google.accounts);
      } else {
        reject(new Error("Google Sign-In library failed to initialize."));
      }
    };

    if (existing) {
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Google Sign-In script.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = finish;
    script.onerror = () =>
      reject(new Error("Failed to load Google Sign-In script."));
    document.head.appendChild(script);
  });
}

/** Shared Google sign-in/sign-up button wired to Google Identity Services & backend `/auth/google-login`. */
export function GoogleAuthButton({
  disabled = false,
  label = "Continue with Google",
  className = "h-[52px]",
  onClick,
  onGoogleProfile,
  onError,
}: GoogleAuthButtonProps) {
  const [busy, setBusy] = useState(false);

  const handlePress = async () => {
    if (onClick && !onGoogleProfile) {
      onClick();
      return;
    }

    if (!onGoogleProfile) return;
    setBusy(true);
    try {
      const accounts = await loadGoogleGsiScript();
      const accessToken = await new Promise<string>((resolve, reject) => {
        const client = accounts.oauth2?.initTokenClient({
          client_id: env.googleClientId,
          scope: "openid profile email",
          callback: (resp) => {
            if (resp.error || !resp.access_token) {
              reject(
                new Error(
                  resp.error_description ||
                    resp.error ||
                    "Google authentication was cancelled.",
                ),
              );
              return;
            }
            resolve(resp.access_token);
          },
          error_callback: (err) => {
            reject(
              new Error(
                err.message || "Could not open Google authentication popup.",
              ),
            );
          },
        });

        if (!client) {
          reject(new Error("Google OAuth client unavailable."));
          return;
        }
        client.requestAccessToken({ prompt: "select_account" });
      });

      const userRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (!userRes.ok) {
        throw new Error("Failed to load Google account profile.");
      }

      const info = (await userRes.json()) as {
        sub?: string;
        name?: string;
        email?: string;
        picture?: string;
      };
      if (!info.email) {
        throw new Error("Google account did not provide an email address.");
      }

      await onGoogleProfile({
        name: info.name || "Google User",
        email: info.email,
        profileImage: info.picture,
        googleId: info.sub || info.email,
      });
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Google sign-in failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={() => void handlePress()}
      className={`flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-black transition-colors hover:bg-gray-50 disabled:opacity-60 ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#FFC107"
          d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
        />
        <path
          fill="#FF3D00"
          d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
        />
      </svg>
      <span>{busy ? "Connecting to Google..." : label}</span>
    </button>
  );
}
