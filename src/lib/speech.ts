import { useEffect, useState } from "react";
import { AI_VOICE, aiVoiceSupported, isAiVoice, synthesizeAi } from "@/lib/ai-voice";
import {
  aiPlayerAhead,
  aiPlayerSupported,
  decodeAiClip,
  pauseAfter,
  resetAiPlayer,
  scheduleAiClip,
  unlockAiPlayer,
} from "@/lib/ai-player";

/**
 * Read-aloud with the device's own text-to-speech (Web Speech API): free, no account, nothing
 * to download. By default it speaks with the phone's configured voice ("Conversão de texto
 * para voz" on Android, "Conteúdo Falado" on iPhone); people can also pick another voice the
 * device offers. One reading at a time for the whole app; each item (verse, stanza,
 * paragraph) is spoken separately so the screen can highlight it and Chrome does not cut
 * long texts.
 */

export type SpeechVoice = {
  uri: string;
  name: string;
  lang: string;
  offline: boolean;
  natural: boolean;
  /** Who makes the voice, in plain words: Google, Microsoft, Apple, Samsung… */
  engine: string;
};
export type SpeechStatus = "idle" | "playing" | "paused";

const VOICE_KEY = "mamutes-voice";
const RATE_KEY = "mamutes-voice-rate";
/** Fine speed control: 0.50x to 1.50x in steps of 0.05 (1 = the voice's normal speed). */
export const RATE_MIN = 0.5;
export const RATE_MAX = 1.5;
export const RATE_STEP = 0.05;
export const clampRate = (rate: number) =>
  Number(
    Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(rate / RATE_STEP) * RATE_STEP)).toFixed(2),
  );
/** Empty voice = the phone's own default voice and engine. */
export const SYSTEM_VOICE = "";
const NATURAL = /natural|neural|online|enhanced|aprimorad|premium|wavenet|studio/i;
// Long items are split near this size; some engines stop speaking after ~15 seconds.
const CHUNK = 220;

type Chunk = { text: string; item: number };
type Run = {
  owner: string;
  chunks: Chunk[];
  /** Trecho que está tocando agora. */
  pos: number;
  /** Próximo trecho a ser agendado (vai à frente de `pos`). */
  sched: number;
  onItem?: ((item: number) => void) | undefined;
  onEnd?: (() => void) | undefined;
};

const state = {
  status: "idle" as SpeechStatus,
  owner: null as string | null,
  item: -1,
  voiceUri: SYSTEM_VOICE,
  rate: 1,
  voices: [] as SpeechVoice[],
  /** The app's AI voice is generating the next piece (it can take a moment on slow phones). */
  preparing: false,
};
let run: Run | null = null;
let token = 0; // ignores callbacks from utterances that were cancelled
const listeners = new Set<() => void>();
const emit = () => {
  syncScreenAwake();
  listeners.forEach((l) => l());
};

// --- Keep the screen on while reading aloud (Screen Wake Lock). The phone releases the lock
// by itself when the app goes to the background; it is taken again on return if still reading.
type ScreenLock = {
  release: () => Promise<void>;
  addEventListener: (t: "release", f: () => void) => void;
};
let screenLock: ScreenLock | null = null;
let requestingLock = false;

function syncScreenAwake() {
  if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
  const reading = state.status === "playing";
  if (reading && !screenLock && !requestingLock && document.visibilityState === "visible") {
    requestingLock = true;
    (
      navigator as unknown as { wakeLock: { request: (t: "screen") => Promise<ScreenLock> } }
    ).wakeLock
      .request("screen")
      .then((lock) => {
        screenLock = lock;
        lock.addEventListener("release", () => {
          if (screenLock === lock) screenLock = null;
        });
        // Reading stopped while the lock was being requested.
        if (state.status !== "playing") void releaseScreen();
      })
      .catch(() => {
        /* Battery saver or an unsupported browser: the screen just behaves as usual. */
      })
      .finally(() => {
        requestingLock = false;
      });
  } else if (!reading && screenLock) {
    void releaseScreen();
  }
}

async function releaseScreen() {
  const lock = screenLock;
  screenLock = null;
  try {
    await lock?.release();
  } catch {
    /* Already released by the phone. */
  }
}

export const speechSupported = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

/**
 * Dá para ler em voz alta: com a voz do próprio celular ou com a voz de IA do app.
 * Dentro do app instalado (WebView do Android) a voz do sistema não existe, e só
 * este segundo caminho funciona — ele gera o áudio e toca num <audio> comum.
 */
export const voiceReadingSupported = () => speechSupported() || aiVoiceSupported();

/** Cancela a fala do celular, se este aparelho tiver essa voz. */
function cancelSystemSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel();
}

function engineOf(name: string) {
  if (/google/i.test(name)) return "Google";
  if (/microsoft/i.test(name)) return "Microsoft";
  if (/samsung/i.test(name)) return "Samsung";
  if (/apple|siri/i.test(name) || /iPhone|iPad|Mac/i.test(navigator.userAgent)) return "Apple";
  return "Celular";
}

/** Plain-language description, like the voice lists of Bible apps: "Google · Offline no aparelho". */
export function describeVoice(v: SpeechVoice) {
  const quality = v.offline
    ? "Offline no aparelho"
    : v.natural || v.engine === "Google"
      ? "Internet · Alta definição"
      : "Precisa de internet";
  return `${v.engine} · ${quality}`;
}

function score(v: SpeechVoice) {
  return (/pt[-_]br/i.test(v.lang) ? 100 : 0) + (v.natural ? 50 : 0) + (v.offline ? 5 : 0);
}

/** Reads the voices the device offers right now (Portuguese only, Brazilian first). */
export function refreshVoices() {
  if (!speechSupported()) return;
  state.voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("pt"))
    .map((v) => ({
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      offline: v.localService,
      natural: NATURAL.test(v.name),
      engine: engineOf(v.name),
    }))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  // A saved voice that no longer exists (engine changed) falls back to the phone's default.
  if (
    state.voiceUri &&
    !isAiVoice(state.voiceUri) &&
    state.voices.length &&
    !state.voices.some((v) => v.uri === state.voiceUri)
  )
    state.voiceUri = SYSTEM_VOICE;
  emit();
}

if (!speechSupported() && aiVoiceSupported()) {
  // Sem voz do sistema (app instalado): a voz de IA é a única, então é a padrão.
  try {
    const saved = localStorage.getItem(VOICE_KEY);
    state.voiceUri = saved && isAiVoice(saved) ? saved : AI_VOICE.uri;
    const rate = Number(localStorage.getItem(RATE_KEY));
    if (Number.isFinite(rate) && rate > 0) state.rate = clampRate(rate);
  } catch {
    state.voiceUri = AI_VOICE.uri;
  }
}

if (speechSupported()) {
  try {
    state.voiceUri = localStorage.getItem(VOICE_KEY) ?? SYSTEM_VOICE;
    const rate = Number(localStorage.getItem(RATE_KEY));
    if (Number.isFinite(rate) && rate > 0) state.rate = clampRate(rate);
  } catch {
    /* Defaults are fine. */
  }
  refreshVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
  // Android lists voices a moment after start.
  window.setTimeout(refreshVoices, 2500);
  // Back in the app while still reading: keep the screen on again.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncScreenAwake();
  });
  // Coming back from the phone's settings: pick up a new engine's voices if available.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshVoices();
  });
}

// A voz de IA gera cada pedaço antes de tocar. Frases inteiras soam bem melhor do que
// pedacinhos cortados na vírgula: a entoação é de uma frase só. Como os pedaços são tocados
// emendados (ai-player), o tamanho maior não cria espera no meio da leitura.
const AI_CHUNK = 200;
/** Só o primeiro pedaço da leitura é cortado miúdo, para o som começar depressa. */
const AI_FIRST_CHUNK = 110;

/** Pieces for the voice in use. */
function chunkText(text: string) {
  return splitForSpeech(text, isAiVoice(state.voiceUri) ? AI_CHUNK : CHUNK);
}

/** Quebra um pedaço nas vírgulas, juntando as partes muito curtas. */
function splitClauses(text: string, max = AI_FIRST_CHUNK): string[] {
  return (text.match(/[^,;:]+[,;:]?\s*/g) ?? [text])
    .reduce<string[]>((parts, clause) => {
      const last = parts.at(-1);
      // Junta orações muito curtas para a voz não parar a cada duas palavras.
      if (last !== undefined && (last + clause).length <= max && last.length < 40)
        parts[parts.length - 1] = last + clause;
      else parts.push(clause);
      return parts;
    }, [])
    .map((c) => c.trim())
    .filter(Boolean);
}

/** Splits text into pieces short enough to be spoken reliably, at sentence breaks. */
export function splitForSpeech(text: string, max = CHUNK): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const parts: string[] = [];
  let current = "";
  for (const sentence of clean.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [clean]) {
    if (current && (current + sentence).length > max) {
      parts.push(current.trim());
      current = "";
    }
    if (sentence.length > max) {
      for (const piece of sentence.match(new RegExp(`.{1,${max}}(\\s|$)`, "g")) ?? [sentence])
        parts.push(piece.trim());
    } else current += sentence;
  }
  if (current.trim()) parts.push(current.trim());
  return parts.filter(Boolean);
}

/** Applies the chosen voice; with none chosen the phone's own default voice is used. */
function applyVoice(u: SpeechSynthesisUtterance, uri: string) {
  // Chrome on Android only offers languages, so a picked "voice" there means nothing.
  const android = /Android/i.test(navigator.userAgent);
  const voice =
    uri && !android ? window.speechSynthesis.getVoices().find((v) => v.voiceURI === uri) : null;
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "pt-BR";
  u.rate = state.rate;
}

function finishRun() {
  const done = run?.onEnd;
  stopSpeech();
  done?.();
}

function speakCurrent() {
  if (!run) return;
  const chunk = run.chunks[run.pos];
  if (!chunk) return finishRun();
  // Voz de IA com Web Audio: os trechos são agendados emendados, e é o próprio áudio que
  // avisa a tela quando cada um começa.
  if (isAiVoice(state.voiceUri) && aiPlayerSupported()) {
    run.sched = run.pos;
    void scheduleAhead();
    return;
  }
  if (chunk.item !== state.item) {
    state.item = chunk.item;
    run.onItem?.(chunk.item);
    emit();
  }
  if (isAiVoice(state.voiceUri)) return void speakAi(run.pos);
  speakSystem(chunk.text);
}

function speakSystem(text: string) {
  const mine = ++token;
  const u = new SpeechSynthesisUtterance(text);
  applyVoice(u, state.voiceUri);
  u.onend = () => {
    if (mine !== token || !run) return;
    run.pos += 1;
    speakCurrent();
  };
  u.onerror = (e) => {
    if (mine !== token || !run) return;
    if (e.error === "interrupted" || e.error === "canceled") return;
    run.pos += 1; // skip what could not be spoken instead of stopping everything
    speakCurrent();
  };
  window.speechSynthesis.speak(u);
}

// --- The app's AI voice: audio is generated on the phone. Onde houver Web Audio (todo
// celular atual), os trechos são agendados um emendado no outro; senão, tocam num <audio>.
let aiAudio: HTMLAudioElement | null = null;
/** Um trecho pronto: som decodificado (Web Audio) ou endereço para o <audio>. */
type AiClip = { buffer: AudioBuffer | null; url: string | null };
/** Generated audio by text, kept so going back or re-reading is instant. */
const aiCache = new Map<string, Promise<AiClip>>();
const aiReady = new Set<string>();
const AI_CACHE_SIZE = 150;
/** How many pieces are generated ahead of the one being read, like an audio track. */
const AI_AHEAD = 6;
/** Quantos segundos de leitura ficam agendados à frente, para nunca faltar som. */
const AI_AHEAD_SECONDS = 4;
// One piece is generated at a time; the queue can be reordered (the piece being read first).
type AiJob = { text: string; resolve: (clip: AiClip) => void; reject: (e: unknown) => void };
const aiQueue: AiJob[] = [];
let aiBusy = false;
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

/** play() returns a promise in current browsers, nothing in old ones, and may throw. */
function safePlay(audio: HTMLAudioElement): Promise<void> {
  try {
    return Promise.resolve(audio.play());
  } catch (error) {
    return Promise.reject(error);
  }
}

function audioEl() {
  if (!aiAudio) {
    aiAudio = new Audio();
    aiAudio.preload = "auto";
    (aiAudio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
  }
  return aiAudio;
}

function pumpAi() {
  if (aiBusy) return;
  const job = aiQueue.shift();
  if (!job) return;
  aiBusy = true;
  synthesizeAi(job.text, state.voiceUri)
    .then(async (blob): Promise<AiClip> => {
      if (!aiPlayerSupported()) return { buffer: null, url: URL.createObjectURL(blob) };
      return { buffer: await decodeAiClip(blob), url: null };
    })
    .then((clip) => {
      aiReady.add(job.text);
      job.resolve(clip);
    }, job.reject)
    .finally(() => {
      aiBusy = false;
      pumpAi();
    });
}

function freeClip(clip: AiClip) {
  if (clip.url) URL.revokeObjectURL(clip.url);
}

/** Audio for a piece of text; `urgent` puts it ahead of everything still waiting. */
function aiClipFor(text: string, urgent = false): Promise<AiClip> {
  const cached = aiCache.get(text);
  if (cached) {
    if (urgent) {
      const i = aiQueue.findIndex((j) => j.text === text);
      if (i > 0) aiQueue.unshift(...aiQueue.splice(i, 1));
    }
    return cached;
  }
  const clip = new Promise<AiClip>((resolve, reject) => {
    const job = { text, resolve, reject };
    if (urgent) aiQueue.unshift(job);
    else aiQueue.push(job);
  });
  clip.catch(() => {
    aiCache.delete(text);
    aiReady.delete(text);
  });
  aiCache.set(text, clip);
  // Forget the oldest audio so memory stays small.
  while (aiCache.size > AI_CACHE_SIZE) {
    const [oldText, oldClip] = aiCache.entries().next().value as [string, Promise<AiClip>];
    aiCache.delete(oldText);
    aiReady.delete(oldText);
    oldClip.then(freeClip, () => {});
  }
  pumpAi();
  return clip;
}

function aiClip(pos: number) {
  const chunk = run?.chunks[pos];
  return chunk ? aiClipFor(chunk.text, true) : null;
}

/** Pieces asked for in advance but not started yet are dropped (e.g. after jumping verses). */
function dropQueuedAi(keep?: Set<string>) {
  for (const job of aiQueue.splice(0)) {
    if (keep?.has(job.text)) {
      aiQueue.push(job);
      continue;
    }
    aiCache.delete(job.text);
    job.reject(new Error("cancelado"));
  }
}

/** Audio already generated belongs to the old voice, so it is thrown away. */
function dropAiAudio() {
  dropQueuedAi();
  for (const clip of aiCache.values()) void clip.then(freeClip, () => {});
  aiCache.clear();
  aiReady.clear();
}

/**
 * Starts generating the first pieces of a text with the AI voice before "Ouvir" is pressed,
 * so the reading starts at once.
 */
export function preloadSpeech(items: string[], from = 0) {
  if (!isAiVoice(state.voiceUri) || state.status !== "idle") return;
  const chunks = items.slice(from).flatMap((text) => chunkText(text));
  for (const text of chunks.slice(0, 3)) void aiClipFor(text).catch(() => {});
}

/**
 * Agenda os próximos trechos no relógio da placa de som, cada um começando no instante em
 * que o anterior acaba: a leitura sai contínua, sem o buraquinho entre um pedaço e outro.
 */
let scheduling = false;

async function scheduleAhead() {
  if (scheduling) return;
  scheduling = true;
  try {
    while (run && state.status === "playing" && aiPlayerAhead() < AI_AHEAD_SECONDS) {
      const mine = token;
      const pos = run.sched;
      const chunk = run.chunks[pos];
      if (!chunk) break;
      // Só avisa "preparando a voz" quando falta som para tocar agora.
      if (!aiReady.has(chunk.text) && aiPlayerAhead() <= 0.05 && !state.preparing) {
        state.preparing = true;
        emit();
      }
      let clip: AiClip;
      try {
        clip = await aiClipFor(chunk.text, true);
      } catch {
        if (mine !== token || !run) return;
        run.sched += 1; // pula o trecho que não deu para gerar
        continue;
      }
      if (mine !== token || !run || state.status !== "playing") return;
      if (!clip.buffer) return void speakAi(pos);
      run.sched += 1;
      if (state.preparing) {
        state.preparing = false;
        emit();
      }
      scheduleAiClip(
        clip.buffer,
        pauseAfter(chunk.text),
        state.rate,
        () => startedChunk(mine, pos),
        () => finishedChunk(mine, pos),
      );
      // Mantém a geração bem à frente da leitura.
      for (let k = 1; k <= AI_AHEAD; k++) {
        const next = run.chunks[pos + k];
        if (next) void aiClipFor(next.text).catch(() => {});
      }
    }
  } finally {
    scheduling = false;
  }
}

/** O trecho começou a tocar: acende o versículo correspondente. */
function startedChunk(mine: number, pos: number) {
  if (mine !== token || !run || state.status !== "playing") return;
  run.pos = pos;
  const chunk = run.chunks[pos];
  if (chunk && chunk.item !== state.item) {
    state.item = chunk.item;
    run.onItem?.(chunk.item);
    emit();
  }
}

function finishedChunk(mine: number, pos: number) {
  if (mine !== token || !run || state.status !== "playing") return;
  if (pos >= run.chunks.length - 1) return finishRun();
  void scheduleAhead();
}

async function speakAi(pos: number) {
  const mine = ++token;
  const clip = aiClip(pos);
  if (!clip) return;
  const text = run!.chunks[pos]!.text;
  if (!aiReady.has(text)) {
    state.preparing = true;
    emit();
  }
  let url: string | null;
  try {
    url = (await clip).url;
  } catch {
    // The AI voice failed (not downloaded, storage cleared…): read this piece with the phone.
    if (mine !== token || !run) return;
    state.preparing = false;
    emit();
    const text = run.chunks[pos]?.text ?? "";
    return speakSystem(text);
  }
  if (mine !== token || !run || !url) return;
  state.preparing = false;
  emit();
  // Keep several pieces ready ahead, so it sounds like one continuous recording.
  for (let k = 1; k <= AI_AHEAD; k++) {
    const next = run.chunks[pos + k];
    if (next) void aiClipFor(next.text).catch(() => {});
  }
  const audio = audioEl();
  audio.src = url;
  audio.playbackRate = state.rate;
  audio.onended = () => {
    if (mine !== token || !run) return;
    run.pos += 1;
    speakCurrent();
  };
  safePlay(audio).catch(() => {
    if (mine !== token || !run) return;
    run.pos += 1;
    speakCurrent();
  });
}

function stopAudio() {
  resetAiPlayer();
  if (!aiAudio) return;
  aiAudio.onended = null;
  aiAudio.pause();
}

export function startSpeech(
  owner: string,
  items: string[],
  from = 0,
  callbacks: { onItem?: (item: number) => void; onEnd?: () => void } = {},
) {
  if (!voiceReadingSupported()) return;
  token++;
  cancelSystemSpeech();
  const chunks = items.flatMap((text, item) => chunkText(text).map((t) => ({ text: t, item })));
  const startPos = Math.max(
    0,
    chunks.findIndex((c) => c.item >= from),
  );
  // O primeiro trecho é cortado nas vírgulas para o som começar quase na hora; daí em diante
  // valem as frases inteiras, que soam melhor.
  const first = chunks[startPos];
  if (isAiVoice(state.voiceUri) && first && first.text.length > AI_FIRST_CHUNK) {
    const pieces = splitClauses(first.text).map((text) => ({ text, item: first.item }));
    if (pieces.length > 1) chunks.splice(startPos, 1, ...pieces);
  }
  stopAudio();
  dropQueuedAi(new Set(chunks.map((c) => c.text)));
  if (isAiVoice(state.voiceUri)) {
    // Unlock audio playback while still inside the tap (iPhone needs this).
    if (aiPlayerSupported()) unlockAiPlayer();
    else {
      const audio = audioEl();
      audio.src = SILENCE;
      void safePlay(audio);
    }
  }
  run = {
    owner,
    chunks,
    pos: startPos,
    sched: startPos,
    onItem: callbacks.onItem,
    onEnd: callbacks.onEnd,
  };
  state.status = "playing";
  state.owner = owner;
  state.item = -1;
  emit();
  speakCurrent();
}

// Pausing cancels and restarts the current piece: speechSynthesis.pause() is unreliable on Android.
export function pauseSpeech() {
  if (state.status !== "playing") return;
  token++;
  cancelSystemSpeech();
  stopAudio();
  state.status = "paused";
  state.preparing = false;
  emit();
}

export function resumeSpeech() {
  if (state.status !== "paused" || !run) return;
  state.status = "playing";
  emit();
  speakCurrent();
}

export function stopSpeech(owner?: string) {
  if (owner && state.owner !== owner) return;
  token++;
  cancelSystemSpeech();
  stopAudio();
  dropQueuedAi();
  run = null;
  state.status = "idle";
  state.preparing = false;
  state.owner = null;
  state.item = -1;
  emit();
}

function restartCurrent() {
  token++;
  cancelSystemSpeech();
  stopAudio();
  speakCurrent();
}

export function setSpeechVoice(uri: string) {
  if (uri !== state.voiceUri) dropAiAudio();
  state.voiceUri = uri;
  try {
    localStorage.setItem(VOICE_KEY, uri);
  } catch {
    /* Keeps the choice for this visit. */
  }
  emit();
  if (state.status === "playing") restartCurrent();
}

let rateRestart: ReturnType<typeof setTimeout> | undefined;

export function setSpeechRate(value: number) {
  const rate = clampRate(value);
  state.rate = rate;
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* Keeps the choice for this visit. */
  }
  emit();
  if (state.status !== "playing") return;
  // The AI voice just changes the playback speed of the clip that is playing.
  if (isAiVoice(state.voiceUri) && !aiPlayerSupported() && aiAudio) {
    aiAudio.playbackRate = rate;
    return;
  }
  // The phone's voice has to restart the piece; wait until the slider stops moving.
  clearTimeout(rateRestart);
  rateRestart = setTimeout(() => {
    if (state.status === "playing") restartCurrent();
  }, 400);
}

/** Plays a short sample with a voice (empty = the phone's default) so people can compare. */
export function previewVoice(uri: string) {
  if (!voiceReadingSupported()) return;
  stopSpeech();
  if (isAiVoice(uri)) {
    const audio = audioEl();
    audio.src = SILENCE;
    void safePlay(audio);
    void synthesizeAi("No princípio, Deus criou os céus e a terra.", uri).then((blob) => {
      audio.src = URL.createObjectURL(blob);
      audio.playbackRate = state.rate;
      void safePlay(audio);
    });
    return;
  }
  if (!speechSupported()) return;
  const u = new SpeechSynthesisUtterance("No princípio, Deus criou os céus e a terra.");
  applyVoice(u, uri);
  window.speechSynthesis.speak(u);
}

/** Who is reading right now (e.g. "biblia:NVI:39:5"), or null when nothing is being read. */
export function currentSpeechOwner() {
  return state.status === "idle" ? null : state.owner;
}

export function useSpeech() {
  const [, rerender] = useState(0);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(voiceReadingSupported());
    const update = () => rerender((n) => n + 1);
    listeners.add(update);
    return () => void listeners.delete(update);
  }, []);
  return { ...state, supported };
}

/**
 * Tries to open Android's "Conversão de texto para voz" settings. Many phones only allow this
 * from native apps; returns false right away when it surely cannot work (iPhone, computer).
 * The caller shows written steps if the page is still visible a moment later.
 */
export function openVoiceSettings(): boolean {
  if (!/Android/i.test(navigator.userAgent)) return false;
  window.location.href = "intent:#Intent;action=com.android.settings.TTS_SETTINGS;end";
  return true;
}
