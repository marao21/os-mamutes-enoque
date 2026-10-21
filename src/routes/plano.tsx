import { useTexts } from "@/lib/overrides";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Check, CheckCircle2, Circle, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Page } from "@/components/Shell";
import { PLAN_KINDS, PLAN_PRESETS, planDayLimit, planName, type PlanKind } from "@/lib/bible";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/plano")({
  head: () => ({
    meta: [
      { title: "Plano de Leitura — Bíblia toda ou Novo Testamento | Os Mamutes" },
      {
        name: "description",
        content:
          "Leia a Bíblia toda ou o Novo Testamento em 90 dias, 180 dias, 1 ano ou no prazo que você escolher.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Plano de Leitura — Os Mamutes" },
      {
        property: "og:description",
        content: "Bíblia toda ou Novo Testamento, no prazo que você escolher.",
      },
    ],
  }),
  component: Plano,
});

const FILTERS = ["Todos", "Concluídos", "Pendentes"] as const;

/** "8 a 9 capítulos", or "1 capítulo" when every day is the same. */
function chaptersPerDay(plan: { refs: unknown[] }[]) {
  const sizes = plan.map((d) => d.refs.length);
  const min = Math.min(...sizes);
  const max = Math.max(...sizes);
  const unit = max === 1 ? "capítulo" : "capítulos";
  return min === max ? `${min} ${unit}` : `${min} a ${max} ${unit}`;
}

const segment = (on: boolean) =>
  `rounded-lg py-2 text-sm font-bold transition-colors ${on ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"}`;

function Plano() {
  const { done, toggle, plan, currentDay, kind, days, choosePlan, restart } = useStore();
  const tx = useTexts();
  const [f, setF] = useState<(typeof FILTERS)[number]>("Todos");
  const presets = PLAN_PRESETS[kind];
  const isCustom = !presets.some((p) => p.days === days);
  const [customOpen, setCustomOpen] = useState(isCustom);
  const [customDays, setCustomDays] = useState(String(days));
  // The Desafio Bíblico card only shows for the day the person tapped.
  const [selected, setSelected] = useState<number | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    setCustomDays(String(days));
    setCustomOpen(!PLAN_PRESETS[kind].some((p) => p.days === days));
    setSelected(null);
  }, [kind, days]);

  const limit = planDayLimit(kind);
  const typed = Number(customDays);
  const customValid = Number.isInteger(typed) && typed >= 1 && typed <= limit;
  const doneCount = plan.filter((d) => done.has(d.day)).length;
  const pct = plan.length ? Math.round((doneCount / plan.length) * 100) : 0;
  // Days already read move to the end of the list.
  const list = plan
    .filter((d) => f === "Todos" || (f === "Concluídos" ? done.has(d.day) : !done.has(d.day)))
    .sort((a, b) => Number(done.has(a.day)) - Number(done.has(b.day)) || a.day - b.day);
  const day = selected ? plan[selected - 1] : undefined;
  const open = (n: number) => {
    setSelected(n);
    requestAnimationFrame(() =>
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const pickKind = (next: PlanKind) => {
    if (next === kind) return;
    // Keep the same length when the new plan allows it, else its first preset.
    const fits = PLAN_PRESETS[next].some((p) => p.days === days);
    choosePlan(next, fits ? days : PLAN_PRESETS[next][0]!.days);
  };

  return (
    <Page kicker={`${doneCount}/${plan.length} concluídos`} title={tx("plano_title")}>
      <section className="mb-4 rounded-2xl border border-border bg-card p-3">
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          O que ler
        </p>
        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-secondary p-1.5">
          {PLAN_KINDS.map((k) => (
            <button key={k.id} onClick={() => pickKind(k.id)} className={segment(kind === k.id)}>
              {k.label}
            </button>
          ))}
        </div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Em quanto tempo
        </p>
        <div
          className={`grid gap-1.5 rounded-xl border border-border bg-secondary p-1.5 ${presets.length > 1 ? "grid-cols-4" : "grid-cols-2"}`}
        >
          {presets.map((p) => (
            <button
              key={p.days}
              onClick={() => {
                setCustomOpen(false);
                choosePlan(kind, p.days);
              }}
              className={segment(!customOpen && days === p.days)}
            >
              {p.label}
            </button>
          ))}
          <button onClick={() => setCustomOpen(true)} className={segment(customOpen)}>
            Personalizado
          </button>
        </div>
        {customOpen && (
          <form
            className="mt-3 flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (customValid) choosePlan(kind, typed);
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="mb-1 block text-xs text-muted-foreground">
                Em quantos dias? (1 a {limit})
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={limit}
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <button
              type="submit"
              disabled={!customValid || typed === days}
              className="h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-40"
            >
              Aplicar
            </button>
          </form>
        )}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border px-1 pt-3">
          <p className="min-w-0 text-sm text-foreground">
            <span className="font-semibold">{planName(kind, days)}</span>
            <span className="block text-xs text-muted-foreground">
              Hoje é o dia {currentDay} · {chaptersPerDay(plan)} por dia
            </span>
          </p>
          <button
            onClick={() => {
              if (confirm("Recomeçar este plano do dia 1? As leituras marcadas serão apagadas."))
                restart();
            }}
            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Recomeçar
          </button>
        </div>
      </section>

      {day && (
        <article
          ref={cardRef}
          aria-label={`Desafio Bíblico, dia ${day.day}`}
          className="mb-4 scroll-mt-24 rounded-2xl border border-gold bg-hero p-4"
        >
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase text-gold">Desafio Bíblico</p>
              <p className="text-xs text-muted-foreground">
                Dia {day.day} de {plan.length}
                {day.day === currentDay && " · hoje"}
                {done.has(day.day) && " · lido ✓"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Fechar"
              className="-mr-1 -mt-1 rounded-full p-1.5 text-muted-foreground hover:bg-secondary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <h2 className="mt-2 font-display text-xl uppercase leading-tight text-foreground">
            {day.label}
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
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              to="/biblia"
              search={{ day: day.day }}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-3 text-sm font-semibold text-foreground"
            >
              <BookOpen className="h-4 w-4" /> {tx("home_reading_link")}
            </Link>
            <button
              type="button"
              onClick={() => toggle(day.day)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold ${done.has(day.day) ? "border border-border text-muted-foreground" : "bg-primary font-bold text-primary-foreground"}`}
            >
              {done.has(day.day) ? (
                <>
                  <RotateCcw className="h-4 w-4" /> Desmarcar
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" /> Marcar como lido
                </>
              )}
            </button>
          </div>
        </article>
      )}

      <div className="sticky top-20 z-10 -mx-4 mb-4 flex gap-2 bg-background/95 px-4 py-2 backdrop-blur">
        {FILTERS.map((x) => (
          <button
            key={x}
            onClick={() => setF(x)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${f === x ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
          >
            {x}
          </button>
        ))}
      </div>
      <ul className="space-y-2">
        {list.map((d) => {
          const ok = done.has(d.day);
          const isToday = d.day === currentDay;
          return (
            <li
              key={d.day}
              className={`flex items-center gap-3 rounded-xl border bg-card p-3 ${selected === d.day || isToday ? "border-gold" : "border-border"} ${ok ? "opacity-70" : ""}`}
            >
              <button
                type="button"
                onClick={() => open(d.day)}
                aria-label={`Abrir dia ${d.day}: ${d.label}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-secondary font-display text-lg text-foreground">
                  {d.day}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-foreground">{d.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {isToday ? "Hoje · " : ""}
                    {d.refs.length} {d.refs.length === 1 ? "capítulo" : "capítulos"}
                  </span>
                </span>
              </button>
              <button
                onClick={() => toggle(d.day)}
                aria-label={ok ? "Desmarcar" : "Marcar como lido"}
                className="shrink-0 rounded-lg p-1"
              >
                {ok ? (
                  <CheckCircle2 className="h-6 w-6 text-success" />
                ) : (
                  <Circle className="h-6 w-6 text-muted-foreground" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
