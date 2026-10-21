import { usePecadoDays, useTexts } from "@/lib/overrides";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Check, ChevronLeft, ChevronRight, PartyPopper, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Page } from "@/components/Shell";
import { AnyVideoPlayer } from "@/components/VideoPlayer";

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
const KEY = "mamutes-pecado";

const navButton =
  "flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-secondary disabled:opacity-30";
const actionButton =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";

function Pecado() {
  const DAYS = usePecadoDays();
  const tx = useTexts();
  const [done, setDone] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      /* ignore */
    }
  }, []);

  const total = DAYS.length;
  const isDone = (n: number) => done.includes(n);
  const doneCount = DAYS.filter((_, i) => isDone(i + 1)).length;
  const firstPending = DAYS.findIndex((_, i) => !isDone(i + 1)) + 1;
  // The day the person picked; otherwise the first one still to do.
  const current = Math.min(selected ?? (firstPending || total), total);
  const day = DAYS[current - 1];
  const allDone = total > 0 && doneCount === total;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  const save = (next: number[]) => {
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* Progress still works during this visit. */
    }
  };
  const show = (n: number) => {
    setSelected(n);
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const markDone = () => {
    const next = [...done.filter((x) => x !== current), current];
    save(next);
    // Move on to the next day still to do (wrapping to earlier skipped days).
    const after = DAYS.findIndex((_, i) => i + 1 > current && !next.includes(i + 1)) + 1;
    const before = DAYS.findIndex((_, i) => !next.includes(i + 1)) + 1;
    show(after || before || current);
  };
  const undo = () => save(done.filter((x) => x !== current));

  return (
    <Page kicker={tx("pecado_kicker")} title={tx("pecado_title")}>
      <section className="mb-4 rounded-2xl border border-gold bg-hero p-4 text-center">
        <p className="font-semibold uppercase tracking-wide text-foreground">
          {tx("pecado_headline")}
        </p>
        <p className="mt-1 text-sm font-bold uppercase text-gold">{tx("pecado_sub")}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {doneCount} de {total} dias concluídos
        </p>
      </section>

      {allDone && (
        <section className="mb-4 flex items-center gap-3 rounded-2xl border border-success bg-success/10 p-4">
          <PartyPopper className="h-7 w-7 shrink-0 text-success" />
          <p className="text-sm font-semibold text-foreground">
            Você concluiu os {total} dias! Toque em qualquer dia abaixo para rever.
          </p>
        </section>
      )}

      {day && (
        <article
          ref={cardRef}
          aria-live="polite"
          className={`scroll-mt-24 overflow-hidden rounded-2xl border bg-card ${isDone(current) ? "border-success" : "border-gold"}`}
        >
          <header className="flex items-center justify-between gap-2 border-b border-border px-2 py-2">
            <button
              type="button"
              onClick={() => setSelected(current - 1)}
              disabled={current <= 1}
              aria-label="Dia anterior"
              className={navButton}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              Dia {current} de {total}
              {isDone(current) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[0.65rem] tracking-wider text-success">
                  <Check className="h-3 w-3" /> Feito
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={() => setSelected(current + 1)}
              disabled={current >= total}
              aria-label="Próximo dia"
              className={navButton}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </header>
          <div className="p-4">
            {day.video && (
              <div className="mb-4">
                <AnyVideoPlayer
                  key={`${current}-${day.video}`}
                  url={day.video}
                  title={`Dia ${current} · ${day.tema || day.ref}`}
                />
              </div>
            )}
            <p className="text-sm font-bold uppercase text-gold">{day.ref}</p>
            <h2 className="mt-1 font-display text-2xl uppercase leading-tight text-foreground">
              {day.tema}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/biblia"
                search={{ b: day.book ?? ROMANOS, c: day.chapter, v: day.verse }}
                className={`${actionButton} border border-border bg-secondary text-foreground`}
              >
                <BookOpen className="h-4 w-4" /> Ler passagem
              </Link>
              {isDone(current) ? (
                <button
                  type="button"
                  onClick={undo}
                  className={`${actionButton} border border-border text-muted-foreground`}
                >
                  <RotateCcw className="h-4 w-4" /> Desmarcar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={markDone}
                  className={`${actionButton} bg-primary font-bold text-primary-foreground`}
                >
                  <Check className="h-4 w-4" /> Marcar como feito
                </button>
              )}
            </div>
          </div>
        </article>
      )}

      <section className="mt-6" aria-label="Todos os dias">
        <h3 className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Todos os dias
        </h3>
        <ol className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => {
            const n = i + 1;
            const ok = isDone(n);
            const active = n === current;
            return (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => show(n)}
                  aria-label={`Dia ${n}: ${d.tema || d.ref}${ok ? " (feito)" : ""}`}
                  aria-current={active ? "step" : undefined}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold transition-colors ${
                    ok
                      ? "border-success bg-success/15 text-success"
                      : "border-border bg-card text-muted-foreground"
                  } ${active ? "ring-2 ring-gold ring-offset-2 ring-offset-background" : ""}`}
                >
                  {ok ? <Check className="h-4 w-4" /> : n}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="mt-6 text-center text-xs font-bold uppercase tracking-[0.25em] text-gold">
        {tx("pecado_footer")}
      </p>
    </Page>
  );
}
