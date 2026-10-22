import { useEffect, useState } from "react";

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
export const SPEECH_RATES = [0.75, 1, 1.25, 1.5];
/** Empty voice = the phone's own default voice and engine. */
export const SYSTEM_VOICE = "";
const NATURAL = /natural|neural|online|enhanced|aprimorad|premium|wavenet|studio/i;
// Long items are split near this size; some engines stop speaking after ~15 seconds.
const CHUNK = 220;

type Chunk = { text: string; item: number };
type Run = {
  owner: string;
  chunks: Chunk[];
  pos: number;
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
};
let run: Run | null = null;
let token = 0; // ignores callbacks from utterances that were cancelled
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const speechSupported = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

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
  if (state.voiceUri && state.voices.length && !state.voices.some((v) => v.uri === state.voiceUri))
    state.voiceUri = SYSTEM_VOICE;
  emit();
}

if (speechSupported()) {
  try {
    state.voiceUri = localStorage.getItem(VOICE_KEY) ?? SYSTEM_VOICE;
    const rate = Number(localStorage.getItem(RATE_KEY));
    if (SPEECH_RATES.includes(rate)) state.rate = rate;
  } catch {
    /* Defaults are fine. */
  }
  refreshVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
  // Android lists voices a moment after start.
  window.setTimeout(refreshVoices, 2500);
  // Coming back from the phone's settings: pick up a new engine's voices if available.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshVoices();
  });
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

function speakCurrent() {
  if (!run) return;
  const chunk = run.chunks[run.pos];
  if (!chunk) {
    const done = run.onEnd;
    stopSpeech();
    done?.();
    return;
  }
  if (chunk.item !== state.item) {
    state.item = chunk.item;
    run.onItem?.(chunk.item);
    emit();
  }
  const mine = ++token;
  const u = new SpeechSynthesisUtterance(chunk.text);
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

export function startSpeech(
  owner: string,
  items: string[],
  from = 0,
  callbacks: { onItem?: (item: number) => void; onEnd?: () => void } = {},
) {
  if (!speechSupported()) return;
  token++;
  window.speechSynthesis.cancel();
  const chunks = items.flatMap((text, item) =>
    splitForSpeech(text).map((t) => ({ text: t, item })),
  );
  const startPos = Math.max(
    0,
    chunks.findIndex((c) => c.item >= from),
  );
  run = { owner, chunks, pos: startPos, onItem: callbacks.onItem, onEnd: callbacks.onEnd };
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
  window.speechSynthesis.cancel();
  state.status = "paused";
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
  if (speechSupported()) window.speechSynthesis.cancel();
  run = null;
  state.status = "idle";
  state.owner = null;
  state.item = -1;
  emit();
}

function restartCurrent() {
  token++;
  window.speechSynthesis.cancel();
  speakCurrent();
}

export function setSpeechVoice(uri: string) {
  state.voiceUri = uri;
  try {
    localStorage.setItem(VOICE_KEY, uri);
  } catch {
    /* Keeps the choice for this visit. */
  }
  emit();
  if (state.status === "playing") restartCurrent();
}

export function setSpeechRate(rate: number) {
  state.rate = rate;
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* Keeps the choice for this visit. */
  }
  emit();
  if (state.status === "playing") restartCurrent();
}

/** Plays a short sample with a voice (empty = the phone's default) so people can compare. */
export function previewVoice(uri: string) {
  if (!speechSupported()) return;
  stopSpeech();
  const u = new SpeechSynthesisUtterance("No princípio, Deus criou os céus e a terra.");
  applyVoice(u, uri);
  window.speechSynthesis.speak(u);
}

export function useSpeech() {
  const [, rerender] = useState(0);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(speechSupported());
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
