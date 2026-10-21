import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Megaphone, PlayCircle } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { usePublished, youtubeId, type Announcement, type Video } from "@/lib/content";
import { SYSTEM_TABS } from "@/lib/system-pages";
import { BOOKS } from "@/lib/bible";
import { useOverride } from "@/lib/overrides";
import { VideoDialog } from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";

const DISMISS_KEY = "mamutes-avisos-fechados";
// Assinatura muda se o líder editar o aviso, então ele volta a aparecer.
function sig(a: Announcement) {
  const s = `${a.id}|${a.title}|${a.body ?? ""}|${a.link_url ?? ""}|${(a as { updated_at?: string }).updated_at ?? ""}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${a.id}:${h}`;
}

export function Avisos() {
  const published = usePublished<Announcement>("announcements", "created_at", false);
  // Only the newest notice pops up; older ones stay in the Avisos tab.
  const avisos = published.slice(0, 1);
  const [closed, setClosed] = useState<string[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setClosed(JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]"));
    } catch {
      setClosed([]);
    }
  }, []);
  useEffect(() => {
    if (closed === null) return;
    if (avisos.some((a) => !closed.includes(sig(a)))) setOpen(true);
  }, [closed, avisos]);
  if (closed === null) return null;
  const visible = avisos.filter((a) => !closed.includes(sig(a)));
  if (visible.length === 0) return null;
  const close = () => {
    const next = [...closed, ...visible.map((a) => sig(a))];
    setClosed(next);
    localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    setOpen(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="avisos-popup w-[calc(100%-2rem)] max-w-sm gap-0 overflow-hidden rounded-3xl border border-gold/70 bg-card p-0 text-center shadow-elevated"
      >
        <DialogTitle className="sr-only">{visible[0]?.title ?? "Aviso"}</DialogTitle>
        <div className="relative bg-gradient-to-b from-gold/25 via-gold/5 to-transparent px-6 pb-7 pt-8">
          <div className="avisos-blink absolute inset-x-0 top-0 h-1 bg-gold" />
          <img
            src="/mamutes-logo-transparent-256.png"
            alt="Os Mamutes"
            className="mx-auto h-20 w-auto drop-shadow-lg"
          />
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold/70 bg-gold/15 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-gold">
            <Megaphone className="h-3.5 w-3.5" /> Aviso
          </span>
          {visible.map((a) => (
            <article key={a.id} className="mt-3">
              <p className="avisos-blink font-display text-xl uppercase text-foreground">
                {a.title}
              </p>
              {a.image_url && (
                <AvisoTarget url={a.link_url ?? ""} className="mt-3 block">
                  <img
                    src={a.image_url}
                    alt=""
                    loading="lazy"
                    className="mx-auto w-full rounded-xl object-contain"
                  />
                </AvisoTarget>
              )}
              {a.body && (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {a.body}
                </p>
              )}
              <AvisoAudio id={a.id} playDefault={visible[0]?.id === a.id} />
              {a.link_url && <AvisoLink url={a.link_url} variant="popup" />}
            </article>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Sem controles: o áudio toca sozinho quando o popup aparece e para ao fechar.
// Todo aviso toca o áudio padrão do líder; se o aviso tiver um áudio próprio
// (enviado no Painel do Líder), ele toca no lugar do padrão.
// O áudio padrão fica dentro do próprio app (pasta public), então funciona em
// qualquer endereço onde o app for publicado (Lovable, Vercel, etc.).
const DEFAULT_AVISO_AUDIO = "/aviso-mamute.mp3";
// Eventos que os navegadores aceitam como "toque real" para liberar som
// (no celular, pointerdown/touchstart NÃO liberam; touchend/click sim).
const UNLOCK_EVENTS = ["click", "touchend", "pointerup", "keydown"] as const;

function AvisoAudio({ id, playDefault }: { id: string; playDefault: boolean }) {
  const { data, isLoading } = useOverride<{ audio?: string }>(`aviso_audio_${id}`);
  const ref = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  const custom = !failed ? data?.audio : undefined;
  const src = isLoading ? null : (custom ?? (playDefault || failed ? DEFAULT_AVISO_AUDIO : null));
  useEffect(() => {
    const el = ref.current;
    if (!src || !el) return;
    el.loop = true;
    let done = false;
    const remove = () => {
      UNLOCK_EVENTS.forEach((ev) => window.removeEventListener(ev, tryPlay, true));
    };
    function tryPlay() {
      if (done || !el) return;
      el.play()
        .then(() => {
          done = true;
          remove();
        })
        .catch(() => {
          /* ainda bloqueado — espera o próximo toque */
        });
    }
    tryPlay();
    // Celulares bloqueiam som automático: toca no primeiro toque da pessoa.
    UNLOCK_EVENTS.forEach((ev) => window.addEventListener(ev, tryPlay, true));
    return () => {
      remove();
      el.pause();
    };
  }, [src]);
  if (!src) return null;
  return (
    <audio
      ref={ref}
      src={src}
      loop
      preload="auto"
      playsInline
      className="hidden"
      onError={() => {
        if (src !== DEFAULT_AVISO_AUDIO) setFailed(true);
      }}
    />
  );
}

export function HomeFeed({ tiles = false }: { tiles?: boolean }) {
  const videos = usePublished<Video>("videos", "position", true);
  const [playing, setPlaying] = useState<Video | null>(null);
  const playingId = playing ? youtubeId(playing.youtube_url) : null;

  return (
    <>
      {videos.length > 0 && (
        <section className={tiles ? "contents" : "mt-6 space-y-3"}>
          {videos.map((v) => {
            const id = youtubeId(v.youtube_url);
            if (!id) return null;
            return (
              <VideoWithToggle
                key={v.id}
                video={v}
                videoId={id}
                tiles={tiles}
                onPlay={() => setPlaying(v)}
              />
            );
          })}
        </section>
      )}

      {playingId && (
        <VideoDialog
          videoId={playingId}
          title={playing?.title ?? "Vídeo"}
          open={!!playing}
          onOpenChange={(open) => {
            if (!open) setPlaying(null);
          }}
        />
      )}
    </>
  );
}

export function AvisoTarget({
  url,
  className,
  children,
}: {
  url: string;
  className?: string;
  children: ReactNode;
}) {
  const clean = url.trim();
  if (!clean) return <>{children}</>;
  const [target = "", query = ""] = clean.split("?");
  const params = new URLSearchParams(query);
  const tab = SYSTEM_TABS.find((t) => t.path === target);
  if (tab) {
    return (
      <Link to={tab.path} className={className}>
        {children}
      </Link>
    );
  }
  const page = target.match(/^\/p\/([^/?#]+)$/);
  if (page?.[1]) {
    let slug = page[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {
      /* keep raw slug */
    }
    return (
      <Link to="/p/$slug" params={{ slug }} className={className}>
        {children}
      </Link>
    );
  }
  if (target === "/biblia") {
    const b = Number(params.get("b"));
    const c = Number(params.get("c") ?? 1);
    if (Number.isInteger(b) && b >= 0 && b < BOOKS.length && c >= 1 && c <= BOOKS[b]!.ch) {
      return (
        <Link to="/biblia" search={{ b, c }} className={className}>
          {children}
        </Link>
      );
    }
    return (
      <Link to="/biblia" className={className}>
        {children}
      </Link>
    );
  }
  if (/^https?:\/\//i.test(clean)) {
    return (
      <a href={clean} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return <>{children}</>;
}

export function AvisoLink({ url, variant = "inline" }: { url: string; variant?: "inline" | "popup" }) {
  const cls =
    variant === "popup"
      ? "mt-4 inline-flex items-center justify-center gap-1 rounded-full bg-gold px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-primary-foreground shadow-elevated transition-transform hover:scale-105"
      : "mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-primary";
  const clean = url.trim();
  const [target = "", query = ""] = clean.split("?");
  const params = new URLSearchParams(query);
  const b = Number(params.get("b"));
  const c = Number(params.get("c") ?? 1);
  const label =
    target === "/biblia" && Number.isInteger(b) && b >= 0 && b < BOOKS.length && c >= 1 && c <= BOOKS[b]!.ch
      ? `Abrir ${BOOKS[b]!.pt} ${c}`
      : "Abrir";
  return (
    <AvisoTarget url={url} className={cls}>
      {label} <ChevronRight className="h-4 w-4" />
    </AvisoTarget>
  );
}

function VideoWithToggle({
  video,
  videoId,
  onPlay,
  tiles = false,
}: {
  video: Video;
  videoId: string;
  onPlay: () => void;
  tiles?: boolean;
}) {
  return (
    <div className={tiles ? "min-w-0" : "mb-4"}>
      <Button
        variant="ghost"
        type="button"
        onClick={onPlay}
        className={
          tiles
            ? "home-tile home-video-tile h-auto w-full gap-2 whitespace-normal text-left hover:bg-secondary"
            : "flex h-auto w-full items-center justify-start gap-3 whitespace-normal rounded-xl border border-border bg-card p-2 text-left transition-colors hover:bg-secondary"
        }
      >
        <span className={tiles ? "relative block w-full shrink-0" : "relative shrink-0"}>
          <img
            src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
            alt=""
            loading="lazy"
            className={
              tiles
                ? "aspect-video max-h-36 w-full rounded-md object-cover"
                : "h-16 w-28 rounded-lg object-cover"
            }
          />
          <PlayCircle className="absolute inset-0 m-auto h-7 w-7 text-primary-foreground drop-shadow" />
        </span>
        <span className="min-w-0 w-full">
          <span className="home-video-title line-clamp-2 block font-semibold text-foreground">
            {video.title}
          </span>
          {!tiles && video.description && (
            <span className="line-clamp-2 block text-sm text-muted-foreground">
              {video.description}
            </span>
          )}
          <span className="text-xs text-gold">Assistir aqui</span>
        </span>
      </Button>
    </div>
  );
}
