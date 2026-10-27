import { useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { mediaUploadReady, uploadMedia } from "@/lib/media-upload";

/**
 * Sends a picture or video and fills the link field beside it, so the leader does not have to
 * host the file somewhere first. A link from anywhere else can still be pasted by hand.
 */
export function MediaUpload({
  accept,
  label,
  onLink,
}: {
  accept: string;
  /** Said to someone who cannot see the screen, e.g. "Enviar a imagem do topo". */
  label: string;
  onLink: (link: string) => void;
}) {
  const [sending, setSending] = useState(false);
  if (!mediaUploadReady()) return null;

  return (
    <div className="space-y-1">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Upload className="h-3.5 w-3.5" /> Ou envie do seu aparelho e o link é preenchido sozinho:
      </p>
      <Input
        type="file"
        accept={accept}
        aria-label={label}
        disabled={sending}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setSending(true);
          try {
            onLink(await uploadMedia(file));
            toast.success("Enviado — o link foi preenchido. Agora é só salvar.");
          } catch (error) {
            toast.error((error as Error).message);
          } finally {
            setSending(false);
          }
        }}
      />
      {sending && <p className="text-xs text-muted-foreground">Enviando… pode demorar um pouco.</p>}
    </div>
  );
}
