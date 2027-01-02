// Speech-to-text using Web Speech API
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
  recognition.continuous = true; // Keep listening until user stops

  recognition.onresult = (event: any) => {
    // Get the latest result
    const lastResult = event.results[event.results.length - 1];
    if (lastResult.isFinal) {
      const text = lastResult[0].transcript;
      onResult(text);
    }
  };

  recognition.onend = onEnd;
  recognition.onerror = (e: any) => {
    if (e.error !== "no-speech") {
      onEnd();
    }
  };

  recognition.start();
  return { stop: () => recognition.stop() };
}

// Ghanaian-accented speech is generated server-side, not a device's default US voice.
import { supabase } from "@/integrations/supabase/client";

async function callVoice(body: BodyInit, json = true): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please sign in to use Dipa voice.");
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dipa-voice`, {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session.access_token}`, ...(json ? { "Content-Type": "application/json" } : {}) },
    body,
  });
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(details.error || "Dipa voice is unavailable. Please try again when ready.");
  }
  return response;
}

export async function transcribeRecording(audio: Blob): Promise<string> {
  if (audio.size < 1024) throw new Error("That recording was too short. Record your task again before stopping.");
  if (audio.size > 20 * 1024 * 1024) throw new Error("Recording is too large. Please record a shorter task (under 20 MB).");
  const form = new FormData();
  form.set("audio", audio, audio.type.includes("mp4") ? "task.m4a" : "task.webm");
  const response = await callVoice(form, false);
  const data = await response.json();
  if (!data.text?.trim()) throw new Error("No speech was detected. Please record your task again.");
  return data.text.trim();
}

export function cleanSpeechText(text: string): string {
  return text.replace(/```[\s\S]*?```/g, "code block").replace(/`([^`]+)`/g, "$1")
    .replace(/[#*_~>]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
}
let activePlayback: (() => void) | null = null;
export async function speakText(text: string, lang: "en-US" | "en-GH" | "ak-GH" = "en-GH", onEnd?: () => void): Promise<{ cancel: () => void }> {
  activePlayback?.();
  const cleanText = cleanSpeechText(text);
  if (!cleanText) throw new Error("There is no text to read.");
  if (cleanText.length > 5000) throw new Error("Choose a shorter passage to read (up to 5,000 characters).");
  const response = await callVoice(JSON.stringify({ text: cleanText, language: lang === "ak-GH" ? "ak-GH" : "en-GH" }));
  const blob = await response.blob();
  if (!blob.size) throw new Error("Dipa returned no audio.");
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const cancel = () => { audio.pause(); URL.revokeObjectURL(url); if (activePlayback === cancel) activePlayback = null; };
  audio.onended = () => { cancel(); onEnd?.(); };
  audio.onerror = cancel;
  activePlayback = cancel;
  try { await audio.play(); } catch { cancel(); throw new Error("Audio is ready, but your browser blocked playback. Try again."); }
  return { cancel };
}

export function isSpeechRecognitionSupported(): boolean {
  return !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder;
}
