import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { PlayCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { youtubeId } from "@/lib/content";

export function VideoDialog({
  videoId,
  src,
  title,
  open,
  onOpenChange,
}: {
  /** YouTube video id; ignored when `src` is given. */
  videoId?: string;
  /** Any embeddable page or a direct video file (mp4, webm…). */
  src?: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const frameSrc =
    src ?? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-video-backdrop" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="video-viewer fixed inset-0 z-[101] flex items-center justify-center bg-video-backdrop outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          {src && isVideoFile(src) ? (
            <video className="video-viewer-frame" src={src} controls autoPlay playsInline />
          ) : (
            <iframe
              className="video-viewer-frame"
              src={frameSrc}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          )}
          <DialogPrimitive.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fechar vídeo"
              title="Fechar vídeo"
              className="video-viewer-close absolute z-10 rounded-full bg-video-backdrop/80 text-video-foreground hover:bg-video-backdrop"
            >
              <X />
            </Button>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function VideoPlayer({
  videoId,
  title,
  children,
}: {
  videoId: string;
  title: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setOpen(true)}
        aria-label={`Assistir ${title}`}
        className="relative block aspect-video h-auto w-full overflow-hidden rounded-lg border border-border bg-video-backdrop p-0 hover:bg-video-backdrop"
      >
        <img
          src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <PlayCircle className="absolute inset-0 m-auto !size-14 text-video-foreground drop-shadow-lg" />
      </Button>
      {children}
      <VideoDialog videoId={videoId} title={title} open={open} onOpenChange={setOpen} />
    </>
  );
}

export const isVideoFile = (url: string) => /\.(?:mp4|webm|ogg|ogv|mov|m4v)(?:[?#]|$)/i.test(url);

/** Turns a video page link into an address that plays inside the app. */
export function embedUrl(url: string): string {
  const u = url.trim();
  let m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return `https://player.vimeo.com/video/${m[1]}?autoplay=1`;
  m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = u.match(/instagram\.com\/(p|reel|tv)\/([\w-]+)/);
  if (m) return `https://www.instagram.com/${m[1]}/${m[2]}/embed`;
  m = u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  if (m) return `https://www.tiktok.com/embed/v2/${m[1]}`;
  if (/facebook\.com|fb\.watch/.test(u))
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}`;
  return u;
}

/** Plays a YouTube link, another site's video or a video file, always inside the app. */
export function AnyVideoPlayer({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const id = youtubeId(url);
  if (id) return <VideoPlayer videoId={id} title={title} />;
  if (isVideoFile(url))
    return (
      <video
        controls
        playsInline
        preload="metadata"
        // "#t=0.1" makes phones show the first frame instead of a black box.
        src={url.includes("#") ? url : `${url}#t=0.1`}
        aria-label={title}
        className="aspect-video w-full rounded-lg border border-border bg-video-backdrop"
      />
    );
  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setOpen(true)}
        aria-label={`Assistir ${title}`}
        className="relative flex aspect-video h-auto w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-border bg-video-backdrop p-0 text-video-foreground hover:bg-video-backdrop"
      >
        <PlayCircle className="!size-14 drop-shadow-lg" />
        <span className="text-sm font-semibold">Assistir vídeo</span>
      </Button>
      <VideoDialog src={embedUrl(url)} title={title} open={open} onOpenChange={setOpen} />
    </>
  );
}
