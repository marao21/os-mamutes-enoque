import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { db, type DevOverride } from "@/lib/content";
import { getDevotionalForDay } from "@/lib/devotionals";
import { Box, fail } from "./shared";

export function DevocionalTab() {
  const today =
    Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000) + 1;
  const [day, setDay] = useState(Math.min(365, today));
  const [f, setF] = useState({ title: "", verse: "", reference: "", body: "", author: "" });
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    db.from("devotional_overrides")
      .select("*")
      .eq("day_of_year", day)
      .maybeSingle()
      .then(({ data }: { data: DevOverride | null }) => {
        const base = getDevotionalForDay(day);
        setCustom(!!data);
        setF(
          data
            ? {
                title: data.title,
                verse: data.verse ?? "",
                reference: data.reference ?? "",
                body: data.body,
                author: data.author ?? "",
              }
            : {
                title: base.title,
                verse: base.verse,
                reference: base.ref,
                body: base.body.join("\n\n"),
                author: base.author,
              },
        );
      });
  }, [day]);

  const date = new Date(new Date().getFullYear(), 0, day).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
  });

  return (
    <Box title="Editar devocional">
      <div className="space-y-2">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Label>Dia do ano (1–365)</Label>
            <Input
              type="number"
              min={1}
              max={365}
              value={day}
              onChange={(e) => setDay(Math.min(365, Math.max(1, Number(e.target.value) || 1)))}
            />
          </div>
          <p className="pb-2 text-sm text-muted-foreground">{date}</p>
        </div>
        <p className="text-xs text-gold">
          {custom
            ? "Texto personalizado pelo líder"
            : "Texto padrão do app — edite e salve para personalizar"}
        </p>
        <Input
          placeholder="Título"
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
        <Textarea
          placeholder="Versículo"
          value={f.verse}
          onChange={(e) => setF({ ...f, verse: e.target.value })}
        />
        <Input
          placeholder="Referência (ex.: João 3:16)"
          value={f.reference}
          onChange={(e) => setF({ ...f, reference: e.target.value })}
        />
        <Textarea
          rows={10}
          placeholder="Texto (deixe uma linha em branco entre parágrafos)"
          value={f.body}
          onChange={(e) => setF({ ...f, body: e.target.value })}
        />
        <Input
          placeholder="Autor"
          value={f.author}
          onChange={(e) => setF({ ...f, author: e.target.value })}
        />
        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={!f.title.trim() || !f.body.trim()}
            onClick={async () => {
              const { error } = await db.from("devotional_overrides").upsert({
                day_of_year: day,
                title: f.title,
                verse: f.verse || null,
                reference: f.reference || null,
                body: f.body,
                author: f.author || null,
              });
              if (!fail(error)) {
                setCustom(true);
                toast.success("Diário da Expedição salvo");
              }
            }}
          >
            Salvar
          </Button>
          {custom && (
            <Button
              variant="outline"
              onClick={async () => {
                if (
                  fail(
                    (await db.from("devotional_overrides").delete().eq("day_of_year", day)).error,
                  )
                )
                  return;
                setDay((d) => d);
                setCustom(false);
                toast.success("Voltou ao texto padrão");
              }}
            >
              Restaurar padrão
            </Button>
          )}
        </div>
      </div>
    </Box>
  );
}
