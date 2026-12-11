import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Smartphone,
  Square,
  Volume2,
  Sparkles,
  Download,
  Loader2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  RATE_MAX,
  RATE_MIN,
  RATE_STEP,
  SYSTEM_VOICE,
  describeVoice,
  openVoiceSettings,
  pauseSpeech,
  previewVoice,
  refreshVoices,
  resumeSpeech,
  setSpeechRate,
  setSpeechVoice,
  speechSupported,
  startSpeech,
  stopSpeech,
  preloadSpeech,
  useSpeech,
} from "@/lib/speech";
import { isIOSDevice } from "@/lib/install";
import {
  clearReadingPosition,
  getReadingPosition,
  saveReadingPosition,
} from "@/lib/reading-position";
import {
  AI_VOICES,
  type AiVoice,
  aiVoiceDownloaded,
  aiVoiceSupported,
  downloadAiVoice,
  isAiVoice,
  prewarmAiVoice,
  removeAiVoice,
  storedAiVoices,
} from "@/lib/ai-voice";

/** "0,85x" with a word, so the number is easy to understand. */
function rateLabel(rate: number) {
  const text = `${rate.toFixed(2).replace(".", ",")}x`;
  if (rate < 0.95) return `${text} · mais devagar`;
  if (rate > 1.05) return `${text} · mais rápido`;
  return `${text} · normal`;
}

/**
 * "Ouvir" and "Voz" buttons for a text made of items (verses, stanzas, paragraphs). It reads
 * with the phone's voice unless another one was chosen in "Voz". While reading, a bar fixed
 * at the bottom of the screen controls it, so it stays reachable while scrolling.
 */
export function ReadAloud({
  id,
  items,
  from = 0,
  label = "Ouvir",
  onItem,
  onEnd,
  autoPlay = false,
  onAutoPlayed,
  describe,
  resumeKey,
  resumeLabel,
  playRequest,
  autoPlayFrom = 0,
  nav,
}: {
  /** Unique per text, e.g. "biblia:NVI:40:1". */
  id: string;
  items: string[];
  /** Item to start from (e.g. the verse picked in the selector). */
  from?: number;
  label?: string;
  /** Called with the item being read, or null when reading stops. */
  onItem?: (item: number | null) => void;
  /** Called when the last item finished (e.g. to go to the next chapter). */
  onEnd?: () => void;
  /** Start reading as soon as the items are ready (used after moving to the next chapter). */
  autoPlay?: boolean;
  onAutoPlayed?: () => void;
  /** Text for the bottom bar, e.g. "Versículo 3 de 25". */
  describe?: (item: number) => string;
  /**
   * Remembers where the reading stopped under this key (e.g. "biblia:39:5"), so "Ouvir"
   * continues from there after stopping, leaving the page or closing the app.
   */
  resumeKey?: string;
  /** Short name of the place to continue from, e.g. "versículo 10". */
  resumeLabel?: (item: number) => string;
  /** Item where an automatic start begins (e.g. the same verse after changing translation). */
  autoPlayFrom?: number;
  /** Start reading at an item the person tapped (a new `nonce` each tap). */
  playRequest?: { item: number; nonce: number } | null;
  /**
   * Barra única embaixo da tela, no lugar dos botões soltos: tocar/pausar de um lado e a
   * passagem do outro, com as setas de capítulo. Usada na Bíblia.
   */
  nav?: {
    /** O que está sendo lido, p.ex. "Josué 10". */
    title: string;
    onPrev: () => void;
    onNext: () => void;
    /** Abrir a escolha de livro e capítulo. */
    onPick: () => void;
  };
}) {
  const speech = useSpeech();
  const active = speech.owner === id && speech.status !== "idle";
  const [voicesOpen, setVoicesOpen] = useState(false);
  const callbacks = useRef({ onItem, onEnd });
  callbacks.current = { onItem, onEnd };
  // Where the last reading of this text stopped (null = start from the top).
  const [saved, setSaved] = useState<number | null>(null);
  useEffect(() => {
    if (active) return;
    const item = resumeKey ? getReadingPosition(resumeKey) : null;
    setSaved(item !== null && item < items.length ? item : null);
  }, [resumeKey, active, items.length]);

  // Picking a verse in the selector (the "from" changing) wins over the remembered place.
  const firstFrom = useRef(true);
  useEffect(() => {
    if (firstFrom.current) {
      firstFrom.current = false;
      return;
    }
    if (from > 0 && resumeKey) {
      clearReadingPosition(resumeKey);
      setSaved(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  const start = (at = from) =>
    startSpeech(id, items, at, {
      onItem: (i) => {
        if (resumeKey) saveReadingPosition(resumeKey, i);
        callbacks.current.onItem?.(i);
      },
      onEnd: () => {
        // Finished: next time this text starts from the top.
        if (resumeKey) clearReadingPosition(resumeKey);
        setSaved(null);
        callbacks.current.onItem?.(null);
        callbacks.current.onEnd?.();
      },
    });

  // Tapping a verse/stanza reads from there, even while another part is being read.
  useEffect(() => {
    if (playRequest && items.length) start(playRequest.item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playRequest?.nonce]);

  // With the AI voice chosen, start its engine while the person is still looking at the text.
  useEffect(() => {
    if (!isAiVoice(speech.voiceUri)) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => prewarmAiVoice(speech.voiceUri));
  }, [speech.voiceUri]);

  // With the AI voice, prepare the first pieces as soon as the text is on screen, so "Ouvir"
  // starts at once (from the remembered place when there is one).
  useEffect(() => {
    if (!isAiVoice(speech.voiceUri) || !items.length || active) return;
    const timer = window.setTimeout(() => preloadSpeech(items, saved ?? from), 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, items.length, speech.voiceUri, saved, from]);

  // Leaving the page or switching text stops the reading of this one.
  useEffect(() => () => stopSpeech(id), [id]);
  useEffect(() => {
    if (!active) onItem?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => {
    if (autoPlay && items.length) {
      start(autoPlayFrom);
      onAutoPlayed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, items.length, id]);

  if (!speech.supported || !items.length) return null;

  const barButton =
    "flex h-12 min-w-12 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors";

  // --- Barra única da Bíblia: tocar/pausar, a passagem e as setas de capítulo.
  if (nav) {
    const playing = active && speech.status === "playing";
    const status = !active
      ? saved !== null && resumeLabel
        ? `Continuar do ${resumeLabel(saved)}`
        : ""
      : speech.status === "paused"
        ? "Pausado"
        : speech.preparing
          ? "Preparando a voz…"
          : speech.item >= 0 && describe
            ? describe(speech.item)
            : "Lendo";
    return (
      <>
        <div
          role="region"
          aria-label="Leitura da Bíblia"
          className="fixed inset-x-0 bottom-0 z-50 bg-gradient-to-t from-background from-55% via-background/90 to-transparent px-3 pb-3 pt-14"
          style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto max-w-md">
            {status && (
              <p
                className="truncate pb-1.5 text-center text-xs text-muted-foreground"
                aria-live="polite"
              >
                {status}
                {active && (
                  <button
                    type="button"
                    onClick={() => stopSpeech(id)}
                    className="ml-2 font-semibold text-primary underline"
                  >
                    parar
                  </button>
                )}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  playing ? pauseSpeech() : active ? resumeSpeech() : start(saved ?? from)
                }
                aria-label={playing ? "Pausar a leitura" : "Ouvir em voz alta"}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-card/90 text-primary shadow-lg backdrop-blur"
              >
                {playing ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
              </button>
              <div className="flex h-14 min-w-0 flex-1 items-center rounded-full border border-border bg-card/90 shadow-lg backdrop-blur">
                <button
                  type="button"
                  onClick={nav.onPrev}
                  aria-label="Capítulo anterior"
                  className="flex h-full w-12 shrink-0 items-center justify-center rounded-l-full text-muted-foreground"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={nav.onPick}
                  className="h-full min-w-0 flex-1 truncate text-center text-base font-bold text-foreground"
                >
                  {nav.title}
                </button>
                <button
                  type="button"
                  onClick={nav.onNext}
                  aria-label="Próximo capítulo"
                  className="flex h-full w-12 shrink-0 items-center justify-center rounded-r-full text-muted-foreground"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setVoicesOpen(true)}
                aria-label="Escolher a voz da leitura"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-lg backdrop-blur"
              >
                <Mic className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        <VoicePicker open={voicesOpen} onOpenChange={setVoicesOpen} />
      </>
    );
  }

  return (
    <>
      {!active && (
        <div className="inline-flex flex-wrap items-center gap-1.5">
          {saved !== null ? (
            <>
              <button
                type="button"
                onClick={() => start(saved)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow"
              >
                <Play className="h-5 w-5" /> Continuar
                {resumeLabel && <span className="font-semibold">({resumeLabel(saved)})</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (resumeKey) clearReadingPosition(resumeKey);
                  setSaved(null);
                  start(0);
                }}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground"
              >
                <Volume2 className="h-4 w-4 text-primary" /> Do início
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => start()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow"
            >
              <Volume2 className="h-5 w-5" /> {label}
            </button>
          )}
          <button
            type="button"
            onClick={() => setVoicesOpen(true)}
            aria-label="Escolher a voz da leitura"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground"
          >
            <Mic className="h-4 w-4 text-primary" /> Voz
          </button>
        </div>
      )}

      {active && (
        <div
          role="region"
          aria-label="Leitura em voz alta"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-gold/60 bg-card/95 p-2 shadow-2xl backdrop-blur"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <p
            className="truncate px-2 pb-1.5 text-center text-sm text-muted-foreground"
            aria-live="polite"
          >
            {speech.status === "paused"
              ? "Pausado · "
              : speech.preparing
                ? "Preparando a voz… · "
                : "Lendo · "}
            {speech.item >= 0 && describe ? describe(speech.item) : label}
          </p>
          <div className="flex items-center gap-1.5">
            {speech.status === "playing" ? (
              <button
                type="button"
                onClick={pauseSpeech}
                className={`${barButton} flex-1 bg-primary text-base text-primary-foreground`}
              >
                <Pause className="h-5 w-5" /> <span className="ml-1.5">Pausar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resumeSpeech}
                className={`${barButton} flex-1 bg-primary text-base text-primary-foreground`}
              >
                <Play className="h-5 w-5" /> <span className="ml-1.5">Continuar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setVoicesOpen(true)}
              aria-label="Escolher voz e velocidade"
              className={`${barButton} border border-border text-foreground`}
            >
              <Mic className="h-5 w-5" /> <span className="ml-1">Voz</span>
            </button>
            <button
              type="button"
              onClick={() => stopSpeech(id)}
              aria-label="Parar a leitura"
              className={`${barButton} border border-border text-foreground`}
            >
              <Square className="h-4 w-4" /> <span className="ml-1">Parar</span>
            </button>
          </div>
        </div>
      )}

      <VoicePicker open={voicesOpen} onOpenChange={setVoicesOpen} />
    </>
  );
}

function VoiceRow({
  title,
  subtitle,
  detail,
  chosen,
  icon,
  onClick,
}: {
  title: ReactNode;
  subtitle: string;
  detail?: string;
  chosen: boolean;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left ${chosen ? "border-primary bg-primary/10" : "border-border bg-card"}`}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-foreground">{title}</span>
        <span className="block text-sm text-muted-foreground">{subtitle}</span>
        {detail && (
          <span className="block truncate text-xs text-muted-foreground/70">{detail}</span>
        )}
      </span>
      {chosen && <Check className="h-6 w-6 shrink-0 text-primary" />}
    </button>
  );
}

function VoicePicker({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const speech = useSpeech();
  const reading = speech.status !== "idle";
  const [showSteps, setShowSteps] = useState(false);
  const ios = typeof navigator !== "undefined" && isIOSDevice(navigator);
  // Chrome on Android lists languages, not voices, and always speaks with the phone's default
  // engine (see Chromium's TtsPlatformImpl.java), so a voice list there would not change anything.
  const android = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
  // No app instalado o Android não empresta a voz do sistema para a tela do app:
  // só a voz de IA do próprio app lê em voz alta.
  const semVozDoCelular = !speechSupported();
  const choose = (uri: string) => {
    setSpeechVoice(uri);
    // While a text is being read it simply continues with the new voice.
    if (!reading) previewVoice(uri);
  };
  // Try to open the phone's voice settings; if the phone does not allow it (the page is still
  // on screen a moment later), show the written steps instead.
  const openSettings = () => {
    if (!openVoiceSettings()) return setShowSteps(true);
    window.setTimeout(() => {
      if (document.visibilityState === "visible") setShowSteps(true);
    }, 1200);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !reading) stopSpeech();
        onOpenChange(o);
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-md space-y-3 overflow-y-auto rounded-2xl p-4"
      >
        <DialogTitle className="flex items-center gap-2 font-display text-2xl uppercase">
          <Mic className="h-6 w-6 text-primary" /> Vozes do narrador
        </DialogTitle>
        <p className="text-sm text-muted-foreground">
          {semVozDoCelular
            ? "Aqui no app a leitura é feita pela voz de IA dos Mamutes. Baixe a voz uma vez, com internet, e depois ela lê sem internet."
            : android
              ? "No Android, o app lê com a voz do mecanismo de voz do celular. Toque para ouvir."
              : "Toque numa voz para ouvir como ela fala. A escolhida fica marcada."}
        </p>

        <AiVoiceCard onChoose={choose} />

        <ul className="space-y-2">
          {!semVozDoCelular && (
            <li>
              <VoiceRow
                title={
                  <>
                    Voz do celular
                    <span className="ml-2 rounded bg-gold/15 px-1.5 py-0.5 text-[11px] font-semibold text-gold">
                      Padrão
                    </span>
                  </>
                }
                subtitle="A voz configurada no seu celular"
                chosen={speech.voiceUri === SYSTEM_VOICE}
                icon={<Smartphone className="h-6 w-6 shrink-0 text-gold" />}
                onClick={() => choose(SYSTEM_VOICE)}
              />
            </li>
          )}
          {!semVozDoCelular &&
            !android &&
            speech.voices.map((v, i) => (
              <li key={v.uri}>
                <VoiceRow
                  title={`Voz ${i + 1}`}
                  subtitle={describeVoice(v)}
                  detail={v.name}
                  chosen={speech.voiceUri === v.uri}
                  icon={<Volume2 className="h-6 w-6 shrink-0 text-gold" />}
                  onClick={() => choose(v.uri)}
                />
              </li>
            ))}
        </ul>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Velocidade
          </p>
          <p className="mb-2 text-center text-lg font-bold text-foreground" aria-live="polite">
            {rateLabel(speech.rate)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSpeechRate(speech.rate - RATE_STEP)}
              disabled={speech.rate <= RATE_MIN}
              aria-label="Mais devagar"
              className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl border border-border text-2xl font-bold text-foreground disabled:opacity-30"
            >
              −
            </button>
            <input
              type="range"
              min={RATE_MIN}
              max={RATE_MAX}
              step={RATE_STEP}
              value={speech.rate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              aria-label="Velocidade da leitura"
              className="h-12 min-w-0 flex-1 accent-primary"
            />
            <button
              type="button"
              onClick={() => setSpeechRate(speech.rate + RATE_STEP)}
              disabled={speech.rate >= RATE_MAX}
              aria-label="Mais rápido"
              className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl border border-border text-2xl font-bold text-foreground disabled:opacity-30"
            >
              +
            </button>
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>Devagar</span>
            <button
              type="button"
              onClick={() => setSpeechRate(1)}
              disabled={Math.abs(speech.rate - 1) < 0.01}
              className="rounded-lg px-2 py-1 font-semibold text-primary underline disabled:no-underline disabled:opacity-40"
            >
              Voltar ao normal
            </button>
            <span>Rápido</span>
          </div>
        </div>

        {semVozDoCelular ? null : android ? (
          <section className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3">
            <p className="text-base font-semibold text-foreground">
              Para trocar a voz (por exemplo, pela do Google):
            </p>
            <ol className="space-y-3 text-base text-foreground">
              <li>
                <b>1.</b> Abra as <b>Configurações</b> do celular, escreva <b>texto para voz</b> na
                lupa e entre em <b>Conversão de texto para voz</b>.
              </li>
              <li>
                <b>2.</b> Em <b>Mecanismo preferencial</b>, escolha o que quiser (ex.: <b>Google</b>
                ). Na engrenagem ⚙ ao lado dele, escolha a voz em <b>Português (Brasil)</b>.
              </li>
              <li className="rounded-lg bg-gold/10 p-2.5">
                <b>3. Importante: reinicie o celular</b> (desligar e ligar). O app roda dentro do
                Chrome, e o Chrome só passa a usar a voz nova depois disso.
              </li>
              <li>
                <b>4.</b> Abra o app e toque em <b>Ouvir</b>.
              </li>
            </ol>
            <button
              type="button"
              onClick={openSettings}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-semibold text-foreground"
            >
              <Settings className="h-5 w-5 text-primary" /> Tentar abrir as configurações de voz
            </button>
          </section>
        ) : (
          <section className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3">
            <p className="text-sm font-semibold text-foreground">
              Quer outras vozes, como as do Google?
            </p>
            <p className="text-sm text-muted-foreground">
              Elas vêm do mecanismo de voz do celular. Troque o mecanismo nas configurações e a
              lista acima muda.
            </p>
            <button
              type="button"
              onClick={openSettings}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-semibold text-foreground"
            >
              <Settings className="h-5 w-5 text-primary" /> Abrir configurações de voz
            </button>
            {showSteps && (
              <ol className="space-y-2 text-base text-foreground">
                {ios ? (
                  <>
                    <li>
                      1. Abra os <b>Ajustes</b> do iPhone.
                    </li>
                    <li>
                      2. <b>Acessibilidade</b> → <b>Conteúdo Falado</b> → <b>Vozes</b>.
                    </li>
                    <li>
                      3. Toque em <b>Português</b> e baixe ou escolha a voz.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      1. Abra as <b>Configurações</b> do celular.
                    </li>
                    <li>
                      2. Na lupa lá em cima, escreva: <b>texto para voz</b>.
                    </li>
                    <li>
                      3. Em <b>Mecanismo preferencial</b>, escolha <b>Google</b> (ou outro).
                    </li>
                  </>
                )}
              </ol>
            )}
            <p className="rounded-lg bg-gold/10 p-2.5 text-sm font-semibold text-foreground">
              Importante: depois de trocar o mecanismo, <u>feche o app por completo</u> (tire da
              lista de apps abertos) e abra de novo. Só assim as vozes novas aparecem.
            </p>
            <button
              type="button"
              onClick={refreshVoices}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold text-foreground"
            >
              <RefreshCw className="h-4 w-4" /> Atualizar lista de vozes
            </button>
          </section>
        )}

        <div className="flex gap-2 pt-1">
          {!reading && (
            <button
              type="button"
              onClick={() => stopSpeech()}
              className="h-12 flex-1 rounded-xl border border-border text-sm font-semibold text-foreground"
            >
              Parar amostra
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!reading) stopSpeech();
              onOpenChange(false);
            }}
            className="h-12 flex-1 rounded-xl bg-gold text-base font-bold text-primary-foreground"
          >
            Concluir
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The app's own AI voices: download once (Wi-Fi), then offline and the same on every phone. */
function AiVoiceCard({ onChoose }: { onChoose: (uri: string) => void }) {
  const [saved, setSaved] = useState<string[] | null>(null);
  const refresh = () => void storedAiVoices().then(setSaved);

  useEffect(() => {
    let alive = true;
    void storedAiVoices().then((uris) => alive && setSaved(uris));
    return () => {
      alive = false;
    };
  }, []);

  if (!aiVoiceSupported() || saved === null) return null;

  return (
    <section className="space-y-2 rounded-xl border-2 border-gold/50 bg-gold/5 p-3">
      <p className="flex items-center gap-2 text-base font-bold text-foreground">
        <Sparkles className="h-5 w-5 text-gold" /> Vozes de IA do app
      </p>
      <p className="text-sm text-muted-foreground">
        Vozes naturais, iguais em todo celular. Baixe uma vez (de preferência no Wi-Fi) e ela
        funciona <b>sem internet</b>. Grátis.
      </p>
      <ul className="space-y-2">
        {AI_VOICES.map((voice) => (
          <li key={voice.uri}>
            <AiVoiceItem
              voice={voice}
              downloaded={saved.includes(voice.uri)}
              onChoose={onChoose}
              onChanged={refresh}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One AI voice: already on the phone (pick it, or delete it) or still to download. */
function AiVoiceItem({
  voice,
  downloaded,
  onChoose,
  onChanged,
}: {
  voice: AiVoice;
  downloaded: boolean;
  onChoose: (uri: string) => void;
  onChanged: () => void;
}) {
  const speech = useSpeech();
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const chosen = speech.voiceUri === voice.uri;

  const download = async () => {
    setFailed(false);
    setProgress(0);
    try {
      await downloadAiVoice(voice, setProgress);
      onChanged();
      onChoose(voice.uri);
    } catch {
      // The model may be saved even if a later step failed: trust what is stored.
      if (await aiVoiceDownloaded(voice)) {
        onChanged();
        onChoose(voice.uri);
      } else setFailed(true);
    } finally {
      setProgress(null);
    }
  };

  if (downloaded)
    return (
      <div className="space-y-1">
        <VoiceRow
          title={voice.name}
          subtitle={`${voice.note} · funciona sem internet`}
          chosen={chosen}
          icon={<Sparkles className="h-6 w-6 shrink-0 text-gold" />}
          onClick={() => onChoose(voice.uri)}
        />
        <button
          type="button"
          onClick={async () => {
            if (!confirm(`Apagar a voz ${voice.name} deste celular? Libera ${voice.sizeMb} MB.`))
              return;
            await removeAiVoice(voice);
            if (chosen) setSpeechVoice(SYSTEM_VOICE);
            onChanged();
          }}
          className="px-1 text-xs text-muted-foreground underline"
        >
          Apagar a voz {voice.name} do celular
        </button>
      </div>
    );

  if (progress !== null)
    return (
      <div className="space-y-1.5" aria-live="polite">
        <div className="h-3 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {progress < 0.95
            ? `Baixando ${voice.name}… ${Math.round(progress * 100)}%`
            : `Preparando a voz ${voice.name}…`}
        </p>
      </div>
    );

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => void download()}
        className="flex min-h-16 w-full items-center gap-3 rounded-xl bg-primary px-3 py-2 text-left text-base font-bold text-primary-foreground"
      >
        <Download className="h-6 w-6 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block">
            Baixar a voz {voice.name} ({voice.sizeMb} MB)
          </span>
          <span className="block text-sm font-normal opacity-90">{voice.note}</span>
        </span>
      </button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível baixar agora. Confira a internet e tente de novo.
        </p>
      )}
    </div>
  );
}
