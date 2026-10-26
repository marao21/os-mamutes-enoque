import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getReadingPlan, planDayLimit, type PlanDay, type PlanKind } from "@/lib/bible";
import { usePlanRaw } from "@/lib/overrides";

export type Devotional = { day: number; title: string; verse: string; ref: string; body: string[] };

export const DEVOTIONALS: Devotional[] = [
  {
    day: 23,
    title: "Firmeza no meio da tempestade",
    verse: "Sede firmes, inabaláveis e sempre abundantes na obra do Senhor.",
    ref: "1 Coríntios 15:58",
    body: [
      "Homem de Deus não é medido pela ausência de tempestades, mas pela firmeza com que permanece de pé quando elas chegam.",
      "Hoje, escolha ser constante: na leitura, na oração, no cuidado com sua família. A constância silenciosa constrói legado.",
      "Prática: ore com sua esposa ou filhos antes de dormir. Cinco minutos. Todos os dias desta semana.",
    ],
  },
  {
    day: 22,
    title: "Liderança que serve",
    verse: "Quem quiser tornar-se grande entre vós, será esse o que vos sirva.",
    ref: "Mateus 20:26",
    body: [
      "Cristo inverteu a lógica do poder. Liderar é carregar o peso primeiro, não por último.",
      "Em casa e no trabalho, procure uma oportunidade concreta de servir sem ser notado.",
      "Prática: assuma hoje uma tarefa que normalmente você deixa para outro.",
    ],
  },
  {
    day: 21,
    title: "Integridade no oculto",
    verse: "O que anda em integridade anda seguro.",
    ref: "Provérbios 10:9",
    body: [
      "Integridade é ser o mesmo homem quando ninguém está olhando.",
      "Pequenas concessões abrem grandes brechas. Feche as portas antes que se tornem caminhos.",
      "Prática: confesse a um irmão do grupo uma área em que você precisa de prestação de contas.",
    ],
  },
  {
    day: 20,
    title: "O sacerdote do lar",
    verse: "Eu e a minha casa serviremos ao Senhor.",
    ref: "Josué 24:15",
    body: [
      "Josué não decidiu só por si. Decidiu pela casa. Essa é a vocação do homem cristão.",
      "Sua família precisa ver sua fé em ação, não apenas ouvir sobre ela.",
      "Prática: leia um salmo em voz alta à mesa no jantar de hoje.",
    ],
  },
];

const PLAN_KEY = "mamutes-reading-plan";
// Older versions kept one plan length and one list of days read.
const LEGACY_LENGTH_KEY = "mamutes-plan";
const LEGACY_PROGRESS_KEY = "mamutes-reading-progress";

type PlanProgress = { start: string; done: number[] };
type SavedPlans = { kind: PlanKind; days: number; progress: Record<string, PlanProgress> };

const planId = (kind: PlanKind, days: number) => `${kind}-${days}`;

/** Local calendar date as YYYY-MM-DD. */
function isoDay(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
}

function daysSince(start: string) {
  const [y, m, d] = start.split("-").map(Number);
  const from = new Date(y!, m! - 1, d!);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - from.getTime()) / 86_400_000);
}

function readSaved(): SavedPlans {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAN_KEY) ?? "null") as SavedPlans | null;
    if (saved && (saved.kind === "biblia" || saved.kind === "nt") && saved.days > 0) return saved;
  } catch {
    /* Start fresh below. */
  }
  // Carry over progress from the previous version. The demo seed (days 1-20 already read)
  // was never real progress, so it is dropped.
  const legacyDays = Number(localStorage.getItem(LEGACY_LENGTH_KEY));
  const days = legacyDays === 90 || legacyDays === 365 ? legacyDays : 180;
  let done: number[] = [];
  try {
    const old: unknown = JSON.parse(localStorage.getItem(LEGACY_PROGRESS_KEY) ?? "[]");
    if (Array.isArray(old) && old.every((d) => Number.isInteger(d))) done = old as number[];
  } catch {
    /* No earlier progress. */
  }
  const isDemoSeed = done.length === 20 && done.every((d, i) => d === i + 1);
  if (isDemoSeed) done = [];
  return {
    kind: "biblia",
    days,
    progress: { [planId("biblia", days)]: { start: daysAgo(done.length), done } },
  };
}

type Ctx = {
  kind: PlanKind;
  days: number;
  plan: PlanDay[];
  /** Day of the plan for today, counted from the day the person started it. */
  currentDay: number;
  done: Set<number>;
  toggle: (day: number) => void;
  choosePlan: (kind: PlanKind, days: number) => void;
  restart: () => void;
  /** False until the saved plan was read from the device (the first render uses a default). */
  ready: boolean;
};

// Keep a single context instance across hot reloads so Provider and consumers always match.
const g = globalThis as unknown as { __mamutesStoreCtx?: React.Context<Ctx | null> };
const C = g.__mamutesStoreCtx ?? (g.__mamutesStoreCtx = createContext<Ctx | null>(null));

export function StoreProvider({ children }: { children: ReactNode }) {
  const raw = usePlanRaw();
  const [saved, setSaved] = useState<SavedPlans>({ kind: "biblia", days: 180, progress: {} });
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      setSaved(readSaved());
    } catch {
      /* Storage unavailable: keep the default plan for this visit. */
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(saved));
    } catch {
      /* The app remains usable if the browser denies local storage. */
    }
  }, [saved, restored]);

  const { kind, days } = saved;
  const id = planId(kind, days);
  const progress = saved.progress[id] ?? { start: isoDay(), done: [] };
  const plan = useMemo(() => getReadingPlan(kind, days, raw), [kind, days, raw]);
  const currentDay = Math.min(Math.max(daysSince(progress.start) + 1, 1), plan.length);
  const done = useMemo(() => new Set(progress.done), [progress.done]);

  const update = (next: PlanProgress) =>
    setSaved((s) => ({ ...s, progress: { ...s.progress, [id]: next } }));

  const value: Ctx = {
    kind,
    days,
    plan,
    currentDay,
    done,
    toggle: (day) =>
      update({
        ...progress,
        done: done.has(day) ? progress.done.filter((d) => d !== day) : [...progress.done, day],
      }),
    choosePlan: (nextKind, nextDays) => {
      const n = Math.min(Math.max(1, Math.round(nextDays)), planDayLimit(nextKind));
      const nextId = planId(nextKind, n);
      setSaved((s) => ({
        kind: nextKind,
        days: n,
        // Returning to a plan keeps its progress; a new plan starts today.
        progress: s.progress[nextId]
          ? s.progress
          : { ...s.progress, [nextId]: { start: isoDay(), done: [] } },
      }));
    },
    restart: () => update({ start: isoDay(), done: [] }),
    ready: restored,
  };

  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useStore = () => {
  const c = useContext(C);
  if (!c) throw new Error("StoreProvider missing");
  return c;
};
