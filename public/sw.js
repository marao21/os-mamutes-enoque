const VERSION = "v2";
const SHELL_CACHE = `os-mamutes-shell-${VERSION}`;
const ASSET_CACHE = `os-mamutes-assets-${VERSION}`;
const PAGE_CACHE = `os-mamutes-pages-${VERSION}`;
// Bible translations and hymnals shipped in public/. Bump when those files change.
const CONTENT_CACHE = "os-mamutes-content-v1";
// Last copy of Supabase data (avisos, textos, devocionais…) and images, used only offline.
const DATA_CACHE = "os-mamutes-data-v1";
const IMAGE_CACHE = "os-mamutes-images-v1";
// Hymnals live apart from the Bibles so they can be refreshed without re-downloading Bibles.
const HYMN_CACHE = "os-mamutes-hinos-v2";
// Speech engine of the app's AI voice (versioned CDN files, never change once published).
const AI_VOICE_CACHE = "os-mamutes-voz-ia-v1";
const OWN_CACHES = [
  SHELL_CACHE,
  ASSET_CACHE,
  PAGE_CACHE,
  CONTENT_CACHE,
  HYMN_CACHE,
  AI_VOICE_CACHE,
  DATA_CACHE,
  IMAGE_CACHE,
];
// Ready right after install; the other translations are cached by the page in the background.
const CONTENT_PRECACHE = [
  "/bible/nvi.json",
  "/hinos/v2/cantor.json",
  "/hinos/v2/harpa.json",
  "/hinos/v2/coletanea.json",
];
const APP_SHELL = [
  "/",
  "/manifest.webmanifest",
  "/favicon.png",
  "/apple-touch-icon-v3.png",
  "/icon-maskable-192.png",
  "/icon-maskable-512.png",
  "/icon-192-v2.png",
  "/icon-512-v2.png",
  "/mamutes-logo-transparent-256.png",
];

self.addEventListener("install", (event) => {
  // Take over right away instead of waiting for every app window to close,
  // so fixes reach installed apps on the next visit.
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await Promise.all(
        APP_SHELL.map(async (url) => {
          try {
            const response = await fetch(url, { cache: "reload" });
            if (response.ok) await shell.put(url, response);
          } catch {
            // A failed optional file must not prevent the rest of the app shell caching.
          }
        }),
      );

      await Promise.all(
        CONTENT_PRECACHE.map(async (url) => {
          try {
            const content = await caches.open(cacheFor(url));
            if (await content.match(url)) return;
            const response = await fetch(url, { cache: "reload" });
            if (response.ok) await content.put(url, response);
          } catch {
            // Cached on first use instead.
          }
        }),
      );

      const document = await shell.match("/");
      if (document) {
        const html = await document.text();
        const assetUrls = new Set();
        for (const match of html.matchAll(
          /<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["'][^>]*>/gi,
        )) {
          try {
            const assetUrl = new URL(match[1], self.location.origin);
            if (
              assetUrl.origin === self.location.origin &&
              /\.(?:js|css)(?:$|\?)/i.test(assetUrl.href)
            ) {
              assetUrls.add(assetUrl.href);
            }
          } catch {
            // Ignore malformed resource URLs in server-rendered markup.
          }
        }
        const assets = await caches.open(ASSET_CACHE);
        await Promise.all(
          [...assetUrls].map(async (url) => {
            try {
              const response = await fetch(url, { cache: "reload" });
              if (response.ok) await assets.put(url, response);
            } catch {
              // Resources are also cached as they are requested during normal use.
            }
          }),
        );
      }
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("os-mamutes-") && !OWN_CACHES.includes(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Supabase table reads: always try the network, fall back to the last copy offline.
  if (url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/rest/v1/")) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // AI voice engine files: keep them so the voice works offline after the first use.
  if (
    (url.hostname === "cdnjs.cloudflare.com" &&
      url.pathname.startsWith("/ajax/libs/onnxruntime-web/")) ||
    (url.hostname === "cdn.jsdelivr.net" &&
      url.pathname.startsWith("/npm/@diffusionstudio/piper-wasm"))
  ) {
    event.respondWith(cacheFirst(request, AI_VOICE_CACHE));
    return;
  }

  // Images from any site (aviso posters, gallery, products): network first, saved copy offline.
  if (request.destination === "image" && url.origin !== self.location.origin) {
    event.respondWith(networkFirst(request, IMAGE_CACHE));
    return;
  }

  const isGoogleFont =
    ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname) &&
    ["style", "font"].includes(request.destination);
  if (url.origin !== self.location.origin && !isGoogleFont) return;

  if (url.origin === self.location.origin && request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const pages = await caches.open(PAGE_CACHE);
            await pages.put(request, response.clone());
          }
          return response;
        } catch {
          const pages = await caches.open(PAGE_CACHE);
          return (
            (await pages.match(request)) ||
            (await pages.match(url.pathname)) ||
            (await (await caches.open(SHELL_CACHE)).match("/")) ||
            new Response(
              "<h1>Você está offline</h1><p>Abra o app conectado uma vez para preparar os arquivos neste aparelho.</p>",
              {
                status: 503,
                headers: { "Content-Type": "text/html; charset=utf-8" },
              },
            )
          );
        }
      })(),
    );
    return;
  }

  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/bible/") || url.pathname.startsWith("/hinos/"))
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheFor(url.pathname));
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(url.pathname, response.clone());
          return response;
        } catch {
          return new Response("Conteúdo ainda não disponível offline.", { status: 503 });
        }
      })(),
    );
    return;
  }

  const isAppAsset =
    isGoogleFont ||
    (url.origin === self.location.origin &&
      (["script", "style", "font", "image"].includes(request.destination) ||
        url.pathname.startsWith("/assets/") ||
        /\.(?:js|css|woff2?|png|svg|ico|webmanifest)$/i.test(url.pathname)));
  if (!isAppAsset) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(ASSET_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
        return response;
      } catch {
        return new Response("Recurso ainda não disponível offline.", { status: 503 });
      }
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (all[0]) return all[0].focus();
      return self.clients.openWindow("/tempo-com-deus");
    })(),
  );
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  let response;
  try {
    response = await fetchWithTimeout(request, 8000);
  } catch {
    response = null;
  }
  if (response) {
    if (response.ok || response.type === "opaque") {
      // A full storage quota must not break the online response.
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  }
  const cached = await cache.match(request);
  if (cached) return cached;
  return new Response("[]", {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

// A weak signal ("lie-fi") would otherwise hang the app instead of using the saved copy.
function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function cacheFor(path) {
  return path.startsWith("/hinos/") ? HYMN_CACHE : CONTENT_CACHE;
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request.url);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request.url, response.clone()).catch(() => {});
  return response;
}
