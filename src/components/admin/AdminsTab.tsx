import { useCallback, useEffect, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { db } from "@/lib/content";
import { useServerFn } from "@tanstack/react-start";
import { createAdmin } from "@/lib/admin.functions";
import { listMembros } from "@/lib/membros.functions";
import { isNativeApp } from "@/lib/native";
import { Box, ServerOnlyNotice, fail } from "./shared";

export function AdminsTab() {
  const [rows, setRows] = useState<{ user_id: string; email: string; full_access: boolean }[]>([]);
  const [me, setMe] = useState<{ id: string; full: boolean } | null>(null);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dbEmails, setDbEmails] = useState<string[]>([]);
  const create = useServerFn(createAdmin);
  const list = useServerFn(listMembros);

  // Emails disponíveis no banco, para escolher direto no campo de novo admin.
  useEffect(() => {
    // A sugestão de emails vem de função de servidor, que o app instalado não tem.
    if (isNativeApp()) return;
    list()
      .then((data) => setDbEmails(data.map((r) => r.email)))
      .catch(() => setDbEmails([]));
  }, [list]);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (u.user) {
      const { data: f } = await db.rpc("is_full_admin", { _user_id: u.user.id });
      setMe({ id: u.user.id, full: !!f });
    }
    const { data } = await db.from("user_roles").select("user_id,full_access").eq("role", "admin");
    const list = (data ?? []) as { user_id: string; full_access: boolean }[];
    if (!list.length) return setRows([]);
    const { data: p } = await supabase
      .from("profiles")
      .select("id,email")
      .in(
        "id",
        list.map((r) => r.user_id),
      );
    setRows(
      list.map((r) => ({ ...r, email: p?.find((x) => x.id === r.user_id)?.email ?? r.user_id })),
    );
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const canManage = !!me?.full;

  return (
    <>
      {canManage && isNativeApp() ? (
        <ServerOnlyNotice title="Novo administrador" />
      ) : canManage ? (
        <Box title="Novo administrador">
          <div className="space-y-2">
            <Input
              type="text"
              inputMode="email"
              autoCapitalize="none"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {dbEmails.filter((em) => !rows.some((r) => r.email === em)).length > 0 && (
              <select
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                value=""
                onChange={(e) => {
                  if (e.target.value) setEmail(e.target.value);
                }}
              >
                <option value="">Escolher email do cadastro…</option>
                {dbEmails
                  .filter((em) => !rows.some((r) => r.email === em))
                  .map((em) => (
                    <option key={em} value={em}>
                      {em}
                    </option>
                  ))}
              </select>
            )}
            <p className="text-xs text-muted-foreground">
              Não precisa de senha: a pessoa continua entrando com a mesma senha ou Gmail que já
              cadastrou.
            </p>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={full} onCheckedChange={setFull} />
              {full
                ? "Acesso completo (pode mexer em tudo e gerenciar administradores)"
                : "Acesso comum (não pode adicionar nem excluir administradores)"}
            </label>
            <Button
              className="w-full"
              disabled={busy || !email.trim()}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await create({
                    data: { email, fullAccess: full },
                  });
                  setEmail("");
                  setPw("");
                  setFull(false);
                  toast.success(
                    res.existed
                      ? "Pronto! Esse cadastro agora é administrador (senha mantida)."
                      : "Pronto! Esse cadastro agora é administrador (senha mantida).",
                  );
                  void load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Erro ao adicionar");
                }
                setBusy(false);
              }}
            >
              <Plus className="h-4 w-4" /> Adicionar administrador
            </Button>
          </div>
        </Box>
      ) : (
        <Box title="Administradores">
          <p className="text-sm text-muted-foreground">
            Seu acesso é comum: você pode editar o conteúdo, mas não pode adicionar nem excluir
            administradores.
          </p>
        </Box>
      )}
      <Box title={`Administradores (${rows.length})`}>
        {rows.map((r) => (
          <div key={r.user_id} className="mb-2 rounded-xl border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm text-foreground">
                {r.email}
                {r.user_id === me?.id ? " (você)" : ""}
              </span>
              {canManage && r.user_id !== me?.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Remover admin"
                  onClick={async () => {
                    if (!confirm("Remover este administrador?")) return;
                    fail(
                      (
                        await db
                          .from("user_roles")
                          .delete()
                          .eq("user_id", r.user_id)
                          .eq("role", "admin")
                      ).error,
                    );
                    void load();
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
            <label className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Switch
                checked={r.full_access}
                disabled={!canManage || r.user_id === me?.id}
                onCheckedChange={async (v) => {
                  fail(
                    (
                      await db
                        .from("user_roles")
                        .update({ full_access: v })
                        .eq("user_id", r.user_id)
                        .eq("role", "admin")
                    ).error,
                  );
                  void load();
                }}
              />
              {r.full_access ? "Acesso completo" : "Acesso comum"}
            </label>
          </div>
        ))}
      </Box>
    </>
  );
}
