import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/MessageBubble";
import { DipaIcon } from "@/components/DipaIcon";
import type { ChatMessage } from "@/services/aiService";
import { Sparkles, BookOpen, BarChart3, FileText, CalendarCheck, Briefcase, History } from "lucide-react";

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  ttsLang: "en-US" | "ak-GH";
  onCapabilityClick?: (prompt: string) => void;
  onRetry?: (content: string) => void;
}

const capabilities = [
  { icon: BookOpen, label: "Research & Analysis", desc: "Deep-dive into any topic", prompt: "Help me research and analyze the latest trends in artificial intelligence" },
  { icon: BarChart3, label: "Data Insights", desc: "Interpret reports & findings", prompt: "Analyze this data and provide key insights and recommendations" },
  { icon: FileText, label: "Content Creation", desc: "Write publication-ready content", prompt: "Write a professional article about digital transformation in modern businesses" },
  { icon: CalendarCheck, label: "Planning & Scheduling", desc: "Organize your day with precision", prompt: "Help me create a detailed weekly schedule for a product launch" },
  { icon: Briefcase, label: "Business Documentation", desc: "Generate business plans, pitch decks & proposals", prompt: "I need help creating a business plan for my startup" },
  { icon: History, label: "History & Knowledge", desc: "Explore the history of mankind & civilizations", prompt: "Tell me about the most significant events in the history of mankind" },
];

export function ChatWindow({ messages, isLoading, ttsLang, onCapabilityClick, onRetry }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto chat-scroll p-4">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-center px-4">
          <div className="w-24 h-24 mb-6 rounded-full bg-background border border-border flex items-center justify-center shadow-lg">
            <DipaIcon src="/dipa-192.png" size="md" />
          </div>

          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-foreground" />
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Dipa</h2>
          </div>

          <p className="text-sm text-muted-foreground max-w-md mb-8 leading-relaxed">
            Your intelligent companion for research, writing, data analysis, planning, and everything in between. Ask me anything.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-lg w-full">
            {capabilities.map(({ icon: Icon, label, desc, prompt }) => (
              <button
                key={label}
                type="button"
                onClick={() => prompt && onCapabilityClick?.(prompt)}
                className="group flex flex-col items-center gap-1.5 p-3 rounded-xl bg-background border border-border text-left transition-all duration-200 hover:border-accent hover:bg-accent hover:text-accent-foreground active:scale-[0.98] cursor-pointer"
              >
                <Icon className="w-5 h-5 text-foreground transition-transform duration-200 group-hover:scale-110 group-hover:text-accent-foreground" />
                <span className="text-xs font-semibold text-foreground group-hover:text-accent-foreground">{label}</span>
                <span className="text-[10px] text-muted-foreground group-hover:text-accent-foreground/80 leading-tight">{desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} ttsLang={ttsLang} onRetry={onRetry} />
      ))}

      {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
        <div className="flex justify-start mb-3 items-end gap-2 animate-fade-in">
          <div className="shrink-0">
            <DipaIcon src="/dipa-icon.png" size="sm" className="animate-[bounce_1.4s_ease-in-out_infinite]" />
          </div>
          <div className="bg-background border border-border text-foreground px-4 py-3 rounded-2xl rounded-bl-md">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-foreground animate-[pulse_1s_ease-in-out_infinite]" />
                <span className="w-2 h-2 rounded-full bg-foreground animate-[pulse_1s_ease-in-out_infinite_0.2s]" />
                <span className="w-2 h-2 rounded-full bg-foreground animate-[pulse_1s_ease-in-out_infinite_0.4s]" />
              </div>
              <span className="text-xs text-muted-foreground italic">Dipa is thinking…</span>
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}