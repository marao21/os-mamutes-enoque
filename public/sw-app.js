// Service worker do app instalado (APK), não do site.
// Guarda só os arquivos do motor da voz de IA, que vêm de CDN na primeira vez.
// Com eles salvos, a leitura em voz alta funciona sem internet depois da primeira
// vez. Nada mais é guardado aqui: as telas e a Bíblia já vêm dentro do APK, e
// cache de tela faria o app continuar numa versão antiga depois de atualizado.
const VOICE_CACHE = "os-mamutes-voz-ia-app-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function isVoiceEngine(url) {
  return (
    (url.hostname === "cdnjs.cloudflare.com" &&
      url.pathname.startsWith("/ajax/libs/onnxruntime-web/")) ||
    (url.hostname === "cdn.jsdelivr.net" &&
      url.pathname.startsWith("/npm/@diffusionstudio/piper-wasm"))
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!isVoiceEngine(url)) return; // todo o resto segue direto, sem passar por aqui

  event.respondWith(
    caches.open(VOICE_CACHE).then(async (cache) => {
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    }),
  );
});
