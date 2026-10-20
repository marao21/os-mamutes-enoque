import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useSaveOverride } from "@/lib/overrides";
import { useMissions, useMissionsPopup, type MissionsPopupContent } from "@/lib/missions";

export function MissionsEditor() {
  const { content, isLoading, isError } = useMissions();
  const [draft, setDraft] = useState(content);
  const [saving, setSaving] = useState(false);
  const save = useSaveOverride();
  useEffect(() => {
    setDraft(content);
  }, [
    content.title,
    content.body,
    content.pix,
    content.monthly,
    content.yearly,
    content.invitation,
    content.cardImage,
  ]);
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="missions-title">Título de Missões</Label>
        <Input
          id="missions-title"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="missions-body">Texto de Missões</Label>
        <Textarea
          id="missions-body"
          value={draft.body}
          onChange={(e) => setDraft({ ...draft, body: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="missions-monthly">Contribuição mensal</Label>
          <Input
            id="missions-monthly"
            value={draft.monthly}
            onChange={(e) => setDraft({ ...draft, monthly: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="missions-yearly">Contribuição anual</Label>
          <Input
            id="missions-yearly"
            value={draft.yearly}
            onChange={(e) => setDraft({ ...draft, yearly: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="missions-invitation">Chamada para contribuir</Label>
        <Input
          id="missions-invitation"
          value={draft.invitation}
          onChange={(e) => setDraft({ ...draft, invitation: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="missions-card-image">Imagem do card da Home (link)</Label>
        <Input
          id="missions-card-image"
          value={draft.cardImage}
          onChange={(e) => setDraft({ ...draft, cardImage: e.target.value })}
          placeholder="https://…"
        />
        {draft.cardImage.trim() && (
          <img
            src={draft.cardImage}
            alt="Prévia da imagem do card"
            className="h-24 w-24 rounded-md object-contain"
          />
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="missions-pix">Pix copia e cola de Missões</Label>
        <Textarea
          id="missions-pix"
          className="min-h-32 break-all font-mono"
          value={draft.pix}
          onChange={(e) => setDraft({ ...draft, pix: e.target.value })}
        />
      </div>
      {isError && (
        <p role="alert" className="text-destructive">
          Não foi possível carregar Missões. Reabra esta edição para tentar novamente.
        </p>
      )}
      <Button
        disabled={isLoading || isError || saving || !draft.pix.trim() || !draft.title.trim()}
        onClick={async () => {
          setSaving(true);
          try {
            await save("missions", { ...draft, title: draft.title.trim(), pix: draft.pix.trim() });
            toast.success("Missões salvas");
          } catch {
            toast.error("Não foi possível salvar Missões. Tente novamente.");
          } finally {
            setSaving(false);
          }
        }}
      >
        <Save className="h-4 w-4" /> {saving ? "Salvando…" : "Salvar Missões"}
      </Button>
      <MissionsPopupEditor />
    </div>
  );
}

function MissionsPopupEditor() {
  const { content, isLoading } = useMissionsPopup();
  const [draft, setDraft] = useState<MissionsPopupContent>(content);
  const [saving, setSaving] = useState(false);
  const save = useSaveOverride();
  useEffect(() => {
    setDraft(content);
  }, [content.enabled, content.title, content.body, content.yes, content.go]);
  return (
    <div className="space-y-4 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Popup mensal de Missões</p>
          <p className="text-sm text-muted-foreground">
            Aparece uma vez por mês na Home perguntando se a pessoa já contribuiu.
          </p>
        </div>
        <Switch
          checked={draft.enabled}
          onCheckedChange={(enabled) => setDraft({ ...draft, enabled })}
          aria-label="Ativar popup mensal de Missões"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mp-title">Pergunta do popup</Label>
        <Input
          id="mp-title"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mp-body">Texto do popup</Label>
        <Textarea
          id="mp-body"
          value={draft.body}
          onChange={(e) => setDraft({ ...draft, body: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="mp-go">Botão de contribuir</Label>
          <Input
            id="mp-go"
            value={draft.go}
            onChange={(e) => setDraft({ ...draft, go: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mp-yes">Botão de quem já contribuiu</Label>
          <Input
            id="mp-yes"
            value={draft.yes}
            onChange={(e) => setDraft({ ...draft, yes: e.target.value })}
          />
        </div>
      </div>
      <Button
        disabled={isLoading || saving || !draft.title.trim()}
        onClick={async () => {
          setSaving(true);
          try {
            await save("missions_popup", { ...draft, title: draft.title.trim() });
            toast.success("Popup de Missões salvo");
          } catch {
            toast.error("Não foi possível salvar o popup. Tente novamente.");
          } finally {
            setSaving(false);
          }
        }}
      >
        <Save className="h-4 w-4" /> {saving ? "Salvando…" : "Salvar popup"}
      </Button>
    </div>
  );
}
