import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Music, Search } from "lucide-react";
import { Page } from "@/components/Shell";
import { TextSizeControl, useReadingSize } from "@/components/TextSize";
import { ReadAloud } from "@/components/ReadAloud";
import { HYMNALS, isHymnalId, normalizeSearch, useHymnal, type HymnalId } from "@/lib/hymns";

export const Route = createFileRoute("/hinos")({
  // Hymn numbers are always integers; keeping `n` numeric gives clean URLs (?n=12).
  validateSearch: (s: Record<string, unknown>): { h?: HymnalId; n?: number } => ({
    ...(isHymnalId(s["h"]) ? { h: s["h"] } : {}),
    ...(Number.isInteger(Number(s["n"])) && s["n"] !== "" && s["n"] !== undefined
      ? { n: Number(s["n"]) }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Hinos — Os Mamutes" },
      { name: "description", content: "Harpa Cristã, Cantor Cristão e Coletânea de hinos." },
      { property: "og:title", content: "Hinos — Os Mamutes" },
      { property: "og:description", content: "Harpa Cristã, Cantor Cristão e Coletânea." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hinos,
});

function Hinos() {
  const { h = "cantor", n } = Route.useSearch();
  const { data: hymns, status } = useHymnal(h);
  const [query, setQuery] = useState("");
  const textSize = useReadingSize();
  // Item being read aloud: 0 is the title, then stanza and chorus alternate.
  const [speaking, setSpeaking] = useState<number | null>(null);
  // A stanza or chorus the person tapped: the reading starts (or jumps) there.
  const [playRequest, setPlayRequest] = useState<{ item: number; nonce: number } | null>(null);
  const tapToRead = (item: number) => ({
    role: "button" as const,
    tabIndex: 0,
    onClick: () => setPlayRequest({ item, nonce: Date.now() }),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setPlayRequest({ item, nonce: Date.now() });
      }
    },
  });

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!hymns || !q) return hymns ?? [];
    return hymns.filter((hymn) => hymn.n === q || normalizeSearch(hymn.t).includes(q));
  }, [hymns, query]);

  const index = hymns && n !== undefined ? hymns.findIndex((hymn) => Number(hymn.n) === n) : -1;
  const hymn = index >= 0 ? hymns![index] : undefined;

  return (
    <Page kicker="Louvor" title="Hinos">
      <div role="group" aria-label="Escolha o hinário" className="mb-4 grid grid-cols-3 gap-2">
        {HYMNALS.map((item) => (
          <Link
            key={item.id}
            to="/hinos"
            search={{ h: item.id }}
            aria-pressed={item.id === h}
            onClick={() => setQuery("")}
            className={`flex min-h-11 items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold ${item.id === h ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {status === "pending" && <p className="text-muted-foreground">Carregando…</p>}
      {status === "error" && (
        <p role="status" className="text-sm text-muted-foreground">
          Não foi possível abrir o hinário. Conecte-se à internet uma vez para salvá-lo neste
          aparelho.
        </p>
      )}

      {hymns && hymn && (
        <>
          <Link
            to="/hinos"
            search={{ h }}
            className="mb-3 inline-flex items-center gap-1 text-sm text-primary"
          >
            <ChevronLeft className="h-4 w-4" /> Todos os hinos
          </Link>
          <article className="overflow-hidden rounded-2xl border border-border bg-card">
            <header className="border-b border-border bg-hero px-5 py-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                {HYMNALS.find((item) => item.id === h)?.label} · Nº {hymn.n}
              </p>
              <h2 className="mt-1 font-display text-3xl uppercase leading-tight text-primary">
                {hymn.t}
              </h2>
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <ReadAloud
                  id={`hino:${h}:${hymn.n}`}
                  resumeKey={`hino:${h}:${hymn.n}`}
                  resumeLabel={(i) => {
                    if (i === 0) return "início";
                    const stanza = Math.floor((i - 1) / (hymn.c ? 2 : 1)) + 1;
                    return hymn.c && (i - 1) % 2 === 1
                      ? `coro da estrofe ${stanza}`
                      : `estrofe ${stanza}`;
                  }}
                  label="Ouvir"
                  items={[
                    `${hymn.t}.`,
                    ...hymn.s.flatMap((stanza) => (hymn.c ? [stanza, hymn.c] : [stanza])),
                  ]}
                  describe={(i) => {
                    if (i === 0) return hymn.t;
                    const per = hymn.c ? 2 : 1;
                    const stanza = Math.floor((i - 1) / per) + 1;
                    return hymn.c && (i - 1) % 2 === 1
                      ? `Coro (após a estrofe ${stanza})`
                      : `Estrofe ${stanza}`;
                  }}
                  onItem={setSpeaking}
                  playRequest={playRequest}
                />
                <TextSizeControl size={textSize} />
              </div>
            </header>
            <div className="space-y-5 px-5 py-5" style={{ fontSize: `${textSize.scale}rem` }}>
              {hymn.s.map((stanza, i) => {
                const per = hymn.c ? 2 : 1;
                const stanzaItem = 1 + i * per;
                const reading = "rounded-xl bg-primary/10 ring-1 ring-primary/40";
                return (
                  <div key={i}>
                    <p className="mb-1 text-xs font-bold uppercase tracking-widest text-primary">
                      Estrofe {i + 1}
                    </p>
                    <div
                      {...tapToRead(stanzaItem)}
                      aria-label={`Ouvir a partir da estrofe ${i + 1}`}
                      className={`cursor-pointer rounded-xl hover:bg-secondary/40 ${speaking === stanzaItem ? `${reading} -mx-2 px-2 py-1` : ""}`}
                    >
                      <p className="whitespace-pre-line font-serif-read text-[1.25em] leading-[1.6] text-foreground [overflow-wrap:anywhere]">
                        {stanza}
                      </p>
                    </div>
                    {/* The chorus is sung after every stanza. */}
                    {hymn.c && (
                      <div
                        {...tapToRead(stanzaItem + 1)}
                        aria-label={`Ouvir a partir do coro da estrofe ${i + 1}`}
                        className={`mt-5 cursor-pointer rounded-xl border-l-4 border-gold bg-gold/10 px-4 py-3 ${speaking === stanzaItem + 1 ? "ring-1 ring-primary/60" : ""}`}
                      >
                        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-gold">
                          Coro
                        </p>
                        <p className="whitespace-pre-line font-serif-read text-[1.25em] italic leading-[1.6] text-foreground [overflow-wrap:anywhere]">
                          {hymn.c}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
              {hymn.a && (
                <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                  {hymn.a}
                </p>
              )}
            </div>
          </article>
          <div className="mt-4 flex justify-between">
            {index > 0 ? (
              <Link
                to="/hinos"
                search={{ h, n: Number(hymns[index - 1]!.n) }}
                onClick={() => window.scrollTo({ top: 0 })}
                className="flex items-center gap-1 rounded-lg bg-secondary px-4 py-2 text-sm text-foreground"
              >
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Link>
            ) : (
              <span />
            )}
            {index < hymns.length - 1 && (
              <Link
                to="/hinos"
                search={{ h, n: Number(hymns[index + 1]!.n) }}
                onClick={() => window.scrollTo({ top: 0 })}
                className="flex items-center gap-1 rounded-lg bg-secondary px-4 py-2 text-sm text-foreground"
              >
                Próximo <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </>
      )}

      {hymns && !hymn && (
        <>
          <label className="relative mb-3 block">
            <span className="sr-only">Buscar hino por número ou título</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Número ou título"
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <p className="mb-2 text-xs text-muted-foreground">
            {filtered.length.toLocaleString("pt-BR")} hinos
          </p>
          <ul className="overflow-hidden rounded-2xl border border-border bg-card">
            {filtered.map((item) => (
              <li key={item.n} className="border-b border-border/50 last:border-b-0">
                <Link
                  to="/hinos"
                  search={{ h, n: Number(item.n) }}
                  onClick={() => window.scrollTo({ top: 0 })}
                  className="flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-secondary"
                >
                  <span className="w-10 shrink-0 text-right text-sm font-bold text-primary">
                    {item.n}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-foreground">{item.t}</span>
                  <Music className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
