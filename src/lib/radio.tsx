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
    play(next);
  }, [current, play, stations]);

  return (
    <RadioCtx.Provider value={{ current, status, play, toggle, stop, skip, volume, setVolume }}>
      {children}
      <MiniPlayer />
    </RadioCtx.Provider>
  );
}

function MiniPlayer() {
  const { current, status, toggle, stop } = useRadio();
  if (!current) return null;
  const playing = status === "playing" || status === "loading";
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 px-4 py-2 backdrop-blur" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <a href="/radio" className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gold">📻 Rádio Mamutes</p>
          <p className="truncate text-sm font-semibold text-foreground">
            {current.name}{status === "loading" ? " · carregando…" : status === "error" ? " · fora do ar" : ""}
          </p>
        </a>
        <button onClick={toggle} aria-label={playing ? "Pausar" : "Tocar"} className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground">
          {playing ? "❚❚" : "▶"}
        </button>
        <button onClick={stop} aria-label="Parar rádio" className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground">■</button>
      </div>
    </div>
  );
}
