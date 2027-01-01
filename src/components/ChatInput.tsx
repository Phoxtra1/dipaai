import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Paperclip, ChevronLeft, ChevronRight, Code2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  startSpeechRecognition,
  isSpeechRecognitionSupported,
} from "@/services/speechService";
import { toast } from "sonner";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  externalInput?: string;
  onExternalInputConsumed?: () => void;
  showSuggestions?: boolean;
  mode?: "chat" | "code";
  onModeChange?: (mode: "chat" | "code") => void;
}

const ACCEPTED_TYPES = "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.ts,.tsx,.js,.jsx,.py,";

interface PromptItem {
  label: string;
  category: "business" | "tech" | "writing" | "planning" | "image";
}

const CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  business: { bg: "bg-background", text: "text-foreground", border: "border-border", dot: "bg-foreground" },
  tech: { bg: "bg-background", text: "text-foreground", border: "border-border", dot: "bg-foreground" },
  writing: { bg: "bg-background", text: "text-foreground", border: "border-border", dot: "bg-foreground" },
  planning: { bg: "bg-background", text: "text-foreground", border: "border-border", dot: "bg-foreground" },
  image: { bg: "bg-background", text: "text-foreground", border: "border-border", dot: "bg-foreground" },
};

const SUGGESTED_PROMPTS: PromptItem[] = [
  { label: "Draft a business plan outline", category: "business" },
  { label: "Write an investor pitch summary", category: "business" },
  { label: "Create a SWOT analysis template", category: "business" },
  { label: "Help me write a grant proposal", category: "business" },
  { label: "Explain microservices architecture", category: "tech" },
  { label: "Help me debug my code", category: "tech" },
  { label: "Compare React vs Vue for my project", category: "tech" },
  { label: "Write a REST API design guide", category: "tech" },
  { label: "Write a professional email", category: "writing" },
  { label: "Draft a cover letter for a tech role", category: "writing" },
  { label: "Create a blog post outline", category: "writing" },
  { label: "Proofread and improve my essay", category: "writing" },
  { label: "Create a weekly study plan", category: "planning" },
  { label: "Build a product launch timeline", category: "planning" },
  { label: "Organize a team meeting agenda", category: "planning" },
  { label: "Plan a 30-day fitness routine", category: "planning" },
  { label: "Generate an image of a tropical beach at sunset", category: "image" },
  { label: "Generate an image of a futuristic city skyline", category: "image" },
  { label: "Generate an image of a cozy mountain cabin in winter", category: "image" },
  { label: "Generate an image of an enchanted forest with glowing fireflies", category: "image" },
];

export function ChatInput({ onSend, disabled, externalInput, onExternalInputConsumed, showSuggestions = false, mode = "chat", onModeChange }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (externalInput) {
      setInput(externalInput);
      onExternalInputConsumed?.();
      if (textareaRef.current) {
        textareaRef.current.classList.add("ring-2", "ring-primary/50");
        textareaRef.current.focus();
        setTimeout(() => {
          textareaRef.current?.classList.remove("ring-2", "ring-primary/50");
        }, 600);
      }
    }
  }, [externalInput, onExternalInputConsumed]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || disabled) return;

    if (attachedFiles.length > 0) {
      const fileNames = attachedFiles.map((f) => f.name).join(", ");
      onSend(`${trimmed}\n\n[Attached: ${fileNames}]`);
    } else {
      onSend(trimmed);
    }
    setInput("");
    setAttachedFiles([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = startSpeechRecognition(
      (text) => {
        setInput((prev) => (prev ? prev + " " + text : text));
      },
      () => setIsListening(false)
    );

    if (rec) {
      recognitionRef.current = rec;
      setIsListening(true);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const oversized = files.filter((f) => f.size > 20 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error("Files must be under 20MB each");
      return;
    }

    setAttachedFiles((prev) => [...prev, ...files].slice(0, 5));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    const scrollAmount = 200;
    carouselRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className="border-t border-border bg-card px-3 pb-3 pt-2 sm:px-5">
      {/* Suggested prompts carousel */}
      {showSuggestions && !input.trim() && (
        <div className="relative px-2 pt-2 animate-fade-in">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => scrollCarousel("left")}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-card/80 backdrop-blur-sm shadow-sm border border-border"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <div
            ref={carouselRef}
            className="flex gap-2 overflow-x-auto scrollbar-hide px-8 py-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {SUGGESTED_PROMPTS.map(({ label, category }) => {
              const style = CATEGORY_STYLES[category];
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setInput(label);
                    textareaRef.current?.focus();
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-full border ${style.border} ${style.bg} text-xs ${style.text} hover:bg-accent hover:text-accent-foreground hover:border-accent transition-all duration-200 active:scale-95 flex items-center gap-1.5`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shrink-0`} />
                  {label}
                </button>
              );
            })}
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => scrollCarousel("right")}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-card/80 backdrop-blur-sm shadow-sm border border-border"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      {/* Attached files preview */}
      {attachedFiles.length > 0 && (
        <div className="flex gap-2 px-3 pt-2 flex-wrap">
          {attachedFiles.map((file, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-muted text-xs text-foreground"
            >
              <Paperclip className="w-3 h-3 text-muted-foreground" />
              <span className="max-w-[120px] truncate">{file.name}</span>
              <button
                onClick={() => removeFile(i)}
                className="ml-0.5 text-muted-foreground hover:text-destructive transition-colors"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-background p-2 shadow-sm transition-colors focus-within:border-accent">
        <div className="flex items-center gap-1 px-1 pb-1.5">
          <button type="button" onClick={() => onModeChange?.("chat")} aria-pressed={mode === "chat"} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${mode === "chat" ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent hover:text-accent-foreground"}`}><MessageSquare className="h-3.5 w-3.5" />Chat</button>
          <button type="button" onClick={() => onModeChange?.("code")} aria-pressed={mode === "code"} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${mode === "code" ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent hover:text-accent-foreground"}`}><Code2 className="h-3.5 w-3.5" />Code</button>
          {mode === "code" && <span className="ml-2 text-[11px] text-muted-foreground">Coding assistance · step-by-step</span>}
        </div>
        <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <Button
          size="icon"
          variant="ghost"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          title="Attach file"
          className="rounded-xl shrink-0 text-muted-foreground hover:text-foreground"
        >
          <Paperclip className="w-4 h-4" />
        </Button>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={mode === "code" ? "Describe the code, bug or project you want to work on..." : "Ask Dipa anything..."}
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-transparent text-foreground rounded-xl px-3 py-3 text-sm focus:outline-none placeholder:text-muted-foreground min-h-[44px] max-h-[180px] transition-all duration-200"
          style={{ fieldSizing: "content" } as any}
        />

        {isSpeechRecognitionSupported() && (
          <Button
            size="icon"
            variant={isListening ? "destructive" : "secondary"}
            onClick={toggleVoice}
            disabled={disabled}
            className="rounded-xl shrink-0"
            title={isListening ? "Stop listening" : "Voice input"}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
        )}

        <Button
          size="icon"
          onClick={handleSend}
          disabled={disabled || !input.trim()}
          className="rounded-xl shrink-0"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
      </div>
    </div>
  );
}
