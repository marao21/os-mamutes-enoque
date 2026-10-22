/**
 * The app's own AI voice (Piper, voice "Faber", Brazilian Portuguese, CC0 licence): runs on the
 * device, free, the same on every phone, and offline once downloaded. The voice model (~63 MB)
 * is kept by the library in the browser's private storage (OPFS); the speech engine files come
 * from cdnjs / jsDelivr and are kept offline by the service worker.
 * The work runs in a Web Worker so generating speech never freezes the screen; the library is
 * loaded only when this voice is used, so it costs nothing to everyone else.
 */

export const AI_VOICE = {
  /** Value stored as the chosen voice. */
  uri: "ai:pt_BR-faber-medium",
  id: "pt_BR-faber-medium",
  name: "Faber",
  sizeMb: 63,
};

export const isAiVoice = (uri: string) => uri === AI_VOICE.uri;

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
  text?: string,
  onProgress?: (p: { loaded: number; total: number }) => void,
): Promise<T> {
  const w = getWorker();
  if (w) {
    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress });
      w.postMessage({ id, type, voiceId: AI_VOICE.id, text });
    });
  }
  const tts = await import("@mintplex-labs/piper-tts-web");
  if (type === "predict")
    return (await tts.predict({ text: text ?? "", voiceId: AI_VOICE.id })) as T;
  if (type === "download") return (await tts.download(AI_VOICE.id, onProgress)) as T;
  if (type === "stored") return (await tts.stored()) as T;
  return (await tts.remove(AI_VOICE.id)) as T;
}

export async function aiVoiceDownloaded(): Promise<boolean> {
  if (!aiVoiceSupported()) return false;
  try {
    return (await call<string[]>("stored")).includes(AI_VOICE.id);
  } catch {
    return false;
  }
}

/**
 * Downloads the voice and prepares the engine by speaking a short word once, so every file it
 * needs is saved on the phone. `onProgress` receives 0..1.
 */
export async function downloadAiVoice(onProgress: (fraction: number) => void) {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* Persistent storage is optional. */
  }
  await call("download", undefined, (p) => {
    if (p.total) onProgress(Math.min(0.95, (p.loaded / p.total) * 0.95));
  });
  // Warming the engine up saves its files for offline use; if it hiccups (e.g. the app is
  // updating at that moment) the voice is still downloaded and warms up on first use.
  await synthesizeAi("Pronto.").catch(() => {});
  onProgress(1);
}

export async function removeAiVoice() {
  await call("remove");
}

/** Generates speech audio (WAV) for a piece of text. */
export function synthesizeAi(text: string): Promise<Blob> {
  return call<Blob>("predict", text);
}

let warmed: Promise<unknown> | null = null;

/**
 * Starts the speech engine in the background (it takes a few seconds the first time), so
 * "Ouvir" answers quickly. Does nothing if the voice was never downloaded.
 */
export function prewarmAiVoice() {
  if (warmed || !aiVoiceSupported()) return;
  warmed = aiVoiceDownloaded()
    .then((ok) => (ok ? synthesizeAi("Olá.") : null))
    .catch(() => {
      warmed = null;
    });
}
