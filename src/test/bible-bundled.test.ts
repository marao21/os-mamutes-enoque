import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadCompleteBibleOffline, fetchChapter, isBundledVersion } from "@/lib/bible";
import { normalizeSearch } from "@/lib/hymns";

describe("bundled Bible translations", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads chapters from the bundled file instead of the API", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json([[["No princípio…", "A terra era sem forma…"]], [["Êxodo 1:1"]]]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const verses = await fetchChapter(0, 1, "NVI");
    expect(verses).toEqual([
      { verse: 1, text: "No princípio…" },
      { verse: 2, text: "A terra era sem forma…" },
    ]);
    // The whole translation is loaded once and reused for every chapter.
    await fetchChapter(1, 1, "NVI");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/bible/nvi.json");
  });

  it("treats bundled versions as ready without downloading chapters", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([])),
    );
    const progress = vi.fn();
    await downloadCompleteBibleOffline("ARA", progress, new AbortController().signal);
    expect(progress).toHaveBeenLastCalledWith({ completed: 1189, total: 1189 });
    expect(isBundledVersion("NVI")).toBe(true);
    expect(isBundledVersion("KJA")).toBe(false);
  });

  it("matches hymn titles without accents", () => {
    expect(normalizeSearch("  Saudosa Lembrança ")).toBe("saudosa lembranca");
  });
});
