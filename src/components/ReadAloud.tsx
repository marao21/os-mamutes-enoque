import { useEffect, useRef, useState } from "react";
import { Check, Download, Mic, Pause, Play, Square, Volume2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  SPEECH_RATES,
  describeVoice,
  pauseSpeech,
  previewVoice,
  resumeSpeech,
  setSpeechRate,
  setSpeechVoice,
  startSpeech,
  stopSpeech,
  useSpeech,
} from "@/lib/speech";
import { isIOSDevice } from "@/lib/install";

/** Google's free voice app on the Play Store (it installs Portuguese voices on Android). */
const GOOGLE_VOICE_APP = "https://play.google.com/store/apps/details?id=com.google.android.tts";

const RATE_LABELS: Record<number, string> = {
  0.75: "Devagar",
  1: "Normal",
  1.25: "Rápido",
  1.5: "Bem rápido",
};

/**
 * "Ouvir" and "Voz" buttons for a text made of items (verses, stanzas, paragraphs). The app
 * picks the best voice by itself; "Voz" opens a simple list to change it. While reading, a bar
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

  const noVoice = speech.voicesChecked && speech.voices.length === 0;
  const barButton =
    "flex h-12 min-w-12 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors";

  return (
    <>
      {!active && (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (noVoice ? setVoicesOpen(true) : start())}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow"
          >
            <Volume2 className="h-5 w-5" /> {label}
          </button>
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
            {speech.status === "paused" ? "Pausado · " : "Lendo · "}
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

function VoicePicker({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const speech = useSpeech();
  const reading = speech.status !== "idle";
  const choose = (uri: string) => {
    setSpeechVoice(uri);
    // While a text is being read it simply continues with the new voice.
    if (!reading) previewVoice(uri);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-md flex-col gap-3 overflow-hidden rounded-2xl p-4"
      >
        <DialogTitle className="flex items-center gap-2 font-display text-2xl uppercase">
          <Mic className="h-6 w-6 text-primary" /> Vozes do narrador
        </DialogTitle>

        {speech.voices.length === 0 ? (
          speech.voicesChecked ? (
            <NoVoice />
          ) : (
            <p className="text-base text-muted-foreground">Procurando as vozes do aparelho…</p>
          )
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Toque numa voz para ouvir como ela fala. A escolhida fica marcada.
            </p>
            <ul className="-mx-1 flex-1 space-y-2 overflow-y-auto px-1">
              {speech.voices.map((v, i) => {
                const chosen = v.uri === speech.voice?.uri;
                return (
                  <li key={v.uri}>
                    <button
                      type="button"
                      onClick={() => choose(v.uri)}
                      className={`flex min-h-16 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left ${chosen ? "border-primary bg-primary/10" : "border-border bg-card"}`}
                    >
                      <Volume2 className="h-6 w-6 shrink-0 text-gold" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-bold text-foreground">
                          Voz {i + 1}
                          {i === 0 && (
                            <span className="ml-2 rounded bg-gold/15 px-1.5 py-0.5 text-[11px] font-semibold text-gold">
                              Recomendada
                            </span>
                          )}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {describeVoice(v)}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground/70">
                          {v.name}
                        </span>
                      </span>
                      {chosen && <Check className="h-6 w-6 shrink-0 text-primary" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Velocidade
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {SPEECH_RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSpeechRate(r)}
                    className={`h-12 rounded-xl text-sm font-bold ${speech.rate === r ? "bg-primary text-primary-foreground" : "border border-border text-foreground"}`}
                  >
                    {RATE_LABELS[r] ?? `${r}x`}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="flex gap-2 pt-1">
          {!reading && speech.voices.length > 0 && (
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

/** Only when the phone has no Portuguese voice: one button straight to the free install. */
function NoVoice() {
  if (isIOSDevice(navigator))
    return (
      <p className="rounded-xl border border-border p-3 text-base text-foreground">
        Este aparelho ainda não carregou a voz em português. Feche o app e abra de novo; se
        continuar assim, reinicie o iPhone.
      </p>
    );
  return (
    <div className="space-y-3">
      <p className="text-base text-foreground">
        Este celular ainda não tem voz em português. Toque no botão abaixo, depois em{" "}
        <b>Instalar</b> (ou <b>Atualizar</b>). É grátis.
      </p>
      <a
        href={GOOGLE_VOICE_APP}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-primary-foreground"
      >
        <Download className="h-5 w-5" /> Instalar voz do Google (grátis)
      </a>
      <p className="text-sm text-muted-foreground">
        Depois de instalar, volte para o app e toque em <b>Ouvir</b>.
      </p>
    </div>
  );
}
