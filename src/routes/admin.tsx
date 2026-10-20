import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Megaphone,
  PlayCircle,
  HandCoins,
  BookOpen,
  Users,
  LogOut,
  FileText,
  Mail,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Page } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db } from "@/lib/content";
import { SystemPagesEditor } from "@/components/SystemPagesEditor";
import { OriginalContentEditor } from "@/components/OriginalContentEditor";
import { Box } from "@/components/admin/shared";
import { AvisosTab } from "@/components/admin/AvisosTab";
import { VideosTab } from "@/components/admin/VideosTab";
import { PaginasTab } from "@/components/admin/PaginasTab";
import { PixTab } from "@/components/admin/PixTab";
import { DevocionalTab } from "@/components/admin/DevocionalTab";
import { MembrosTab } from "@/components/admin/MembrosTab";
import { AdminsTab } from "@/components/admin/AdminsTab";

const ADMIN_TABS = [
  "sistema",
  "avisos",
  "videos",
  "pix",
  "devocional",
  "paginas",
  "admins",
  "membros",
];

export const Route = createFileRoute("/admin")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: string | undefined; sec?: string | undefined } => ({
    tab: typeof s["tab"] === "string" && ADMIN_TABS.includes(s["tab"]) ? s["tab"] : undefined,
    sec: typeof s["sec"] === "string" ? s["sec"] : undefined,
  }),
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

  return (
    <Page title="Admin">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl uppercase text-foreground">Painel do Líder</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await supabase.auth.signOut();
            setGate("signed_out");
          }}
        >
          <LogOut className="h-4 w-4" /> Sair
        </Button>
      </div>
      <Tabs defaultValue={search.tab ?? "sistema"}>
        <TabsList className="grid h-auto w-full grid-cols-4 gap-1 sm:grid-cols-8">
          <TabsTrigger value="sistema" aria-label="Editar abas" title="Editar abas">
            <FileText className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="avisos" aria-label="Avisos">
            <Megaphone className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="videos" aria-label="Vídeos">
            <PlayCircle className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="pix" aria-label="Oferta">
            <HandCoins className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="devocional" aria-label="Diário da Expedição">
            <BookOpen className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="paginas" aria-label="Páginas">
            <FileText className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="admins" aria-label="Administradores">
            <Users className="h-4 w-4" />
          </TabsTrigger>
          <TabsTrigger value="membros" aria-label="Membros">
            <Mail className="h-4 w-4" />
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sistema">
          <SystemPagesEditor />
          <div className="mt-8 border-t border-border pt-6">
            <h2 className="mb-3 font-display text-xl uppercase text-foreground">
              Conteúdo original das abas
            </h2>
            <OriginalContentEditor initial={search.sec} />
          </div>
        </TabsContent>
        <TabsContent value="avisos">
          <AvisosTab />
        </TabsContent>
        <TabsContent value="videos">
          <VideosTab />
        </TabsContent>
        <TabsContent value="pix">
          <PixTab />
        </TabsContent>
        <TabsContent value="devocional">
          <DevocionalTab />
        </TabsContent>
        <TabsContent value="paginas">
          <PaginasTab />
        </TabsContent>
        <TabsContent value="admins">
          <AdminsTab />
        </TabsContent>
        <TabsContent value="membros">
          <MembrosTab />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
