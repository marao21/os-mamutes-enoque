import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ExternalLink, Pin, PinOff, Image as ImageIcon, Plus, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetOverride, useSaveOverride } from "@/lib/overrides";
import { useGallery, type GalleryAlbum, type GalleryItem } from "@/lib/gallery";
import { youtubeId } from "@/lib/content";

const VIDEO_HELP_URL = "https://www.mp3tourl.com/pt-BR/tools/video-to-url";

function newItem(kind: GalleryItem["kind"]): GalleryItem {
  return { id: crypto.randomUUID(), kind, url: "", caption: "" };
}

export function GalleryEditor() {
  const current = useGallery();
  const save = useSaveOverride();
  const qc = useQueryClient();
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  useEffect(() => {
    setAlbums(current);
  }, [current]);

  const updAlbum = (i: number, p: Partial<GalleryAlbum>) =>
    setAlbums((r) => r.map((a, j) => (j === i ? { ...a, ...p } : a)));
  const moveAlbum = (i: number, d: number) =>
    setAlbums((r) => {
      const n = [...r];
      const j = i + d;
      if (j < 0 || j >= n.length) return r;
      const t = n[i]!;
      n[i] = n[j]!;
      n[j] = t;
      return n;
    });
  const updItem = (ai: number, ii: number, p: Partial<GalleryItem>) =>
    setAlbums((r) =>
      r.map((a, j) =>
        j === ai ? { ...a, items: a.items.map((it, k) => (k === ii ? { ...it, ...p } : it)) } : a,
      ),
    );

  const handleSave = async () => {
    for (const album of albums) {
      if (!album.title.trim()) {
        toast.error("Todo álbum precisa de um título (ex.: Expediativa de 19/10).");
        return;
      }
      for (const item of album.items) {
        if (!/^https:\/\//.test(item.url.trim())) {
          toast.error(`Toda foto e vídeo precisa de um link começando com https:// (álbum "${album.title}").`);
          return;
        }
      }
    }
    try {
      await save("galeria", albums);
      toast.success("Galeria salva");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Crie um álbum para cada dia ou evento (ex.: “Expediativa de 19/10”) e adicione fotos e
        vídeos por link. Nada é enviado para o app — tudo fica nos links que você colar.
      </p>
      <Button asChild variant="outline" size="sm">
        <a href={VIDEO_HELP_URL} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" /> Gerar link de vídeo (mp3tourl.com)
        </a>
      </Button>
      <p className="text-xs text-muted-foreground">
        Use o botão acima para transformar um vídeo do seu celular em um link e cole o link aqui.
        Vídeos do YouTube também funcionam.
      </p>

      {albums.map((album, ai) => (
        <div key={album.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex gap-1">
            <Input
              value={album.title}
              placeholder="Título (ex.: Expediativa de 19/10)"
              onChange={(e) => updAlbum(ai, { title: e.target.value })}
            />
            <Button size="icon" variant="ghost" aria-label="Subir álbum" onClick={() => moveAlbum(ai, -1)}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Descer álbum" onClick={() => moveAlbum(ai, 1)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover álbum"
              onClick={() =>
                confirm("Remover este álbum e todas as fotos e vídeos dele?") &&
                setAlbums((r) => r.filter((_, j) => j !== ai))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">Fotos e vídeos novos entram no topo. Use “Fixar” para manter alguns sempre em cima.</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updAlbum(ai, { items: [newItem("image"), ...album.items] })}
            >
              <ImageIcon className="h-4 w-4" /> Foto
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updAlbum(ai, { items: [newItem("video"), ...album.items] })}
            >
              <Video className="h-4 w-4" /> Vídeo
            </Button>
          </div>
          {album.items.map((item, ii) => (
            <div key={item.id} className="space-y-2 rounded-lg border border-dashed border-border p-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase text-gold">
                  {item.kind === "video" ? <Video className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                  {item.kind === "video" ? "Vídeo" : "Foto"}
                </span>
                {item.pinned && (
                  <span className="text-xs font-semibold text-primary">Fixada</span>
                )}
                <div className="ml-auto flex gap-1">
                  <Button
                    size="sm"
                    variant={item.pinned ? "secondary" : "ghost"}
                    aria-label={item.pinned ? "Desafixar" : "Fixar no topo"}
                    onClick={() => updItem(ai, ii, { pinned: !item.pinned })}
                  >
                    {item.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    {item.pinned ? "Desafixar" : "Fixar"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => updItem(ai, ii, { kind: item.kind === "video" ? "image" : "video" })}
                  >
                    Trocar para {item.kind === "video" ? "foto" : "vídeo"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remover item"
                    onClick={() =>
                      updAlbum(ai, { items: album.items.filter((_, k) => k !== ii) })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-xs">Link (https://…)</Label>
                <Input
                  value={item.url}
                  placeholder={
                    item.kind === "video"
                      ? "Link do YouTube ou do vídeo (.mp4)"
                      : "Link da foto (.jpg, .png…)"
                  }
                  onChange={(e) => updItem(ai, ii, { url: e.target.value.trim() })}
                />
              </div>
              <div>
                <Label className="text-xs">Legenda (opcional)</Label>
                <Input
                  value={item.caption}
                  onChange={(e) => updItem(ai, ii, { caption: e.target.value })}
                />
              </div>
              {item.kind === "image" && /^https:\/\//.test(item.url) && (
                <img src={item.url} alt="" className="max-h-32 rounded-lg" />
              )}
              {item.kind === "video" && item.url && !youtubeId(item.url) && (
                <p className="text-xs text-muted-foreground">
                  Link direto de vídeo — será exibido com player próprio.
                </p>
              )}
            </div>
          ))}

        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() =>
            setAlbums((r) => [...r, { id: crypto.randomUUID(), title: "", items: [] }])
          }
        >
          <Plus className="h-4 w-4" /> Novo álbum
        </Button>
        <Button onClick={handleSave}>Salvar galeria</Button>
        <Button
          variant="ghost"
          onClick={async () => {
            if (!confirm("Apagar toda a galeria e voltar ao vazio?")) return;
            try {
              await resetOverride("galeria");
              await qc.invalidateQueries({ queryKey: ["override", "galeria"] });
              toast.success("Galeria limpa");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Limpar tudo
        </Button>
      </div>
    </div>
  );
}
