import { BUNDLED_BIBLE_FILES } from "@/lib/bible";

// Must match CONTENT_CACHE in public/sw.js.
const CONTENT_CACHE = "os-mamutes-content-v1";

/**
 * Saves every bundled Bible translation in the service worker's content cache, one file
 * at a time while the app is idle, so all versions open offline after the first visit.
 */
export async function cacheBundledBibles() {
  if (typeof caches === "undefined") return;
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch {
    // Persistent storage is optional.
  }
  const cache = await caches.open(CONTENT_CACHE);
  for (const url of BUNDLED_BIBLE_FILES) {
    if (!navigator.onLine) return;
    if (await cache.match(url)) continue;
    try {
      const response = await fetch(url);
      if (response.ok) await cache.put(url, response);
    } catch {
      return; // Try again on the next visit.
    }
  }
}
