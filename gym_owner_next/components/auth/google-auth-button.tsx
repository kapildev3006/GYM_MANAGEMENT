"use client";

import { useEffect, useRef, useState } from "react";
import { env } from "@/lib/env";

export interface GoogleUserPayload {
  idToken: string;
}

interface GoogleAuthButtonProps {
  disabled?: boolean;
  label?: string;
  className?: string;
  onClick?: () => void;
  onGoogleProfile?: (payload: GoogleUserPayload) => Promise<void> | void;
  onError?: (message: string) => void;
}

interface CredentialResponse {
  credential?: string;
}

interface GoogleIdentityApi {
  id?: {
    initialize: (config: {
      client_id: string;
      callback: (resp: CredentialResponse) => void;
    }) => void;
    renderButton: (
      parent: HTMLElement,
      options: {
        type?: "standard" | "icon";
        theme?: "outline" | "filled_blue" | "filled_black";
        size?: "large" | "medium" | "small";
        text?: "signin_with" | "signup_with" | "continue_with" | "signin";
        shape?: "rectangular" | "pill" | "circle" | "square";
        width?: number;
      },
    ) => void;
  };
}

function loadGoogleIdScript(): Promise<GoogleIdentityApi> {
  const win = window as unknown as {
    google?: { accounts?: GoogleIdentityApi };
  };
  if (win.google?.accounts?.id) {
    return Promise.resolve(win.google.accounts);
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    const finish = () => {
      if (win.google?.accounts?.id) {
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

/** Shared Google sign-in/sign-up button issuing a verifiable Google ID token to `/auth/google-login`. */
export function GoogleAuthButton({
  disabled = false,
  label = "Continue with Google",
  className = "h-[52px]",
  onClick,
  onGoogleProfile,
  onError,
}: GoogleAuthButtonProps) {
  const buttonHostRef = useRef<HTMLDivElement | null>(null);
  const onProfileRef = useRef(onGoogleProfile);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onProfileRef.current = onGoogleProfile;
  }, [onGoogleProfile]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (!onProfileRef.current || !env.googleClientId) return;
    let active = true;

    const mountGoogleButton = async () => {
      try {
        const accounts = await loadGoogleIdScript();
        if (!active || !buttonHostRef.current || !accounts.id) return;

        accounts.id.initialize({
          client_id: env.googleClientId,
          callback: (resp) => {
            if (!resp.credential) {
              onErrorRef.current?.("Google authentication did not return an ID token.");
              return;
            }
            void onProfileRef.current?.({ idToken: resp.credential });
          },
        });

        const host = buttonHostRef.current;
        host.innerHTML = "";
        const measuredWidth = Math.min(
          400,
          Math.max(240, Math.floor(host.getBoundingClientRect().width || 360)),
        );
        accounts.id.renderButton(host, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: label.toLowerCase().includes("up")
            ? "signup_with"
            : "continue_with",
          shape: "rectangular",
          width: measuredWidth,
        });
        setReady(true);
      } catch (err) {
        if (active) {
          onErrorRef.current?.(
            err instanceof Error ? err.message : "Google sign-in unavailable.",
          );
        }
      }
    };

    void mountGoogleButton();
    return () => {
      active = false;
    };
  }, [label]);

  if (onClick && !onGoogleProfile) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-black transition-colors hover:bg-gray-50 disabled:opacity-60 ${className}`}
      >
        <span>{label}</span>
      </button>
    );
  }

  if (!env.googleClientId) {
    return (
      <button
        type="button"
        disabled
        className={`flex w-full items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium text-gray-500 ${className}`}
      >
        Google Sign-In unavailable (client ID not configured)
      </button>
    );
  }

  return (
    <div
      className={`relative flex w-full items-center justify-center ${
        disabled ? "pointer-events-none opacity-60" : ""
      } ${className}`}
    >
      <div
        ref={buttonHostRef}
        className="flex w-full items-center justify-center overflow-hidden rounded-xl"
      />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border border-gray-300 bg-white text-sm font-semibold text-black/70">
          {label}
        </div>
      )}
    </div>
  );
}
