// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
const getSession = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession } } }));
import { cleanTextForSpeech, pickPreferredVoice } from "@/services/speechService";
import {
  prepareTextForTwi,
  translateEnglishToTwi,
  TwiNotConfiguredError,
} from "@/services/twiService";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

if (typeof globalThis.localStorage === "undefined") {
  Object.defineProperty(globalThis, "localStorage", {
    value: createMemoryStorage(),
    configurable: true,
  });
}

describe("speechService helpers", () => {
  it("cleans markdown while keeping hyphens inside words", () => {
    const raw = "# Real-time Update\n- Check **this** [guide](https://example.com) and `code`";
    const cleaned = cleanTextForSpeech(raw);
    expect(cleaned).toBe("Real-time Update Check this guide and code");
  });

  it("replaces fenced code blocks with spoken placeholder", () => {
    const raw = "Here is an example:\n```ts\nconst x = 1;\n```\nDone.";
    expect(cleanTextForSpeech(raw)).toBe("Here is an example: code block Done.");
  });

  it("prefers an en-US natural voice over other accents", () => {
    const voices = [
      { name: "British Voice", lang: "en-GB", default: true },
      { name: "Basic US", lang: "en-US", default: false },
      { name: "Google US English", lang: "en-US", default: false },
    ] as SpeechSynthesisVoice[];

    const picked = pickPreferredVoice(voices, "en-US");
    expect(picked?.name).toBe("Google US English");
  });
});

describe("twiService helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    getSession.mockResolvedValue({ data: { session: { access_token: "test-user-token" } }, error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("strips code block placeholders and truncates cleanly at sentence boundary", () => {
    const text = "First sentence. ```js\nconsole.log(1)\n``` Second sentence.";
    expect(prepareTextForTwi(text)).toBe("First sentence. Second sentence.");

    const long = "Hello world. ".repeat(100);
    const trimmed = prepareTextForTwi(long, 60);
    expect(trimmed.length).toBeLessThanOrEqual(60);
    expect(trimmed.endsWith(".")).toBe(true);
  });

  it("throws TwiNotConfiguredError when no proxy or API key is set", async () => {
    await expect(
      translateEnglishToTwi("Good morning", {
        config: {
          mode: "unconfigured",
          proxyUrl: null,
          apiKey: null,
          supabaseAnonKey: null,
          dialect: "twi",
          speaker: "female",
        },
      })
    ).rejects.toBeInstanceOf(TwiNotConfiguredError);
  });

  it("parses Khaya structured translation response via direct mode", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          text: "Maakye",
          source_language: "eng",
          target_language: "twi",
          warnings: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const result = await translateEnglishToTwi("Good morning", {
      config: {
        mode: "direct",
        proxyUrl: null,
        apiKey: "test-key",
        supabaseAnonKey: null,
        dialect: "twi",
        speaker: "female",
      },
    });

    expect(result.twiText).toBe("Maakye");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.khaya.ai/translate/v1/translate",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("calls server proxy endpoint in proxy mode", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ text: "Akwaaba" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await translateEnglishToTwi("Welcome", {
      config: {
        mode: "proxy",
        proxyUrl: "https://example.supabase.co/functions/v1/twi-speech",
        apiKey: null,
        supabaseAnonKey: "anon-key",
        dialect: "twi",
        speaker: "female",
      },
    });

    expect(result.twiText).toBe("Akwaaba");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.supabase.co/functions/v1/twi-speech",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-user-token", apikey: "anon-key" }),
        body: JSON.stringify({
          action: "translate",
          text: "Welcome",
          source_language: "eng",
          target_language: "twi",
        }),
      })
    );
  });
});
