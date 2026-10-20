import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Images, PlayCircle, X } from "lucide-react";
import { Page } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { sortAlbumItems, useGallery, type GalleryItem } from "@/lib/gallery";
import { youtubeId } from "@/lib/content";
import { VideoPlayer } from "@/components/VideoPlayer";

export const Route = createFileRoute("/galeria")({
  head: () => ({
    meta: [
      { title: "Galeria — Os Mamutes" },
      {
        name: "description",
        content: "Fotos e vídeos das expedições e encontros dos Mamutes da Igreja Batista Belém.",
      },
      { property: "og:title", content: "Galeria — Os Mamutes" },
      {
        property: "og:description",
        content: "Fotos e vídeos das expedições e encontros dos Mamutes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Galeria,
});

function GalleryImage({ item }: { item: GalleryItem }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={item.caption ? `Ampliar foto: ${item.caption}` : "Ampliar foto"}
        className="block aspect-square w-full overflow-hidden rounded-lg border border-border bg-muted"
      >
        <img src={item.url} alt={item.caption} loading="lazy" className="h-full w-full object-cover" />
      </button>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-video-backdrop" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="video-viewer fixed inset-0 z-[101] flex items-center justify-center bg-video-backdrop outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              {item.caption || "Foto ampliada"}
            </DialogPrimitive.Title>
            <img
              src={item.url}
              alt={item.caption}
              className="max-h-full max-w-full object-contain"
            />
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fechar foto"
                title="Fechar foto"
                className="video-viewer-close absolute z-10 rounded-full bg-video-backdrop/80 text-video-foreground hover:bg-video-backdrop"
              >
                <X />
              </Button>
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

function GalleryVideo({ item }: { item: GalleryItem }) {
  const id = youtubeId(item.url);
  if (id) return <VideoPlayer videoId={id} title={item.caption || "Vídeo da galeria"} />;
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-video-backdrop">
      <video controls playsInline preload="metadata" src={item.url} className="aspect-video w-full" />
      <PlayCircle className="pointer-events-none absolute right-2 top-2 h-5 w-5 text-video-foreground drop-shadow" />
    </div>
  );
}

function Galeria() {
  const albums = useGallery();
  return (
    <Page kicker="Fotos e vídeos" title="Galeria">
      {albums.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Images className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">
            Em breve as fotos e vídeos das nossas expedições vão aparecer aqui.
          </p>
        </div>
      )}
      <div className="space-y-8">
        {albums.map((album) => (
          <section key={album.id}>
            <h2 className="mb-3 font-display text-2xl uppercase text-gold break-words">
              {album.title}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {sortAlbumItems(album.items).map((item) => (
                <figure key={item.id} className="min-w-0">
                  {item.kind === "video" ? (
                    <GalleryVideo item={item} />
                  ) : (
                    <GalleryImage item={item} />
                  )}
                  {item.caption && (
                    <figcaption className="mt-1 text-xs text-muted-foreground break-words">
                      {item.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  );
}
