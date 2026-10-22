import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Settings, Square, Volume2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  SPEECH_RATES,
  openVoiceSettings,
  pauseSpeech,
  resumeSpeech,
  setSpeechRate,
  startSpeech,
  stopSpeech,
  useSpeech,
} from "@/lib/speech";
import { isIOSDevice } from "@/lib/install";

const RATE_LABELS: Record<number, string> = {
  0.75: "Devagar",
  1: "Normal",
  1.25: "Rápido",
  1.5: "Bem rápido",
};

/**
 * "Ouvir" for a text made of items (verses, stanzas, paragraphs), spoken with the phone's
 * own voice. "Voz do celular" leads to the phone's voice settings. While reading, a bar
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
  const [helpOpen, setHelpOpen] = useState(false);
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

  // Try to open the phone's voice settings; if the phone does not allow it (the page is still
  // on screen a moment later), show the written steps instead.
  const openSettings = () => {
    if (!openVoiceSettings()) return setHelpOpen(true);
    window.setTimeout(() => {
      if (document.visibilityState === "visible") setHelpOpen(true);
    }, 1200);
  };
  const nextRate = () => {
    const i = SPEECH_RATES.indexOf(speech.rate);
    setSpeechRate(SPEECH_RATES[(i + 1) % SPEECH_RATES.length]!);
  };
  const barButton =
    "flex h-12 min-w-12 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors";

  return (
    <>
      {!active && (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => start()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow"
          >
            <Volume2 className="h-5 w-5" /> {label}
          </button>
          <button
            type="button"
            onClick={openSettings}
            aria-label="Configurar a voz do celular"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground"
          >
            <Settings className="h-4 w-4 text-primary" /> Voz do celular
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
              onClick={nextRate}
              aria-label={`Velocidade: ${RATE_LABELS[speech.rate]}. Toque para mudar`}
              className={`${barButton} border border-border text-foreground`}
            >
              {RATE_LABELS[speech.rate] ?? `${speech.rate}x`}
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

      <VoiceSettingsHelp open={helpOpen} onOpenChange={setHelpOpen} />
    </>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
        {n}
      </span>
      <span className="min-w-0 flex-1 pt-0.5 text-base leading-7 text-foreground">{children}</span>
    </li>
  );
}

/** Large, short steps to reach the phone's own voice settings. */
function VoiceSettingsHelp({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const ios = typeof navigator !== "undefined" && isIOSDevice(navigator);
  const test = () => startSpeech("teste-voz", ["Esta é a voz do seu celular. Paz do Senhor!"], 0);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) stopSpeech("teste-voz");
        onOpenChange(o);
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-md space-y-4 overflow-y-auto rounded-2xl p-5"
      >
        <DialogTitle className="flex items-center gap-2 font-display text-2xl uppercase">
          <Settings className="h-6 w-6 text-primary" /> Voz do celular
        </DialogTitle>
        <p className="text-base text-muted-foreground">
          O app lê com a voz que está configurada no seu celular. Para mudar a voz ou o jeito de
          falar:
        </p>
        <ol className="space-y-4">
          {ios ? (
            <>
              <Step n={1}>
                Abra os <b>Ajustes</b> do iPhone.
              </Step>
              <Step n={2}>
                Toque em <b>Acessibilidade</b> e depois em <b>Conteúdo Falado</b>.
              </Step>
              <Step n={3}>
                Toque em <b>Vozes</b> → <b>Português</b> e escolha a voz.
              </Step>
            </>
          ) : (
            <>
              <Step n={1}>
                Abra as <b>Configurações</b> do celular.
              </Step>
              <Step n={2}>
                Na lupa de pesquisa lá em cima, escreva: <b>texto para voz</b>.
              </Step>
              <Step n={3}>
                Toque em <b>Conversão de texto para voz</b> (ou <b>Saída de texto para voz</b>). Ali
                você escolhe o mecanismo, a voz e a velocidade.
              </Step>
            </>
          )}
        </ol>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={test}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-xl border border-border text-base font-semibold text-foreground"
          >
            <Volume2 className="h-5 w-5 text-primary" /> Testar a voz
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech("teste-voz");
              onOpenChange(false);
            }}
            className="h-14 flex-1 rounded-xl bg-gold text-base font-bold text-primary-foreground"
          >
            Pronto
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
