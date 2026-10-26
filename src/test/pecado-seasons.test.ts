import { describe, expect, it } from "vitest";
import { moveSeason, type PecadoSeason } from "@/lib/overrides";

const season = (id: string): PecadoSeason => ({ id, name: id, days: [] });

describe("pecado season ordering", () => {
  it("moves a season to any chosen position", () => {
    const seasons = [season("a"), season("b"), season("c"), season("d")];
    // The leader puts "d" second.
    expect(moveSeason(seasons, 3, 1).map((s) => s.id)).toEqual(["a", "d", "b", "c"]);
    // Then puts "a" last.
    expect(moveSeason(seasons, 0, 3).map((s) => s.id)).toEqual(["b", "c", "d", "a"]);
    // And makes "c" the first one.
    expect(moveSeason(seasons, 2, 0).map((s) => s.id)).toEqual(["c", "a", "b", "d"]);
  });
  it("keeps the list intact for out-of-range or same-position moves", () => {
    const seasons = [season("a"), season("b")];
    expect(moveSeason(seasons, 1, 9).map((s) => s.id)).toEqual(["a", "b"]);
    expect(moveSeason(seasons, 1, -5).map((s) => s.id)).toEqual(["b", "a"]);
    expect(moveSeason(seasons, 0, 0).map((s) => s.id)).toEqual(["a", "b"]);
  });
});
