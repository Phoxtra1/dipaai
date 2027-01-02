import {
  getPreferences,
  type TwiDialect,
  type TwiSpeaker,
} from "@/services/settingsService";
import { cleanTextForSpeech } from "@/services/speechService";
import { supabase } from "@/integrations/supabase/client";

const KHAYA_TRANSLATE_URL = "https://api.khaya.ai/translate/v1/translate";
const KHAYA_TTS_URL = "https://api.khaya.ai/tts/v1/synthesize";
const MAX_TWI_CHARS = 1200;

export type TwiMode = "proxy" | "direct" | "unconfigured";

export interface TwiConfig {
  mode: TwiMode;
  proxyUrl: string | null;
  apiKey: string | null;
  supabaseAnonKey: string | null;
  dialect: TwiDialect;
  speaker: TwiSpeaker;
}

export interface TwiTranslationResult {
  originalText: string;
  twiText: string;
  sourceLanguage: "eng";
  targetLanguage: "twi";
}

export interface TwiPlaybackController {
  audio: HTMLAudioElement;
  url: string;
  twiText: string;
  cancel: () => void;
}

export class TwiNotConfiguredError extends Error {
  constructor() {
    super(
      "Twi voice is not configured yet. Add a free Khaya AI API key in Settings → Voice & Speech, or configure the twi-speech server proxy."
    );
    this.name = "TwiNotConfiguredError";
  }
}

export function getTwiConfig(): TwiConfig {
  const prefs = getPreferences();
  const env = (import.meta as any).env ?? {};

  const customProxy =
    prefs.twiApiUrl?.trim().replace(/\/$/, "") ||
    (env.VITE_TWI_API_URL as string | undefined)?.trim().replace(/\/$/, "") ||
    null;

  const directKey =
    prefs.khayaApiKey?.trim() ||
    (env.VITE_KHAYA_API_KEY as string | undefined)?.trim() ||
    null;

  const supabaseUrl =
    (env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/$/, "") ||
    null;

  const supabaseAnonKey =
    (env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || null;

  const dialect: TwiDialect = prefs.twiDialect === "atw" ? "atw" : "twi";
  const speaker: TwiSpeaker =
    prefs.twiSpeaker === "male_low" || prefs.twiSpeaker === "male_high"
      ? prefs.twiSpeaker
      : "female";

  if (customProxy) {
    return {
      mode: "proxy",
      proxyUrl: customProxy,
      apiKey: directKey,
      supabaseAnonKey,
      dialect,
      speaker,
    };
  }

  // Always prefer the Supabase Edge Function proxy over direct browser calls,
  // because api.khaya.ai rejects browser CORS preflights with "Disallowed CORS origin".
  if (supabaseUrl) {
    return {
      mode: "proxy",
      proxyUrl: `${supabaseUrl}/functions/v1/twi-speech`,
      apiKey: null,
      supabaseAnonKey,
      dialect,
      speaker,
    };
  }

  if (directKey) {
    return {
      mode: "direct",
      proxyUrl: null,
      apiKey: directKey,
      supabaseAnonKey,
      dialect,
      speaker,
    };
  }

  return {
    mode: "unconfigured",
    proxyUrl: null,
    apiKey: null,
    supabaseAnonKey,
    dialect,
    speaker,
  };
}

export function isTwiConfigured(): boolean {
  return getTwiConfig().mode !== "unconfigured";
}

export function prepareTextForTwi(text: string, maxChars = MAX_TWI_CHARS): string {
  const cleaned = cleanTextForSpeech(text)
    .replace(/\bcode block\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length <= maxChars) return cleaned;

  // Truncate cleanly at a sentence or word boundary so TTS doesn't cut mid-word
  const slice = cleaned.slice(0, maxChars);
  const lastPeriod = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("?"), slice.lastIndexOf("!"));
  if (lastPeriod > maxChars * 0.5) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice).trim();
}

async function proxyHeaders(config: TwiConfig): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.proxyUrl?.includes("/functions/v1/")) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      throw new Error("Please sign in to use Twi voice.");
    }
    headers.Authorization = `Bearer ${data.session.access_token}`;
    if (config.supabaseAnonKey) headers.apikey = config.supabaseAnonKey;
  }
  return headers;
}

async function readErrorMessage(resp: Response, fallback: string): Promise<string> {
  try {
    const data = await resp.json();
    if (typeof data?.error === "string") return data.error;
    if (typeof data?.message === "string") return data.message;
    if (typeof data?.detail === "string") return data.detail;
  } catch {
    // ignore non-JSON error body
  }
  if (resp.status === 401 || resp.status === 403) {
    return "Invalid or unauthorized Khaya AI API key. Check Settings → Voice & Speech.";
  }
  if (resp.status === 402 || resp.status === 429) {
    return "Khaya AI credit limit or rate limit reached. Please try again shortly.";
  }
  return `${fallback} (${resp.status})`;
}

function formatFetchError(err: unknown, config: TwiConfig): Error {
  if (err instanceof Error && err.name === "AbortError") {
    return err;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.toLowerCase().includes("failed to fetch")) {
    if (config.mode === "direct") {
      return new Error(
        "Khaya AI blocks direct browser requests (CORS). Clear the browser API key field and route Twi voice through the twi-speech Supabase Edge Function with KHAYA_API_KEY set as a server secret."
      );
    }
    return new Error(
      "Could not reach the twi-speech server function. Confirm it is deployed on Supabase / Lovable Cloud and KHAYA_API_KEY is set in Edge Function secrets."
    );
  }
  return err instanceof Error ? err : new Error(msg);
}

/**
 * Translates English text to Twi via Khaya AI (either through server proxy or direct BYOK key).
 */
export async function translateEnglishToTwi(
  text: string,
  options?: { signal?: AbortSignal; config?: TwiConfig }
): Promise<TwiTranslationResult> {
  const config = options?.config ?? getTwiConfig();
  if (config.mode === "unconfigured") {
    throw new TwiNotConfiguredError();
  }

  const originalText = prepareTextForTwi(text);
  if (!originalText) {
    throw new Error("There is no spoken text to interpret in Twi.");
  }

  let resp: Response;
  try {
    resp =
      config.mode === "proxy" && config.proxyUrl
        ? await fetch(config.proxyUrl, {
            method: "POST",
            headers: await proxyHeaders(config),
            signal: options?.signal,
            body: JSON.stringify({
              action: "translate",
              text: originalText,
              source_language: "eng",
              target_language: "twi",
            }),
          })
        : await fetch(KHAYA_TRANSLATE_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${config.apiKey}`,
            },
            signal: options?.signal,
            body: JSON.stringify({
              text: originalText,
              source_language: "eng",
              target_language: "twi",
            }),
          });
  } catch (err) {
    throw formatFetchError(err, config);
  }

  if (!resp.ok) {
    throw new Error(await readErrorMessage(resp, "Twi translation failed"));
  }

  const data = await resp.json();
  const twiText =
    typeof data === "string"
      ? data.trim()
      : typeof data?.text === "string"
      ? data.text.trim()
      : "";

  if (!twiText) {
    throw new Error("Khaya AI returned an empty Twi translation.");
  }

  return {
    originalText,
    twiText,
    sourceLanguage: "eng",
    targetLanguage: "twi",
  };
}

let activeAudioController: TwiPlaybackController | null = null;

export function stopTwiPlayback(): void {
  if (activeAudioController) {
    activeAudioController.cancel();
    activeAudioController = null;
  }
}

/**
 * Synthesizes Twi text into MP3 audio via Khaya AI and plays it in the browser.
 */
export async function synthesizeTwiSpeech(
  twiText: string,
  options?: {
    dialect?: TwiDialect;
    speaker?: TwiSpeaker;
    signal?: AbortSignal;
    config?: TwiConfig;
    onEnded?: () => void;
    onError?: (err: Error) => void;
  }
): Promise<TwiPlaybackController> {
  const config = options?.config ?? getTwiConfig();
  if (config.mode === "unconfigured") {
    throw new TwiNotConfiguredError();
  }

  const cleanTwi = twiText.trim();
  if (!cleanTwi) {
    throw new Error("Cannot speak empty Twi text.");
  }

  const language = options?.dialect ?? config.dialect;
  const speaker_id = options?.speaker ?? config.speaker;

  let resp: Response;
  try {
    resp =
      config.mode === "proxy" && config.proxyUrl
        ? await fetch(config.proxyUrl, {
            method: "POST",
            headers: await proxyHeaders(config),
            signal: options?.signal,
            body: JSON.stringify({
              action: "synthesize",
              text: cleanTwi,
              language,
              speaker_id,
              format: "mp3",
              stream: false,
            }),
          })
        : await fetch(KHAYA_TTS_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${config.apiKey}`,
            },
            signal: options?.signal,
            body: JSON.stringify({
              text: cleanTwi,
              language,
              speaker_id,
              format: "mp3",
              stream: false,
            }),
          });
  } catch (err) {
    throw formatFetchError(err, config);
  }

  if (!resp.ok) {
    throw new Error(await readErrorMessage(resp, "Twi speech synthesis failed"));
  }

  const audioBlob = await resp.blob();
  const url = URL.createObjectURL(audioBlob);
  const audio = new Audio(url);

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    URL.revokeObjectURL(url);
    if (activeAudioController?.audio === audio) {
      activeAudioController = null;
    }
  };

  const controller: TwiPlaybackController = {
    audio,
    url,
    twiText: cleanTwi,
    cancel: () => {
      audio.pause();
      audio.currentTime = 0;
      cleanup();
    },
  };

  stopTwiPlayback();
  activeAudioController = controller;

  audio.onended = () => {
    cleanup();
    options?.onEnded?.();
  };
  audio.onerror = () => {
    cleanup();
    const err = new Error("Unable to play synthesized Twi audio.");
    options?.onError?.(err);
  };

  await audio.play();
  return controller;
}

/**
 * Keeps the written response in English while translating and reading its
 * interpretation aloud in Twi via Khaya AI.
 */
export async function explainAndSpeakInTwi(
  englishText: string,
  options?: {
    existingTwiText?: string;
    onTranslated?: (twiText: string) => void;
    onEnded?: () => void;
    onError?: (err: Error) => void;
    signal?: AbortSignal;
  }
): Promise<TwiPlaybackController> {
  const twiText = options?.existingTwiText?.trim()
    ? options.existingTwiText.trim()
    : (await translateEnglishToTwi(englishText, { signal: options?.signal })).twiText;

  options?.onTranslated?.(twiText);

  return synthesizeTwiSpeech(twiText, {
    signal: options?.signal,
    onEnded: options?.onEnded,
    onError: options?.onError,
  });
}
