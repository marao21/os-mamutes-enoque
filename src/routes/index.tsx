import { useTexts } from "@/lib/overrides";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  ChevronRight,
  CalendarDays,
  TrendingUp,
  Globe,
  Images,
  Megaphone,
  Music,
  ShoppingBag,
  BookMarked,
  HandCoins,
  ShieldCheck,
  Timer,
  Radio,
  FileText,
} from "lucide-react";
import { useMissions } from "@/lib/missions";
import { useCustomPages } from "@/lib/content";
import { usePecadoDays } from "@/lib/overrides";
import { useEffect, useState } from "react";
import { Fragment } from "react";
import { Page } from "@/components/Shell";
import { HomeFeed, Avisos } from "@/components/HomeFeed";
import { MissionsPopup } from "@/components/MissionsPopup";
import { planName } from "@/lib/bible";
import { DEVOTIONALS, useStore } from "@/lib/store";
import { defaultSystemPage, normalizeHomeSections, useSystemPage } from "@/lib/system-pages";
import { SystemPageContent } from "@/components/SystemPageContent";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Os Mamutes — Desafio Bíblico 180 Dias" },
      {
        name: "description",
        content: "Check-in diário, progresso e devocional dos Mamutes da Igreja Batista Belém.",
      },
      { property: "og:title", content: "Os Mamutes — Desafio Bíblico 180 Dias" },
      { property: "og:description", content: "Leia a Bíblia inteira em 180 dias com os irmãos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  const { done, plan, currentDay, kind, days } = useStore();
  const tx = useTexts();
  const today = plan[currentDay - 1];
  const doneCount = plan.filter((d) => done.has(d.day)).length;
  const pct = plan.length ? Math.round((doneCount / plan.length) * 100) : 0;
  const pages = useCustomPages();
  const dev = DEVOTIONALS[0];
  const { data } = useSystemPage("home");
  const content = data ?? defaultSystemPage("home");
  const { content: missions } = useMissions();

  return (
    <Page title="Home">
      {content.show_announcements && <Avisos />}
      <MissionsPopup />
      <SystemPageContent page={content}>
        <div className="home-grid grid grid-cols-2 gap-3">
          {normalizeHomeSections(content.home_sections)
            .filter((section) => section.visible)
            .map((section) => (
              <Fragment key={section.id}>
                {section.id === "reading" && today && (
                  <Link
                    to="/biblia"
                    search={{ day: currentDay }}
                    className="home-tile home-reading-tile block bg-hero transition-colors hover:border-primary"
                  >
                    <CalendarDays className="home-tile-icon text-primary" />
                    <p className="text-xs font-semibold uppercase text-gold">Desafio Bíblico</p>
                    <p className="text-xs text-muted-foreground">
                      Dia {currentDay} de {plan.length}
                      {done.has(currentDay) && " · lido ✓"}
                    </p>
                    <h2 className="mt-2 font-display text-xl uppercase text-foreground">
                      {today.label}
                    </h2>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {pct}% · {doneCount} de {plan.length} dias
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                      {tx("home_reading_link")} <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                )}

                {section.id === "progress" && (
                  <Link
                    to="/plano"
                    className="home-tile block transition-colors hover:border-primary"
                  >
                    <TrendingUp className="home-tile-icon text-primary" />
                    <p className="text-xs font-semibold uppercase text-gold">Plano de leitura</p>
                    <h3 className="mt-1 font-display text-lg uppercase leading-tight text-foreground">
                      {planName(kind, days)}
                    </h3>
                    <p className="font-display text-3xl text-foreground">{pct}%</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm text-primary">
                      Ver plano ou trocar <ChevronRight className="h-4 w-4 shrink-0" />
                    </span>
                  </Link>
                )}

                {section.id === "devotional" && dev && (
                  <Link to="/devocional" className="home-tile block transition-colors hover:border-primary">
                    <BookOpen className="home-tile-icon text-gold" />
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase text-gold">
                      {tx("home_dev_title")}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-foreground">{dev.title}</h3>
                    <span className="mt-3 inline-flex items-center text-sm text-primary">
                      {tx("home_dev_link")} <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                )}
                {section.id === "feed" && <HomeFeed tiles />}
                {section.id === "biblia" && (
                  <Link to="/biblia" className="home-tile transition-colors hover:border-primary">
                    <BookMarked className="home-tile-icon text-gold" />
                    <h3 className="font-display uppercase text-foreground">Bíblia</h3>
                    <p className="mt-1 text-sm text-muted-foreground">10 versões, também sem internet</p>
                    <span className="inline-flex items-center gap-1 text-sm text-primary">
                      Abrir Bíblia <ChevronRight className="h-4 w-4 shrink-0" />
                    </span>
                  </Link>
                )}
                {section.id === "manual" && (
                  <Link to="/manual" className="home-tile transition-colors hover:border-primary">
                    <BookOpen className="home-tile-icon text-gold" />
                    <p className="text-xs font-semibold uppercase text-gold">Manual do Mamute</p>
                    <h3 className="home-manual-description mt-2 text-lg font-semibold text-foreground">
                      Um guia prático para a manada
                    </h3>
                    <span className="mt-3 inline-flex items-center text-sm text-primary">
                      Abrir manual <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                )}
                {section.id === "missoes" && (
                  <Link
                    to="/missoes"
                    className="home-tile home-missions-tile transition-colors hover:border-primary"
                  >
                    <Globe className="home-tile-icon text-gold" />
                    <h3 className="font-display uppercase text-foreground">{missions.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-gold">
                      {missions.monthly}
                      <br />
                      <span className="font-normal text-muted-foreground">ou {missions.yearly}</span>
                    </p>
                    <span className="inline-flex items-center gap-1 text-sm text-primary">
                      {missions.invitation} <ChevronRight className="h-4 w-4 shrink-0" />
                    </span>
                  </Link>
                )}
                {section.id === "pecado" && <PecadoCard />}
                {section.id in SIMPLE && <SimpleTile {...SIMPLE[section.id]!} />}
                {section.id === "pages" &&
                  pages.map((p) => (
                    <Link
                      key={p.id}
                      to="/p/$slug"
                      params={{ slug: p.slug }}
                      className="home-tile transition-colors hover:border-primary"
                    >
                      <FileText className="home-tile-icon text-gold" />
                      <h3 className="font-display uppercase text-foreground break-words">{p.title}</h3>
                      <span className="mt-auto inline-flex items-center gap-1 text-sm text-primary">
                        Abrir <ChevronRight className="h-4 w-4 shrink-0" />
                      </span>
                    </Link>
                  ))}
              </Fragment>
            ))}
        </div>
      </SystemPageContent>
    </Page>
  );
}

function PecadoCard() {
  const days = usePecadoDays();
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem("mamutes-pecado") ?? "[]"));
    } catch {
      /* ignore */
    }
  }, []);
  return (
    <Link to="/pecado" className="home-tile transition-colors hover:border-primary">
      <ShieldCheck className="home-tile-icon text-gold" />
      <h3 className="font-display uppercase text-foreground">Pecado, Aqui Não!</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {done.length} de {days.length} leituras
      </p>
      <span className="inline-flex items-center gap-1 text-sm text-primary">
        Ver leituras <ChevronRight className="h-4 w-4 shrink-0" />
      </span>
    </Link>
  );
}

type Simple = {
  to: "/galeria" | "/lojinha" | "/oferta" | "/tempo-com-deus" | "/radio" | "/hinos" | "/avisos";
  label: string;
  sub: string;
  cta: string;
  Icon: typeof Globe;
};
const SIMPLE: Record<string, Simple> = {
  avisos: { to: "/avisos", label: "Avisos", sub: "Todos os recados da manada", cta: "Ver avisos", Icon: Megaphone },
  hinos: { to: "/hinos", label: "Hinos", sub: "Harpa, Cantor Cristão e Coletânea", cta: "Abrir hinário", Icon: Music },
  galeria: { to: "/galeria", label: "Galeria", sub: "Fotos e vídeos das expedições", cta: "Ver galeria", Icon: Images },
  lojinha: { to: "/lojinha", label: "Lojinha", sub: "Produtos da manada", cta: "Ver produtos", Icon: ShoppingBag },
  oferta: { to: "/oferta", label: "Oferta", sub: "Contribua com a manada", cta: "Abrir", Icon: HandCoins },
  tempo: { to: "/tempo-com-deus", label: "Tempo com Deus", sub: "Timer de oração", cta: "Começar", Icon: Timer },
  radio: { to: "/radio", label: "Rádio Mamutes", sub: "Ouça agora", cta: "Ouvir", Icon: Radio },
};

function SimpleTile({ to, label, sub, cta, Icon }: Simple) {
  return (
    <Link to={to} className="home-tile transition-colors hover:border-primary">
      <Icon className="home-tile-icon text-gold" />
      <h3 className="font-display uppercase text-foreground">{label}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
      <span className="inline-flex items-center gap-1 text-sm text-primary">
        {cta} <ChevronRight className="h-4 w-4 shrink-0" />
      </span>
    </Link>
  );
}
