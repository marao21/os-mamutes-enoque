import { useEffect, useRef, useState } from "react";
import { Check, Pause, Play, Square, Volume2, Wifi, WifiOff } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  SPEECH_RATES,
  pauseSpeech,
  previewVoice,
  resumeSpeech,
  setSpeechRate,
  setSpeechVoice,
  startSpeech,
  stopSpeech,
  useSpeech,
} from "@/lib/speech";

/**
 * "Ouvir" button for a text made of items (verses, stanzas, paragraphs). While reading, a bar
 * fixed at the bottom of the screen controls it, so it stays reachable while scrolling.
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
}) {
  const speech = useSpeech();
  const active = speech.owner === id && speech.status !== "idle";
  const [voicesOpen, setVoicesOpen] = useState(false);
  const callbacks = useRef({ onItem, onEnd });
  callbacks.current = { onItem, onEnd };

  const start = (at = from) =>
    startSpeech(id, items, at, {
      onItem: (i) => callbacks.current.onItem?.(i),
      onEnd: () => {
        callbacks.current.onItem?.(null);
        callbacks.current.onEnd?.();
      },
    });

  // Leaving the page or switching text stops the reading of this one.
  useEffect(() => () => stopSpeech(id), [id]);
  useEffect(() => {
    if (!active) onItem?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => {
    if (autoPlay && items.length) {
      start(0);
      onAutoPlayed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, items.length, id]);

  if (!speech.supported || !items.length) return null;

  const nextRate = () => {
    const i = SPEECH_RATES.indexOf(speech.rate);
    setSpeechRate(SPEECH_RATES[(i + 1) % SPEECH_RATES.length]!);
  };
  const barButton =
    "flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors";

  return (
    <>
      {!active && (
        <button
          type="button"
          onClick={() => start()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground hover:border-primary"
        >
          <Volume2 className="h-4 w-4 text-primary" /> {label}
        </button>
      )}

      {active && (
        <div
          role="region"
          aria-label="Leitura em voz alta"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-gold/60 bg-card/95 p-2 shadow-2xl backdrop-blur"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <p
            className="truncate px-2 pb-1.5 text-center text-xs text-muted-foreground"
            aria-live="polite"
          >
            {speech.status === "paused" ? "Pausado · " : "Lendo · "}
            {speech.item >= 0 && describe ? describe(speech.item) : label}
          </p>
          <div className="flex items-center gap-1.5">
            {speech.status === "playing" ? (
              <button
                type="button"
                onClick={pauseSpeech}
                aria-label="Pausar"
                className={`${barButton} flex-1 bg-primary text-primary-foreground`}
              >
                <Pause className="h-5 w-5" /> <span className="ml-1.5">Pausar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resumeSpeech}
                aria-label="Continuar"
                className={`${barButton} flex-1 bg-primary text-primary-foreground`}
              >
                <Play className="h-5 w-5" /> <span className="ml-1.5">Continuar</span>
              </button>
            )}
            <button
              type="button"
              onClick={nextRate}
              aria-label={`Velocidade ${speech.rate}x`}
              className={`${barButton} border border-border text-foreground`}
            >
              {String(speech.rate).replace(".", ",")}x
            </button>
            <button
              type="button"
              onClick={() => setVoicesOpen(true)}
              aria-label="Escolher voz"
              className={`${barButton} border border-border text-foreground`}
            >
              <Volume2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => stopSpeech(id)}
              aria-label="Parar"
              className={`${barButton} border border-border text-foreground`}
            >
              <Square className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <VoicePicker open={voicesOpen} onOpenChange={setVoicesOpen} />
    </>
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-4"
      >
        <DialogTitle className="font-display text-xl uppercase">Voz da leitura</DialogTitle>
        <p className="text-xs text-muted-foreground">
          Vozes do seu aparelho. As marcadas como <b>Offline</b> funcionam sem internet. Toque para
          escolher.
        </p>
        {speech.voices.length === 0 ? (
          <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
            Nenhuma voz em português foi encontrada. No Android, instale em{" "}
            <b>Configurações → Acessibilidade → Saída de texto para voz → Instalar dados de voz</b>.
            No iPhone, em <b>Ajustes → Acessibilidade → Conteúdo Falado → Vozes</b>.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {speech.voices.map((v) => {
              const chosen = v.uri === speech.voice?.uri;
              return (
                <li key={v.uri}>
                  <button
                    type="button"
                    onClick={() => {
                      setSpeechVoice(v.uri);
                      // While a text is being read it simply continues with the new voice.
                      if (speech.status === "idle") previewVoice(v.uri);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${chosen ? "border-primary bg-primary/10" : "border-border"}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {v.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        {v.offline ? (
                          <span className="inline-flex items-center gap-1">
                            <WifiOff className="h-3 w-3" /> Offline
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Wifi className="h-3 w-3" /> Precisa de internet
                          </span>
                        )}
                        {v.natural && (
                          <span className="rounded bg-gold/15 px-1.5 font-semibold text-gold">
                            Natural
                          </span>
                        )}
                        <span>{v.lang}</span>
                      </span>
                    </span>
                    {chosen && <Check className="h-5 w-5 shrink-0 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-2">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Velocidade
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {SPEECH_RATES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSpeechRate(r)}
                className={`h-10 rounded-lg text-sm font-bold ${speech.rate === r ? "bg-primary text-primary-foreground" : "border border-border text-foreground"}`}
              >
                {String(r).replace(".", ",")}x
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
