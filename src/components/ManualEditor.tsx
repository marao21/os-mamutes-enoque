import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resetOverride, useSaveOverride } from "@/lib/overrides";
import { useManual, type ManualSection } from "@/lib/manual";

export function ManualEditor() {
  const current = useManual();
  const save = useSaveOverride();
  const qc = useQueryClient();
  const [rows, setRows] = useState<ManualSection[]>([]);
  useEffect(() => { setRows(current); }, [current]);
  const upd = (i: number, p: Partial<ManualSection>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, d: number) => setRows((r) => {
    const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r;
    const t = n[i]!; n[i] = n[j]!; n[j] = t; return n;
  });
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">Separe parágrafos com uma linha em branco.</p>
      {rows.map((s, i) => (
        <div key={s.id} className="space-y-2 rounded-xl border border-border p-3">
          <div className="flex gap-1">
            <Input value={s.title} onChange={(e) => upd(i, { title: e.target.value })} />
            <Button size="icon" variant="ghost" onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => confirm("Remover seção?") && setRows((r) => r.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <textarea value={s.body} onChange={(e) => upd(i, { body: e.target.value })} rows={8}
            className="w-full rounded-md border border-input bg-background p-2 text-sm text-foreground" />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setRows((r) => [...r, { id: crypto.randomUUID(), title: "Nova seção", body: "" }])}><Plus className="h-4 w-4" /> Seção</Button>
        <Button onClick={async () => { try { await save("manual", rows); toast.success("Manual salvo"); } catch (e) { toast.error((e as Error).message); } }}>Salvar</Button>
        <Button variant="ghost" onClick={async () => {
          if (!confirm("Voltar ao manual original?")) return;
          try { await resetOverride("manual"); await qc.invalidateQueries({ queryKey: ["override", "manual"] }); toast.success("Restaurado"); } catch (e) { toast.error((e as Error).message); }
        }}>Restaurar original</Button>
      </div>
    </div>
  );
}
