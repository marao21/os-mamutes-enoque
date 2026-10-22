import { useEffect, useState } from "react";

/**
 * Read-aloud with the device's own text-to-speech (Web Speech API). The app never picks a
 * voice: it always speaks with the voice and engine set in the phone's settings
 * ("Conversão de texto para voz" on Android, "Conteúdo Falado" on iPhone). Free, no account,
 * nothing to download. One reading at a time for the whole app; each item (verse, stanza,
 * paragraph) is spoken separately so the screen can highlight it and Chrome does not cut
 * long texts.
 */

export type SpeechStatus = "idle" | "playing" | "paused";

const RATE_KEY = "mamutes-voice-rate";
export const SPEECH_RATES = [0.75, 1, 1.25, 1.5];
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
  rate: 1,
};
let run: Run | null = null;
let token = 0; // ignores callbacks from utterances that were cancelled
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const speechSupported = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

if (speechSupported()) {
  try {
    const rate = Number(localStorage.getItem(RATE_KEY));
    if (SPEECH_RATES.includes(rate)) state.rate = rate;
  } catch {
    /* Defaults are fine. */
  }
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
  // No voice is set on purpose: the phone's own engine and voice are used.
  u.lang = "pt-BR";
  u.rate = state.rate;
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

export function setSpeechRate(rate: number) {
  state.rate = rate;
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* Keeps the choice for this visit. */
  }
  emit();
  if (state.status === "playing") {
    token++;
    window.speechSynthesis.cancel();
    speakCurrent();
  }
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
