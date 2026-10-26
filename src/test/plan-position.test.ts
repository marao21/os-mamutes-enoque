import { beforeEach, describe, expect, it } from "vitest";
import { getPlanSpot, savePlanSpot } from "@/lib/plan-position";

describe("where the person stopped in a plan day", () => {
  beforeEach(() => localStorage.clear());

  it("remembers the chapter per plan and day", () => {
    savePlanSpot("nt-30", 2, { b: 39, c: 11 });
    expect(getPlanSpot("nt-30", 2)).toEqual({ b: 39, c: 11 });
    expect(getPlanSpot("nt-30", 3)).toBeNull();
    expect(getPlanSpot("biblia-180", 2)).toBeNull();
  });

  it("keeps the latest chapter reached", () => {
    savePlanSpot("nt-30", 2, { b: 39, c: 10 });
    savePlanSpot("nt-30", 2, { b: 39, c: 11 });
    expect(getPlanSpot("nt-30", 2)).toEqual({ b: 39, c: 11 });
  });
});
