import { Pause, Play } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useOverride } from "@/lib/overrides";
import logo from "@/assets/mamutes-logo.png.asset.json";

export type Station = { id: string; name: string; url: string };

export const DEFAULT_STATIONS: Station[] = [
  { id: "brasilhits", name: "Brasil Hits Gospel", url: "https://live.brasilhits.com/listen/brasilhits-gospel/acc" },
  { id: "gospeltop", name: "Gospel Top Hits", url: "https://stream.knbcdn.com.br/gospel-top-hits/playlist.m3u8" },
  { id: "hunter", name: "Hunter FM Gospel", url: "https://hls2.hunter.fm/gospel/64.m3u8?shtl=08792bdc59d94db39aadd63a" },
  { id: "essencia1", name: "Essência FM HD", url: "https://5a2b083e9f360.streamlock.net/essenciafmhd/essenciafmhd.stream/chunklist_w472533814.m3u8" },
  { id: "essencia2", name: "Essência FM HD 2", url: "https://5a2b083e9f360.streamlock.net/essenciafmhd/essenciafmhd.stream/chunklist_w695609936.m3u8" },
  { id: "essencia3", name: "Essência FM HD 3", url: "https://5a2b083e9f360.streamlock.net/essenciafmhd/essenciafmhd.stream/chunklist_w1034771865.m3u8" },
  { id: "xcast", name: "Rádio Gospel Xcast", url: "https://stm10.xcast.com.br:12722/;" },
  { id: "brlogic", name: "Rádio Gospel Brlogic", url: "https://servidor37-5.brlogic.com:7004/live?source=website" },
  { id: "hinos", name: "Hinos Antigos", url: "https://stm10.xcast.com.br:12722/;" },
];

export function useStations(): Station[] {
  const { data } = useOverride<Station[]>("radios");
  return Array.isArray(data) && data.length ? data : DEFAULT_STATIONS;
}

type Status = "idle" | "loading" | "playing" | "paused" | "error";
type Ctx = { current: Station | null; status: Status; play: (s: Station) => void; toggle: () => void; stop: () => void };
const RadioCtx = createContext<Ctx | null>(null);
export const useRadio = () => {
  const c = useContext(RadioCtx);
  if (!c) throw new Error("RadioProvider ausente");
  return c;
};

const isHls = (u: string) => /\.m3u8(\?|$)/i.test(u);

export function RadioProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const hls = useRef<{ destroy: () => void } | null>(null);
  const [current, setCurrent] = useState<Station | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    a.addEventListener("playing", () => setStatus("playing"));
    a.addEventListener("waiting", () => setStatus("loading"));
    a.addEventListener("pause", () => setStatus((s) => (s === "idle" ? s : "paused")));
    a.addEventListener("error", () => setStatus("error"));
    audio.current = a;
    return () => { a.pause(); hls.current?.destroy(); };
  }, []);

  const play = useCallback(async (s: Station) => {
    const a = audio.current;
    if (!a) return;
    hls.current?.destroy(); hls.current = null;
    setCurrent(s); setStatus("loading");
    a.pause();
    if (isHls(s.url) && !a.canPlayType("application/vnd.apple.mpegurl")) {
      const { default: Hls } = await import("hls.js");
      if (!Hls.isSupported()) { setStatus("error"); return; }
      const h = new Hls();
      h.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) setStatus("error"); });
      h.loadSource(s.url); h.attachMedia(a);
      hls.current = h;
    } else {
      a.src = s.url;
    }
    a.play().catch(() => setStatus("error"));
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: s.name,
        artist: "Rádio Mamutes — Louvor que fortalece a fé",
        album: "Ao vivo",
        artwork: [
          { src: "/mamutes-logo-transparent-256.png", sizes: "256x256", type: "image/png" },
          { src: "/icon-192-v2.png", sizes: "192x192", type: "image/png" },
        ],
      });
      navigator.mediaSession.setActionHandler("play", () => void a.play());
      navigator.mediaSession.setActionHandler("pause", () => a.pause());
      navigator.mediaSession.setActionHandler("stop", () => stopRef.current());
    }
  }, []);

  const stop = useCallback(() => {
    const a = audio.current;
    hls.current?.destroy(); hls.current = null;
    if (a) { a.pause(); a.removeAttribute("src"); a.load(); }
    setStatus("idle"); setCurrent(null);
  }, []);
  const stopRef = useRef(stop);
  stopRef.current = stop;

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a || !current) return;
    if (a.paused) play(current); else a.pause();
  }, [current, play]);

  return <RadioCtx.Provider value={{ current, status, play, toggle, stop }}>{children}<MiniPlayer /></RadioCtx.Provider>;
}

function MiniPlayer() {
  const { current, status, toggle, stop } = useRadio();
  if (!current) return null;
  const on = status === "playing" || status === "loading";
  const liveLabel = status === "loading" ? "Conectando" : status === "error" ? "Fora do ar" : on ? "Ao vivo" : "Pausada";
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 px-2"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="radio-card mx-auto flex max-w-3xl items-center gap-3 rounded-2xl p-2.5">
        <Link to="/radio" className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-black/40">
          <img src={logo.url} alt="" className="h-full w-full object-cover" />
        </Link>
        <Link to="/radio" className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest radio-gold-text">
            📡 Rádio Mamutes
          </p>
          <p className="truncate font-display text-lg uppercase leading-tight radio-title">
            {current.name}
            {status === "loading" ? " · carregando…" : status === "error" ? " · fora do ar" : ""}
          </p>
          <p className="truncate text-xs radio-sub">Louvor que fortalece a fé</p>
          <span className="radio-live mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase">
            <span className={`h-1.5 w-1.5 rounded-full ${status === "error" ? "bg-black/40" : "bg-white"}`} />
            {liveLabel}
          </span>
        </Link>
        {on && (
          <span className="radio-wave hidden h-7 items-end gap-[3px] sm:flex" aria-hidden="true">
            {[0.5, 0.9, 0.65, 1, 0.7, 0.95, 0.55].map((d, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-[oklch(0.85_0.13_90)]"
                style={{ height: "100%", animationDelay: `${d}s`, animationDuration: `${0.8 + d * 0.5}s` }}
              />
            ))}
          </span>
        )}
        <button
          onClick={toggle}
          aria-label={on ? "Pausar" : "Tocar"}
          className="radio-play grid h-12 w-12 shrink-0 place-items-center rounded-full"
        >
          {on ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
        </button>
        <button
          onClick={stop}
          aria-label="Parar rádio"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[oklch(0.7_0.12_85/0.5)] text-[oklch(0.85_0.13_90)]"
        >
          <span className="block h-2.5 w-2.5 rounded-[2px] bg-current" />
        </button>
      </div>
    </div>
  );
}
