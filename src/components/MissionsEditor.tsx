import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSaveOverride } from "@/lib/overrides";
import { useMissions } from "@/lib/missions";

export function MissionsEditor() {
  const { content, isLoading, isError } = useMissions();
  const [draft, setDraft] = useState(content);
  const [saving, setSaving] = useState(false);
  const save = useSaveOverride();
  useEffect(() => { setDraft(content); }, [content.title, content.body, content.pix, content.monthly, content.yearly, content.invitation]);
  return <div className="space-y-4">
    <div className="space-y-2"><Label htmlFor="missions-title">Título de Missões</Label><Input id="missions-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
    <div className="space-y-2"><Label htmlFor="missions-body">Texto de Missões</Label><Textarea id="missions-body" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></div>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2"><Label htmlFor="missions-monthly">Contribuição mensal</Label><Input id="missions-monthly" value={draft.monthly} onChange={(e) => setDraft({ ...draft, monthly: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="missions-yearly">Contribuição anual</Label><Input id="missions-yearly" value={draft.yearly} onChange={(e) => setDraft({ ...draft, yearly: e.target.value })} /></div>
    </div>
    <div className="space-y-2"><Label htmlFor="missions-invitation">Chamada para contribuir</Label><Input id="missions-invitation" value={draft.invitation} onChange={(e) => setDraft({ ...draft, invitation: e.target.value })} /></div>
    <div className="space-y-2"><Label htmlFor="missions-pix">Pix copia e cola de Missões</Label><Textarea id="missions-pix" className="min-h-32 break-all font-mono" value={draft.pix} onChange={(e) => setDraft({ ...draft, pix: e.target.value })} /></div>
    {isError && <p role="alert" className="text-destructive">Não foi possível carregar Missões. Reabra esta edição para tentar novamente.</p>}
    <Button disabled={isLoading || isError || saving || !draft.pix.trim() || !draft.title.trim()} onClick={async () => {
      setSaving(true);
      try { await save("missions", { ...draft, title: draft.title.trim(), pix: draft.pix.trim() }); toast.success("Missões salvas"); }
      catch { toast.error("Não foi possível salvar Missões. Tente novamente."); }
      finally { setSaving(false); }
    }}><Save className="h-4 w-4" /> {saving ? "Salvando…" : "Salvar Missões"}</Button>
  </div>;
}