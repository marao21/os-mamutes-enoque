import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { listMembros, type MembroRow } from "@/lib/membros.functions";
import { isNativeApp } from "@/lib/native";
import { Box, ServerOnlyNotice } from "./shared";

export function MembrosTab() {
  const [rows, setRows] = useState<MembroRow[]>([]);
  const [loading, setLoading] = useState(true);
  const list = useServerFn(listMembros);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await list();
      setRows(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível carregar os cadastros");
      setRows([]);
    }
    setLoading(false);
  }, [list]);

  useEffect(() => {
    if (isNativeApp()) return;
    void load();
  }, [load]);

  if (isNativeApp()) return <ServerOnlyNotice title="Cadastros" />;

  return (
    <Box title={`Cadastros (${rows.length})`}>
      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum cadastro encontrado.</p>
      ) : (
        rows.map((r) => (
          <div key={r.id} className="mb-2 rounded-xl border border-border p-3">
            <p className="truncate text-sm font-semibold text-foreground">{r.nome}</p>
            <p className="truncate text-sm text-muted-foreground">{r.email}</p>
            {r.criado_em && (
              <p className="mt-1 text-xs text-muted-foreground">
                Cadastrado em {new Date(r.criado_em).toLocaleDateString("pt-BR")}
              </p>
            )}
          </div>
        ))
      )}
      <div className="mt-2 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => void load()} disabled={loading}>
          Atualizar
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          disabled={!rows.length}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(rows.map((r) => r.email).join(", "));
              toast.success("Emails copiados");
            } catch {
              toast.error("Não foi possível copiar os emails");
            }
          }}
        >
          Copiar emails
        </Button>
      </div>
    </Box>
  );
}
