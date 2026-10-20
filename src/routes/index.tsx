import { usePlanRaw, useTexts } from "@/lib/overrides";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Flame,
  BookOpen,
  ChevronRight,
  CalendarDays,
  TrendingUp,
  Globe,
  Images,
  ShoppingBag,
} from "lucide-react";
import { useMissions } from "@/lib/missions";
import { Fragment } from "react";
import { Page } from "@/components/Shell";
import { HomeFeed, Avisos } from "@/components/HomeFeed";
import { MissionsPopup } from "@/components/MissionsPopup";
import { getPlan } from "@/lib/bible";
import { usePlanLength } from "@/lib/plan-choice";
import { CURRENT_DAY, DEVOTIONALS, useStore } from "@/lib/store";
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
  const { done, profiles } = useStore();
  const [len] = usePlanLength();
  const tx = useTexts();
  const PLAN = getPlan(len, usePlanRaw());
  const today = PLAN[Math.min(CURRENT_DAY, len) - 1];
  const pct = Math.round((done.size / len) * 100);
  const me = profiles.find((p) => p.id === "me");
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
                    search={{ day: CURRENT_DAY, plan: len }}
                    className="home-tile home-reading-tile block bg-hero transition-colors hover:border-primary"
                  >
                    <CalendarDays className="home-tile-icon text-primary" />
                    <p className="text-xs font-semibold uppercase text-gold">
                      Dia {CURRENT_DAY} de {len}
                    </p>
                    <h2 className="mt-2 font-display text-xl uppercase text-foreground">
                      {today.label}
                    </h2>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                      {tx("home_reading_link")} <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                )}

                {section.id === "progress" && (
                  <>
                    <Link
                      to="/plano"
                      className="home-tile block transition-colors hover:border-primary"
                    >
                      <TrendingUp className="home-tile-icon text-primary" />
                      <p className="text-xs text-muted-foreground">{tx("home_progress")}</p>
                      <p className="font-display text-3xl text-foreground">{pct}%</p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {done.size} de {len} dias
                      </p>
                    </Link>
                    <Link
                      to="/plano"
                      className="home-tile block transition-colors hover:border-primary"
                    >
                      <Flame className="home-tile-icon text-gold" />
                      <p className="text-xs text-muted-foreground">{tx("home_streak")}</p>
                      <p className="flex items-center gap-1 font-display text-3xl text-foreground">
                        {me?.streak ?? 0}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">{tx("home_streak_sub")}</p>
                    </Link>
                  </>
                )}

                {section.id === "devotional" && dev && (
                  <section className="home-tile transition-colors hover:border-primary">
                    <BookOpen className="home-tile-icon text-gold" />
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase text-gold">
                      {tx("home_dev_title")}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-foreground">{dev.title}</h3>
                    <Link
                      to="/devocional"
                      className="mt-3 inline-flex items-center text-sm text-primary"
                    >
                      {tx("home_dev_link")} <ChevronRight className="h-4 w-4" />
                    </Link>
                  </section>
                )}
                {section.id === "feed" && <HomeFeed tiles />}
                {section.id === "feed" && (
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
              </Fragment>
            ))}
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
          <Link to="/galeria" className="home-tile transition-colors hover:border-primary">
            <Images className="home-tile-icon text-gold" />
            <h3 className="font-display uppercase text-foreground">Galeria</h3>
            <p className="mt-1 text-sm text-muted-foreground">Fotos e vídeos das expedições</p>
            <span className="inline-flex items-center gap-1 text-sm text-primary">
              Ver galeria <ChevronRight className="h-4 w-4 shrink-0" />
            </span>
          </Link>
          <Link to="/lojinha" className="home-tile transition-colors hover:border-primary">
            <ShoppingBag className="home-tile-icon text-gold" />
            <h3 className="font-display uppercase text-foreground">Lojinha</h3>
            <p className="mt-1 text-sm text-muted-foreground">Produtos da manada</p>
            <span className="inline-flex items-center gap-1 text-sm text-primary">
              Ver produtos <ChevronRight className="h-4 w-4 shrink-0" />
            </span>
          </Link>
        </div>
      </SystemPageContent>
    </Page>
  );
}
