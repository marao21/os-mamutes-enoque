import { useEffect, useState } from "react";
import { pecadoStorageKey, usePecadoSeasons, useTexts } from "@/lib/overrides";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { Page } from "@/components/Shell";
import { DayTracker, dayActionButton } from "@/components/DayTracker";

export const Route = createFileRoute("/pecado")({
  head: () => ({
    meta: [
      { title: "Pecado, Aqui Não! — 21 Dias em Romanos | Os Mamutes" },
      {
        name: "description",
        content: "21 dias de oração, leitura da Palavra e testemunho no livro de Romanos.",
      },
      { property: "og:title", content: "Pecado, Aqui Não! — 21 Dias em Romanos" },
      {
        property: "og:description",
        content: "21 dias de oração, leitura da Palavra e testemunho no livro de Romanos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pecado,
});

const ROMANOS = 44;

function Pecado() {
  const seasons = usePecadoSeasons();
  const tx = useTexts();
  const [sel, setSel] = useState(0);
  useEffect(() => {
    const saved = Number(localStorage.getItem("mamutes-pecado-temporada"));
    if (saved > 0) setSel(saved);
  }, []);
  const idx = sel < seasons.length ? sel : 0;
  const season = seasons[idx]!;
  const DAYS = season.days;
  const pick = (i: number) => {
    setSel(i);
    localStorage.setItem("mamutes-pecado-temporada", String(i));
  };

  return (
    <Page kicker={tx("pecado_kicker")} title={tx("pecado_title")}>
      {seasons.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Temporadas">
          {seasons.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === idx}
              onClick={() => pick(i)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                i === idx
                  ? "border-gold bg-gold text-background"
                  : "border-border bg-card text-foreground hover:border-primary"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      <DayTracker
        key={season.id}
        storageKey={pecadoStorageKey(season.id, idx)}
        intro={
          <>
            <p className="font-semibold uppercase tracking-wide text-foreground">
              {tx("pecado_headline")}
            </p>
            <p className="mt-1 text-sm font-bold uppercase text-gold">
              {idx === 0 ? tx("pecado_sub") : [season.subtitle, season.name].filter(Boolean).join(" · ")}
            </p>
          </>
        }
        days={DAYS.map((d) => ({
          label: d.ref,
          title: d.tema,
          ...(d.video ? { video: d.video } : {}),
          action: (
            <Link
              to="/biblia"
              search={{ b: d.book ?? ROMANOS, c: d.chapter, v: d.verse }}
              className={`${dayActionButton} border border-border bg-secondary text-foreground`}
            >
              <BookOpen className="h-4 w-4" /> Ler passagem
            </Link>
          ),
        }))}
      />
      <p className="mt-6 text-center text-xs font-bold uppercase tracking-[0.25em] text-gold">
        {tx("pecado_footer")}
      </p>
    </Page>
  );
}
