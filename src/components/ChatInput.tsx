import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Paperclip } from "lucide-react";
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
}

const ACCEPTED_TYPES = "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.ts,.tsx,.js,.jsx,.py,";

export function ChatInput({ onSend, disabled, externalInput, onExternalInputConsumed }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (externalInput) {
      setInput(externalInput);
      onExternalInputConsumed?.();
      // Animate the textarea with a brief glow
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

  return (
    <div className="border-t border-border bg-card">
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
