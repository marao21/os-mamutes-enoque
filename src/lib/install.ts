import { useEffect, useState } from "react";

import { isNativeApp } from "@/lib/native";

/** Where the app is open, which decides how it can be installed. */
export type InstallPlatform =
  | "installed" // already running as the installed app
  | "in-app" // inside WhatsApp, Instagram, Facebook… (cannot install from there)
  | "ios-safari"
  | "ios-other" // Chrome, Firefox or Edge on iPhone/iPad
  | "android-samsung"
  | "android-firefox"
  | "android" // Chrome, Edge, Opera… on Android
  | "desktop";

type Nav = { userAgent: string; platform?: string; maxTouchPoints?: number; standalone?: boolean };

const IN_APP =
  /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|Pinterest|GSA\/|; wv\)/i;

export function isIOSDevice(nav: Nav) {
  return (
    /iPhone|iPad|iPod/i.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1) // iPadOS asks for desktop sites
  );
}

export function detectInstallPlatform(
  nav: Nav,
  standalone: boolean,
  native = false,
): InstallPlatform {
  // O app da loja roda numa WebView, cujo user agent traz "; wv)" e seria lido
  // como navegador de dentro do WhatsApp. Ele já está instalado.
  if (native) return "installed";
  if (standalone || nav.standalone === true) return "installed";
  const ua = nav.userAgent;
  if (IN_APP.test(ua)) return "in-app";
  if (isIOSDevice(nav)) return /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return "android-samsung";
    if (/Firefox/i.test(ua)) return "android-firefox";
    return "android";
  }
  if (/Mobile/i.test(ua)) return "android";
  return "desktop";
}

export function currentInstallPlatform(): InstallPlatform {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches;
  return detectInstallPlatform(navigator as unknown as Nav, standalone, isNativeApp());
}

/** Opens the current page in Chrome from an Android in-app browser. */
export function androidChromeIntent(href: string) {
  const url = new URL(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;end`;
}

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Chrome/Edge fire this once, possibly before React mounts, so it is captured globally.
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

/** The browser's own install prompt, when it offers one (Chrome, Edge, Samsung). */
export function useInstallPrompt() {
  const [, rerender] = useState(0);
  useEffect(() => {
    const update = () => rerender((n) => n + 1);
    listeners.add(update);
    return () => void listeners.delete(update);
  }, []);
  return {
    available: deferred !== null,
    /** Shows the browser prompt; resolves true when the person accepted. */
    prompt: async () => {
      const event = deferred;
      if (!event) return false;
      await event.prompt();
      const { outcome } = await event.userChoice;
      deferred = null;
      listeners.forEach((l) => l());
      return outcome === "accepted";
    },
  };
}
