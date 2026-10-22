import { beforeEach, describe, expect, it } from "vitest";
import {
  clearReadingPosition,
  getReadingPosition,
  saveReadingPosition,
} from "@/lib/reading-position";

describe("where the reading stopped", () => {
  beforeEach(() => localStorage.clear());

  it("remembers the place in each text, also after the app is reopened", () => {
    saveReadingPosition("biblia:39:5", 10);
    saveReadingPosition("hino:cantor:579", 3);
    expect(getReadingPosition("biblia:39:5")).toBe(10);
    expect(getReadingPosition("hino:cantor:579")).toBe(3);
    expect(getReadingPosition("biblia:39:6")).toBeNull();
  });

  it("starts from the top once a text was read to the end", () => {
    saveReadingPosition("biblia:39:5", 10);
    clearReadingPosition("biblia:39:5");
    expect(getReadingPosition("biblia:39:5")).toBeNull();
  });

  it("does not offer to continue from the very beginning", () => {
    saveReadingPosition("devocional:12", 0);
    expect(getReadingPosition("devocional:12")).toBeNull();
  });

  it("keeps only recent texts so storage never grows without limit", () => {
    for (let i = 0; i < 80; i++) saveReadingPosition(`biblia:0:${i}`, 2);
    const kept = Object.keys(JSON.parse(localStorage.getItem("mamutes-leitura-posicao")!));
    expect(kept.length).toBeLessThanOrEqual(60);
  });
});
