import { useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mediaUploadReady, uploadMedia } from "@/lib/media-upload";

/**
 * Adds a picture: the file goes to the group's own file store and what is kept is the link it
 * gives back, so the leader never has to find an address anywhere. If the store is not set up
 * yet, an address can still be pasted, so the panel is never left with no way to set a picture.
 */
export function ImagePicker({
  value,
  label,
  onChange,
}: {
  value: string;
  /** Said to someone who cannot see the screen, e.g. "Imagem do topo de Romanos". */
  label: string;
  onChange: (url: string) => void;
}) {
  const [sending, setSending] = useState(false);
  const ready = mediaUploadReady();

  const send = async (file: File | undefined) => {
    if (!file) return;
    setSending(true);
    try {
      onChange(await uploadMedia(file));
      toast.success("Imagem adicionada. Agora é só salvar.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-2">
      {value && (
        <img
          src={value}
          alt=""
          className="h-28 w-auto max-w-full rounded-lg border border-border object-contain"
        />
      )}
      {ready && (
        <Input
          type="file"
          accept="image/*"
          aria-label={value ? `Trocar a imagem: ${label}` : `Adicionar imagem: ${label}`}
          disabled={sending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            void send(file);
          }}
        />
      )}
      {!ready && (
        <Input
          aria-label={`Endereço da imagem: ${label}`}
          placeholder="Cole o endereço da imagem (https://…)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {sending && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ImagePlus className="h-3.5 w-3.5" /> Enviando a imagem…
        </p>
      )}
      {value && !sending && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange("")}>
          Tirar a imagem
        </Button>
      )}
    </div>
  );
}
