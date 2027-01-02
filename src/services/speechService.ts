import { supabase } from "@/integrations/supabase/client";

// Speech-to-text using the browser's Web Speech API (used where supported).
export function startSpeechRecognition(
  onResult: (text: string) => void,
  onEnd: () => void,
  lang: string = "en-US"
): { stop: () => void } | null {
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn("Speech recognition not supported");
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = true;
  recognition.onresult = (event: any) => {
    const lastResult = event.results[event.results.length - 1];
    if (lastResult.isFinal) onResult(lastResult[0].transcript);
  };
  recognition.onend = onEnd;
  recognition.onerror = (event: any) => {
    if (event.error !== "no-speech") onEnd();
  };
  recognition.start();
  return { stop: () => recognition.stop() };
}

async function callVoice(body: BodyInit, json = true, signal?: AbortSignal): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please sign in to use Dipa voice.");
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dipa-voice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body,
    signal,
  });
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error || "Dipa voice is unavailable. Please try again when ready.");
  }
  return response;
}

export async function transcribeRecording(audio: Blob): Promise<string> {
  if (audio.size < 1024) {
    throw new Error("That recording was too short. Record your task again before stopping.");
  }
  if (audio.size > 20 * 1024 * 1024) {
    throw new Error("Recording is too large. Please record a shorter task (under 20 MB).");
  }
  const form = new FormData();
  form.set("audio", audio, audio.type.includes("mp4") ? "task.m4a" : "task.webm");
  const response = await callVoice(form, false);
  const data = await response.json();
  if (typeof data.text !== "string" || !data.text.trim()) {
    throw new Error("No speech was detected. Please record your task again.");
  }
  return data.text.trim();
}

export function cleanSpeechText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " code block ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/[*_~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Kept as an alias for the Twi service and existing consumers.
export const cleanTextForSpeech = cleanSpeechText;

export function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  lang: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const target = lang.toLowerCase();
  const base = target.split("-")[0];
  const exact = voices.filter((voice) => voice.lang.toLowerCase() === target);
  if (exact.length) {
    return (
      exact.find((voice) => /natural|neural|google|microsoft.*aria|samantha/i.test(voice.name)) ||
      exact.find((voice) => voice.default) ||
      exact[0]
    );
  }
  return voices.find((voice) => {
    const locale = voice.lang.toLowerCase();
    return locale === base || locale.startsWith(`${base}-`);
  }) ?? null;
}


export interface SpeakTextOptions {
  onEnd?: () => void;
  onError?: (error?: string) => void;
  rate?: number;
  pitch?: number;
  signal?: AbortSignal;
}

let activePlayback: (() => void) | null = null;

export function stopSpeaking(): void {
  activePlayback?.();
  activePlayback = null;
}

export async function speakText(
  text: string,
  lang: "en-GH" | "en-US" | "ak-GH" = "en-GH",
  options: SpeakTextOptions = {}
): Promise<{ cancel: () => void }> {
  activePlayback?.();
  const cleanText = cleanSpeechText(text);
  if (!cleanText) throw new Error("There is no text to read.");
  if (cleanText.length > 5000) {
    throw new Error("Choose a shorter passage to read (up to 5,000 characters).");
  }
  const language = lang === "ak-GH" ? "ak-GH" : "en-GH";
  const response = await callVoice(
    JSON.stringify({ text: cleanText, language }),
    true,
    options.signal
  );
  const blob = await response.blob();
  if (!blob.size) throw new Error("Dipa returned no audio.");
  if (options.signal?.aborted) throw new DOMException("Playback cancelled.", "AbortError");

  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    audio.pause();
    URL.revokeObjectURL(url);
    if (activePlayback === cancel) activePlayback = null;
  };
  const cancel = () => {
    cleanup();
    options.onEnd?.();
  };
  audio.onended = () => {
    cleanup();
    options.onEnd?.();
  };
  audio.onerror = () => {
    cleanup();
    options.onError?.("Unable to play Dipa voice audio.");
  };
  activePlayback = cancel;
  try {
    await audio.play();
  } catch {
    cleanup();
    throw new Error("Audio is ready, but your browser blocked playback. Try again.");
  }
  return { cancel };
}

export function isSpeechRecognitionSupported(): boolean {
  return !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder;
}
