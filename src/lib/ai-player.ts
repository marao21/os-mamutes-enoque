/**
 * Toca os trechos gerados pela voz de IA de forma contínua, como uma gravação só.
 *
 * Antes cada pedaço virava um <audio> novo: entre um pedaço e outro o navegador precisava
 * carregar o arquivo e começar a tocar, e isso deixava um buraquinho audível a cada vírgula.
 * Aqui os pedaços são agendados no relógio da placa de som (Web Audio), um começando no
 * instante exato em que o anterior termina — sem buraco nenhum.
 *
 * Além disso o silêncio que a voz coloca no começo e no fim de cada pedaço é cortado, e no
 * lugar dele entra uma pausa do tamanho certo para a pontuação (vírgula curta, ponto maior).
 */

type Ctor = typeof AudioContext;

function audioCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function aiPlayerSupported() {
  return audioCtor() !== null;
}

let ctx: AudioContext | null = null;
let playing: AudioBufferSourceNode[] = [];
let timers: number[] = [];
/** Instante (no relógio do áudio) em que o próximo pedaço deve começar. */
let playhead = 0;

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  return ctx;
}

/**
 * Prepara a placa de som ainda dentro do toque da pessoa — o iPhone só libera o áudio assim.
 */
export function unlockAiPlayer() {
  const c = getCtx();
  if (c && c.state !== "running") void c.resume().catch(() => {});
}

export async function decodeAiClip(blob: Blob): Promise<AudioBuffer> {
  const c = getCtx();
  if (!c) throw new Error("Áudio indisponível neste aparelho");
  return await c.decodeAudioData(await blob.arrayBuffer());
}

/** Pára tudo que está tocando ou agendado e limpa a fila. */
export function resetAiPlayer() {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
  for (const source of playing) {
    source.onended = null;
    try {
      source.stop();
    } catch {
      /* Já tinha terminado. */
    }
  }
  playing = [];
  playhead = 0;
}

/** Quantos segundos de leitura já estão agendados à frente do instante atual. */
export function aiPlayerAhead() {
  const c = getCtx();
  if (!c) return 0;
  return Math.max(0, playhead - c.currentTime);
}

/** Onde começa e termina o som de verdade dentro do trecho, sem o silêncio das pontas. */
const edges = new WeakMap<AudioBuffer, { start: number; end: number }>();
const LOUD = 0.004;
/** Uma folga curta para não cortar o começo de uma consoante. */
const MARGIN = 0.012;

function soundEdges(buffer: AudioBuffer) {
  const known = edges.get(buffer);
  if (known) return known;
  const data = buffer.getChannelData(0);
  let first = 0;
  while (first < data.length && Math.abs(data[first]!) < LOUD) first++;
  let last = data.length - 1;
  while (last > first && Math.abs(data[last]!) < LOUD) last--;
  const rate = buffer.sampleRate;
  const found =
    first >= last
      ? { start: 0, end: buffer.duration }
      : {
          start: Math.max(0, first / rate - MARGIN),
          end: Math.min(buffer.duration, last / rate + MARGIN),
        };
  edges.set(buffer, found);
  return found;
}

/** Pausa natural depois do trecho, pela pontuação com que ele termina. */
export function pauseAfter(text: string) {
  const last = text.trim().slice(-1);
  if (/[.!?…]/.test(last)) return 0.24;
  if (/[,;:]/.test(last)) return 0.1;
  return 0.02;
}

/**
 * Agenda um trecho logo na emenda do anterior.
 * `onStart` e `onEnd` avisam a tela no momento certo (para acender o versículo e seguir).
 */
export function scheduleAiClip(
  buffer: AudioBuffer,
  gapAfter: number,
  rate: number,
  onStart: () => void,
  onEnd: () => void,
) {
  const c = getCtx();
  if (!c) return;
  if (c.state !== "running") void c.resume().catch(() => {});
  const { start, end } = soundEdges(buffer);
  const at = Math.max(playhead, c.currentTime + 0.05);
  const source = c.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(c.destination);
  source.start(at, start, end - start);
  source.onended = () => {
    playing = playing.filter((item) => item !== source);
  };
  playing.push(source);
  const duration = (end - start) / rate;
  playhead = at + duration + gapAfter / rate;
  const atMs = Math.max(0, (at - c.currentTime) * 1000);
  timers.push(window.setTimeout(onStart, atMs));
  timers.push(window.setTimeout(onEnd, atMs + duration * 1000));
}
