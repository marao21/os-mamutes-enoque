import { BOOKS } from "@/lib/bible";

/** Usual Brazilian abbreviations, in BOOKS order. */
const ABBREVIATIONS = [
  "gn",
  "ex",
  "lv",
  "nm",
  "dt",
  "js",
  "jz",
  "rt",
  "1sm",
  "2sm",
  "1rs",
  "2rs",
  "1cr",
  "2cr",
  "ed",
  "ne",
  "et",
  "",
  "sl",
  "pv",
  "ec",
  "ct",
  "is",
  "jr",
  "lm",
  "ez",
  "dn",
  "os",
  "jl",
  "am",
  "ob",
  "jn",
  "mq",
  "na",
  "hc",
  "sf",
  "ag",
  "zc",
  "ml",
  "mt",
  "mc",
  "lc",
  "jo",
  "at",
  "rm",
  "1co",
  "2co",
  "gl",
  "ef",
  "fp",
  "cl",
  "1ts",
  "2ts",
  "1tm",
  "2tm",
  "tt",
  "fm",
  "hb",
  "tg",
  "1pe",
  "2pe",
  "1jo",
  "2jo",
  "3jo",
  "jd",
  "ap",
];
// Jó has no abbreviation here: "Jo" means João (as in "Jo 3:16"); Jó is still found by name.

/** Lowercase, no accents, no spaces: "1 Coríntios" → "1corintios". */
const norm = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const NAMES = BOOKS.map((b) => norm(b.pt));
const ABBR = ABBREVIATIONS.map(norm);

/** Books matching what was typed: exact abbreviation first, then names that start with it. */
export function searchBooks(query: string): number[] {
  const q = norm(query);
  if (!q) return BOOKS.map((_, i) => i);
  const scored: { i: number; score: number }[] = [];
  NAMES.forEach((name, i) => {
    let score = 0;
    if (ABBR[i] === q) score = 5;
    else if (name === q) score = 4;
    else if (name.startsWith(q)) score = 3;
    // "samuel" finds 1 and 2 Samuel, "corintios" finds both letters.
    else if (name.replace(/^\d/, "").startsWith(q)) score = 2;
    else if (q.length >= 3 && name.includes(q)) score = 1;
    if (score) scored.push({ i, score });
  });
  // A name that only contains the text in the middle is shown only when nothing starts with it.
  const best = scored.some((s) => s.score > 1) ? scored.filter((s) => s.score > 1) : scored;
  return best.sort((a, b) => b.score - a.score || a.i - b.i).map((s) => s.i);
}
