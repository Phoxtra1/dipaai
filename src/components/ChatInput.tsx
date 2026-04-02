import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Paperclip, ChevronLeft, ChevronRight } from "lucide-react";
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
}

const ACCEPTED_TYPES = "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.ts,.tsx,.js,.jsx,.py,";

const SUGGESTED_PROMPTS = [
  // Business
  "Draft a business plan outline",
  "Write an investor pitch summary",
  "Create a SWOT analysis template",
  "Help me write a grant proposal",
  // Tech
  "Explain microservices architecture",
  "Help me debug my code",
  "Compare React vs Vue for my project",
  "Write a REST API design guide",
  // Writing
  "Write a professional email",
  "Draft a cover letter for a tech role",
  "Create a blog post outline",
  "Proofread and improve my essay",
  // Planning
  "Create a weekly study plan",
  "Build a product launch timeline",
  "Organize a team meeting agenda",
  "Plan a 30-day fitness routine",
];

export function ChatInput({ onSend, disabled, externalInput, onExternalInputConsumed, showSuggestions = false }: ChatInputProps) {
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
    <div className="border-t border-border bg-card">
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
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setInput(prompt);
                  textareaRef.current?.focus();
                }}
                className="shrink-0 px-3 py-1.5 rounded-full border border-border bg-muted/50 text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 active:scale-95"
              >
                {prompt}
              </button>
            ))}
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

      <div className="flex items-end gap-2 p-3">
        {/* File attachment */}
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
          placeholder="Ask Odeneho anything..."
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-muted text-foreground rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground min-h-[44px] max-h-[120px] transition-all duration-300"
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
  );
}
