import { useEffect, useState } from "react";
import { pecadoStorageKey, usePecadoImage, usePecadoSeasons, useTexts } from "@/lib/overrides";
import { useImageSrc, type StoredImage } from "@/lib/page-image";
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

/** Artwork at the top of the card, in place of the headline and the gold line under it. */
function PecadoImage({ image }: { image: StoredImage }) {
  const { src, error, failed } = useImageSrc(image.path, image.url ?? "");
  // A picture that cannot be reached leaves the card as it is, rather than showing a broken one.
  if (error || !src) return null;
  return (
    <img
      src={src}
      alt={image.alt ?? ""}
      onError={failed}
      // Capped so a tall or square picture never pushes the days off the screen.
      className="mx-auto h-auto max-h-56 w-auto max-w-full rounded-xl object-contain"
    />
  );
}

function Pecado() {
  const seasons = usePecadoSeasons();
  const image = usePecadoImage();
  const tx = useTexts();
  const [sel, setSel] = useState(0);
  const idx = sel < seasons.length ? sel : 0;
  const season = seasons[idx]!;
  const DAYS = season.days;
  const pick = (i: number) => {
    setSel(i);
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
          image ? (
            <PecadoImage image={image} />
          ) : (
            <>
              <p className="font-semibold uppercase tracking-wide text-foreground">
                {tx("pecado_headline")}
              </p>
              <p className="mt-1 text-sm font-bold uppercase text-gold">
                {idx === 0
                  ? tx("pecado_sub")
                  : [season.subtitle, season.name].filter(Boolean).join(" · ")}
              </p>
            </>
          )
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
