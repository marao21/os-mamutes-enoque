/**
 * The app's own AI voices (Piper, Brazilian Portuguese, CC0 licence): they run on the device,
 * are free, sound the same on every phone, and work offline once downloaded. Each voice model
 * (~60 MB) is kept by the library in the browser's private storage (OPFS); the speech engine
 * files come from cdnjs / jsDelivr and are kept offline by the service worker.
 * The work runs in a Web Worker so generating speech never freezes the screen; the library is
 * loaded only when one of these voices is used, so it costs nothing to everyone else.
 */

import {
  AI_VOICE,
  AI_VOICES,
  type AiVoice,
  aiVoiceByUri,
  downloadExtraVoice,
  registerAiVoices,
} from "@/lib/ai-voices";

export { AI_VOICE, AI_VOICES, aiVoiceByUri, isAiVoice } from "@/lib/ai-voices";
export type { AiVoice } from "@/lib/ai-voices";

export function aiVoiceSupported() {
  return (
    typeof window !== "undefined" &&
    typeof WebAssembly !== "undefined" &&
    !!navigator.storage?.getDirectory
  );
}

type Request = "predict" | "download" | "stored" | "remove";
type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  onProgress?: ((p: { loaded: number; total: number }) => void) | undefined;
};

let worker: Worker | null | undefined; // undefined = not tried yet, null = unavailable
let nextId = 1;
const pending = new Map<number, Pending>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL("./ai-voice.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data as {
        id: number;
        ok?: boolean;
        value?: unknown;
        error?: string;
        progress?: { loaded: number; total: number };
      };
      const job = pending.get(msg.id);
      if (!job) return;
      if (msg.progress) return job.onProgress?.(msg.progress);
      pending.delete(msg.id);
      if (msg.ok) job.resolve(msg.value);
      else job.reject(new Error(msg.error ?? "Voz de IA indisponível"));
    };
    worker.onerror = () => {
      // The worker could not start: fail what was waiting and use the main thread from now on.
      for (const job of pending.values()) job.reject(new Error("Voz de IA indisponível"));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** Runs a request in the worker, or on the main thread if workers are not available. */
async function call<T>(
  type: Request,
  voiceId: string,
  text?: string,
  onProgress?: (p: { loaded: number; total: number }) => void,
): Promise<T> {
  const w = getWorker();
  if (w) {
    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress });
      w.postMessage({ id, type, voiceId, text });
    });
  }
  const tts = await import("@mintplex-labs/piper-tts-web");
  registerAiVoices(tts);
  if (type === "predict") return (await tts.predict({ text: text ?? "", voiceId })) as T;
  if (type === "download") {
    const extra = AI_VOICES.find((v) => v.id === voiceId && v.source);
    if (extra) return (await downloadExtraVoice(extra, onProgress)) as T;
    return (await tts.download(voiceId, onProgress)) as T;
  }
  if (type === "stored") return (await tts.stored()) as T;
  return (await tts.remove(voiceId)) as T;
}

/** Which AI voices are already saved on this phone, by `uri`. */
export async function storedAiVoices(): Promise<string[]> {
  if (!aiVoiceSupported()) return [];
  try {
    const ids = await call<string[]>("stored", AI_VOICE.id);
    return AI_VOICES.filter((v) => ids.includes(v.id)).map((v) => v.uri);
  } catch {
    return [];
  }
}

export async function aiVoiceDownloaded(voice: AiVoice = AI_VOICE): Promise<boolean> {
  return (await storedAiVoices()).includes(voice.uri);
}

/**
 * Downloads a voice and prepares the engine by speaking a short word once, so every file it
 * needs is saved on the phone. `onProgress` receives 0..1.
 */
export async function downloadAiVoice(voice: AiVoice, onProgress: (fraction: number) => void) {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* Persistent storage is optional. */
  }
  await call("download", voice.id, undefined, (p) => {
    if (p.total) onProgress(Math.min(0.95, (p.loaded / p.total) * 0.95));
  });
  // Warming the engine up saves its files for offline use; if it hiccups (e.g. the app is
  // updating at that moment) the voice is still downloaded and warms up on first use.
  await synthesizeAi("Pronto.", voice.uri).catch(() => {});
  onProgress(1);
}

export async function removeAiVoice(voice: AiVoice) {
  await call("remove", voice.id);
}

/** Generates speech audio (WAV) for a piece of text, with the chosen AI voice. */
export function synthesizeAi(text: string, uri?: string): Promise<Blob> {
  const voice = (uri && aiVoiceByUri(uri)) || AI_VOICE;
  return call<Blob>("predict", voice.id, text);
}

let warmedUri: string | null = null;

/**
 * Starts the speech engine in the background (it takes a few seconds the first time), so
 * "Ouvir" answers quickly. Does nothing if the voice was never downloaded.
 */
export function prewarmAiVoice(uri: string = AI_VOICE.uri) {
  const voice = aiVoiceByUri(uri);
  if (!voice || warmedUri === voice.uri || !aiVoiceSupported()) return;
  warmedUri = voice.uri;
  void aiVoiceDownloaded(voice)
    .then((ok) => (ok ? synthesizeAi("Olá.", voice.uri) : null))
    .catch(() => {
      warmedUri = null;
    });
}
