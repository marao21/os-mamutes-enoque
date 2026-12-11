import { type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-3 font-display text-lg uppercase text-foreground">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Partes do painel que dependem de função de servidor (chave secreta do Supabase)
 * e por isso não funcionam dentro do app instalado, que roda sem servidor.
 */
export function ServerOnlyNotice({ title }: { title: string }) {
  return (
    <Box title={title}>
      <p className="text-sm text-muted-foreground">
        Esta parte do painel ainda só funciona no site: abra o endereço dos Mamutes no navegador do
        computador ou do celular para usá-la. Todo o resto do painel funciona normalmente aqui no
        app.
      </p>
    </Box>
  );
}

export function fail(error: { message: string } | null) {
  if (error) {
    toast.error(error.message);
    return true;
  }
  return false;
}

export function Row({
  title,
  sub,
  published,
  onToggle,
  onDelete,
  bare,
}: {
  title: string;
  sub?: string | null;
  published: boolean;
  onToggle: (p: boolean) => void;
  onDelete: () => void;
  bare?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-2 ${bare ? "" : "mb-2 rounded-xl border border-border p-3"}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">{title}</p>
        {sub && <p className="line-clamp-2 text-xs text-muted-foreground">{sub}</p>}
        <label className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={published} onCheckedChange={onToggle} />{" "}
          {published ? "Publicado" : "Oculto"}
        </label>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Excluir"
        onClick={() => {
          if (confirm("Excluir?")) onDelete();
        }}
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}
