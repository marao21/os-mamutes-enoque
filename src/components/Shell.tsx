import { Link, useCanGoBack, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Home,
  CalendarDays,
  HandCoins,
  ShieldCheck,
  BookOpen,
  BookMarked,
  Sun,
  Moon,
  Coffee,
  Palette,
  LogIn,
  LogOut,
  ShieldAlert,
  Menu,
  FileText,
  UserPlus,
  ChevronDown,
  Timer,
  Radio,
  ArrowLeft,
  Globe,
  Images,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useTheme, type Theme } from "@/lib/theme";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCustomPages } from "@/lib/content";
import { systemPageSlug, useSystemPage } from "@/lib/system-pages";
import { SystemPageContent } from "@/components/SystemPageContent";
import { Button } from "@/components/ui/button";

const THEMES: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "claro", label: "Claro", icon: Sun },
  { id: "escuro", label: "Escuro", icon: Moon },
  { id: "sepia", label: "Sépia", icon: Coffee },
  { id: "azul", label: "Azul", icon: Palette },
];

function MenuButton() {
  const [open, setOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const pages = useCustomPages();
  const { theme, setTheme } = useTheme();
  const item =
    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-foreground hover:bg-muted";

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) setUser(session?.user ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsAdmin(false);
    if (user) {
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error }) => {
        if (active) setIsAdmin(!error && data === true);
      });
    }
    return () => {
      active = false;
    };
  }, [user]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Abrir menu"
          title="Menu"
          className="rounded-full border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground"
        >
          <Menu className="h-4 w-4" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80 max-w-full overflow-y-auto bg-card">
        <SheetHeader>
          <SheetTitle className="font-display uppercase">Menu</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-1">
          {TABS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              activeOptions={{ exact: to === "/" }}
              className={item}
              activeProps={{ className: "text-primary" }}
            >
              <Icon className="h-5 w-5" /> {label}
            </Link>
          ))}
          <Link
            to="/tempo-com-deus"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <Timer className="h-5 w-5" /> Tempo com Deus
          </Link>
          <Link
            to="/radio"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <Radio className="h-5 w-5" /> Rádio Mamutes
          </Link>
          <Link
            to="/manual"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <BookOpen className="h-5 w-5" /> Manual do Mamute
          </Link>
          <Link
            to="/missoes"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <Globe className="h-5 w-5" /> Missões
          </Link>
          <Link
            to="/galeria"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <Images className="h-5 w-5" /> Galeria
          </Link>
          <Link
            to="/lojinha"
            onClick={() => setOpen(false)}
            className={item}
            activeProps={{ className: "text-primary" }}
          >
            <ShoppingBag className="h-5 w-5" /> Lojinha
          </Link>
          {pages.length > 0 && (
            <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wider text-gold">
              Mais
            </p>
          )}
          {pages.map((p) => (
            <Link
              key={p.id}
              to="/p/$slug"
              params={{ slug: p.slug }}
              onClick={() => setOpen(false)}
              className={item}
              activeProps={{ className: "text-primary" }}
            >
              <FileText className="h-5 w-5" /> {p.title}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className={`${item} text-gold font-semibold`}
            >
              <ShieldAlert className="h-5 w-5" /> Painel Admin
            </Link>
          )}
        </nav>
        <section className="mt-6 border-t border-border pt-4">
          <h3 className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Conta
          </h3>
          <div className="mt-2 flex flex-col gap-1">
            {user ? (
              <>
                <p
                  className="truncate px-3 py-2 text-sm text-muted-foreground"
                  title={user.email ?? "Conta conectada"}
                >
                  {user.email ?? "Conta conectada"}
                </p>
                <button type="button" onClick={() => void handleLogout()} className={item}>
                  <LogOut className="h-5 w-5" /> Sair
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  search={{ cadastro: false }}
                  onClick={() => setOpen(false)}
                  className={item}
                >
                  <LogIn className="h-5 w-5" /> Login
                </Link>
                <Link
                  to="/login"
                  search={{ cadastro: true }}
                  onClick={() => setOpen(false)}
                  className={item}
                >
                  <UserPlus className="h-5 w-5" /> Criar cadastro
                </Link>
              </>
            )}
          </div>
        </section>
        <section className="mt-6 border-t border-border pt-4">
          <button
            type="button"
            aria-expanded={appearanceOpen}
            onClick={() => setAppearanceOpen((value) => !value)}
            className={`${item} w-full justify-between`}
          >
            <span className="flex items-center gap-3">
              <Palette className="h-5 w-5" /> Aparência
            </span>
            <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
              {THEMES.find(({ id }) => id === theme)?.label}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${appearanceOpen ? "rotate-180" : ""}`}
              />
            </span>
          </button>
          {appearanceOpen && (
            <div className="mt-2 grid grid-cols-2 gap-2" aria-label="Escolha uma cor">
              {THEMES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    setTheme(id);
                    setAppearanceOpen(false);
                  }}
                  aria-pressed={theme === id}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-medium ${theme === id ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground hover:bg-muted"}`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}

const TABS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/plano", label: "Plano", icon: CalendarDays },
  { to: "/biblia", label: "Bíblia", icon: BookMarked },
  { to: "/oferta", label: "Oferta", icon: HandCoins },
  { to: "/pecado", label: "Pecado", icon: ShieldCheck },
  { to: "/devocional", label: "Diário da Expedição", icon: BookOpen },
] as const;

export function Page({ children }: { title: string; kicker?: string; children: ReactNode }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [user, setUser] = useState<User | null>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const slug = systemPageSlug(pathname);
  const { data: content } = useSystemPage(slug === "home" ? undefined : slug);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-6 pt-0 md:max-w-2xl lg:max-w-3xl relative overflow-x-hidden">
      <header className="sticky top-0 z-40 -mx-4 mb-5 flex min-h-16 md:rounded-b-2xl items-center gap-3 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Voltar"
          title="Voltar"
          disabled={!canGoBack && pathname === "/"}
          className="h-11 w-11 shrink-0 text-foreground"
          onClick={() => {
            if (canGoBack) router.history.back();
            else void router.navigate({ to: "/" });
          }}
        >
          <ArrowLeft />
        </Button>
        <img
          src="/mamutes-logo-transparent-256.png"
          alt="Logotipo dos Mamutes"
          className="h-14 w-14 shrink-0 object-contain md:h-16 md:w-16"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl uppercase leading-none text-foreground">Os Mamutes</p>
          <p className="mt-1 text-xs font-semibold uppercase text-gold">Desafio Bíblico</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <MenuButton />
        </div>
      </header>
      <div className="relative z-10">
        {content ? <SystemPageContent page={content}>{children}</SystemPageContent> : children}
      </div>
    </main>
  );
}
