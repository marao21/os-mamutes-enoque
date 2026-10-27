/**
 * "Meu Sistema" file store: sends a picture, audio or video and gives back a link that opens it
 * straight away, which is what the panel saves. Pasting a link from anywhere else keeps working;
 * sending is only an easier way to get one.
 *
 * The key belongs to the app's own address, so it is read from the build settings
 * (VITE_MEU_SISTEMA_API_KEY) and never written in the code. Without it the panel simply does not
 * offer sending.
 */

const API = "https://meu-sistema-iota.vercel.app";
/** Above this size the store wants the file in three steps instead of one. */
const ONE_SHOT_LIMIT = 4.5 * 1024 * 1024;

export const mediaUploadReady = () => !!import.meta.env["VITE_MEU_SISTEMA_API_KEY"];

function auth() {
  const key = import.meta.env["VITE_MEU_SISTEMA_API_KEY"];
  if (!key) throw new Error("O envio de mídia ainda não está configurado.");
  return { Authorization: `Bearer ${key}` };
}

async function parse(res: Response) {
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new Error(body?.error || `Não foi possível enviar (erro ${res.status}).`);
  return body as Record<string, unknown>;
}

async function sendWhole(file: File) {
  const res = await fetch(`${API}/api/v1/upload`, {
    method: "POST",
    headers: {
      ...auth(),
      "Content-Type": file.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  return parse(res);
}

async function sendInSteps(file: File) {
  const started = await parse(
    await fetch(`${API}/api/v1/uploads`, {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ name: file.name, size: file.size, type: file.type }),
    }),
  );
  const { code, upload } = started as {
    code: string;
    upload: { url: string; headers: Record<string, string> };
  };
  const stored = await parse(
    await fetch(upload.url, { method: "POST", headers: upload.headers, body: file }),
  );
  return parse(
    await fetch(`${API}/api/v1/complete`, {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ code, fileId: (stored as { fileId: string }).fileId }),
    }),
  );
}

/** Sends a file and gives back the link that opens it. */
export async function uploadMedia(file: File): Promise<string> {
  const done = file.size <= ONE_SHOT_LIMIT ? await sendWhole(file) : await sendInSteps(file);
  const link = typeof done["link"] === "string" ? done["link"] : "";
  if (!link) throw new Error("O envio terminou, mas nenhum link voltou.");
  return link;
}
