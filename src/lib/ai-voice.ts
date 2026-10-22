/**
 * The app's own AI voice (Piper, voice "Faber", Brazilian Portuguese, CC0 licence): runs on the
 * device, free, the same on every phone, and offline once downloaded. The voice model (~63 MB)
 * is kept by the library in the browser's private storage (OPFS); the speech engine files come
 * from cdnjs / jsDelivr and are kept offline by the service worker.
 * The library is loaded only when this voice is used, so it costs nothing to everyone else.
 */

export const AI_VOICE = {
  /** Value stored as the chosen voice. */
  uri: "ai:pt_BR-faber-medium",
  id: "pt_BR-faber-medium",
  name: "Faber",
  sizeMb: 63,
};

export const isAiVoice = (uri: string) => uri === AI_VOICE.uri;

const lib = () => import("@mintplex-labs/piper-tts-web");

export function aiVoiceSupported() {
  return (
    typeof window !== "undefined" &&
    typeof WebAssembly !== "undefined" &&
    !!navigator.storage?.getDirectory
  );
}

export async function aiVoiceDownloaded(): Promise<boolean> {
  if (!aiVoiceSupported()) return false;
  try {
    const tts = await lib();
    return (await tts.stored()).includes(AI_VOICE.id);
  } catch {
    return false;
  }
}

/**
 * Downloads the voice and prepares the engine by speaking a short word once, so every file it
 * needs is saved on the phone. `onProgress` receives 0..1.
 */
export async function downloadAiVoice(onProgress: (fraction: number) => void) {
  const tts = await lib();
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* Persistent storage is optional. */
  }
  await tts.download(AI_VOICE.id, (p) => {
    if (p.total) onProgress(Math.min(0.95, (p.loaded / p.total) * 0.95));
  });
  await synthesizeAi("Pronto.");
  onProgress(1);
}

export async function removeAiVoice() {
  const tts = await lib();
  await tts.remove(AI_VOICE.id);
}

/** Generates speech audio (WAV) for a piece of text. */
export async function synthesizeAi(text: string): Promise<Blob> {
  const tts = await lib();
  return tts.predict({ text, voiceId: AI_VOICE.id });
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
