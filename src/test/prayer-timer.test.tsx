import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrayerTimerProvider, usePrayerTimer } from "@/lib/prayer-timer";

function Controls() {
  const timer = usePrayerTimer();
  return <button onClick={() => timer.start(5)}>Start prayer</button>;
}

describe("Prayer completion alarm", () => {
  const play = vi.fn().mockResolvedValue(undefined);
  const pause = vi.fn();
  let media: HTMLAudioElement;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    play.mockClear();
    pause.mockClear();
    media = document.createElement("audio");
    media.play = play;
    media.pause = pause;
    media.load = vi.fn();
    vi.stubGlobal("Audio", vi.fn(function () { return media; }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["audio"]) }));
    URL.createObjectURL = vi.fn().mockReturnValue("blob:prayer-audio");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("plays a repeating alarm, shows the logo popup, and stops only on confirmation", async () => {
    render(<PrayerTimerProvider><Controls /></PrayerTimerProvider>);
    await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByText("Start prayer"));
    await act(async () => { vi.advanceTimersByTime(300_000); });

    expect(screen.getByRole("alertdialog")).toBeVisible();
    expect(screen.getByRole("img", { name: "Os Mamutes" })).toBeVisible();
    expect(screen.getByText("O tempo de oração terminou")).toBeVisible();
    expect(media.loop).toBe(true);
    expect(play).toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Parar alarme" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(pause).toHaveBeenCalled();
    expect(localStorage.getItem("mamutes-tempo-com-deus")).toBeNull();
  });
});