import { useEffect, useRef, useState } from "react";
import { Loader2, Square, Volume2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { speakText, stopSpeaking } from "@/services/speechService";
import {
  explainAndSpeakInTwi,
  stopTwiPlayback,
  TwiNotConfiguredError,
  type TwiPlaybackController,
} from "@/services/twiService";

interface VoiceMenuButtonProps {
  text: string;
  preferredLang?: "en-GH" | "ak-GH";
}

type VoiceMode = "en" | "twi";
type PlaybackState = "idle" | "loading" | "playing";

export function VoiceMenuButton({
  text,
  preferredLang = "en-GH",
}: VoiceMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<PlaybackState>("idle");
  const [activeMode, setActiveMode] = useState<VoiceMode | null>(null);
  const [twiText, setTwiText] = useState<string | null>(null);
  const [showTwiText, setShowTwiText] = useState(false);

  const speechRef = useRef<{ cancel: () => void } | null>(null);
  const twiRef = useRef<TwiPlaybackController | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stopAll = () => {
    abortRef.current?.abort();
    abortRef.current = null;

    if (speechRef.current) {
      speechRef.current.cancel();
      speechRef.current = null;
    } else {
      stopSpeaking();
    }

    if (twiRef.current) {
      twiRef.current.cancel();
      twiRef.current = null;
    } else {
      stopTwiPlayback();
    }

    setState("idle");
    setActiveMode(null);
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      speechRef.current?.cancel();
      twiRef.current?.cancel();
    };
  }, []);

  const handleSelectEnglish = async () => {
    setOpen(false);
    stopAll();
    setActiveMode("en");
    const abort = new AbortController();
    abortRef.current = abort;
    setState("loading");
    try {
      const controller = await speakText(text, "en-GH", {
        signal: abort.signal,
        onEnd: () => {
          speechRef.current = null;
          setState("idle");
          setActiveMode(null);
        },
        onError: (message) => {
          speechRef.current = null;
          setState("idle");
          setActiveMode(null);
          if (message) toast.error(message);
        },
      });
      if (abort.signal.aborted) {
        controller.cancel();
        return;
      }
      speechRef.current = controller;
      setState("playing");
    } catch (error) {
      if (abort.signal.aborted) return;
      setState("idle");
      setActiveMode(null);
      toast.error(error instanceof Error ? error.message : "Dipa voice is unavailable.");
    } finally {
      if (abortRef.current === abort) abortRef.current = null;
    }
  };

  const handleSelectTwi = async () => {
    setOpen(false);
    stopAll();

    const abort = new AbortController();
    abortRef.current = abort;
    setActiveMode("twi");
    setState("loading");

    try {
      const controller = await explainAndSpeakInTwi(text, {
        existingTwiText: twiText ?? undefined,
        signal: abort.signal,
        onTranslated: (translated) => {
          setTwiText(translated);
          setShowTwiText(true);
        },
        onEnded: () => {
          twiRef.current = null;
          setState("idle");
          setActiveMode(null);
        },
        onError: (err) => {
          twiRef.current = null;
          setState("idle");
          setActiveMode(null);
          toast.error(err.message);
        },
      });

      if (abort.signal.aborted) {
        controller.cancel();
        return;
      }

      twiRef.current = controller;
      setState("playing");
    } catch (err: any) {
      if (abort.signal.aborted || err?.name === "AbortError") {
        setState("idle");
        setActiveMode(null);
        return;
      }
      setState("idle");
      setActiveMode(null);
      if (err instanceof TwiNotConfiguredError) {
        toast.info(err.message);
      } else {
        toast.error(err?.message || "Could not play Twi voice.");
      }
    } finally {
      if (abortRef.current === abort) {
        abortRef.current = null;
      }
    }
  };

  const defaultVoice: VoiceMode = preferredLang === "ak-GH" ? "twi" : "en";

  return (
    <>
      {state === "idle" ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
              title="Read aloud (English or Twi)"
              aria-label="Read aloud"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="start"
            sideOffset={6}
            className="w-40 p-1 rounded-xl border border-border bg-popover shadow-lg"
          >
            <button
              type="button"
              onClick={handleSelectEnglish}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted transition-colors text-left"
            >
              <span>English</span>
              {defaultVoice === "en" && (
                <Check className="w-3 h-3 text-primary" />
              )}
            </button>
            <button
              type="button"
              onClick={handleSelectTwi}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted transition-colors text-left"
            >
              <span>Twi</span>
              {defaultVoice === "twi" && (
                <Check className="w-3 h-3 text-primary" />
              )}
            </button>
          </PopoverContent>
        </Popover>
      ) : (
        <button
          type="button"
          onClick={stopAll}
          className="inline-flex items-center gap-1 text-xs opacity-100 text-primary transition-opacity"
          title={
            state === "loading"
              ? "Cancel Twi voice"
              : `Stop ${activeMode === "twi" ? "Twi" : "English"} voice`
          }
          aria-label="Stop reading"
        >
          {state === "loading" ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Square className="w-2.5 h-2.5 fill-current" />
          )}
        </button>
      )}

      {twiText && showTwiText && (
        <div className="w-full mt-2 rounded-xl bg-background/70 border border-border/70 px-3 py-2 text-xs leading-relaxed text-foreground">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
              <Volume2 className="w-3 h-3" />
              Twi Interpretation
            </span>
            <button
              type="button"
              onClick={() => setShowTwiText(false)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="Hide Twi interpretation"
              aria-label="Hide Twi interpretation"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <p className="text-xs text-foreground/90 whitespace-pre-wrap">{twiText}</p>
        </div>
      )}
    </>
  );
}
