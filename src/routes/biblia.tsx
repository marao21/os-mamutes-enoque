import { useTexts } from "@/lib/overrides";
import { useStore } from "@/lib/store";
import { createFileRoute } from "@tanstack/react-router";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Page } from "@/components/Shell";
import { TextSizeControl, useReadingSize } from "@/components/TextSize";
import { ReadAloud } from "@/components/ReadAloud";
import { BookPicker } from "@/components/BookPicker";
import { currentSpeechOwner, stopSpeech } from "@/lib/speech";
import { getPlanSpot, savePlanSpot } from "@/lib/plan-position";
import {
  BOOKS,
  DEFAULT_VERSION,
  nearestVerseItem,
  downloadCompleteBibleOffline,
  isBundledVersion,
  planName,
  VERSIONS,
  fetchChapter,
  OfflineChapterUnavailableError,
  TOTAL_BIBLE_CHAPTERS,
  type Verse,
} from "@/lib/bible";
import { listPreparedOfflineChapterKeys } from "@/lib/offline-db";

export const Route = createFileRoute("/biblia")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { day?: number; b?: number; c?: number; v?: number } => {
    return {
      ...(s["b"] !== undefined ? { b: Number(s["b"]), c: Number(s["c"] ?? 1) } : {}),
      ...(s["day"] ? { day: Number(s["day"]) } : {}),
      ...(s["v"] ? { v: Number(s["v"]) } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Bíblia — Os Mamutes" },
      { name: "description", content: "Leia a Bíblia em várias versões." },
      { property: "og:title", content: "Bíblia — Os Mamutes" },
      { property: "og:description", content: "Leia a Bíblia em várias versões." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Biblia,
});

type DownloadDialogState = {
  version: string;
  status: "confirm" | "downloading" | "ready" | "error";
  completed: number;
  message: string;
};
const BIBLE_READING_KEY = "mamutes-bible-reading";

function readSavedBibleReading(): { version: string; bookIdx: number; chapter: number } | null {
  try {
    const value = JSON.parse(localStorage.getItem(BIBLE_READING_KEY) ?? "null") as {
      version?: unknown;
      bookIdx?: unknown;
      chapter?: unknown;
    } | null;
    if (
      !value ||
      typeof value.version !== "string" ||
      !VERSIONS.some((item) => item.id === value.version)
    )
      return null;
    if (
      !Number.isInteger(value.bookIdx) ||
      Number(value.bookIdx) < 0 ||
      Number(value.bookIdx) >= BOOKS.length
    )
      return null;
    const bookIdx = Number(value.bookIdx);
    if (
      !Number.isInteger(value.chapter) ||
      Number(value.chapter) < 1 ||
      Number(value.chapter) > BOOKS[bookIdx]!.ch
    )
      return null;
    return { version: value.version, bookIdx, chapter: Number(value.chapter) };
  } catch {
    return null;
  }
}

function Biblia() {
  const { day, b, c, v: startVerse } = Route.useSearch();
  const { plan: readingPlan, kind, days, ready: planReady } = useStore();
  const textSize = useReadingSize();
  const tx = useTexts();
  const today = day ? readingPlan[day - 1] : undefined;
  const planKey = `${kind}-${days}`;
  // Opening a plan day goes back to the chapter where the person stopped in that day.
  const spot = day ? getPlanSpot(planKey, day) : null;
  const resumeRef = spot
    ? today?.refs.find((r) => BOOKS.indexOf(r.book) === spot.b && r.chapter === spot.c)
    : undefined;
  const start = resumeRef ?? today?.refs[0];
  const startBookIdx = start ? BOOKS.indexOf(start.book) : undefined;
  const startChapter = start?.chapter;
  const savedReading = readSavedBibleReading();
  const [bookIdx, setBookIdx] = useState(b ?? startBookIdx ?? savedReading?.bookIdx ?? 0);
  const [chapter, setChapter] = useState(c ?? startChapter ?? savedReading?.chapter ?? 1);
  const [selectedVerse, setSelectedVerse] = useState(startVerse ?? 1);
  const [shouldScrollToVerse, setShouldScrollToVerse] = useState(Boolean(startVerse));
  const [version, setVersion] = useState(savedReading?.version ?? DEFAULT_VERSION);
  const [loadedVersion, setLoadedVersion] = useState(savedReading?.version ?? DEFAULT_VERSION);
  const [verses, setVerses] = useState<Verse[]>([]);
  // Which chapter the verses on screen belong to (they arrive after the selectors change).
  const [loadedKey, setLoadedKey] = useState("");
  const [speakingVerse, setSpeakingVerse] = useState<number | null>(null);
  // A verse the person tapped: the reading starts (or jumps) there.
  const [playRequest, setPlayRequest] = useState<{ item: number; nonce: number } | null>(null);
  // Chapter whose reading just ended: once the next chapter's verses arrive, keep reading.
  const [continueAfter, setContinueAfter] = useState<string | null>(null);

  // Verse to continue from once the next text loads (same verse in another translation).
  const [continueVerse, setContinueVerse] = useState<number | null>(null);

  // Changing the translation keeps the place: if Romanos 1:5 was being read in NVI, the
  // reading goes on from Romanos 1:5 in the new translation as soon as it loads.
  const firstVersion = useRef(true);
  useEffect(() => {
    if (firstVersion.current) {
      firstVersion.current = false;
      return;
    }
    const wasReading = currentSpeechOwner()?.startsWith("biblia:") ?? false;
    const verse = speakingVerse;
    stopSpeech();
    if (wasReading) {
      setContinueVerse(verse);
      setContinueAfter(loadedKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [downloadDialog, setDownloadDialog] = useState<DownloadDialogState | null>(null);
  const [versionMenuOpen, setVersionMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const downloadController = useRef<AbortController | null>(null);
  const checkingVersion = useRef(false);
  const book = BOOKS[bookIdx]!;

  useEffect(() => () => downloadController.current?.abort(), []);

  useEffect(() => {
    try {
      localStorage.setItem(BIBLE_READING_KEY, JSON.stringify({ version, bookIdx, chapter }));
    } catch {
      /* Keep reading if storage is unavailable. */
    }
  }, [version, bookIdx, chapter]);

  useEffect(() => {
    const referenceBook = b ?? startBookIdx;
    const referenceChapter = c ?? startChapter;
    if (referenceBook === undefined || referenceChapter === undefined) return;
    setBookIdx(referenceBook);
    setChapter(referenceChapter);
    setSelectedVerse(startVerse ?? 1);
    setShouldScrollToVerse(Boolean(startVerse));
  }, [b, c, day, startBookIdx, startChapter, startVerse]);

  const prepareOfflineBible = async (targetVersion: string, initialCount = 0) => {
    if (downloadController.current) return;
    const controller = new AbortController();
    downloadController.current = controller;
    setDownloadDialog({
      version: targetVersion,
      status: "downloading",
      completed: initialCount,
      message: "",
    });
    try {
      try {
        if (navigator.storage?.persist) await navigator.storage.persist();
      } catch {
        // Continue even if this browser does not grant persistent storage.
      }
      await downloadCompleteBibleOffline(
        targetVersion,
        (progress) => {
          setDownloadDialog({
            version: targetVersion,
            status: "downloading",
            completed: progress.completed,
            message: "",
          });
        },
        controller.signal,
      );
      setDownloadDialog({
        version: targetVersion,
        status: "ready",
        completed: TOTAL_BIBLE_CHAPTERS,
        message: "Tradução pronta para uso offline neste aparelho.",
      });
    } catch (error) {
      const saved = await listPreparedOfflineChapterKeys(targetVersion).catch(
        () => new Set<string>(),
      );
      setDownloadDialog({
        version: targetVersion,
        status: "error",
        completed: Math.min(saved.size, TOTAL_BIBLE_CHAPTERS),
        message: controller.signal.aborted
          ? "Download pausado. Os capítulos já salvos foram mantidos."
          : error instanceof Error
            ? error.message
            : "Não foi possível preparar a Bíblia offline.",
      });
    } finally {
      downloadController.current = null;
    }
  };

  const selectTranslation = async (nextVersion: string) => {
    if (checkingVersion.current || downloadController.current) return;
    if (isBundledVersion(nextVersion)) {
      // Bundled translations ship with the app, so there is nothing to download.
      setVersion(nextVersion);
      setDownloadDialog(null);
      return;
    }
    checkingVersion.current = true;
    try {
      const prepared = await listPreparedOfflineChapterKeys(nextVersion);
      const completed = Math.min(prepared.size, TOTAL_BIBLE_CHAPTERS);
      if (completed === TOTAL_BIBLE_CHAPTERS) {
        setVersion(nextVersion);
        setDownloadDialog(null);
        return;
      }
      const missing = TOTAL_BIBLE_CHAPTERS - completed;
      setDownloadDialog({
        version: nextVersion,
        status: "confirm",
        completed,
        message: completed
          ? `${completed.toLocaleString("pt-BR")} capítulos já estão salvos. Quer baixar os ${missing.toLocaleString("pt-BR")} que faltam?`
          : `Esta tradução ainda não está baixada. Quer salvar os ${TOTAL_BIBLE_CHAPTERS.toLocaleString("pt-BR")} capítulos para usar a Bíblia sem internet?`,
      });
    } finally {
      checkingVersion.current = false;
    }
  };

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    setLoadError("");
    fetchChapter(bookIdx, chapter, version)
      .then((v) => {
        if (alive) {
          setVerses(v);
          setLoadedVersion(version);
          setLoadedKey(`${version}:${bookIdx}:${chapter}`);
          setStatus("ok");
        }
      })
      .catch((error: unknown) => {
        if (!alive) return;
        if (
          error instanceof OfflineChapterUnavailableError &&
          typeof navigator !== "undefined" &&
          !navigator.onLine
        ) {
          const fallbackVersions = [...VERSIONS].sort(
            (a, b) => Number(b.id === version) - Number(a.id === version),
          );
          void (async () => {
            for (const candidate of fallbackVersions) {
              if (candidate.id === version) continue;
              try {
                const cachedVerses = await fetchChapter(bookIdx, chapter, candidate.id);
                if (!alive) return;
                setVerses(cachedVerses);
                setLoadedVersion(candidate.id);
                setLoadedKey(`${candidate.id}:${bookIdx}:${chapter}`);
                setStatus("ok");
                return;
              } catch {
                /* Try another locally cached translation. */
              }
            }
            if (alive) {
              setLoadError(error.message);
              setStatus("error");
            }
          })();
          return;
        }
        setLoadError(
          error instanceof OfflineChapterUnavailableError
            ? error.message
            : "Não foi possível carregar o capítulo agora. Verifique sua conexão e tente novamente.",
        );
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [bookIdx, chapter, version]);

  useEffect(() => {
    if (status !== "ok" || !shouldScrollToVerse) return;
    const el = document.getElementById(`vers-${selectedVerse}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    setShouldScrollToVerse(false);
  }, [status, selectedVerse, bookIdx, chapter, shouldScrollToVerse]);

  const navigate = Route.useNavigate();
  const fullPlan = readingPlan;
  // Remember the chapter of the plan day being read, to come back to it later.
  useEffect(() => {
    if (!day || !today || !planReady) return;
    const inDay = today.refs.some(
      (r) => BOOKS.indexOf(r.book) === bookIdx && r.chapter === chapter,
    );
    if (inDay) savePlanSpot(planKey, day, { b: bookIdx, c: chapter });
  }, [day, today, planKey, bookIdx, chapter, planReady]);

  const pos = today
    ? today.refs.findIndex((r) => BOOKS.indexOf(r.book) === bookIdx && r.chapter === chapter)
    : -1;
  const goTo = (bi: number, c: number) => {
    setBookIdx(bi);
    setChapter(c);
    setSelectedVerse(1);
    setShouldScrollToVerse(false);
    window.scrollTo({ top: 0 });
  };
  const next = () => {
    if (!today || pos < 0) return go(1);
    const r = today.refs[pos + 1];
    if (r) return goTo(BOOKS.indexOf(r.book), r.chapter);
    const nd = fullPlan[day!];
    if (nd) {
      navigate({ search: { day: nd.day } });
      goTo(BOOKS.indexOf(nd.refs[0]!.book), nd.refs[0]!.chapter);
    }
  };
  const prev = () => {
    if (!today || pos < 0) return go(-1);
    const r = today.refs[pos - 1];
    if (r) return goTo(BOOKS.indexOf(r.book), r.chapter);
    const pd = fullPlan[day! - 2];
    if (pd) {
      const l = pd.refs[pd.refs.length - 1]!;
      navigate({ search: { day: pd.day } });
      goTo(BOOKS.indexOf(l.book), l.chapter);
    }
  };
  const go = (delta: number) => {
    let b = bookIdx,
      c = chapter + delta;
    if (c < 1) {
      b = Math.max(0, b - 1);
      c = b === bookIdx ? 1 : BOOKS[b]!.ch;
    }
    if (c > BOOKS[b]!.ch) {
      if (b < BOOKS.length - 1) {
        b++;
        c = 1;
      } else c = BOOKS[b]!.ch;
    }
    setBookIdx(b);
    setChapter(c);
    setSelectedVerse(1);
    window.scrollTo({ top: 0 });
  };

  return (
    <Page
      kicker={today ? `Leitura do dia ${day} · ${planName(kind, days)}` : tx("biblia_kicker")}
      title={tx("biblia_title")}
    >
      {today && (
        <div className="mb-4 rounded-xl border border-gold bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Leitura de hoje
          </p>
          <p className="mb-2 font-medium text-foreground">{today.label}</p>
          {pos >= 0 && (
            <p className="mb-2 text-xs text-muted-foreground">
              Capítulo {pos + 1} de {today.refs.length} · toque em "Próximo" para seguir a ordem
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {today.refs.map((r) => {
              const bi = BOOKS.indexOf(r.book),
                on = bi === bookIdx && r.chapter === chapter;
              return (
                <button
                  key={`${bi}-${r.chapter}`}
                  onClick={() => {
                    setBookIdx(bi);
                    setChapter(r.chapter);
                    setSelectedVerse(1);
                    setShouldScrollToVerse(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground"}`}
                >
                  {r.book.pt} {r.chapter}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {/* Linha fina que acompanha a rolagem: a passagem, a tradução e o tamanho da letra. */}
      <div className="sticky top-0 z-20 -mx-4 mb-1 flex items-center gap-2 border-b border-border/60 bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          aria-label={`Passagem: ${book.pt} ${chapter}. Toque para escolher outra`}
          className="flex h-10 min-w-0 items-center gap-1 rounded-xl px-2 text-base font-bold text-foreground hover:bg-secondary"
        >
          <span className="truncate">
            {book.pt} {chapter}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
        <div className="relative">
          <button
            type="button"
            aria-label={`Tradução da Bíblia: ${VERSIONS.find((item) => item.id === version)?.label}`}
            aria-expanded={versionMenuOpen}
            onClick={() => setVersionMenuOpen((open) => !open)}
            className="flex h-10 items-center gap-1 rounded-xl px-2 text-sm font-bold text-gold hover:bg-secondary"
          >
            {VERSIONS.find((item) => item.id === version)?.label}
            <ChevronDown className="h-3 w-3" />
          </button>
          {versionMenuOpen && (
            <div
              role="group"
              aria-label="Escolha a tradução da Bíblia"
              className="absolute left-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xl"
            >
              {VERSIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={version === item.id}
                  disabled={Boolean(downloadController.current)}
                  onClick={() => {
                    setVersionMenuOpen(false);
                    void selectTranslation(item.id);
                  }}
                  className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-sm font-semibold disabled:opacity-50 ${version === item.id ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"}`}
                >
                  <span>{item.label}</span>
                  {version === item.id && <Check className="h-4 w-4" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="ml-auto">
          <TextSizeControl size={textSize} />
        </div>
      </div>
      <BookPicker
        bookIdx={bookIdx}
        hideTrigger
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(pickedBook, pickedChapter) => goTo(pickedBook, pickedChapter ?? 1)}
      />
      {downloadDialog && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && downloadDialog.status !== "downloading")
              setDownloadDialog(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="offline-download-title"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"
          >
            <h2 id="offline-download-title" className="text-lg font-bold text-foreground">
              Bíblia offline · {VERSIONS.find((item) => item.id === downloadDialog.version)?.label}
            </h2>
            {downloadDialog.status === "confirm" ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {downloadDialog.message}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  O download pode consumir dados e espaço. Se puder, use Wi-Fi.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      if (navigator.onLine) setVersion(downloadDialog.version);
                      setDownloadDialog(null);
                    }}
                    className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-foreground"
                  >
                    Agora não
                  </button>
                  <button
                    onClick={() => {
                      const { version: target, completed } = downloadDialog;
                      setVersion(target);
                      void prepareOfflineBible(target, completed);
                    }}
                    className="min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
                  >
                    Baixar tradução
                  </button>
                </div>
              </>
            ) : (
              <>
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  {downloadDialog.message ||
                    (downloadDialog.status === "downloading"
                      ? "Baixando capítulos… mantenha o app aberto e conectado."
                      : `${downloadDialog.completed.toLocaleString("pt-BR")} de ${TOTAL_BIBLE_CHAPTERS.toLocaleString("pt-BR")} capítulos salvos neste aparelho.`)}
                </p>
                <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
                  {downloadDialog.completed.toLocaleString("pt-BR")} de{" "}
                  {TOTAL_BIBLE_CHAPTERS.toLocaleString("pt-BR")} capítulos
                </p>
                <progress
                  className="mt-2 h-2 w-full accent-primary"
                  value={downloadDialog.completed}
                  max={TOTAL_BIBLE_CHAPTERS}
                  aria-label="Progresso do download da Bíblia"
                />
                <div className="mt-5 flex justify-end gap-2">
                  {downloadDialog.status === "downloading" ? (
                    <button
                      onClick={() => downloadController.current?.abort()}
                      className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-foreground"
                    >
                      Pausar
                    </button>
                  ) : downloadDialog.status === "error" ? (
                    <>
                      <button
                        onClick={() => setDownloadDialog(null)}
                        className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-foreground"
                      >
                        Fechar
                      </button>
                      <button
                        onClick={() => {
                          const { version: target, completed } = downloadDialog;
                          void prepareOfflineBible(target, completed);
                        }}
                        className="min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
                      >
                        Continuar baixando
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setDownloadDialog(null)}
                      className="min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
                    >
                      Concluir
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
      <article className="pb-28">
        <h2 className="mt-5 font-display text-5xl uppercase leading-none text-primary">
          {book.pt} {chapter}
        </h2>
        {status === "ok" && (
          <p className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
            <span>{verses.length} versículos</span>
            <span aria-hidden="true">•</span>
            <span className="font-bold text-gold">{loadedVersion}</span>
          </p>
        )}
        {status === "ok" && loadedKey && (
          <ReadAloud
            nav={{
              title: `${book.pt} ${chapter}`,
              onPrev: prev,
              onNext: next,
              onPick: () => setPickerOpen(true),
            }}
            id={`biblia:${loadedKey}`}
            resumeKey={`biblia:${bookIdx}:${chapter}`}
            playRequest={playRequest}
            resumeLabel={(i) => (i === 0 ? "início" : `versículo ${verses[i - 1]?.verse ?? i}`)}
            label="Ouvir"
            items={[`${book.pt}, capítulo ${chapter}.`, ...verses.map((v) => v.text)]}
            from={selectedVerse > 1 ? selectedVerse : 0}
            describe={(i) =>
              i === 0
                ? `${book.pt} ${chapter}`
                : `Versículo ${verses[i - 1]?.verse ?? i} de ${verses.length}`
            }
            onItem={(i) => {
              const verse = i ? (verses[i - 1]?.verse ?? null) : null;
              setSpeakingVerse(verse);
              if (verse)
                document
                  .getElementById(`vers-${verse}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            onEnd={() => {
              const lastChapter = bookIdx === BOOKS.length - 1 && chapter === book.ch;
              // In a plan, stop after the day's last chapter instead of starting tomorrow's.
              const endOfDay = today && pos === today.refs.length - 1;
              if (lastChapter || endOfDay) return;
              setContinueAfter(loadedKey);
              next();
            }}
            autoPlay={continueAfter !== null && loadedKey !== continueAfter}
            autoPlayFrom={continueVerse ? nearestVerseItem(verses, continueVerse) : 0}
            onAutoPlayed={() => {
              setContinueAfter(null);
              setContinueVerse(null);
            }}
          />
        )}
        {status === "loading" && <p className="mt-6 text-muted-foreground">Carregando…</p>}
        {status === "error" && (
          <p role="status" className="mt-6 text-sm text-muted-foreground">
            {loadError}
          </p>
        )}
        {status === "ok" && (
          <>
            <p className="mt-4 text-xs text-muted-foreground">
              Toque num versículo para ouvir a partir dele.
            </p>
            {/* O capítulo corre como um texto só. Enquanto a voz lê, o versículo do momento
                fica aceso e o resto recua — como numa Bíblia acompanhada com o dedo. */}
            <div
              className="mt-3 font-serif-read leading-[1.95] text-foreground [overflow-wrap:anywhere]"
              style={{ fontSize: `${textSize.scale * 1.2}rem` }}
            >
              {verses.map((v, index) => {
                const reading = speakingVerse === v.verse;
                const dimmed = speakingVerse !== null && !reading;
                return (
                  <span
                    key={v.verse}
                    id={`vers-${v.verse}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Ouvir a partir do versículo ${v.verse}`}
                    onClick={() => setPlayRequest({ item: index + 1, nonce: Date.now() })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPlayRequest({ item: index + 1, nonce: Date.now() });
                      }
                    }}
                    className={`cursor-pointer transition-colors duration-300 ${
                      dimmed
                        ? "text-muted-foreground/45"
                        : selectedVerse > 1 && selectedVerse === v.verse && !reading
                          ? "bg-gold/10 text-foreground"
                          : "text-foreground"
                    }`}
                  >
                    <sup
                      className={`mr-0.5 align-super text-[0.6em] font-bold ${dimmed ? "text-muted-foreground/45" : "text-gold"}`}
                    >
                      {v.verse}
                    </sup>
                    {v.text}{" "}
                  </span>
                );
              })}
            </div>
          </>
        )}
      </article>
    </Page>
  );
}
