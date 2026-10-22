import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { db, type CustomPage } from "@/lib/content";

import { PageBlocks } from "@/components/PageBlocks";
import { DayTracker } from "@/components/DayTracker";
import { blocksForPage, newBlock, splitPageDays, type PageBlock } from "@/lib/page-blocks";

export const Route = createFileRoute("/p/$slug")({
  head: () => ({
    meta: [
      { title: "Página — Os Mamutes" },
      { name: "description", content: "Conteúdo especial do grupo Os Mamutes." },
      { property: "og:title", content: "Página — Os Mamutes" },
      { property: "og:description", content: "Conteúdo especial do grupo Os Mamutes." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomPageView,
});

function CustomPageView() {
  const { slug } = Route.useParams();
  const [page, setPage] = useState<CustomPage | null | undefined>(undefined);
  useEffect(() => {
    setPage(undefined);
    db.from("custom_pages")
      .select("*")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }: { data: CustomPage | null }) => setPage(data));
  }, [slug]);

  return (
    <>
      <Page title={page?.title ?? ""}>
        {page === undefined && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {page === null && (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-foreground">Página não encontrada.</p>
            <Link to="/" className="mt-2 inline-block text-sm font-semibold text-primary">
              Voltar ao início
            </Link>
          </div>
        )}
        {page && page.layout === "days" && <DaysPage page={page} />}
        {page && page.layout !== "days" && (
          <article className="space-y-4">
            <h1 className="font-display text-3xl uppercase text-foreground">{page.title}</h1>
            <PageBlocks blocks={blocksForPage(page)} pageTitle={page.title} />
          </article>
        )}
      </Page>
    </>
  );
}

/** One day at a time, like "Pecado, Aqui Não!": each video of the page is a day. */
function DaysPage({ page }: { page: CustomPage }) {
  const { intro, days } = splitPageDays(blocksForPage(page));
  const dayBody = (video: PageBlock, extra: PageBlock[]) => {
    const blocks = video.text.trim()
      ? [{ ...newBlock("text"), text: video.text, collapsed: video.collapsed }, ...extra]
      : extra;
    return blocks.length ? <PageBlocks blocks={blocks} pageTitle={page.title} /> : undefined;
  };
  return (
    <>
      {intro.length > 0 && (
        <div className="mb-4">
          <PageBlocks blocks={intro} pageTitle={page.title} />
        </div>
      )}
      <DayTracker
        storageKey={`mamutes-page-days:${page.id}`}
        intro={
          <h1 className="font-display text-2xl uppercase leading-tight text-foreground">
            {page.title}
          </h1>
        }
        days={days.map(({ video, extra }, i) => {
          const body = dayBody(video, extra);
          return {
            // "Dia 3 — Título" → "Título": the card already says which day it is.
            title: video.title.replace(/^\s*dia\s*\d+\s*[—–:-]?\s*/i, "").trim() || `Dia ${i + 1}`,
            ...(video.url.trim() ? { video: video.url.trim() } : {}),
            ...(body ? { body } : {}),
          };
        })}
      />
    </>
  );
}
