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

export function cleanTextForSpeech(text: string): string {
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

export function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  lang: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const target = lang.toLowerCase();
  const base = target.split("-")[0];

  // Prefer an exact locale match (e.g. en-US) and favor natural/neural/Google voices
  const exact = voices.filter((v) => v.lang.toLowerCase() === target);
  if (exact.length > 0) {
    return (
      exact.find((v) => /natural|neural|google|microsoft.*aria|samantha/i.test(v.name)) ||
      exact.find((v) => v.default) ||
      exact[0]
    );
  }

  const sameLang = voices.filter((v) => v.lang.toLowerCase().startsWith(`${base}-`) || v.lang.toLowerCase() === base);
  if (sameLang.length > 0) {
    return sameLang[0];
  }

  return null;
}

export interface SpeakTextOptions {
  onEnd?: () => void;
  onError?: (error?: string) => void;
  rate?: number;
  pitch?: number;
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

// Text-to-speech using Web Speech API
export function speakText(
  text: string,
  lang: "en-US" | "ak-GH" = "en-US",
  options: SpeakTextOptions = {}
): { cancel: () => void } {
  const cleanText = cleanTextForSpeech(text);
  if (!cleanText || typeof window === "undefined" || !("speechSynthesis" in window)) {
    options.onEnd?.();
    return { cancel: () => {} };
  }

  const synth = window.speechSynthesis;
  let cancelled = false;

  const runSpeak = () => {
    if (cancelled) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.pitch ?? 1;

    const voices = synth.getVoices();
    const preferred = pickPreferredVoice(voices, lang);
    if (preferred) {
      utterance.voice = preferred;
      utterance.lang = preferred.lang;
    }

    utterance.onend = () => {
      if (!cancelled) options.onEnd?.();
    };
    utterance.onerror = (event) => {
      if (!cancelled && event.error !== "canceled" && event.error !== "interrupted") {
        options.onError?.(event.error);
      }
      if (!cancelled) options.onEnd?.();
    };

    synth.cancel();
    synth.speak(utterance);
  };

  // Chrome often returns an empty list on the first call until voiceschanged fires
  if (synth.getVoices().length > 0) {
    runSpeak();
  } else {
    const handleVoicesChanged = () => {
      synth.removeEventListener?.("voiceschanged", handleVoicesChanged);
      runSpeak();
    };
    synth.addEventListener?.("voiceschanged", handleVoicesChanged);
    // Fallback in case the browser never fires voiceschanged
    setTimeout(() => {
      synth.removeEventListener?.("voiceschanged", handleVoicesChanged);
      if (!cancelled && !synth.speaking && !synth.pending) {
        runSpeak();
      }
    }, 250);
  }

  return {
    cancel: () => {
      cancelled = true;
      synth.cancel();
    },
  };
}

export function isSpeechRecognitionSupported(): boolean {
  return !!(
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition
  );
}
