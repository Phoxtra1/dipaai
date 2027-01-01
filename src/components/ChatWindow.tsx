import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/MessageBubble";
import type { ChatMessage } from "@/services/aiService";

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  ttsLang: "en-US" | "ak-GH";
  userName?: string;
  onCapabilityClick?: (prompt: string) => void;
  onRetry?: (content: string) => void;
}

const starters = [
  { label: "Explore an idea", prompt: "Help me explore and develop an idea." },
  { label: "Research a topic", prompt: "Help me research a topic and assess the most important findings." },
  { label: "Analyse information", prompt: "Help me analyse this information and identify useful insights." },
  { label: "Create something", prompt: "Help me plan and create something. Ask me for any essential details." },
];

export function ChatWindow({ messages, isLoading, ttsLang, userName, onCapabilityClick, onRetry }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isLoading]);

  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div className="flex-1 overflow-y-auto chat-scroll px-4 py-6 sm:px-6">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Amineva Intelligence</p>
            <h2 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {firstName ? `Welcome back, ${firstName}.` : "Welcome to Dipa."}
            </h2>
            <p className="mt-3 text-base text-muted-foreground sm:text-lg">What would you like to work on today?</p>
            <div className="mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-2">
              {starters.map(({ label, prompt }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onCapabilityClick?.(prompt)}
                  className="rounded-full border border-border/80 px-4 py-2 text-xs text-muted-foreground transition-colors hover:border-accent/70 hover:bg-accent/10 hover:text-foreground sm:text-sm"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-muted-foreground max-w-md mb-8 leading-relaxed">
            Your intelligent companion for research, writing, data analysis,
            planning, and everything in between. Ask me anything.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-lg w-full">
            {capabilities.map(({ icon: Icon, label, desc, prompt }) => (
              <button
                key={label}
                type="button"
                onClick={() => prompt && onCapabilityClick?.(prompt)}
                className="group flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-card shadow-sm text-left transition-all duration-300 ease-out hover:bg-primary/5 hover:shadow-md hover:-translate-y-0.5 active:scale-95 active:transition-all active:duration-100 cursor-pointer"
              >
                <Icon className="w-5 h-5 text-primary transition-transform duration-300 group-hover:scale-110" />
                <span className="text-xs font-semibold text-foreground">{label}</span>
                <span className="text-[10px] text-muted-foreground leading-tight">{desc}</span>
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
          <div className="bg-chat-ai text-chat-ai-foreground px-4 py-3 rounded-2xl rounded-bl-md">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite]" />
                <span className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite_0.2s]" />
                <span className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite_0.4s]" />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
