import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, PartyPopper, RotateCcw } from "lucide-react";
import { AnyVideoPlayer } from "@/components/VideoPlayer";

export type TrackerDay = {
  /** Small gold line above the title (e.g. the Bible reference). */
  label?: string;
  title: string;
  /** YouTube, other video page or video file, shown on top of the day. */
  video?: string;
  /** Extra content under the title (text, images, links). */
  body?: ReactNode;
  /** Button shown beside "Marcar como feito" (e.g. "Ler passagem"). */
  action?: ReactNode;
};

const navButton =
  "flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-secondary disabled:opacity-30";
export const dayActionButton =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";

/**
 * Shows one day at a time with its video, a "mark as done" button that moves on to the next
 * pending day, and a grid of numbered circles to reopen any day. Progress stays on the device.
 */
export function DayTracker({
  days,
  storageKey,
  intro,
}: {
  days: TrackerDay[];
  storageKey: string;
  /** Shown above the progress bar (headline of the challenge). */
  intro?: ReactNode;
}) {
  const [done, setDone] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(storageKey) ?? "[]"));
    } catch {
      /* Start with nothing done. */
    }
  }, [storageKey]);

  const total = days.length;
  const isDone = (n: number) => done.includes(n);
  const doneCount = days.filter((_, i) => isDone(i + 1)).length;
  const firstPending = days.findIndex((_, i) => !isDone(i + 1)) + 1;
  // The day the person picked; otherwise the first one still to do.
  const current = Math.min(selected ?? (firstPending || total), total);
  const day = days[current - 1];
  const allDone = total > 0 && doneCount === total;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  const save = (next: number[]) => {
    setDone(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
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
    const after = days.findIndex((_, i) => i + 1 > current && !next.includes(i + 1)) + 1;
    const before = days.findIndex((_, i) => !next.includes(i + 1)) + 1;
    show(after || before || current);
  };
  const undo = () => save(done.filter((x) => x !== current));

  return (
    <>
      <section className="mb-4 rounded-2xl border border-gold bg-hero p-4 text-center">
        {intro}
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
                  title={`Dia ${current} · ${day.title}`}
                />
              </div>
            )}
            {day.label && <p className="text-sm font-bold uppercase text-gold">{day.label}</p>}
            <h2 className="mt-1 font-display text-2xl uppercase leading-tight text-foreground">
              {day.title}
            </h2>
            {day.body && <div className="mt-3 space-y-4">{day.body}</div>}
            <div className={`mt-4 grid gap-2 ${day.action ? "grid-cols-2" : "grid-cols-1"}`}>
              {day.action}
              {isDone(current) ? (
                <button
                  type="button"
                  onClick={undo}
                  className={`${dayActionButton} border border-border text-muted-foreground`}
                >
                  <RotateCcw className="h-4 w-4" /> Desmarcar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={markDone}
                  className={`${dayActionButton} bg-primary font-bold text-primary-foreground`}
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
          {days.map((d, i) => {
            const n = i + 1;
            const ok = isDone(n);
            const active = n === current;
            return (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => show(n)}
                  aria-label={`Dia ${n}: ${d.title}${ok ? " (feito)" : ""}`}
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
    </>
  );
}
