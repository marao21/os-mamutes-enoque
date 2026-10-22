import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { db, type CustomPage, slugify } from "@/lib/content";
import { PageBlockEditor } from "@/components/PageBlockEditor";
import { PageBlocks } from "@/components/PageBlocks";
import { blocksForPage, blockError, type PageBlock } from "@/lib/page-blocks";
import { Box, Row, fail } from "./shared";

export function PaginasTab() {
  const [rows, setRows] = useState<CustomPage[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<PageBlock[]>([]);
  const [showInMenu, setShowInMenu] = useState(false);
  const [asDays, setAsDays] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await db
      .from("custom_pages")
      .select("*")
      .order("position")
      .order("created_at");
    if (!fail(error)) setRows(data ?? []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const reset = () => {
    setEditing(null);
    setTitle("");
    setBlocks([]);
    setShowInMenu(false);
    setAsDays(false);
    setPreview(false);
  };
  const validation = blocks.map(blockError).find(Boolean);
  async function save() {
    if (!title.trim() || validation || saving) return;
    setSaving(true);
    try {
      const videos = blocks
        .filter((b) => b.type === "video")
        .map((b) => ({ url: b.url.trim(), title: b.title.trim(), text: b.text }));
      const data = {
        title: title.trim(),
        content_blocks: blocks,
        show_in_menu: showInMenu,
        layout: asDays ? "days" : "list",
        body:
          blocks
            .filter((b) => b.type === "text")
            .map((b) => b.text)
            .join("\n\n") || null,
        videos,
        youtube_url: videos[0]?.url ?? null,
        youtube_urls: videos.map((v) => v.url),
      };
      const { error } = editing
        ? await db.from("custom_pages").update(data).eq("id", editing)
        : await db.from("custom_pages").insert({
            ...data,
            slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 8)}`,
            position: rows.length,
          });
      if (fail(error)) return;
      toast.success(
        editing
          ? "Página atualizada"
          : showInMenu
            ? "Página criada no menu"
            : "Página criada — acesso somente pelo link",
      );
      reset();
      await load();
    } catch {
      toast.error("Não foi possível salvar a página.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <Box title={editing ? "Editar página" : "Nova aba no menu"}>
        <div className="space-y-4">
          <Label htmlFor="page-title">Nome da página</Label>
          <Input
            id="page-title"
            placeholder="Nome da página (ex.: Discipulado de 30 dias)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="page-menu">Mostrar no menu</Label>
            <Switch id="page-menu" checked={showInMenu} onCheckedChange={setShowInMenu} />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <Label htmlFor="page-days">Mostrar como dias</Label>
              <p className="text-xs text-muted-foreground">
                Igual ao Pecado, Aqui Não!: um dia por vez, com “Marcar como feito”. Cada vídeo vira
                um dia, e os textos, imagens e links logo abaixo dele aparecem nesse dia.
              </p>
            </div>
            <Switch id="page-days" checked={asDays} onCheckedChange={setAsDays} />
          </div>
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setPreview((v) => !v)}>
              {preview ? "Voltar à edição" : "Pré-visualizar"}
            </Button>
          </div>
          {preview ? (
            <article className="space-y-5">
              <h1 className="font-display text-3xl text-foreground break-words">{title}</h1>
              <PageBlocks blocks={blocks} pageTitle={title} />
            </article>
          ) : (
            <PageBlockEditor blocks={blocks} onChange={setBlocks} pages={rows} />
          )}
          {validation && (
            <p role="alert" className="text-sm text-destructive">
              {validation}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              disabled={!title.trim() || !!validation || saving}
              className="flex-1"
              onClick={() => void save()}
            >
              {saving ? "Salvando…" : editing ? "Salvar página" : "Criar página"}
            </Button>
            {editing && (
              <Button variant="outline" onClick={reset}>
                Cancelar
              </Button>
            )}
          </div>
        </div>
      </Box>
      <Box title={`Páginas (${rows.length})`}>
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma página cadastrada.</p>
        )}
        {rows.map((p) => (
          <div key={p.id}>
            <Row
              title={p.title}
              sub={[
                p.show_in_menu === false ? "Fora do menu · acessível por link" : "No menu",
                p.layout === "days" ? "Mostrada como dias" : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              published={p.published}
              onToggle={async (published) => {
                fail((await db.from("custom_pages").update({ published }).eq("id", p.id)).error);
                void load();
              }}
              onDelete={async () => {
                fail((await db.from("custom_pages").delete().eq("id", p.id)).error);
                void load();
              }}
            />
            <div className="mb-4 flex flex-wrap gap-2">
              <Button
                variant="link"
                size="sm"
                onClick={() => {
                  setEditing(p.id);
                  setTitle(p.title);
                  setBlocks(blocksForPage(p));
                  setShowInMenu(p.show_in_menu !== false);
                  setAsDays(p.layout === "days");
                  setPreview(false);
                }}
              >
                Editar
              </Button>
              <Button variant="link" size="sm" asChild>
                <Link to="/p/$slug" params={{ slug: p.slug }}>
                  Abrir página
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}/p/${encodeURIComponent(p.slug)}`,
                    );
                    toast.success("Link copiado");
                  } catch {
                    toast.error("Não foi possível copiar o link.");
                  }
                }}
              >
                Copiar link
              </Button>
            </div>
          </div>
        ))}
      </Box>
    </>
  );
}
