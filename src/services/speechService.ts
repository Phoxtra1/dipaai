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

// Text-to-speech using Web Speech API
export function speakText(
  text: string,
  lang: "en-US" | "ak-GH" = "en-US"
): { cancel: () => void } {
  const cleanText = text
    .replace(/```[\s\S]*?```/g, "code block")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[#*_~>\-]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = lang;
  utterance.rate = 1;
  utterance.pitch = 1;

  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);

  return { cancel: () => speechSynthesis.cancel() };
}

export function isSpeechRecognitionSupported(): boolean {
  return !!(
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition
  );
}
