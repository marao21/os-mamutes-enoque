/**
 * The AI voices the app offers (Piper, Brazilian Portuguese, CC0 licence): plain data, plus what
 * is needed for a voice the speech library's own mirror never got. That mirror is a snapshot, so
 * newer voices are fetched from the official Piper repository and saved in the same place the
 * library reads from (the "piper" folder in the browser's private storage), which is why playing
 * them afterwards needs no internet and no change to the library.
 */

export type AiVoice = {
  /** Value stored as the chosen voice. */
  uri: string;
  id: string;
  name: string;
  sizeMb: number;
  note: string;
  /** Only for voices missing from the library's mirror: where to fetch them instead. */
  source?: { base: string; path: string };
};

const PIPER_REPO = "https://huggingface.co/rhasspy/piper-voices/resolve/main";

export const AI_VOICES: AiVoice[] = [
  {
    uri: "ai:pt_BR-faber-medium",
    id: "pt_BR-faber-medium",
    name: "Faber",
    sizeMb: 63,
    note: "Voz de homem, mais firme",
  },
  {
    uri: "ai:pt_BR-cadu-medium",
    id: "pt_BR-cadu-medium",
    name: "Cadu",
    sizeMb: 60,
    note: "Voz de homem, mais calma",
    source: { base: PIPER_REPO, path: "pt/pt_BR/cadu/medium/pt_BR-cadu-medium.onnx" },
  },
  {
    uri: "ai:pt_BR-jeff-medium",
    id: "pt_BR-jeff-medium",
    name: "Jeff",
    sizeMb: 60,
    note: "Voz de homem, jeito de conversa",
    source: { base: PIPER_REPO, path: "pt/pt_BR/jeff/medium/pt_BR-jeff-medium.onnx" },
  },
];

/** The voice offered first, and the one used when no other was chosen. */
export const AI_VOICE = AI_VOICES[0]!;

export const aiVoiceByUri = (uri: string) => AI_VOICES.find((v) => v.uri === uri);
export const aiVoiceById = (id: string) => AI_VOICES.find((v) => v.id === id);
export const isAiVoice = (uri: string) => AI_VOICES.some((v) => v.uri === uri);

type PiperLib = typeof import("@mintplex-labs/piper-tts-web");

/**
 * Tells the library where each extra voice lives, so it recognises the voice as downloaded and
 * can load it. Must run before any request, in whichever thread uses the library.
 */
export function registerAiVoices(tts: PiperLib) {
  const paths = tts.PATH_MAP as Record<string, string>;
  for (const voice of AI_VOICES) if (voice.source) paths[voice.id] = voice.source.path;
}

/** The library names each saved file after the last part of its address. */
const fileName = (url: string) => url.split("/").at(-1)!;

async function save(url: string, blob: Blob) {
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle("piper", { create: true });
  const file = await dir.getFileHandle(fileName(url), { create: true });
  const writable = await file.createWritable();
  await writable.write(blob);
  await writable.close();
}

async function fetchWithProgress(
  url: string,
  onProgress?: (p: { loaded: number; total: number }) => void,
) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Não foi possível baixar a voz (${res.status})`);
  const total = Number(res.headers.get("Content-Length") ?? 0);
  const reader = res.body?.getReader();
  if (!reader) return await res.blob();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onProgress?.({ loaded, total });
  }
  return new Blob(parts as BlobPart[]);
}

/** Downloads a voice the library's mirror does not have, into the folder the library reads. */
export async function downloadExtraVoice(
  voice: AiVoice,
  onProgress?: (p: { loaded: number; total: number }) => void,
) {
  const { base, path } = voice.source!;
  // The settings file is tiny; the model is the one worth showing progress for.
  const settingsUrl = `${base}/${path}.json`;
  const settings = JSON.parse(await (await fetchWithProgress(settingsUrl)).text()) as {
    speaker_id_map?: Record<string, number>;
  };
  // A voice with a single speaker may leave this list out, and the library reads it without
  // checking, so the voice would fail to speak.
  settings.speaker_id_map ??= {};
  await save(settingsUrl, new Blob([JSON.stringify(settings)]));
  const model = `${base}/${path}`;
  await save(model, await fetchWithProgress(model, onProgress));
}
