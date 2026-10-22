import { usePecadoDays, useTexts } from "@/lib/overrides";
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
  const DAYS = usePecadoDays();
  const tx = useTexts();

  return (
    <Page kicker={tx("pecado_kicker")} title={tx("pecado_title")}>
      <DayTracker
        storageKey="mamutes-pecado"
        intro={
          <>
            <p className="font-semibold uppercase tracking-wide text-foreground">
              {tx("pecado_headline")}
            </p>
            <p className="mt-1 text-sm font-bold uppercase text-gold">{tx("pecado_sub")}</p>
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
