import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { db } from "@/lib/content";

export const DEFAULT_ALARM = "/alarme-tempo.mp3";
export const DEFAULT_MINUTES = [5, 10, 15, 30, 60];
export type TempoConfig = { minutes?: number[]; audio?: string | null };
let customAlarm: string | null = null;

const KEY = "mamutes-tempo-com-deus";

export type TimerState = {
  durationMs: number;
  status: "running" | "paused" | "done";
  endAt: number | null;
  remainingMs: number;
  pausedAt: number | null;
  startedAt: number;
};

export function remainingOf(s: TimerState, now: number) {
  if (s.status === "running" && s.endAt) return Math.max(0, s.endAt - now);
  if (s.status === "done") return 0;
  return s.remainingMs;
}

// --- Audio: one element, unlocked on the user's tap, kept playing in background ---
function wavUrl(seconds: number, sample: (t: number) => number) {
  const rate = 22050;
  const n = Math.floor(rate * seconds);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const x = Math.max(-1, Math.min(1, sample(i / rate)));
    v.setInt16(44 + i * 2, x * 32767, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

let keepAliveSrc: string | null = null;
let alarmSrc: string | null = null;
let audio: HTMLAudioElement | null = null;

const ARTWORK = [
  { src: "/tempo-artwork.jpg", sizes: "512x512", type: "image/jpeg" },
  { src: "/tempo-artwork.jpg", sizes: "192x192", type: "image/jpeg" },
];

function sources() {
  // 12s loop: Android only shows the lock-screen card for media longer than ~5s.
  // A very soft low tone counts as "audible", so the phone keeps the app awake in background.
  if (!keepAliveSrc) keepAliveSrc = wavUrl(12, (t) => Math.sin(2 * Math.PI * 180 * t) * 0.004);
  alarmSrc = customAlarm || DEFAULT_ALARM;
}

function getAudio() {
  if (!audio) {
    audio = new Audio();
    audio.loop = true;
    audio.setAttribute("playsinline", "");
  }
  return audio;
}

function setCard(title: string, artist: string, playing: boolean) {
  try {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: "Os Mamutes",
      artwork: ARTWORK,
    });
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  } catch {
    /* ignore */
  }
}

function setCardPosition(durationMs: number, remainingMs: number) {
  try {
    const d = durationMs / 1000;
    const pos = Math.min(d, Math.max(0, (durationMs - remainingMs) / 1000));
    navigator.mediaSession?.setPositionState?.({ duration: d, position: pos, playbackRate: 1 });
  } catch {
    /* ignore */
  }
}

function playKeepAlive() {
  sources();
  const a = getAudio();
  if (a.src !== keepAliveSrc) a.src = keepAliveSrc!;
  a.volume = 1;
  void a.play().catch(() => {});
}

function playAlarm() {
  sources();
  const a = getAudio();
  a.src = alarmSrc!;
  a.volume = 1;
  a.onerror = () => {
    if (a.src.indexOf(DEFAULT_ALARM) < 0) {
      a.src = DEFAULT_ALARM;
      void a.play().catch(() => {});
    }
  };
  void a.play().catch(() => {});
  setCard("⏰ Tempo com Deus terminou", "Toque para parar o alarme", true);
}

function stopAudio() {
  if (audio) {
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  try {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
    }
  } catch {
    /* ignore */
  }
}

async function showEndNotification() {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = {
      body: "Seu Tempo com Deus terminou. Toque para parar o alarme.",
      icon: "/icon-192-v2.png",
      tag: "tempo-com-deus",
      requireInteraction: true,
      vibrate: [500, 200, 500, 200, 500],
    } as NotificationOptions;
    if (reg) await reg.showNotification("Os Mamutes — Alarme", opts);
    else new Notification("Os Mamutes — Alarme", opts);
  } catch {
    /* ignore */
  }
}

type Ctx = {
  state: TimerState | null;
  now: number;
  ringing: boolean;
  start: (min: number) => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  end: () => void;
  stopAlarm: () => void;
};

const TimerCtx = createContext<Ctx | null>(null);

export function PrayerTimerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TimerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [ringing, setRinging] = useState(false);
  const vibTimer = useRef<number | null>(null);
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    void db
      .from("content_overrides")
      .select("data")
      .eq("key", "tempo")
      .maybeSingle()
      .then(
        ({ data }: { data: { data: unknown } | null }) => {
          const a = (data?.data as TempoConfig | null)?.audio;
          customAlarm = typeof a === "string" && a ? a : null;
        },
        () => {},
      );
  }, []);

  // Keep the screen on while the timer runs so the countdown and alarm never sleep.
  const acquireWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !wakeLock.current) {
        wakeLock.current = await nav.wakeLock.request("screen");
      }
    } catch {
      /* unsupported or denied */
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    const wl = wakeLock.current;
    wakeLock.current = null;
    if (wl) void wl.release().catch(() => {});
  }, []);

  useEffect(() => {
    if (state?.status === "running") {
      void acquireWakeLock();
      const reacquire = () => {
        if (document.visibilityState === "visible") void acquireWakeLock();
      };
      document.addEventListener("visibilitychange", reacquire);
      return () => document.removeEventListener("visibilitychange", reacquire);
    }
    releaseWakeLock();
    return undefined;
  }, [state?.status, acquireWakeLock, releaseWakeLock]);

  const save = (s: TimerState | null) => {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
    setState(s);
  };

  const stopAlarm = useCallback(() => {
    setRinging(false);
    stopAudio();
    if (vibTimer.current) clearInterval(vibTimer.current);
    vibTimer.current = null;
    try {
      navigator.vibrate?.(0);
    } catch {
      /* ignore */
    }
    void navigator.serviceWorker
      ?.getRegistration()
      .then((r) =>
        r?.getNotifications({ tag: "tempo-com-deus" }).then((ns) => ns.forEach((n) => n.close())),
      );
    setState((s) => {
      if (s?.status === "done") localStorage.removeItem(KEY);
      return s?.status === "done" ? null : s;
    });
  }, []);

  const ring = useCallback(() => {
    setRinging(true);
    playAlarm();
    void showEndNotification();
    try {
      navigator.vibrate?.([600, 300, 600, 300, 600]);
    } catch {
      /* ignore */
    }
    if (vibTimer.current) clearInterval(vibTimer.current);
    vibTimer.current = window.setInterval(() => {
      try {
        navigator.vibrate?.([600, 300, 600]);
      } catch {
        /* ignore */
      }
      if (audio && audio.paused) void audio.play().catch(() => {});
    }, 2000);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const s = raw ? (JSON.parse(raw) as TimerState) : null;
      if (s?.status === "running" && s.endAt && Date.now() >= s.endAt) {
        const d = { ...s, status: "done" as const, endAt: null, remainingMs: 0 };
        localStorage.setItem(KEY, JSON.stringify(d));
        setState(d);
        ring();
      } else if (s?.status === "done") {
        setState(s);
        ring();
      } else setState(s);
    } catch {
      /* ignore */
    }
  }, [ring]);

  useEffect(() => {
    if (state?.status !== "running") return;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (state.endAt && n >= state.endAt) {
        save({ ...state, status: "done", remainingMs: 0, endAt: null });
        ring();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    // Audio events keep firing while the screen is off, even when timers are throttled.
    const a = getAudio();
    a.addEventListener("timeupdate", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      a.removeEventListener("timeupdate", tick);
    };
  }, [state, ring]);

  // Lock-screen card (like the radio): shows title, artwork and the progress bar.
  useEffect(() => {
    if (!state || state.status === "done") return;
    const mins = Math.round(state.durationMs / 60_000);
    const running = state.status === "running";
    setCard("Tempo com Deus", running ? `${mins} min · em oração` : "Pausado", running);
    setCardPosition(state.durationMs, remainingOf(state, Date.now()));
  }, [state]);

  const actions = useRef({ pause: () => {}, resume: () => {}, end: () => {}, stopAlarm: () => {} });

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (k: MediaSessionAction, fn: (() => void) | null) => {
      try {
        ms.setActionHandler(k, fn);
      } catch {
        /* unsupported */
      }
    };
    if (ringing) {
      set("play", () => actions.current.stopAlarm());
      set("pause", () => actions.current.stopAlarm());
      set("stop", () => actions.current.stopAlarm());
    } else if (state && state.status !== "done") {
      set("play", () => actions.current.resume());
      set("pause", () => actions.current.pause());
      set("stop", () => actions.current.end());
    } else return;
    set("seekto", null);
    set("previoustrack", null);
    set("nexttrack", null);
  }, [ringing, state?.status, state]);

  const start = (min: number) => {
    stopAlarm();
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }
    playKeepAlive(); // unlocks audio on this tap and keeps the timer alive in background
    const n = Date.now(),
      d = min * 60_000;
    save({
      durationMs: d,
      status: "running",
      endAt: n + d,
      remainingMs: d,
      pausedAt: null,
      startedAt: n,
    });
    setNow(n);
  };
  const pause = () => {
    if (!state || state.status !== "running") return;
    const n = Date.now();
    audio?.pause();
    save({
      ...state,
      status: "paused",
      remainingMs: remainingOf(state, n),
      endAt: null,
      pausedAt: n,
    });
  };
  const resume = () => {
    if (!state || state.status !== "paused") return;
    playKeepAlive();
    const n = Date.now();
    save({ ...state, status: "running", endAt: n + state.remainingMs, pausedAt: null });
    setNow(n);
  };
  const restart = () => state && start(state.durationMs / 60_000);
  const end = () => {
    stopAlarm();
    stopAudio();
    save(null);
  };
  actions.current = { pause, resume, end, stopAlarm };

  return (
    <TimerCtx.Provider
      value={{ state, now, ringing, start, pause, resume, restart, end, stopAlarm }}
    >
      {children}
      {ringing && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-background/95 p-6 text-center">
          <p className="animate-pulse font-display text-5xl uppercase text-gold">⏰ Alarme</p>
          <p className="max-w-sm font-serif-read text-foreground">
            Seu Tempo com Deus terminou. Que este momento tenha renovado sua fé.
          </p>
          <button
            onClick={stopAlarm}
            className="w-full max-w-sm rounded-2xl bg-primary px-6 py-5 font-display text-3xl uppercase text-primary-foreground"
          >
            🔕 Parar alarme
          </button>
        </div>
      )}
    </TimerCtx.Provider>
  );
}

export function usePrayerTimer() {
  const c = useContext(TimerCtx);
  if (!c) throw new Error("usePrayerTimer must be inside PrayerTimerProvider");
  return c;
}
