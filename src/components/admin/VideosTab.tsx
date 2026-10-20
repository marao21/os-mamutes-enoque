import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { db, youtubeId, type Video } from "@/lib/content";
import { Box, fail } from "./shared";

export function VideosTab() {
  const [rows, setRows] = useState<Video[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [desc, setDesc] = useState("");
  const load = useCallback(
    () =>
      db
        .from("videos")
        .select("*")
        .order("position")
        .order("created_at")
        .then(({ data }: { data: Video[] | null }) => setRows(data ?? [])),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const valid = !!youtubeId(url) && !!title.trim();

  return (
    <>
      <Box title="Novo vídeo do YouTube">
        <div className="space-y-2">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input
            placeholder="Link do YouTube"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          {url && !youtubeId(url) && (
            <p className="text-xs text-destructive">Link do YouTube inválido.</p>
          )}
          <Textarea
            placeholder="Descrição (opcional)"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <Button
            className="w-full"
            disabled={!valid}
            onClick={async () => {
              const { error } = await db.from("videos").insert({
                title: title.trim(),
                youtube_url: url.trim(),
                description: desc.trim() || null,
                position: rows.length,
              });
              if (fail(error)) return;
              setTitle("");
              setUrl("");
              setDesc("");
              toast.success("Vídeo adicionado");
              void load();
            }}
          >
            <Plus className="h-4 w-4" /> Adicionar vídeo
          </Button>
        </div>
      </Box>
      <Box title={`Vídeos (${rows.length})`}>
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum vídeo ainda. Eles aparecem na tela inicial.
          </p>
        )}
        {rows.map((v) => {
          const id = youtubeId(v.youtube_url);
          return (
            <div
              key={v.id}
              className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                {id ? (
                  <img
                    src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`}
                    alt=""
                    className="h-16 w-28 shrink-0 rounded-lg object-cover bg-secondary"
                  />
                ) : (
                  <div className="grid h-16 w-28 shrink-0 place-items-center rounded-lg bg-secondary text-xs text-muted-foreground">
                    Sem vídeo
                  </div>
                )}
                <div className="min-w-0">
                  <span className="block font-semibold text-foreground truncate">{v.title}</span>
                  {v.description && (
                    <span className="line-clamp-2 block text-xs text-muted-foreground mt-0.5">
                      {v.description}
                    </span>
                  )}
                  <span className="mt-1 inline-block text-[10px] text-gold uppercase tracking-wider font-semibold">
                    {v.published ? "Publicado" : "Rascunho"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Switch
                  checked={v.published}
                  onCheckedChange={async (val) => {
                    fail((await db.from("videos").update({ published: val }).eq("id", v.id)).error);
                    void load();
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => {
                    if (!confirm("Excluir este vídeo?")) return;
                    fail((await db.from("videos").delete().eq("id", v.id)).error);
                    void load();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          );
        })}
      </Box>
    </>
  );
}
