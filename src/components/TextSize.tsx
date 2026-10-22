import { useEffect, useState } from "react";

const KEY = "mamutes-reading-size";
const EVENT = "mamutes-reading-size-change";
/** Multipliers of the base reading size; 1 is the normal size. */
const STEPS = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
const DEFAULT = 1;

function readStep() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    return STEPS.includes(saved) ? saved : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/** Reading text size shared by the Bible and the hymnals, remembered on this device. */
export function useReadingSize() {
  const [scale, setScale] = useState(DEFAULT);
  useEffect(() => {
    const sync = () => setScale(readStep());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const set = (next: number) => {
    setScale(next);
    try {
      localStorage.setItem(KEY, String(next));
    } catch {
      /* Size still changes for this visit. */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  const i = STEPS.indexOf(scale);
  return {
    scale,
    canShrink: i > 0,
    canGrow: i < STEPS.length - 1,
    shrink: () => i > 0 && set(STEPS[i - 1]!),
    grow: () => i < STEPS.length - 1 && set(STEPS[i + 1]!),
  };
}

const button =
  "flex h-10 min-w-10 items-center justify-center rounded-lg px-2 font-bold text-foreground transition-colors hover:bg-secondary disabled:opacity-30";

/** "A− 100% A+" buttons to make the reading text smaller or larger. */
export function TextSizeControl({ size }: { size: ReturnType<typeof useReadingSize> }) {
  return (
    <div
      role="group"
      aria-label="Tamanho da letra"
      className="inline-flex items-center gap-0.5 rounded-xl border border-border bg-card p-0.5"
    >
      <button
        type="button"
        onClick={size.shrink}
        disabled={!size.canShrink}
        aria-label="Diminuir letra"
        className={`${button} text-sm`}
      >
        A−
      </button>
      <span
        className="min-w-11 text-center text-xs tabular-nums text-muted-foreground"
        aria-live="polite"
      >
        {Math.round(size.scale * 100)}%
      </span>
      <button
        type="button"
        onClick={size.grow}
        disabled={!size.canGrow}
        aria-label="Aumentar letra"
        className={`${button} text-lg`}
      >
        A+
      </button>
    </div>
  );
}
