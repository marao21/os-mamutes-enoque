import { PLAN_180_RAW } from "./plan-data";
import {
  getOfflineBibleChapter,
  listPreparedOfflineChapterKeys,
  saveOfflineBibleChapter,
} from "./offline-db";
export type Book = { pt: string; en: string; ch: number };

export const BOOKS: Book[] = [
  ["Gênesis", "genesis", 50],
  ["Êxodo", "exodus", 40],
  ["Levítico", "leviticus", 27],
  ["Números", "numbers", 36],
  ["Deuteronômio", "deuteronomy", 34],
  ["Josué", "joshua", 24],
  ["Juízes", "judges", 21],
  ["Rute", "ruth", 4],
  ["1 Samuel", "1 samuel", 31],
  ["2 Samuel", "2 samuel", 24],
  ["1 Reis", "1 kings", 22],
  ["2 Reis", "2 kings", 25],
  ["1 Crônicas", "1 chronicles", 29],
  ["2 Crônicas", "2 chronicles", 36],
  ["Esdras", "ezra", 10],
  ["Neemias", "nehemiah", 13],
  ["Ester", "esther", 10],
  ["Jó", "job", 42],
  ["Salmos", "psalms", 150],
  ["Provérbios", "proverbs", 31],
  ["Eclesiastes", "ecclesiastes", 12],
  ["Cantares", "song of solomon", 8],
  ["Isaías", "isaiah", 66],
  ["Jeremias", "jeremiah", 52],
  ["Lamentações", "lamentations", 5],
  ["Ezequiel", "ezekiel", 48],
  ["Daniel", "daniel", 12],
  ["Oséias", "hosea", 14],
  ["Joel", "joel", 3],
  ["Amós", "amos", 9],
  ["Obadias", "obadiah", 1],
  ["Jonas", "jonah", 4],
  ["Miquéias", "micah", 7],
  ["Naum", "nahum", 3],
  ["Habacuque", "habakkuk", 3],
  ["Sofonias", "zephaniah", 3],
  ["Ageu", "haggai", 2],
  ["Zacarias", "zechariah", 14],
  ["Malaquias", "malachi", 4],
  ["Mateus", "matthew", 28],
  ["Marcos", "mark", 16],
  ["Lucas", "luke", 24],
  ["João", "john", 21],
  ["Atos", "acts", 28],
  ["Romanos", "romans", 16],
  ["1 Coríntios", "1 corinthians", 16],
  ["2 Coríntios", "2 corinthians", 13],
  ["Gálatas", "galatians", 6],
  ["Efésios", "ephesians", 6],
  ["Filipenses", "philippians", 4],
  ["Colossenses", "colossians", 4],
  ["1 Tessalonicenses", "1 thessalonians", 5],
  ["2 Tessalonicenses", "2 thessalonians", 3],
  ["1 Timóteo", "1 timothy", 6],
  ["2 Timóteo", "2 timothy", 4],
  ["Tito", "titus", 3],
  ["Filemom", "philemon", 1],
  ["Hebreus", "hebrews", 13],
  ["Tiago", "james", 5],
  ["1 Pedro", "1 peter", 5],
  ["2 Pedro", "2 peter", 3],
  ["1 João", "1 john", 5],
  ["2 João", "2 john", 1],
  ["3 João", "3 john", 1],
  ["Judas", "jude", 1],
  ["Apocalipse", "revelation", 22],
].map(([pt, en, ch]) => ({ pt: pt as string, en: en as string, ch: ch as number }));

// Versions with a `file` ship inside the app (public/bible) and work offline;
// the others are loaded from bolls.life chapter by chapter.
export const VERSIONS: { id: string; label: string; lang: string; file?: string }[] = [
  { id: "NVI", label: "NVI", lang: "pt", file: "nvi" },
  { id: "ACF11", label: "ACF", lang: "pt", file: "acf" },
  { id: "ARC09", label: "ARC", lang: "pt", file: "arc" },
  { id: "ARA", label: "ARA", lang: "pt", file: "ara" },
  { id: "AA", label: "AA", lang: "pt", file: "aa" },
  { id: "NAA", label: "NAA", lang: "pt", file: "naa" },
  { id: "NVT", label: "NVT", lang: "pt", file: "nvt" },
  { id: "NTLH", label: "NTLH", lang: "pt", file: "ntlh" },
  { id: "NBV07", label: "NBV", lang: "pt" },
  { id: "KJA", label: "KJA", lang: "pt" },
];

export const DEFAULT_VERSION = "NVI";

export const BUNDLED_BIBLE_FILES = VERSIONS.flatMap((v) =>
  v.file ? [`/bible/${v.file}.json`] : [],
);

export function isBundledVersion(version: string) {
  return Boolean(VERSIONS.find((v) => v.id === version)?.file);
}

export type Verse = { verse: number; text: string };

export const TOTAL_BIBLE_CHAPTERS = BOOKS.reduce((sum, book) => sum + book.ch, 0);

export type BibleDownloadProgress = { completed: number; total: number };
export type FetchChapterOptions = { signal?: AbortSignal; preserveOffline?: boolean };

export class OfflineChapterUnavailableError extends Error {
  constructor() {
    super(
      "Este capítulo ainda não foi salvo neste aparelho. Conecte-se à internet para carregá-lo uma vez.",
    );
    this.name = "OfflineChapterUnavailableError";
  }
}

const clean = (t: string) =>
  t
    .replace(/<sup>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Whole translation as books → chapters → verse texts, in BOOKS order.
const bundledBibles = new Map<string, Promise<string[][][]>>();

function loadBundledBible(file: string): Promise<string[][][]> {
  let pending = bundledBibles.get(file);
  if (!pending) {
    pending = fetch(`/bible/${file}.json`).then(async (response) => {
      if (!response.ok) throw new Error("Não foi possível abrir a Bíblia.");
      return (await response.json()) as string[][][];
    });
    pending.catch(() => bundledBibles.delete(file));
    bundledBibles.set(file, pending);
  }
  return pending;
}

async function bundledChapter(file: string, bookIndex: number, chapter: number) {
  let bible: string[][][];
  try {
    bible = await loadBundledBible(file);
  } catch (error) {
    if (typeof navigator !== "undefined" && !navigator.onLine)
      throw new OfflineChapterUnavailableError();
    throw error;
  }
  const texts = bible[bookIndex]?.[chapter - 1];
  if (!texts?.length) throw new Error("Capítulo não encontrado nesta tradução.");
  return texts.map((text, index) => ({ verse: index + 1, text }));
}

export async function fetchChapter(
  bookIndex: number,
  chapter: number,
  version: string,
  options: FetchChapterOptions = {},
): Promise<Verse[]> {
  const file = VERSIONS.find((v) => v.id === version)?.file;
  if (file) return bundledChapter(file, bookIndex, chapter);

  const cacheKey = `${version}:${bookIndex + 1}:${chapter}`;
  const cached = options.preserveOffline ? null : await getOfflineBibleChapter(cacheKey);
  const online = typeof navigator === "undefined" || navigator.onLine;

  if (!online) {
    if (cached) return cached;
    throw new OfflineChapterUnavailableError();
  }

  try {
    const controller = new AbortController();
    const abortRequest = () => controller.abort();
    if (options.signal?.aborted) controller.abort();
    options.signal?.addEventListener("abort", abortRequest, { once: true });
    const timeout = setTimeout(() => controller.abort(), 10_000);
    let response: Response;
    try {
      response = await fetch(
        `https://bolls.life/get-text/${version}/${bookIndex + 1}/${chapter}/`,
        { signal: controller.signal },
      );
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", abortRequest);
    }
    if (!response.ok) throw new Error("Não foi possível carregar o capítulo");
    const data: { verse: number; text: string }[] = await response.json();
    if (!Array.isArray(data) || data.length === 0)
      throw new Error("A API não retornou versículos para este capítulo.");
    const verses = data.map((v) => ({ verse: v.verse, text: clean(v.text) }));
    const saved = await saveOfflineBibleChapter(
      cacheKey,
      version,
      verses,
      options.preserveOffline ?? false,
    );
    if (options.preserveOffline && !saved)
      throw new Error("O armazenamento deste aparelho não permitiu salvar o capítulo.");
    return verses;
  } catch (error) {
    if (cached && !options.preserveOffline) return cached;
    if (options.signal?.aborted) throw new Error("Download cancelado.");
    if (typeof navigator !== "undefined" && !navigator.onLine)
      throw new OfflineChapterUnavailableError();
    if (options.preserveOffline) {
      throw new Error(
        `Não foi possível baixar e salvar ${BOOKS[bookIndex]!.pt} ${chapter}. Verifique a conexão e o espaço disponível no aparelho.`,
      );
    }
    if (error instanceof Error) throw error;
    throw new Error("Não foi possível carregar o capítulo.");
  }
}

export async function downloadCompleteBibleOffline(
  version: string,
  onProgress: (progress: BibleDownloadProgress) => void,
  signal: AbortSignal,
): Promise<void> {
  const file = VERSIONS.find((v) => v.id === version)?.file;
  if (file) {
    await loadBundledBible(file);
    onProgress({ completed: TOTAL_BIBLE_CHAPTERS, total: TOTAL_BIBLE_CHAPTERS });
    return;
  }
  if (typeof navigator !== "undefined" && !navigator.onLine)
    throw new OfflineChapterUnavailableError();

  const prepared = await listPreparedOfflineChapterKeys(version);
  const chapters = BOOKS.flatMap((book, bookIndex) =>
    Array.from({ length: book.ch }, (_, index) => ({
      bookIndex,
      bookName: book.pt,
      chapter: index + 1,
      key: `${version}:${bookIndex + 1}:${index + 1}`,
    })),
  );
  let completed = chapters.filter(({ key }) => prepared.has(key)).length;
  let nextChapter = 0;
  let stopped = false;
  let firstFailure: Error | null = null;
  onProgress({ completed, total: TOTAL_BIBLE_CHAPTERS });

  const worker = async () => {
    while (!stopped && nextChapter < chapters.length) {
      if (signal.aborted) {
        stopped = true;
        firstFailure ??= new Error("Download pausado.");
        break;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        stopped = true;
        firstFailure ??= new Error(
          "A conexão caiu. Os capítulos salvos foram mantidos; conecte-se e continue o download.",
        );
        break;
      }
      const current = chapters[nextChapter++];
      if (!current || prepared.has(current.key)) continue;

      let saved = false;
      let lastError: unknown;
      for (let attempt = 0; attempt < 3 && !saved; attempt += 1) {
        try {
          await fetchChapter(current.bookIndex, current.chapter, version, {
            signal,
            preserveOffline: true,
          });
          saved = true;
          prepared.add(current.key);
          completed += 1;
          onProgress({ completed, total: TOTAL_BIBLE_CHAPTERS });
        } catch (error) {
          lastError = error;
          if (signal.aborted) break;
          if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
        }
      }

      if (!saved) {
        stopped = true;
        firstFailure = signal.aborted
          ? new Error(
              "Download pausado. Os capítulos já salvos foram mantidos; toque em baixar para continuar.",
            )
          : new Error(
              `Falha ao salvar ${current.bookName} ${current.chapter}. Os capítulos salvos foram mantidos; tente continuar quando a conexão estiver estável. ${lastError instanceof Error ? lastError.message : ""}`,
            );
      }
    }
  };

  await Promise.all([worker(), worker()]);
  if (firstFailure) throw firstFailure;
  if (completed !== TOTAL_BIBLE_CHAPTERS)
    throw new Error("A Bíblia ainda não foi totalmente salva neste aparelho.");
}

export type PlanDay = { day: number; label: string; refs: { book: Book; chapter: number }[] };
export type PlanLength = 90 | 180 | 365;
export const PLAN_LENGTHS: { id: PlanLength; label: string }[] = [
  { id: 90, label: "90 dias" },
  { id: 180, label: "180 dias" },
  { id: 365, label: "1 ano" },
];

type Ref = { book: Book; chapter: number };
const toRefs = (s: [number, number, number][]): Ref[] =>
  s.flatMap(([b, a, z]) =>
    Array.from({ length: z - a + 1 }, (_, k) => ({ book: BOOKS[b]!, chapter: a + k })),
  );

function labelOf(refs: Ref[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < refs.length) {
    const b = refs[i]!.book,
      a = refs[i]!.chapter;
    let z = a;
    while (i + 1 < refs.length && refs[i + 1]!.book === b && refs[i + 1]!.chapter === z + 1) {
      i++;
      z++;
    }
    parts.push(z === a ? `${b.pt} ${a}` : `${b.pt} ${a} ao ${z}`);
    i++;
  }
  return parts.join(" / ");
}

const BASE_DEFAULT: PlanDay[] = PLAN_180_RAW.map((d, i) => ({
  day: i + 1,
  label: d.label,
  refs: toRefs(d.s),
}));

export function getPlan(
  len: PlanLength,
  raw?: { label: string; s: [number, number, number][] }[],
): PlanDay[] {
  const BASE: PlanDay[] =
    raw && raw !== PLAN_180_RAW
      ? raw.map((d, i) => ({
          day: i + 1,
          label: d.label || labelOf(toRefs(d.s)),
          refs: toRefs(d.s),
        }))
      : BASE_DEFAULT;
  if (len === 180) return BASE;
  if (len === 90) {
    return Array.from({ length: 90 }, (_, i) => {
      const refs = [...BASE[i * 2]!.refs, ...BASE[i * 2 + 1]!.refs];
      return { day: i + 1, label: labelOf(refs), refs };
    });
  }
  // 1 ano: cada dia de 180 dividido ao meio (seguindo a mesma ordem), até 365 dias
  const out: Ref[][] = [];
  BASE.forEach((d) => {
    if (d.refs.length < 2) {
      out.push(d.refs);
      return;
    }
    const h = Math.ceil(d.refs.length / 2);
    out.push(d.refs.slice(0, h), d.refs.slice(h));
  });
  while (out.length > 365) {
    let k = 0;
    for (let j = 1; j < out.length - 1; j++)
      if (out[j]!.length + out[j + 1]!.length < out[k]!.length + out[k + 1]!.length) k = j;
    out.splice(k, 2, [...out[k]!, ...out[k + 1]!]);
  }
  while (out.length < 365) {
    let k = 0;
    out.forEach((r, j) => {
      if (r.length > out[k]!.length) k = j;
    });
    const r = out[k]!,
      h = Math.ceil(r.length / 2);
    out.splice(k, 1, r.slice(0, h), r.slice(h));
  }
  return out.map((refs, i) => ({ day: i + 1, label: labelOf(refs), refs }));
}

export const PLAN: PlanDay[] = BASE_DEFAULT;

type PlanRaw = { label: string; s: [number, number, number][] }[];

export type PlanKind = "biblia" | "nt";
export const PLAN_KINDS: { id: PlanKind; label: string }[] = [
  { id: "biblia", label: "Bíblia toda" },
  { id: "nt", label: "Novo Testamento" },
];
export const PLAN_PRESETS: Record<PlanKind, { days: number; label: string }[]> = {
  biblia: PLAN_LENGTHS.map(({ id, label }) => ({ days: id, label })),
  nt: [{ days: 30, label: "30 dias" }],
};
const NEW_TESTAMENT_START = BOOKS.findIndex((b) => b.en === "matthew");

/** Chapters of a plan in reading order. The whole Bible follows the (editable) 180-day order. */
export function planChapters(kind: PlanKind, raw?: PlanRaw): Ref[] {
  if (kind === "nt")
    return BOOKS.slice(NEW_TESTAMENT_START).flatMap((book) =>
      Array.from({ length: book.ch }, (_, i) => ({ book, chapter: i + 1 })),
    );
  return getPlan(180, raw).flatMap((d) => d.refs);
}

export function planDayLimit(kind: PlanKind) {
  return planChapters(kind).length;
}

export function planName(kind: PlanKind, days: number) {
  const preset = PLAN_PRESETS[kind].find((p) => p.days === days);
  return `${PLAN_KINDS.find((k) => k.id === kind)!.label} · ${preset?.label ?? `${days} dias`}`;
}

/**
 * Daily readings for any plan and length. The whole Bible in 90/180/365 days keeps the
 * curated plans; any other length spreads the chapters evenly over the chosen days.
 */
export function getReadingPlan(kind: PlanKind, days: number, raw?: PlanRaw): PlanDay[] {
  if (kind === "biblia" && (days === 90 || days === 180 || days === 365)) return getPlan(days, raw);
  const refs = planChapters(kind, raw);
  const n = Math.min(Math.max(1, Math.round(days)), refs.length);
  return Array.from({ length: n }, (_, i) => {
    const dayRefs = refs.slice(
      Math.floor((i * refs.length) / n),
      Math.floor(((i + 1) * refs.length) / n),
    );
    return { day: i + 1, label: labelOf(dayRefs), refs: dayRefs };
  });
}

/**
 * Item (1 = first verse) to continue from in another translation: the same verse, or the
 * closest one before it when that translation joins or numbers verses differently.
 */
export function nearestVerseItem(verses: { verse: number }[], verse: number) {
  let item = 0;
  verses.forEach((v, i) => {
    if (v.verse <= verse) item = i + 1;
  });
  return item || (verses.length ? 1 : 0);
}
