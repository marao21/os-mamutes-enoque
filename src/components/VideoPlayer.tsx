import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { PlayCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VideoDialog({
  videoId,
  title,
  open,
  onOpenChange,
}: {
  videoId: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-video-backdrop" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="video-viewer fixed inset-0 z-[101] flex items-center justify-center bg-video-backdrop outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <iframe
            className="video-viewer-frame"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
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
