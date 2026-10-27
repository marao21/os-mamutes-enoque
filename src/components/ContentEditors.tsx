import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BOOKS } from "@/lib/bible";
import { IMAGE_HELP, uploadPageImage, useImageSrc, type StoredImage } from "@/lib/page-image";
import { DEFAULT_STATIONS, useStations, type Station } from "@/lib/radio";
import { PLAN_180_RAW } from "@/lib/plan-data";
import { DEFAULT_ALARM, DEFAULT_MINUTES, type TempoConfig } from "@/lib/prayer-timer";
import {
  TEXT_FIELDS,
  resetOverride,
  moveSeason,
  useOverride,
  usePecadoSeasons,
  usePlanRaw,
  useSaveOverride,
  type PecadoDay,
  type PecadoSeason,
  type PlanRaw,
} from "@/lib/overrides";

function useResetter(key: string) {
  const qc = useQueryClient();
  return async () => {
    if (!confirm("Voltar ao conteúdo original?")) return;
    try {
      await resetOverride(key);
      await qc.invalidateQueries({ queryKey: ["override", key] });
      toast.success("Restaurado");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
}

export function TextsEditor() {
  const { data } = useOverride<Record<string, string>>("texts");
  const save = useSaveOverride();
  const [vals, setVals] = useState<Record<string, string>>({});
  const reset = useResetter("texts");
  useEffect(() => {
    setVals(data ?? {});
  }, [data]);
  return (
    <div className="space-y-5">
      {TEXT_FIELDS.map((t) => (
        <div key={t.tab} className="rounded-xl border border-border bg-card p-3">
          <p className="mb-2 font-display text-lg uppercase text-gold">{t.tab}</p>
          <div className="space-y-2">
            {t.fields.map((f) => (
              <div key={f.key}>
                <Label className="text-xs">{f.label}</Label>
                <Input
                  value={vals[f.key] ?? ""}
                  placeholder={f.def}
                  onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Campo vazio = usa o texto original (mostrado em cinza).
      </p>
      <div className="flex gap-2">
        <Button
          onClick={async () => {
            try {
              await save("texts", vals);
              toast.success("Textos salvos");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Salvar textos
        </Button>
        <Button variant="outline" onClick={reset}>
          Restaurar original
        </Button>
      </div>
    </div>
  );
}

/** Picture at the top of the "Pecado, Aqui Não!" card, in place of the two lines of text. */
function PecadoImageEditor() {
  const { data } = useOverride<StoredImage>("pecado_image");
  const save = useSaveOverride();
  const qc = useQueryClient();
  const { src } = useImageSrc(data?.path, data?.url ?? "");
  const [uploading, setUploading] = useState(false);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      await save("pecado_image", { path: await uploadPageImage(file), alt: "" });
      toast.success("Imagem salva");
    } catch (e) {
      toast.error((e as Error).message || "Não foi possível enviar a imagem.");
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!confirm("Tirar a imagem e voltar a mostrar o texto?")) return;
    try {
      await resetOverride("pecado_image");
      await qc.invalidateQueries({ queryKey: ["override", "pecado_image"] });
      toast.success("Imagem removida");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <p className="font-display text-lg uppercase text-gold">Imagem do topo</p>
      <p className="text-xs text-muted-foreground">
        Com uma imagem aqui, ela aparece no lugar das duas linhas de texto do card. {IMAGE_HELP}
      </p>
      {src && <img src={src} alt="" className="h-auto w-full rounded-lg" />}
      <Input
        type="file"
        aria-label="Escolher a imagem do topo"
        accept="image/png,image/jpeg,image/webp,image/gif"
        disabled={uploading}
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {data && (
        <Button variant="outline" size="sm" onClick={remove}>
          <Trash2 className="h-4 w-4" /> Tirar a imagem
        </Button>
      )}
    </div>
  );
}

export function PecadoEditor() {
  const current = usePecadoSeasons();
  const save = useSaveOverride();
  const [seasons, setSeasons] = useState<PecadoSeason[]>(current);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    setSeasons(current);
  }, [current]);
  const updSeason = (i: number, p: Partial<PecadoSeason>) =>
    setSeasons(seasons.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (i: number, d: number) => {
    setSeasons(moveSeason(seasons, i, i + d));
    setOpen(i + d);
  };
  const moveTo = (i: number, pos: number) => {
    setSeasons(moveSeason(seasons, i, pos));
    setOpen(pos);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Cada temporada aparece como um botão na aba Pecado, Aqui Não!. Toque em uma temporada para
        editar o nome e os dias dela.
      </p>
      <p className="text-xs text-muted-foreground">
        A primeira temporada da lista é a que abre primeiro na aba e conta no card da Home.
      </p>
      <PecadoImageEditor />
      {seasons.map((s, i) => (
        <div key={s.id} className="rounded-xl border border-border bg-card">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 p-3 text-left"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
          >
            <span>
              <span className="block font-display text-lg uppercase text-gold">
                {s.name || "Sem nome"}
              </span>
              <span className="text-xs text-muted-foreground">{s.days.length} dias</span>
            </span>
            <ChevronDown className={`h-5 w-5 transition-transform ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && (
            <div className="space-y-3 border-t border-border p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Nome da temporada (aparece no botão)</Label>
                  <Input value={s.name} onChange={(e) => updSeason(i, { name: e.target.value })} />
                </div>
                <div>
                  <Label className="text-xs">Subtítulo (opcional)</Label>
                  <Input
                    value={s.subtitle ?? ""}
                    placeholder="ex.: 3ª temporada"
                    onChange={(e) => updSeason(i, { subtitle: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Posição:</span>
                <Select
                  value={String(i + 1)}
                  onValueChange={(v) => moveTo(i, Number(v) - 1)}
                >
                  <SelectTrigger className="h-9 w-auto text-xs" aria-label="Posição da temporada">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {seasons.map((_, j) => (
                      <SelectItem key={j} value={String(j + 1)}>
                        {j + 1}ª posição
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ChevronDown className="h-4 w-4 rotate-180" /> Subir
                </Button>
                <Button variant="outline" size="sm" disabled={i === seasons.length - 1} onClick={() => move(i, 1)}>
                  <ChevronDown className="h-4 w-4" /> Descer
                </Button>
                {i !== 0 && (
                  <Button variant="outline" size="sm" onClick={() => move(i, -i)}>
                    Tornar a primeira
                  </Button>
                )}
              </div>
              <PecadoDaysEditor days={s.days} onChange={(days) => updSeason(i, { days })} />
              <Button
                variant="outline"
                className="text-destructive"
                onClick={() => {
                  if (seasons.length === 1) {
                    toast.error("Precisa ter pelo menos uma temporada");
                    return;
                  }
                  if (!confirm(`Apagar a temporada "${s.name}"?`)) return undefined;
                  setSeasons(seasons.filter((_, j) => j !== i));
                  setOpen(null);
                }}
              >
                <Trash2 className="h-4 w-4" /> Apagar temporada
              </Button>
            </div>
          )}
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() => {
          setSeasons([
            { id: `t${Date.now().toString(36)}`, name: "Nova temporada", days: [] },
            ...seasons,
          ]);
          setOpen(0);
        }}
      >
        <Plus className="h-4 w-4" /> Nova temporada
      </Button>
      <Button
        className="w-full"
        onClick={async () => {
          try {
            await save("pecado_seasons", seasons);
            toast.success("Temporadas salvas");
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      >
        Salvar temporadas
      </Button>
    </div>
  );
}

function PecadoDaysEditor({
  days,
  onChange,
}: {
  days: PecadoDay[];
  onChange: (d: PecadoDay[]) => void;
}) {
  const upd = (i: number, p: Partial<PecadoDay>) =>
    onChange(days.map((d, j) => (j === i ? { ...d, ...p } : d)));
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-gold bg-card p-3 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Como preencher cada dia</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>
            <b>Referência</b>: o texto que aparece para o membro. Escreva como quiser, ex.:{" "}
            <i>Salmos 4:5-6 / 9-11</i>.
          </li>
          <li>
            <b>Livro, Capítulo e Versículo inicial</b>: para onde o app leva ao tocar no dia. No
            exemplo acima: Livro <i>Salmos</i>, Capítulo <i>4</i>, Versículo <i>5</i>.
          </li>
          <li>
            <b>Tema</b>: o título curto do dia (ex.: <i>Paz para dormir</i>).
          </li>
          <li>
            <b>Vídeo</b> (opcional): link do YouTube, Instagram, Vimeo, Google Drive, Facebook,
            TikTok ou arquivo mp4. Aparece em cima do dia e toca dentro do app.
          </li>
        </ul>
      </div>
      {days.map((d, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gold">Dia {i + 1}</span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover dia"
              onClick={() => onChange(days.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Referência</Label>
              <Input value={d.ref} onChange={(e) => upd(i, { ref: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Tema</Label>
              <Input value={d.tema} onChange={(e) => upd(i, { tema: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Livro</Label>
              <select
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={d.book ?? 44}
                onChange={(e) => upd(i, { book: Number(e.target.value), chapter: 1, verse: 1 })}
              >
                {BOOKS.map(({ pt: name }, bi) => (
                  <option key={bi} value={bi}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Capítulo</Label>
              <Input
                type="number"
                min={1}
                max={BOOKS[d.book ?? 44]?.ch ?? 150}
                value={d.chapter}
                onChange={(e) => upd(i, { chapter: Math.max(1, Number(e.target.value) || 1) })}
              />
            </div>
            <div>
              <Label className="text-xs">Versículo inicial</Label>
              <Input
                type="number"
                min={1}
                value={d.verse}
                onChange={(e) => upd(i, { verse: Math.max(1, Number(e.target.value) || 1) })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Vídeo (YouTube ou outro link, opcional)</Label>
              <Input
                type="url"
                inputMode="url"
                placeholder="https://youtube.com/…"
                value={d.video ?? ""}
                onChange={(e) => upd(i, { video: e.target.value.trim() })}
              />
            </div>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange([...days, { ref: "", chapter: 1, tema: "", verse: 1, book: days.at(-1)?.book ?? 44 }])
        }
      >
        <Plus className="h-4 w-4" /> Adicionar dia
      </Button>
    </div>
  );
}

export function PlanEditor() {
  const current = usePlanRaw();
  const save = useSaveOverride();
  const reset = useResetter("plan180");
  const [plan, setPlan] = useState<PlanRaw>(current);
  const [day, setDay] = useState(1);
  useEffect(() => {
    setPlan(current);
  }, [current]);
  const d = plan[day - 1]!;
  const updDay = (p: Partial<PlanRaw[number]>) =>
    setPlan(plan.map((x, j) => (j === day - 1 ? { ...x, ...p } : x)));
  const updSeg = (k: number, idx: 0 | 1 | 2, v: number) =>
    updDay({
      s: d.s.map((seg, j) =>
        j === k ? (seg.map((n, m) => (m === idx ? v : n)) as [number, number, number]) : seg,
      ),
    });
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Edite o plano de 180 dias. Os planos de 90 dias e 1 ano são montados automaticamente a
        partir dele.
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={day <= 1} onClick={() => setDay(day - 1)}>
          ‹
        </Button>
        <Label className="text-sm">Dia</Label>
        <Input
          className="w-24"
          type="number"
          min={1}
          max={180}
          value={day}
          onChange={(e) => setDay(Math.min(180, Math.max(1, Number(e.target.value) || 1)))}
        />
        <span className="text-xs text-muted-foreground">de 180</span>
        <Button variant="outline" size="sm" disabled={day >= 180} onClick={() => setDay(day + 1)}>
          ›
        </Button>
      </div>
      <div className="rounded-xl border border-border bg-card p-3 space-y-3">
        <div>
          <Label className="text-xs">Nome do dia</Label>
          <Input value={d.label} onChange={(e) => updDay({ label: e.target.value })} />
        </div>
        {d.s.map(([b, a, z], k) => (
          <div key={k} className="grid grid-cols-[1fr_70px_70px_auto] items-end gap-2">
            <div>
              <Label className="text-xs">Livro</Label>
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                value={b}
                onChange={(e) => updSeg(k, 0, Number(e.target.value))}
              >
                {BOOKS.map((bk, i) => (
                  <option key={i} value={i}>
                    {bk.pt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">De</Label>
              <Input
                type="number"
                min={1}
                max={BOOKS[b]!.ch}
                value={a}
                onChange={(e) => updSeg(k, 1, Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <Label className="text-xs">Até</Label>
              <Input
                type="number"
                min={a}
                max={BOOKS[b]!.ch}
                value={z}
                onChange={(e) =>
                  updSeg(k, 2, Math.max(a, Math.min(BOOKS[b]!.ch, Number(e.target.value) || a)))
                }
              />
            </div>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover trecho"
              disabled={d.s.length <= 1}
              onClick={() => updDay({ s: d.s.filter((_, j) => j !== k) })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => updDay({ s: [...d.s, [0, 1, 1]] })}>
          <Plus className="h-4 w-4" /> Adicionar trecho
        </Button>
      </div>
      <div className="flex gap-2">
        <Button
          onClick={async () => {
            try {
              await save("plan180", plan);
              toast.success("Plano salvo");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Salvar plano
        </Button>
        <Button variant="outline" onClick={reset}>
          Restaurar original
        </Button>
      </div>
      {plan === PLAN_180_RAW && (
        <p className="text-xs text-muted-foreground">Usando o plano original.</p>
      )}
    </div>
  );
}

export function RadioEditor() {
  const current = useStations();
  const save = useSaveOverride();
  const reset = useResetter("radios");
  const [list, setList] = useState<Station[]>(current);
  useEffect(() => {
    setList(current);
  }, [current]);
  const upd = (i: number, p: Partial<Station>) =>
    setList(list.map((s, j) => (j === i ? { ...s, ...p } : s)));
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Coloque o nome e o link do player da rádio (links .m3u8, /listen, /live etc.).
      </p>
      {list.map((s, i) => (
        <div key={s.id} className="rounded-xl border border-border bg-card p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Input
              value={s.name}
              placeholder="Nome da rádio"
              onChange={(e) => upd(i, { name: e.target.value })}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover rádio"
              onClick={() => setList(list.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Input
            value={s.url}
            placeholder="https://…"
            onChange={(e) => upd(i, { url: e.target.value.trim() })}
          />
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() => setList([...list, { id: crypto.randomUUID(), name: "", url: "" }])}
      >
        <Plus className="h-4 w-4" /> Adicionar rádio
      </Button>
      <div className="flex gap-2">
        <Button
          onClick={async () => {
            const clean = list.filter((s) => s.name.trim() && /^https:\/\//.test(s.url));
            if (clean.length !== list.length) {
              toast.error("Cada rádio precisa de nome e link começando com https://");
              return;
            }
            try {
              await save("radios", clean);
              toast.success("Rádios salvas");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Salvar rádios
        </Button>
        <Button variant="outline" onClick={reset}>
          Restaurar original ({DEFAULT_STATIONS.length})
        </Button>
      </div>
    </div>
  );
}

export function TempoEditor() {
  const { data } = useOverride<TempoConfig>("tempo");
  const save = useSaveOverride();
  const reset = useResetter("tempo");
  const [mins, setMins] = useState<number[]>(DEFAULT_MINUTES);
  const [audio, setAudio] = useState<string | null>(null);
  useEffect(() => {
    setMins(data?.minutes?.length ? data.minutes : DEFAULT_MINUTES);
    setAudio(data?.audio ?? null);
  }, [data]);
  const pick = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("audio/")) {
      toast.error("Escolha um arquivo de áudio (mp3, m4a, wav)");
      return;
    }
    if (f.size > 2_000_000) {
      toast.error("O áudio precisa ter no máximo 2 MB");
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      setAudio(String(r.result));
      toast.success("Áudio carregado — toque em Salvar");
    };
    r.readAsDataURL(f);
  };
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-3 space-y-2">
        <p className="font-display text-lg uppercase text-gold">Tempos (minutos)</p>
        {mins.map((m, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={600}
              value={m}
              onChange={(e) =>
                setMins(
                  mins.map((x, j) => (j === i ? Math.max(1, Number(e.target.value) || 1) : x)),
                )
              }
            />
            <span className="text-xs text-muted-foreground">min</span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover tempo"
              disabled={mins.length <= 1}
              onClick={() => setMins(mins.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setMins([...mins, 20])}>
          <Plus className="h-4 w-4" /> Adicionar tempo
        </Button>
      </div>
      <div className="rounded-xl border border-border bg-card p-3 space-y-2">
        <p className="font-display text-lg uppercase text-gold">Áudio do alarme</p>
        <p className="text-xs text-muted-foreground">
          {audio
            ? "Usando áudio personalizado."
            : 'Usando o áudio original "O tempo de oração terminou".'}
        </p>
        <audio controls src={audio || DEFAULT_ALARM} className="w-full" />
        <Input type="file" accept="audio/*" onChange={(e) => pick(e.target.files?.[0])} />
        {audio && (
          <Button variant="outline" size="sm" onClick={() => setAudio(null)}>
            Voltar ao áudio original
          </Button>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          onClick={async () => {
            try {
              await save("tempo", { minutes: [...mins].sort((a, b) => a - b), audio });
              toast.success("Tempo com Deus salvo");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Salvar
        </Button>
        <Button variant="outline" onClick={reset}>
          Restaurar original
        </Button>
      </div>
    </div>
  );
}
