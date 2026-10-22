import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FakeUtterance = {
  text: string;
  voice: unknown;
  lang: string;
  rate: number;
  onend?: () => void;
  onerror?: (e: { error: string }) => void;
};

let spoken: FakeUtterance[];

async function loadSpeech() {
  spoken = [];
  vi.resetModules();
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      voice: unknown = null;
      lang = "";
      rate = 1;
      constructor(public text: string) {}
    },
  );
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [
      { voiceURI: "en", name: "English", lang: "en-US", localService: true },
      { voiceURI: "pt-pt", name: "Joana", lang: "pt-PT", localService: true },
      {
        voiceURI: "br-net",
        name: "Google português do Brasil",
        lang: "pt-BR",
        localService: false,
      },
      {
        voiceURI: "br-nat",
        name: "Francisca Online (Natural)",
        lang: "pt-BR",
        localService: false,
      },
      { voiceURI: "br-off", name: "Luciana", lang: "pt-BR", localService: true },
    ],
    speak: (u: FakeUtterance) => spoken.push(u),
    cancel: () => {},
    addEventListener: () => {},
  });
  return import("@/lib/speech");
}

const finishLast = () => spoken.at(-1)!.onend!();

describe("read aloud", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("lists only Portuguese voices, Brazilian and natural ones first", async () => {
    const speech = await loadSpeech();
    const { result } = await import("@testing-library/react").then(({ renderHook }) =>
      renderHook(() => speech.useSpeech()),
    );
    expect(result.current.voices.map((v) => v.uri)).toEqual([
      "br-nat",
      "br-off",
      "br-net",
      "pt-pt",
    ]);
    expect(result.current.voices.find((v) => v.uri === "br-off")?.offline).toBe(true);
  });

  it("reads items in order, starting from the chosen one, and reports the end", async () => {
    const speech = await loadSpeech();
    const seen: number[] = [];
    const onEnd = vi.fn();
    speech.startSpeech("t", ["Título.", "Versículo um.", "Versículo dois."], 1, {
      onItem: (i) => seen.push(i),
      onEnd,
    });
    expect(spoken.map((u) => u.text)).toEqual(["Versículo um."]);
    finishLast();
    expect(spoken.at(-1)!.text).toBe("Versículo dois.");
    finishLast();
    expect(seen).toEqual([1, 2]);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("pauses and resumes on the same item", async () => {
    const speech = await loadSpeech();
    speech.startSpeech("t", ["A.", "B."]);
    speech.pauseSpeech();
    spoken[0]!.onend?.(); // a cancelled utterance must not move on
    speech.resumeSpeech();
    expect(spoken.map((u) => u.text)).toEqual(["A.", "A."]);
  });

  it("describes voices in plain words, like Bible apps do", async () => {
    const speech = await loadSpeech();
    const { result } = await import("@testing-library/react").then(({ renderHook }) =>
      renderHook(() => speech.useSpeech()),
    );
    const byUri = (uri: string) => result.current.voices.find((v) => v.uri === uri)!;
    expect(speech.describeVoice(byUri("br-net"))).toBe("Google · Internet · Alta definição");
    expect(speech.describeVoice(byUri("br-nat"))).toBe("Celular · Internet · Alta definição");
    expect(speech.describeVoice(byUri("br-off"))).toBe("Celular · Offline no aparelho");
  });

  it("splits long paragraphs at sentence breaks", async () => {
    const speech = await loadSpeech();
    const text = "Primeira frase bem longa. ".repeat(20);
    const parts = speech.splitForSpeech(text, 120);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length <= 120)).toBe(true);
    expect(parts.join(" ").replace(/\s+/g, " ")).toBe(text.trim());
  });
});
