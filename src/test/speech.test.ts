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

  it("always speaks with the phone's own voice, never picking one", async () => {
    const speech = await loadSpeech();
    speech.startSpeech("t", ["Paz do Senhor."]);
    expect(spoken[0]!.voice).toBeNull();
    expect(spoken[0]!.lang).toBe("pt-BR");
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

  it("lists the device's Portuguese voices, Brazilian and natural first", async () => {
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
    expect(speech.describeVoice(result.current.voices[2]!)).toBe(
      "Google · Internet · Alta definição",
    );
  });

  it("uses a voice picked in the app", async () => {
    const speech = await loadSpeech();
    speech.setSpeechVoice("br-off");
    speech.startSpeech("t", ["Paz do Senhor."]);
    expect((spoken[0]!.voice as { voiceURI: string }).voiceURI).toBe("br-off");
  });

  it("on Android always uses the phone's engine, since Chrome only lists languages there", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Linux; Android 14; 23078PND5G) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36",
    );
    const speech = await loadSpeech();
    speech.setSpeechVoice("br-off");
    speech.startSpeech("t", ["Paz do Senhor."]);
    expect(spoken[0]!.voice).toBeNull();
    expect(spoken[0]!.lang).toBe("pt-BR");
    vi.restoreAllMocks();
  });

  it("falls back to the phone's voice when the saved one disappeared", async () => {
    localStorage.setItem("mamutes-voice", "voz-de-outro-mecanismo");
    const speech = await loadSpeech();
    speech.startSpeech("t", ["Paz do Senhor."]);
    expect(spoken[0]!.voice).toBeNull();
  });

  it("only tries to open voice settings on Android", async () => {
    const speech = await loadSpeech();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)",
    );
    expect(speech.openVoiceSettings()).toBe(false);
  });

  it("adjusts speed finely, in 5% steps between 0,50x and 1,50x", async () => {
    const speech = await loadSpeech();
    expect(speech.clampRate(0.87)).toBe(0.85);
    expect(speech.clampRate(0.3)).toBe(0.5);
    expect(speech.clampRate(2)).toBe(1.5);
    speech.setSpeechRate(1 - 0.05 * 3);
    speech.startSpeech("t", ["Paz."]);
    expect(spoken[0]!.rate).toBe(0.85);
    expect(localStorage.getItem("mamutes-voice-rate")).toBe("0.85");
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

describe("read aloud with the app's AI voice", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock("@/lib/ai-voice");
  });

  async function loadWithAi(synth: (text: string) => Promise<Blob>) {
    vi.doMock("@/lib/ai-voice", async (orig) => ({
      ...(await orig<typeof import("@/lib/ai-voice")>()),
      synthesizeAi: vi.fn(synth),
    }));
    // One <audio> element is reused; record what it was playing at each play().
    const played: { src: string; end: () => void }[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        src = "";
        playbackRate = 1;
        preload = "";
        onended: (() => void) | null = null;
        play() {
          played.push({ src: this.src, end: () => this.onended?.() });
          return Promise.resolve();
        }
        pause() {}
      },
    );
    Object.assign(URL, {
      createObjectURL: (b: Blob) => `blob:${b.size}`,
      revokeObjectURL: () => {},
    });
    const speech = await loadSpeech();
    const { AI_VOICE } = await import("@/lib/ai-voice");
    speech.setSpeechVoice(AI_VOICE.uri);
    return { speech, played };
  }

  const tick = () => new Promise((r) => setTimeout(r, 0));

  it("plays generated audio piece by piece and highlights each item", async () => {
    const synth = vi.fn(async (text: string) => new Blob([text]));
    const { speech, played } = await loadWithAi(synth);
    const seen: number[] = [];
    speech.startSpeech("t", ["Um.", "Dois."], 0, { onItem: (i) => seen.push(i) });
    await tick();
    const clips = () => played.filter((a) => a.src.startsWith("blob:"));
    expect(clips()).toHaveLength(1);
    expect(spoken).toHaveLength(0); // the phone's voice is not used
    clips()[0]!.end();
    await tick();
    expect(clips()).toHaveLength(2);
    expect(seen).toEqual([0, 1]);
  });

  it("prepares several pieces ahead so the reading flows like a recording", async () => {
    const synth = vi.fn(async (text: string) => new Blob([text]));
    const { speech } = await loadWithAi(synth);
    speech.startSpeech("t", ["1.", "2.", "3.", "4.", "5."]);
    for (let i = 0; i < 10; i++) await tick();
    expect(synth.mock.calls.map((c) => c[0])).toEqual(["1.", "2.", "3.", "4.", "5."]);
  });

  it("starts generating before 'Ouvir' is pressed", async () => {
    const synth = vi.fn(async (text: string) => new Blob([text]));
    const { speech } = await loadWithAi(synth);
    speech.preloadSpeech(["Título.", "Um.", "Dois.", "Três."], 1);
    for (let i = 0; i < 6; i++) await tick();
    expect(synth.mock.calls.map((c) => c[0])).toEqual(["Um.", "Dois.", "Três."]);
  });

  it("speaks with the chosen AI voice and drops audio made by the previous one", async () => {
    const synth = vi.fn(async (text: string, _uri?: string) => new Blob([text]));
    const { speech } = await loadWithAi(synth);
    const { AI_VOICES } = await import("@/lib/ai-voice");
    const other = AI_VOICES[1]!;

    speech.startSpeech("t", ["Um."]);
    await tick();
    expect(synth.mock.calls[0]).toEqual(["Um.", AI_VOICES[0]!.uri]);

    speech.setSpeechVoice(other.uri);
    speech.startSpeech("t", ["Um."]);
    await tick();
    // The piece is generated again, because the saved audio was the other voice's.
    expect(synth.mock.calls.at(-1)).toEqual(["Um.", other.uri]);
  });

  it("falls back to the phone's voice if the AI voice cannot speak", async () => {
    const { speech } = await loadWithAi(async () => {
      throw new Error("not downloaded");
    });
    speech.startSpeech("t", ["Paz do Senhor."]);
    await tick();
    await tick();
    expect(spoken.map((u) => u.text)).toEqual(["Paz do Senhor."]);
  });
});

describe("screen stays on while reading", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (navigator as unknown as { wakeLock?: unknown }).wakeLock;
  });

  it("still reads inside the installed app, where the phone has no voice of its own", async () => {
    // A WebView do Android não traz speechSynthesis: antes disso a barra "Ouvir"
    // sumia inteira do app, junto com a voz de IA, que não depende dela.
    Object.defineProperty(navigator, "storage", {
      value: { getDirectory: async () => ({}) },
      configurable: true,
    });
    vi.resetModules();
    const speech = await import("@/lib/speech");
    expect(speech.speechSupported()).toBe(false);
    expect(speech.voiceReadingSupported()).toBe(true);
    expect(() => speech.stopSpeech()).not.toThrow();
  });

  it("keeps the screen on while reading and lets it sleep after pause or stop", async () => {
    const released = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release: released, addEventListener: () => {} }));
    Object.defineProperty(navigator, "wakeLock", { value: { request }, configurable: true });
    const speech = await loadSpeech();
    const flush = () => new Promise((r) => setTimeout(r, 0));

    speech.startSpeech("t", ["A.", "B."]);
    await flush();
    expect(request).toHaveBeenCalledWith("screen");

    speech.pauseSpeech();
    await flush();
    expect(released).toHaveBeenCalledTimes(1);

    speech.resumeSpeech();
    await flush();
    expect(request).toHaveBeenCalledTimes(2);

    speech.stopSpeech();
    await flush();
    expect(released).toHaveBeenCalledTimes(2);
  });
});
