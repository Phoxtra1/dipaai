import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Paperclip, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDipaRecording } from "@/hooks/useDipaRecording";
import { toast } from "sonner";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  externalInput?: string;
  onExternalInputConsumed?: () => void;
  mode?: "chat" | "code";
  onModeChange?: (mode: "chat" | "code") => void;
}

const ACCEPTED_TYPES = "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.ts,.tsx,.js,.jsx,.py,";

export function ChatInput({ onSend, disabled, externalInput, onExternalInputConsumed, mode = "chat", onModeChange }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recording = useDipaRecording((text) => setInput((prev) => prev ? `${prev} ${text}` : text));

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
    <div className="bg-background">
      {recording.status && <p role="status" className="px-4 pt-1 text-xs text-muted-foreground">{recording.status}</p>}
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

      <div className="flex items-end gap-2 p-3 max-w-4xl w-full mx-auto">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              disabled={disabled}
              title="Add to message"
              aria-label="Add to message"
              className="rounded-xl shrink-0 text-muted-foreground hover:text-foreground"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-48 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors text-left"
            >
              <Paperclip className="w-4 h-4 text-muted-foreground" />
              Upload file
            </button>
          </PopoverContent>
        </Popover>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={mode === "code" ? "Describe the code, bug or project you want to work on..." : "Ask Dipa anything..."}
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-card shadow-sm text-foreground rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 placeholder:text-muted-foreground min-h-[44px] max-h-[120px] transition-all duration-300"
          style={{ fieldSizing: "content" } as any}
        />

        <Button
          size="icon"
          variant={recording.isRecording ? "destructive" : "secondary"}
          onClick={recording.toggle}
          disabled={disabled || recording.isBusy}
          className="rounded-xl shrink-0"
          aria-label={recording.isRecording ? "Stop recording" : "Record a task"}
          aria-pressed={recording.isRecording}
          title={recording.isRecording ? "Stop recording" : "Record a task"}
        >
          {recording.isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </Button>

        <Button
          size="icon"
          onClick={handleSend}
          aria-label="Send message"
          disabled={disabled || !input.trim()}
          className="rounded-xl shrink-0"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
