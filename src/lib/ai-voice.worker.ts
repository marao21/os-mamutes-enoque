/**
 * Runs the AI voice (Piper) off the main thread, so generating speech never freezes the screen.
 * Messages: { id, type: "predict" | "download" | "stored" | "remove", voiceId, text? }.
 */

import { aiVoiceById, downloadExtraVoice, registerAiVoices } from "@/lib/ai-voices";

type Scope = {
  importScripts?: unknown;
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage: (message: unknown) => void;
};
const scope = self as unknown as Scope;

// The voice's phonemizer (Emscripten) recognises a worker by `importScripts`, which module
// workers do not have; without it the phonemizer cannot load its data file.
if (typeof scope.importScripts !== "function") scope.importScripts = () => {};

type Lib = typeof import("@mintplex-labs/piper-tts-web");
let lib: Promise<Lib> | null = null;
const load = () =>
  (lib ??= import("@mintplex-labs/piper-tts-web").then((tts) => {
    registerAiVoices(tts);
    return tts;
  }));

// Requests run one at a time: the speech engine is not made to run two generations at once,
// and doing so made each of them slower.
let chain: Promise<void> = Promise.resolve();
scope.onmessage = (e: MessageEvent) => {
  chain = chain.then(() => handle(e));
};

async function handle(e: MessageEvent) {
  const { id, type, voiceId, text } = e.data as {
    id: number;
    type: "predict" | "download" | "stored" | "remove";
    voiceId: string;
    text?: string;
  };
  try {
    const tts = await load();
    if (type === "predict") {
      const blob = await tts.predict({ text: text ?? "", voiceId });
      scope.postMessage({ id, ok: true, value: blob });
    } else if (type === "download") {
      const progress = (p: { loaded: number; total: number }) =>
        scope.postMessage({ id, progress: { loaded: p.loaded, total: p.total } });
      // Voices the library's mirror does not have are fetched from the official repository.
      const extra = aiVoiceById(voiceId);
      if (extra?.source) await downloadExtraVoice(extra, progress);
      else await tts.download(voiceId, progress);
      scope.postMessage({ id, ok: true });
    } else if (type === "stored") {
      scope.postMessage({ id, ok: true, value: await tts.stored() });
    } else {
      await tts.remove(voiceId);
      scope.postMessage({ id, ok: true });
    }
  } catch (error) {
    scope.postMessage({ id, ok: false, error: String(error) });
  }
}
