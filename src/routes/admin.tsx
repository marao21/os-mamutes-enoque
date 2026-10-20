import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Page } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/content";
import { Box } from "@/components/admin/shared";
import { ADMIN_GROUPS, resolveAdminSection } from "@/components/admin/sections";

export const Route = createFileRoute("/admin")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: string | undefined; sec?: string | undefined } => {
    const section = resolveAdminSection(s["tab"], s["sec"]);
    return section ? { tab: section.id } : {};
  },
  head: () => ({
    meta: [
      { title: "Painel Admin — Os Mamutes" },
      {
        name: "description",
        content: "Área dos líderes para gerenciar avisos, vídeos, Pix e devocionais.",
      },
      { property: "og:title", content: "Painel Admin — Os Mamutes" },
      { property: "og:description", content: "Gerenciamento do app Os Mamutes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminRoute,
});

type Gate = "loading" | "signed_out" | "not_admin" | "admin";

function AdminRoute() {
  const search = Route.useSearch();
  const [gate, setGate] = useState<Gate>("loading");
  const [noAdmins, setNoAdmins] = useState(false);

  const check = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setGate("signed_out");
    const { data: isAdmin } = await db.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (isAdmin) return setGate("admin");
    const { data: exists } = await db.rpc("admin_exists");
    setNoAdmins(!exists);
    setGate("not_admin");
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  if (gate === "loading")
    return (
      <Page title="Admin">
        <p className="text-muted-foreground">Carregando…</p>
      </Page>
    );

  if (gate === "signed_out")
    return (
      <Page title="Admin">
        <Box title="Área dos líderes">
          <p className="text-sm text-muted-foreground">
            Entre com sua conta para acessar o painel.
          </p>
          <Button asChild className="mt-3 w-full">
            <Link to="/login" search={{ cadastro: false }}>
              Entrar
            </Link>
          </Button>
        </Box>
      </Page>
    );

  if (gate === "not_admin")
    return (
      <Page title="Admin">
        <Box title="Sem permissão">
          {noAdmins ? (
            <>
              <p className="text-sm text-muted-foreground">
                Ainda não existe nenhum administrador. Você pode ser o primeiro.
              </p>
              <Button
                className="mt-3 w-full"
                onClick={async () => {
                  await db.rpc("claim_first_admin");
                  void check();
                }}
              >
                Tornar-me administrador
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sua conta não é administradora. Peça a um líder para liberar seu acesso.
            </p>
          )}
        </Box>
      </Page>
    );

  const section = resolveAdminSection(search.tab, search.sec);
  const signOut = async () => {
    await supabase.auth.signOut();
    setGate("signed_out");
  };

  if (section)
    return (
      <Page title={section.label}>
        <Link
          to="/admin"
          search={{}}
          className="mb-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary"
        >
          <ChevronLeft className="h-4 w-4" /> Painel do Líder
        </Link>
        <header className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <section.Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl uppercase leading-tight text-foreground">
              {section.label}
            </h1>
            <p className="text-sm text-muted-foreground">{section.description}</p>
          </div>
        </header>
        {section.render()}
      </Page>
    );

  return (
    <Page title="Admin">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Área dos líderes
          </p>
          <h1 className="font-display text-3xl uppercase leading-tight text-foreground">
            Painel do Líder
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => void signOut()}>
          <LogOut className="h-4 w-4" /> Sair
        </Button>
      </header>
      <div className="space-y-7">
        {ADMIN_GROUPS.map((group) => (
          <section key={group.title} aria-labelledby={`admin-group-${group.title}`}>
            <h2
              id={`admin-group-${group.title}`}
              className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              {group.title}
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {group.sections.map(({ id, label, description, Icon }) => (
                <Link
                  key={id}
                  to="/admin"
                  search={{ tab: id }}
                  className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-foreground">{label}</span>
                    <span className="block text-xs leading-snug text-muted-foreground">
                      {description}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  );
}
