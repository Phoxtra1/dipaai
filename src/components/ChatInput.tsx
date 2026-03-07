import { useState, useRef } from "react";
import { Send, Mic, MicOff, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  startSpeechRecognition,
  isSpeechRecognitionSupported,
} from "@/services/speechService";
import { toast } from "sonner";
import { sendMessage } from "@/services/aiServices";
import { ChatMessage, loadChatHistory, saveChatHistory } from "@/services/aiServices";

interface ChatInputProps {
  onNewMessage: (message: ChatMessage) => void;
  disabled?: boolean;
}

const ACCEPTED_TYPES =
  "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.pptx,.ts,.tsx,.js,.jsx,.py";

export function ChatInput({ onNewMessage, disabled }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || disabled) return;

    let messageContent = trimmed;
    if (attachedFiles.length > 0) {
      const fileNames = attachedFiles.map((f) => f.name).join(", ");
      messageContent += `\n\n[Attached: ${fileNames}]`;
    }

    // Save user's message to history
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: messageContent,
      timestamp: Date.now(),
    };
    const history = loadChatHistory();
    saveChatHistory([...history, userMessage]);
    onNewMessage(userMessage);

    setInput("");
    setAttachedFiles([]);

    // Send message to AI and stream response
    try {
      await sendMessage({
        messages: [...history, userMessage].map((m) => ({
          role: m.role,
          content: m.content,
        })),
        onDelta: (text) => {
          // Update assistant's message in real-time
          let last = loadChatHistory().findLast((m) => m.role === "assistant");
          if (!last) {
            last = {
              id: Date.now().toString(),
              role: "assistant",
              content: "",
              timestamp: Date.now(),
            };
          }
          last.content += text;
          saveChatHistory([...loadChatHistory().filter((m) => m.id !== last!.id), last]);
          onNewMessage(last);
        },
        onDone: () => {
          // Optionally handle completion
        },
      });
    } catch (err: any) {
      toast.error(`AI Error: ${err.message || err}`);
    }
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
      (text) => setInput((prev) => (prev ? prev + " " + text : text)),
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
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Odeneho anything..."
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-muted text-foreground rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground min-h-[44px] max-h-[120px]"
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
