import { useOverride, useTexts } from "@/lib/overrides";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { usePrayerTimer, remainingOf, DEFAULT_MINUTES, type TempoConfig } from "@/lib/prayer-timer";
import { Play, Pause, RotateCcw, X, Heart } from "lucide-react";
import { Page } from "@/components/Shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/tempo-com-deus")({
  head: () => ({
    meta: [
      { title: "Tempo com Deus — Os Mamutes" },
      {
        name: "description",
        content:
          "Separe alguns minutos para oração, reflexão e leitura da Bíblia com um temporizador simples.",
      },
      { property: "og:title", content: "Tempo com Deus — Os Mamutes" },
      {
        property: "og:description",
        content: "Um temporizador para seu momento diário de oração e reflexão.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TempoComDeus,
});

const labelOf = (m: number) =>
  m % 60 === 0 ? `${m / 60} ${m === 60 ? "HORA" : "HORAS"}` : `${m} MIN`;
const VERSES = [
  "“Aquietai-vos e sabei que eu sou Deus.” — Salmos 46:10",
  "“Buscai ao Senhor enquanto se pode achar.” — Isaías 55:6",
  "“Chegai-vos a Deus, e ele se chegará a vós.” — Tiago 4:8",
  "“Orai sem cessar.” — 1 Tessalonicenses 5:17",
];

// Estrutura preparada para som ambiente futuro (adicione src de áudio aqui).
export type AmbientSound = { id: string; label: string; src?: string };
export const AMBIENT_SOUNDS: AmbientSound[] = [{ id: "none", label: "Silêncio" }];

function fmt(ms: number, long: boolean) {
  const t = Math.ceil(ms / 1000);
  const h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    s = t % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return long ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

function TempoComDeus() {
  const { state, now, start, pause, resume, restart, end: endTimer } = usePrayerTimer();
  const [confirm, setConfirm] = useState(false);
  const tx = useTexts();
  const { data: cfg } = useOverride<TempoConfig>("tempo");
  const mins = cfg?.minutes?.filter((m) => m > 0).length
    ? cfg.minutes!.filter((m) => m > 0)
    : DEFAULT_MINUTES;
  const OPTIONS = mins.map((min) => ({ min, label: labelOf(min) }));
  const [verse] = useState(() => VERSES[new Date().getDate() % VERSES.length]!);
  const end = () => {
    setConfirm(false);
    endTimer();
  };

  if (!state) {
    return (
      <Page title={tx("tempo_title")}>
        <section className="py-4 text-center">
          <h1 className="font-display text-4xl uppercase tracking-wide text-foreground">
            {tx("tempo_title")}
          </h1>
          <p className="mx-auto mt-3 max-w-md font-serif-read text-muted-foreground">
            {tx("tempo_quote")}
          </p>
        </section>
        <p className="mb-3 mt-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          {tx("tempo_choose")}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {OPTIONS.map((o, i) => (
            <button
              key={o.min}
              onClick={() => start(o.min)}
              className={`rounded-2xl border border-border bg-card px-4 py-7 font-display text-3xl text-foreground shadow-elevated transition-colors hover:border-primary hover:text-primary ${i === OPTIONS.length - 1 && OPTIONS.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </Page>
    );
  }

  if (state.status === "done") {
    return (
      <Page title={tx("tempo_title")}>
        <section className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <Heart className="h-12 w-12 text-gold" />
          <h1 className="mt-4 font-display text-3xl uppercase text-foreground">
            {tx("tempo_done")}
          </h1>
        </section>
      </Page>
    );
  }

  const rem = remainingOf(state, now);
  const long = state.durationMs >= 3_600_000;
  const pct = 100 - (rem / state.durationMs) * 100;
  const btn =
    "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card px-2 text-xs font-semibold uppercase text-foreground hover:bg-muted";

  return (
    <Page title={tx("tempo_title")}>
      <section className="flex min-h-[65vh] flex-col items-center justify-center text-center">
        <h1 className="font-display text-2xl uppercase tracking-wide text-gold">
          {tx("tempo_title")}
        </h1>
        <p
          className="mt-6 font-display text-7xl tabular-nums text-foreground sm:text-8xl"
          aria-live="off"
        >
          {fmt(rem, long)}
        </p>
        <div className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        {state.status === "paused" && (
          <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">Pausado</p>
        )}
        <div className="mt-8 grid w-full max-w-sm grid-cols-4 gap-2">
          <button
            onClick={resume}
            disabled={state.status === "running"}
            className={`${btn} disabled:opacity-40`}
          >
            <Play className="h-5 w-5" />
            Iniciar
          </button>
          <button
            onClick={pause}
            disabled={state.status !== "running"}
            className={`${btn} disabled:opacity-40`}
          >
            <Pause className="h-5 w-5" />
            Pausar
          </button>
          <button onClick={restart} className={btn}>
            <RotateCcw className="h-5 w-5" />
            Reiniciar
          </button>
          <button onClick={() => setConfirm(true)} className={btn}>
            <X className="h-5 w-5" />
            Encerrar
          </button>
        </div>
        <p className="mx-auto mt-10 max-w-md font-serif-read text-sm italic text-muted-foreground">
          {verse}
        </p>
      </section>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Encerrar</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja realmente encerrar seu Tempo com Deus?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar</AlertDialogCancel>
            <AlertDialogAction onClick={end}>Encerrar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  );
}
