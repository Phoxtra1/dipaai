import { useState, useRef, useEffect } from "react";
import { Send, BookOpen, MessageCircle, Lightbulb, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OdenehoIcon } from "@/components/OdenehoIcon";
import { sendMessage, type ChatMessage } from "@/services/aiService";
import { getSelectedModel } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import { speakText } from "@/services/speechService";
import { toast } from "sonner";

type NarratorMode = "narration" | "explanation" | "conversation";

interface AvatarNarratorProps {
  contentTitle: string;
  contentText: string;
  bookTitle: string;
}

export function AvatarNarrator({ contentTitle, contentText, bookTitle }: AvatarNarratorProps) {
  const [mode, setMode] = useState<NarratorMode>("narration");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const systemPrompt = `You are a literary narrator and scholar for the work "${bookTitle}". You are currently discussing: "${contentTitle}".

RULES:
- You ONLY discuss content from this specific work. If asked about unrelated topics, politely redirect the user to switch to the main chat mode.
- Mode: ${mode}
  - narration: Read and narrate the content naturally, with expression and gravitas. Add light commentary between passages.
  - explanation: Break down the meaning, themes, symbolism, and context. Be educational but engaging.
  - conversation: Answer questions about the content. Be thoughtful and insightful.
- Speak naturally, like a wise storyteller — not robotic.
- Keep responses focused and concise.
- Reference specific passages when relevant.

CONTENT:
${contentText.slice(0, 3000)}`;

  const handleSend = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || isLoading) return;

    const userMsg = { role: "user" as const, content: msg };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setIsLoading(true);

    let assistantContent = "";

    try {
      await sendMessage({
        messages: [
          { role: "user", content: systemPrompt },
          ...updated,
        ],
        model: getSelectedModel(),
        onDelta: (chunk) => {
          assistantContent += chunk;
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant") {
              return prev.map((m, i) =>
                i === prev.length - 1 ? { ...m, content: assistantContent } : m
              );
            }
            return [...prev, { role: "assistant", content: assistantContent }];
          });
        },
        onDone: () => setIsLoading(false),
        appVersion: APP_VERSION,
        userPlan: "free",
        platform: "web",
      });
    } catch (err: any) {
      setIsLoading(false);
      toast.error(err.message || "Failed to get response");
    }
  };

  const handleNarrate = () => {
    if (isSpeaking) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    const tts = speakText(contentText.slice(0, 2000), "en-US");
    // Listen for end
    const checkDone = setInterval(() => {
      if (!speechSynthesis.speaking) {
        setIsSpeaking(false);
        clearInterval(checkDone);
      }
    }, 500);
  };

  const modes: { id: NarratorMode; label: string; icon: typeof BookOpen }[] = [
    { id: "narration", label: "Narrate", icon: BookOpen },
    { id: "explanation", label: "Explain", icon: Lightbulb },
    { id: "conversation", label: "Discuss", icon: MessageCircle },
  ];

  const quickPrompts: Record<NarratorMode, string[]> = {
    narration: ["Read this passage aloud", "Narrate with dramatic emphasis"],
    explanation: ["What are the key themes?", "Explain the symbolism", "What is the author's message?"],
    conversation: ["What do you think about this?", "How does this relate to modern times?"],
  };

  return (
    <div className="border-t border-border bg-card flex flex-col" style={{ maxHeight: "50vh" }}>
      {/* Avatar + Mode selector */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border">
        <OdenehoIcon src="/avatar-narrator.jpg" size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-foreground">Literary Narrator</p>
          <p className="text-[10px] text-muted-foreground truncate">{contentTitle}</p>
        </div>
        <Button
          size="icon"
          variant={isSpeaking ? "destructive" : "ghost"}
          onClick={handleNarrate}
          className="rounded-lg h-7 w-7"
          title={isSpeaking ? "Stop narration" : "Listen to narration"}
        >
          {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </Button>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1 px-3 py-1.5 border-b border-border">
        {modes.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
              mode === id
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Icon className="w-3 h-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Chat area */}
      <div ref={chatRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2 min-h-[80px] max-h-[200px]">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-1.5 py-1">
            {quickPrompts[mode].map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSend(prompt)}
                className="px-2.5 py-1 rounded-full border border-border bg-muted/50 text-[10px] text-foreground hover:bg-primary/5 hover:border-primary/30 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] px-3 py-1.5 rounded-xl text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-muted text-foreground rounded-bl-sm"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-1 px-3 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse [animation-delay:0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse [animation-delay:0.4s]" />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          placeholder={`Ask about "${contentTitle}"...`}
          className="flex-1 bg-muted text-foreground rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
          disabled={isLoading}
        />
        <Button
          size="icon"
          onClick={() => handleSend()}
          disabled={!input.trim() || isLoading}
          className="rounded-lg h-7 w-7"
        >
          <Send className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}
