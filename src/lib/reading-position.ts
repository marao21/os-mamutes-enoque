/**
 * Where read-aloud stopped in each text (chapter, hymn, devotional…), kept on the device so
 * "Ouvir" continues from there after stopping, leaving the page or closing the app.
 */

const KEY = "mamutes-leitura-posicao";
const MAX_ENTRIES = 60;

type Saved = Record<string, { item: number; at: number }>;

function read(): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    return value && typeof value === "object" ? (value as Saved) : {};
  } catch {
    return {};
  }
}

function write(saved: Saved) {
  try {
    // Keep only the most recent texts so this never grows without limit.
    const entries = Object.entries(saved)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, MAX_ENTRIES);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    /* Without storage the reading simply starts from the top next time. */
  }
}

/** Item where the reading stopped, or null when it was finished or never started. */
export function getReadingPosition(key: string): number | null {
  const item = read()[key]?.item;
  return typeof item === "number" && item > 0 ? item : null;
}

export function saveReadingPosition(key: string, item: number) {
  const saved = read();
  saved[key] = { item, at: Date.now() };
  write(saved);
}

export function clearReadingPosition(key: string) {
  const saved = read();
  if (!(key in saved)) return;
  delete saved[key];
  write(saved);
}
