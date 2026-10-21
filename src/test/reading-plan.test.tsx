import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { BOOKS, getPlan, getReadingPlan, planDayLimit, planName } from "@/lib/bible";
import { StoreProvider, useStore } from "@/lib/store";

const chapterKeys = (plan: ReturnType<typeof getReadingPlan>) =>
  plan.flatMap((d) => d.refs).map((r) => `${BOOKS.indexOf(r.book)}:${r.chapter}`);

describe("reading plans", () => {
  it("reads the whole Bible, every chapter once, in any number of days", () => {
    for (const days of [30, 90, 180, 365]) {
      const keys = chapterKeys(getReadingPlan("biblia", days));
      expect(keys).toHaveLength(1189);
      expect(new Set(keys).size).toBe(1189);
    }
    expect(getReadingPlan("biblia", 30)).toHaveLength(30);
  });

  it("keeps the curated plans for 90, 180 and 365 days", () => {
    expect(getReadingPlan("biblia", 180)).toEqual(getPlan(180));
  });

  it("reads the New Testament from Matthew 1 to Revelation 22", () => {
    const plan = getReadingPlan("nt", 30);
    expect(plan).toHaveLength(30);
    expect(chapterKeys(plan)).toHaveLength(260);
    expect(plan[0]!.label.startsWith("Mateus 1")).toBe(true);
    expect(
      plan.at(-1)!.label.endsWith("Apocalipse 22") || plan.at(-1)!.label.includes("ao 22"),
    ).toBe(true);
    expect(planDayLimit("nt")).toBe(260);
  });

  it("never makes a day without chapters", () => {
    expect(getReadingPlan("nt", 1000)).toHaveLength(260);
    expect(getReadingPlan("nt", 260).every((d) => d.refs.length === 1)).toBe(true);
  });

  it("names plans for people", () => {
    expect(planName("biblia", 365)).toBe("Bíblia toda · 1 ano");
    expect(planName("nt", 45)).toBe("Novo Testamento · 45 dias");
  });
});

describe("reading progress", () => {
  afterEach(() => localStorage.clear());

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <StoreProvider>{children}</StoreProvider>
    </QueryClientProvider>
  );

  it("drops the old demo progress and starts on day 1", async () => {
    localStorage.setItem(
      "mamutes-reading-progress",
      JSON.stringify(Array.from({ length: 20 }, (_, i) => i + 1)),
    );
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(localStorage.getItem("mamutes-reading-plan")).not.toBeNull());
    expect(result.current.done.size).toBe(0);
    expect(result.current.currentDay).toBe(1);
  });

  it("keeps real earlier progress and continues from the next day", async () => {
    localStorage.setItem("mamutes-plan", "90");
    localStorage.setItem("mamutes-reading-progress", JSON.stringify([1, 2, 3]));
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.days).toBe(90));
    expect(result.current.done.size).toBe(3);
    expect(result.current.currentDay).toBe(4);
  });

  it("keeps each plan's progress when switching back and forth", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(localStorage.getItem("mamutes-reading-plan")).not.toBeNull());
    act(() => result.current.toggle(1));
    act(() => result.current.choosePlan("nt", 30));
    expect(result.current.kind).toBe("nt");
    expect(result.current.done.size).toBe(0);
    act(() => result.current.choosePlan("biblia", 180));
    expect(result.current.done.has(1)).toBe(true);
  });
});
