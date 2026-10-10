import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Radio, SkipBack, SkipForward, Volume1, Volume2, X } from "lucide-react";
import { useOverride } from "@/lib/overrides";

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
type Ctx = {
  current: Station | null; status: Status; play: (s: Station) => void; toggle: () => void; stop: () => void;
  skip: (dir: 1 | -1) => void; volume: number; setVolume: (v: number) => void;
};
const RadioCtx = createContext<Ctx | null>(null);
export const useRadio = () => {
  const c = useContext(RadioCtx);
  if (!c) throw new Error("RadioProvider ausente");
  return c;
};

const isHls = (u: string) => /\.m3u8(\?|$)/i.test(u);

export function RadioProvider({ children }: { children: ReactNode }) {
  const stations = useStations();
  const audio = useRef<HTMLAudioElement | null>(null);
  const hls = useRef<{ destroy: () => void } | null>(null);
  const [current, setCurrent] = useState<Station | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [volume, setVolumeState] = useState(1);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (audio.current) audio.current.volume = v;
  }, []);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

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
    a.volume = volumeRef.current;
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
        title: s.name, artist: "Rádio Mamutes",
        artwork: [{ src: "/icon-192-v2.png", sizes: "192x192", type: "image/png" }],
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

  const skip = useCallback((dir: 1 | -1) => {
    if (!stations.length) return;
    const idx = current ? stations.findIndex((s) => s.id === current.id) : -1;
    const next = stations[(idx + dir + stations.length) % stations.length];
    if (!next) return;
    play(next);
  }, [current, play, stations]);

  return (
    <RadioCtx.Provider value={{ current, status, play, toggle, stop, skip, volume, setVolume }}>
      {children}
      <MiniPlayer />
    </RadioCtx.Provider>
  );
}

const BARS = [30, 55, 80, 100, 70, 45, 90, 60, 35, 75, 50, 85, 40, 65, 30, 55];

function MiniPlayer() {
  const { current, status, toggle, stop, skip, volume, setVolume } = useRadio();
  if (!current) return null;
  const playing = status === "playing" || status === "loading";
  const state = status === "loading" ? " · carregando…" : status === "error" ? " · fora do ar" : "";
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto max-w-3xl rounded-2xl border border-gold bg-hero p-4 shadow-elevated">
        <div className="flex items-center gap-3">
          <img src="/mamutes-logo-transparent-256.png" alt="Rádio Mamutes" className="h-16 w-16 shrink-0 rounded-xl object-contain" />
          <div className="min-w-0 flex-1">
            <a href="/radio" className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Radio className="h-3.5 w-3.5" /> Rádio Mamutes
            </a>
            <p className="truncate font-display text-lg font-bold uppercase leading-tight text-foreground">{current.name}</p>
            <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-destructive px-2.5 py-0.5 text-[10px] font-bold uppercase text-destructive-foreground">
              <span className={`h-1.5 w-1.5 rounded-full bg-destructive-foreground ${playing ? "animate-pulse" : ""}`} />
              Ao vivo{state}
            </span>
          </div>
          <div aria-hidden className="hidden h-10 items-end gap-[3px] sm:flex">
            {BARS.map((h, i) => (
              <span
                key={i}
                className={`w-1 rounded-full bg-gold ${playing ? "animate-pulse" : "opacity-40"}`}
                style={{ height: `${h}%`, animationDelay: `${(i % 6) * 0.12}s` }}
              />
            ))}
          </div>
          <button
            onClick={stop}
            aria-label="Parar rádio"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Volume1 className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="h-1.5 w-full accent-primary"
          />
          <Volume2 className="h-4 w-4 shrink-0 text-muted-foreground" />
        </div>
        <div className="mt-2 flex items-center justify-center gap-8">
          <button
            onClick={() => skip(-1)}
            aria-label="Rádio anterior"
            className="grid h-11 w-11 place-items-center rounded-full text-foreground hover:bg-muted"
          >
            <SkipBack className="h-6 w-6" fill="currentColor" />
          </button>
          <button
            onClick={toggle}
            aria-label={playing ? "Pausar" : "Tocar"}
            className="grid h-16 w-16 place-items-center rounded-full bg-gold text-gold-foreground"
          >
            {playing ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7 translate-x-0.5" />}
          </button>
          <button
            onClick={() => skip(1)}
            aria-label="Próxima rádio"
            className="grid h-11 w-11 place-items-center rounded-full text-foreground hover:bg-muted"
          >
            <SkipForward className="h-6 w-6" fill="currentColor" />
          </button>
        </div>
      </div>
    </div>
  );
}
