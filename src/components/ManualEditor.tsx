import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Link as LinkIcon,
  Music,
  Plus,
  Trash2,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetOverride, useSaveOverride } from "@/lib/overrides";
import { useManual, type ManualSection } from "@/lib/manual";
import { youtubeId } from "@/lib/content";

const MAX_SIZE = 2_000_000;

/** Converts Google Drive / Dropbox share links into direct audio links. */
function audioLink(url: string): string {
  const t = url.trim();
  if (!t) return "";
  const m = t.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]{10,})/);
  if (m) return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  if (/^https?:\/\/(www\.)?dropbox\.com\//.test(t)) return `${t.split(/[?#]/)[0]}?dl=1`;
  return t;
}

function pickFile(accept: string, kind: "imagem" | "áudio", onLoad: (dataUrl: string) => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.onchange = () => {
    const f = input.files?.[0];
    if (!f) return;
    if (f.size > MAX_SIZE) {
      toast.error(`O ${kind} precisa ter no máximo 2 MB`);
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      onLoad(String(r.result));
      toast.success(`${kind === "imagem" ? "Imagem" : "Áudio"} carregado — toque em Salvar`);
    };
    r.readAsDataURL(f);
  };
  input.click();
}

export function ManualEditor() {
  const current = useManual();
  const save = useSaveOverride();
  const qc = useQueryClient();
  const [rows, setRows] = useState<ManualSection[]>([]);
  useEffect(() => {
    setRows(current);
  }, [current]);
  const upd = (i: number, p: Partial<ManualSection>) =>
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const n = [...r];
      const j = i + d;
      if (j < 0 || j >= n.length) return r;
      const t = n[i]!;
      n[i] = n[j]!;
      n[j] = t;
      return n;
    });
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Separe parágrafos com uma linha em branco. Em cada seção você pode anexar uma imagem, um
        áudio ou um vídeo do YouTube.
      </p>
      {rows.map((s, i) => (
        <div key={s.id} className="space-y-2 rounded-xl border border-border p-3">
          <div className="flex gap-1">
            <Input value={s.title} onChange={(e) => upd(i, { title: e.target.value })} />
            <Button size="icon" variant="ghost" onClick={() => move(i, -1)}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => move(i, 1)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() =>
                confirm("Remover seção?") && setRows((r) => r.filter((_, j) => j !== i))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <textarea
            value={s.body}
            onChange={(e) => upd(i, { body: e.target.value })}
            rows={8}
            className="w-full rounded-md border border-input bg-background p-2 text-sm text-foreground"
          />

          <div className="space-y-2 rounded-lg border border-dashed border-border p-2">
            <Label className="text-xs">Mídia da seção (opcional)</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => pickFile("image/*", "imagem", (d) => upd(i, { image: d }))}
              >
                <ImagePlus className="h-4 w-4" /> Imagem
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => pickFile("audio/*", "áudio", (d) => upd(i, { audio: d }))}
              >
                <Music className="h-4 w-4" /> Áudio
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <LinkIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Input
                value={s.audio && s.audio.startsWith("data:") ? "" : (s.audio ?? "")}
                placeholder="Link de áudio (https://…)"
                onChange={(e) => upd(i, { audio: e.target.value.trim() || null })}
                onBlur={(e) => upd(i, { audio: audioLink(e.target.value) || null })}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Cole um link do Google Drive, Dropbox ou qualquer endereço direto de áudio (.mp3,
              .m4a). No Drive, o arquivo precisa estar com acesso “Qualquer pessoa com o link”.
            </p>
            {s.image && (
              <div className="space-y-1">
                <img src={s.image} alt="" className="max-h-40 rounded-lg" />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => upd(i, { image: null })}
                >
                  Remover imagem
                </Button>
              </div>
            )}
            {s.audio && (
              <div className="space-y-1">
                <audio controls src={s.audio} className="w-full" />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => upd(i, { audio: null })}
                >
                  Remover áudio
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Youtube className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Input
                value={s.video ?? ""}
                placeholder="Link do vídeo no YouTube (opcional)"
                onChange={(e) => upd(i, { video: e.target.value.trim() || null })}
              />
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() =>
            setRows((r) => [...r, { id: crypto.randomUUID(), title: "Nova seção", body: "" }])
          }
        >
          <Plus className="h-4 w-4" /> Seção
        </Button>
        <Button
          onClick={async () => {
            const norm = rows.map((s) => ({
              ...s,
              audio: s.audio && !s.audio.startsWith("data:") ? audioLink(s.audio) || null : s.audio,
            }));
            const bad = norm.find((s) => s.video && !youtubeId(s.video));
            if (bad) {
              toast.error(`O vídeo da seção "${bad.title}" não é um link válido do YouTube.`);
              return;
            }
            try {
              await save("manual", norm);
              toast.success("Manual salvo");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Salvar
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            if (!confirm("Voltar ao manual original?")) return;
            try {
              await resetOverride("manual");
              await qc.invalidateQueries({ queryKey: ["override", "manual"] });
              toast.success("Restaurado");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Restaurar original
        </Button>
      </div>
    </div>
  );
}
