import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  ChevronDown,
  Mic,
  MicOff,
  ArrowUp,
  Sparkles,
  CornerDownRight,
  Image as ImageIcon,
  Paperclip,
  Check,
  Bot,
  Columns3,
  ListChecks,
  Compass,
  PenLine,
} from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AVAILABLE_MODELS,
  getPreferences,
  getSelectedModel,
  setSelectedModel,
} from "@/services/settingsService";
import { getCurrentUser } from "@/services/authFrontendService";
import {
  createSession,
  setActiveSessionId,
} from "@/services/chatSessionService";
import {
  startSpeechRecognition,
  isSpeechRecognitionSupported,
} from "@/services/speechService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Mode = "chat" | "task";

function getGreeting(name: string): string {
  const now = new Date();
  if (now.getMonth() === 0 && now.getDate() <= 7) {
    return `Happy New Year, ${name}!`;
  }
  const hour = now.getHours();
  if (hour < 12) return `Good morning, ${name}!`;
  if (hour < 18) return `Good afternoon, ${name}!`;
  return `Good evening, ${name}!`;
}

const CHAT_SUGGESTIONS = [
  { icon: Compass, label: "Research the latest trends in AI agents" },
  { icon: CornerDownRight, label: "Draft a clear product roadmap outline" },
  { icon: PenLine, label: "Write a sharp executive summary for my pitch" },
];

const TASK_SUGGESTIONS = [
  { icon: Bot, label: "Add caching layer to /v1/models endpoint" },
  { icon: ListChecks, label: "Create a weekly product launch checklist" },
  { icon: Columns3, label: "Audit API error handling and open a PR plan" },
];

function getModelShortLabel(modelId: string): string {
  const meta = AVAILABLE_MODELS.find((m) => m.id === modelId);
  if (!meta) return modelId;
  return meta.label.replace(/\s*\(.*?\)\s*/g, "").trim();
}

export default function HomePage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const prefs = getPreferences();
  const displayName = prefs.nickname?.trim() || user?.name || "User";

  const [mode, setMode] = useState<Mode>("chat");
  const [prompt, setPrompt] = useState("");
  const [selectedModel, setModelState] = useState<string>(getSelectedModel);
  const [modelOpen, setModelOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isListening, setIsListening] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  const handleSelectModel = (modelId: string) => {
    setModelState(modelId);
    setSelectedModel(modelId);
    setModelOpen(false);
    const meta = AVAILABLE_MODELS.find((m) => m.id === modelId);
    toast.success(`Switched to ${meta?.label ?? modelId}`);
  };

  const handleSubmit = (rawText?: string) => {
    const base = (rawText ?? prompt).trim();
    if (!base) return;

    const finalText =
      attachedFiles.length > 0 && !rawText
        ? `${base}\n\n[Attached: ${attachedFiles.map((f) => f.name).join(", ")}]`
        : base;

    if (mode === "task") {
      navigate("/dipa", { state: { initialPrompt: finalText } });
      return;
    }

    const session = createSession();
    setActiveSessionId(session.id);
    setPrompt("");
    setAttachedFiles([]);
    navigate("/chat", { state: { initialPrompt: finalText } });
  };

  const toggleVoice = () => {
    if (!isSpeechRecognitionSupported()) {
      toast.info("Voice input is not supported in this browser.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = startSpeechRecognition(
      (text) => setPrompt((prev) => (prev ? `${prev} ${text}` : text)),
      () => setIsListening(false)
    );
    if (rec) {
      recognitionRef.current = rec;
      setIsListening(true);
    }
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setAttachedFiles((prev) => [...prev, ...files].slice(0, 5));
    if (fileInputRef.current) fileInputRef.current.value = "";
    setAttachOpen(false);
  };

  const activeModelShort = getModelShortLabel(selectedModel);
  const suggestions = mode === "chat" ? CHAT_SUGGESTIONS : TASK_SUGGESTIONS;

  return (
    <DipaAppShell>
      {/* Subtle theme-native ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 md:left-[248px] opacity-80 dark:opacity-100"
        style={{
          background:
            "radial-gradient(62% 48% at 52% 46%, hsl(var(--primary) / 0.14) 0%, hsl(var(--primary) / 0.04) 45%, transparent 78%)",
        }}
      />

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-16 pt-6 overflow-y-auto">
        <div className="w-full max-w-[680px] flex flex-col items-center">
          {/* Greeting */}
          <h1 className="text-3xl sm:text-[38px] font-medium tracking-tight text-foreground text-center mb-8">
            {getGreeting(displayName)}
          </h1>

          {/* Attached files pills */}
          {attachedFiles.length > 0 && (
            <div className="w-full flex flex-wrap gap-2 mb-2.5 px-2">
              {attachedFiles.map((file, i) => (
                <span
                  key={`${file.name}-${i}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card text-xs text-foreground shadow-sm"
                >
                  <Paperclip className="w-3 h-3 text-muted-foreground" />
                  <span className="max-w-[140px] truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachedFiles((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Floating rounded prompt composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="w-full flex items-center gap-1.5 rounded-full bg-card shadow-lg shadow-black/5 dark:shadow-black/40 px-2.5 py-2 focus-within:ring-2 focus-within:ring-primary/20 transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.ts,.tsx,.js,.py"
              onChange={handleFiles}
              className="hidden"
            />

            {/* + Attach / Tools menu */}
            <Popover open={attachOpen} onOpenChange={setAttachOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title="Add files or tools"
                  className="h-10 w-10 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="start"
                sideOffset={10}
                className="w-52 p-1.5 rounded-2xl bg-popover border-0 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-muted transition-colors text-left"
                >
                  <Paperclip className="w-4 h-4 text-muted-foreground" />
                  Upload files
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAttachOpen(false);
                    navigate("/images");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-muted transition-colors text-left"
                >
                  <ImageIcon className="w-4 h-4 text-muted-foreground" />
                  Create image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAttachOpen(false);
                    navigate("/compare");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-muted transition-colors text-left"
                >
                  <Columns3 className="w-4 h-4 text-muted-foreground" />
                  Compare models
                </button>
              </PopoverContent>
            </Popover>

            {/* Input */}
            <input
              ref={inputRef}
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === "chat" ? "Ask Dipa" : "Describe a task for Dipa"
              }
              className="flex-1 min-w-0 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground outline-none px-1.5 py-2"
            />

            {/* Model Selector Dropdown */}
            <Popover open={modelOpen} onOpenChange={setModelOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1 h-9 px-3 rounded-full text-[13px] font-medium text-foreground/85 hover:text-foreground hover:bg-muted transition-colors shrink-0"
                >
                  <span>{activeModelShort}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="end"
                sideOffset={8}
                className="w-64 p-1.5 rounded-2xl bg-popover border-0 shadow-2xl"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Choose model
                </div>
                {AVAILABLE_MODELS.map((m) => {
                  const active = selectedModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectModel(m.id)}
                      className={cn(
                        "w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-muted text-foreground"
                      )}
                    >
                      <Sparkles
                        className={cn(
                          "w-4 h-4 mt-0.5 shrink-0",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">
                            {m.label}
                          </span>
                          {m.badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                              {m.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1">
                          {m.description}
                        </div>
                      </div>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </PopoverContent>
            </Popover>

            {/* Mic button */}
            <button
              type="button"
              onClick={toggleVoice}
              title={isListening ? "Stop listening" : "Voice input"}
              className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center transition-colors shrink-0",
                isListening
                  ? "bg-destructive/15 text-destructive"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            {/* Send button appears when typing */}
            {prompt.trim() && (
              <button
                type="submit"
                title="Send"
                className="h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-all shrink-0 shadow-sm"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Chat | Task segmented toggle */}
          <div className="mt-5 inline-flex items-center rounded-full bg-muted/70 p-1">
            <button
              type="button"
              onClick={() => setMode("chat")}
              className={cn(
                "px-4 py-1.5 rounded-full text-[13px] font-medium transition-all",
                mode === "chat"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setMode("task")}
              className={cn(
                "px-4 py-1.5 rounded-full text-[13px] font-medium transition-all",
                mode === "task"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Task
            </button>
          </div>

          {/* Suggested prompts list */}
          <div className="mt-7 w-full space-y-1">
            {suggestions.map(({ icon: Icon, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleSubmit(label)}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-[14px] text-foreground/85 hover:text-foreground hover:bg-muted/60 transition-colors text-left group"
              >
                <Icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    </DipaAppShell>
  );
}
