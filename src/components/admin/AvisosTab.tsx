import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { db, type Announcement, type CustomPage } from "@/lib/content";
import { SYSTEM_TABS } from "@/lib/system-pages";
import { BOOKS } from "@/lib/bible";
import { Box, Row, fail } from "./shared";

export function AvisosTab() {
  const [rows, setRows] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [linkType, setLinkType] = useState("");
  const [bookIdx, setBookIdx] = useState(0);
  const [chapter, setChapter] = useState(1);
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [audio, setAudio] = useState<string | null>(null);
  const [image, setImage] = useState("");
  const load = useCallback(
    () =>
      db
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false })
        .then(({ data }: { data: Announcement[] | null }) => setRows(data ?? [])),
    [],
  );
  useEffect(() => {
    void load();
    db.from("custom_pages")
      .select("id,slug,title")
      .eq("published", true)
      .order("position")
      .order("created_at")
      .then(({ data }: { data: CustomPage[] | null }) => setPages(data ?? []));
  }, [load]);

  const linkUrl =
    !linkType || linkType === "none"
      ? ""
      : linkType === "biblia"
        ? `/biblia?b=${bookIdx}&c=${chapter}`
        : linkType;
  const linkLabel =
    !linkType || linkType === "none"
      ? ""
      : linkType === "biblia"
        ? `Bíblia: ${BOOKS[bookIdx]!.pt} ${chapter}`
        : linkType.startsWith("/p/")
          ? (pages.find((p) => `/p/${p.slug}` === linkType)?.title ?? linkType)
          : (SYSTEM_TABS.find((t) => t.path === linkType)?.label ?? linkType);

  const selectCls =
    "h-11 w-full rounded-xl border border-border bg-card px-2.5 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <>
      <Box title="Novo aviso">
        <div className="space-y-2">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea placeholder="Mensagem" value={body} onChange={(e) => setBody(e.target.value)} />
          <Label className="text-sm">Link do aviso (opcional)</Label>
          <select
            value={linkType}
            onChange={(e) => setLinkType(e.target.value)}
            className={selectCls}
          >
            <option value="">Sem link</option>
            {SYSTEM_TABS.map((t) => (
              <option key={t.slug} value={t.path}>
                Aba: {t.label}
              </option>
            ))}
            {pages.map((p) => (
              <option key={p.id} value={`/p/${p.slug}`}>
                Página: {p.title}
              </option>
            ))}
            <option value="biblia">Bíblia: livro e capítulo</option>
          </select>
          {linkType === "biblia" && (
            <div className="grid grid-cols-2 gap-2">
              <select
                value={bookIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setBookIdx(idx);
                  setChapter(1);
                }}
                className={selectCls}
              >
                {BOOKS.map((b, i) => (
                  <option key={b.en} value={i}>
                    {b.pt}
                  </option>
                ))}
              </select>
              <select
                value={chapter}
                onChange={(e) => setChapter(Number(e.target.value))}
                className={selectCls}
              >
                {Array.from({ length: BOOKS[bookIdx]!.ch }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Capítulo {i + 1}
                  </option>
                ))}
              </select>
            </div>
          )}
          {linkLabel && (
            <p className="text-xs text-muted-foreground">O aviso vai abrir: {linkLabel}</p>
          )}
          <Label className="text-sm">Imagem do aviso (link, opcional)</Label>
          <p className="text-xs text-muted-foreground">
            Cole o endereço de uma imagem (foto ou cartaz). Ela aparece no popup e, se o aviso tiver
            link, tocar na imagem abre o mesmo destino.
          </p>
          <Input
            placeholder="https://... (endereço da imagem)"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            inputMode="url"
          />
          <Label className="text-sm">Áudio do aviso (opcional, até 2 MB)</Label>
          <p className="text-xs text-muted-foreground">
            Sem áudio aqui, o aviso toca o som padrão do líder. Envie um arquivo só se quiser trocar
            o som deste aviso.
          </p>
          <Input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!f.type.startsWith("audio/"))
                return void toast.error("Escolha um arquivo de áudio");
              if (f.size > 2_000_000) return void toast.error("O áudio precisa ter no máximo 2 MB");
              const r = new FileReader();
              r.onload = () => setAudio(String(r.result));
              r.readAsDataURL(f);
            }}
          />
          {audio && (
            <div className="space-y-1">
              <audio controls src={audio} className="w-full" />
              <Button variant="outline" size="sm" onClick={() => setAudio(null)}>
                Remover áudio
              </Button>
            </div>
          )}
          <Button
            className="w-full"
            disabled={!title.trim()}
            onClick={async () => {
              const { data: row, error } = await db
                .from("announcements")
                .insert({
                  title: title.trim(),
                  body: body.trim() || null,
                  link_url: linkUrl || null,
                  image_url: image.trim() || null,
                })
                .select("id")
                .single();
              if (fail(error)) return;
              if (audio && row?.id) {
                const { error: e2 } = await db
                  .from("content_overrides")
                  .upsert({ key: `aviso_audio_${row.id}`, data: { audio } });
                if (e2) toast.error("Aviso salvo, mas o áudio falhou: " + e2.message);
              }
              setTitle("");
              setBody("");
              setLinkType("");
              setBookIdx(0);
              setChapter(1);
              setAudio(null);
              setImage("");
              toast.success("Aviso publicado");
              void load();
            }}
          >
            <Plus className="h-4 w-4" /> Publicar aviso
          </Button>
        </div>
      </Box>
      <Box title={`Avisos (${rows.length})`}>
        {rows.length === 0 && <p className="text-sm text-muted-foreground">Nenhum aviso ainda.</p>}
        {rows.length > 0 && (
          <p className="mb-3 text-xs text-muted-foreground">
            Só o aviso publicado mais novo aparece no popup da Home. Os outros continuam na aba
            Avisos.
          </p>
        )}
        {rows.map((a) => (
          <Row
            key={a.id}
            title={a.title}
            sub={[
              !a.published
                ? ""
                : a.id === rows.find((r) => r.published)?.id
                  ? "No popup da Home"
                  : "Só na aba Avisos",
              a.body,
              a.link_url ? `Link: ${a.link_url}` : "",
              a.image_url ? "Imagem" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
            published={a.published}
            onToggle={async (p) => {
              fail((await db.from("announcements").update({ published: p }).eq("id", a.id)).error);
              void load();
            }}
            onDelete={async () => {
              fail((await db.from("announcements").delete().eq("id", a.id)).error);
              void load();
            }}
          />
        ))}
      </Box>
    </>
  );
}
