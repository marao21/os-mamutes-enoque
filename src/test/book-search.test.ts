import { describe, expect, it } from "vitest";
import { BOOKS } from "@/lib/bible";
import { searchBooks } from "@/lib/book-search";

const names = (q: string) => searchBooks(q).map((i) => BOOKS[i]!.pt);

describe("searching Bible books", () => {
  it("finds books by the start of the name, without accents", () => {
    expect(names("sal")).toEqual(["Salmos"]);
    expect(names("genesis")).toEqual(["Gênesis"]);
    expect(names("exo")[0]).toBe("Êxodo");
  });

  it("understands the usual abbreviations, 'Jo' being João", () => {
    expect(names("sl")[0]).toBe("Salmos");
    expect(names("mt")[0]).toBe("Mateus");
    expect(names("ap")[0]).toBe("Apocalipse");
    expect(names("jo").slice(0, 2)).toEqual(["João", "Jó"]);
  });

  it("finds both books of a name and numbered books", () => {
    expect(names("samuel")).toEqual(["1 Samuel", "2 Samuel"]);
    expect(names("1 co")[0]).toBe("1 Coríntios");
    expect(names("2 reis")[0]).toBe("2 Reis");
  });

  it("finds Mateus by its name", () => {
    expect(names("mateus")).toEqual(["Mateus"]);
    expect(names("mat")[0]).toBe("Mateus");
  });

  it("shows every book when nothing is typed", () => {
    expect(searchBooks("")).toHaveLength(66);
  });
});
