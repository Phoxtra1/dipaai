import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/MessageBubble";
import { DipaIcon } from "@/components/DipaIcon";
import type { ChatMessage } from "@/services/aiService";
import { ArrowUpRight, BarChart3, BookOpen, Code2, FileText, Lightbulb } from "lucide-react";

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  ttsLang: "en-US" | "ak-GH";
  onCapabilityClick?: (prompt: string) => void;
  onRetry?: (content: string) => void;
}

const starters = [
  { icon: BookOpen, label: "Research a topic", prompt: "Help me research a topic thoroughly, assess reliable sources and summarize the key findings." },
  { icon: BarChart3, label: "Understand some data", prompt: "Help me interpret this data, identify patterns and explain the most important insights." },
  { icon: FileText, label: "Create a document", prompt: "Help me prepare a polished professional document. First clarify any essential details you need." },
  { icon: Code2, label: "Build or debug code", prompt: "I want to work on a coding task. Help me understand the requirements, plan the implementation and then work through it step by step." },
];

export function ChatWindow({ messages, isLoading, ttsLang, onCapabilityClick, onRetry }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto chat-scroll px-4 py-6 sm:px-6">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-background"><DipaIcon src="/dipa-192.png" size="md" /></div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">What can I help you with?</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">Research, analyse, create, plan or solve a problem. Start wherever you are — we can work through it together.</p>
            <div className="mt-9 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
              {starters.map(({ icon: Icon, label, prompt }) => (
                <button key={label} type="button" onClick={() => onCapabilityClick?.(prompt)} className="group flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3.5 text-left text-foreground transition-colors hover:border-accent hover:bg-accent hover:text-accent-foreground">
                  <Icon className="h-5 w-5 shrink-0 text-foreground group-hover:text-accent-foreground" /><span className="flex-1 text-sm font-medium">{label}</span><ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-accent-foreground" />
                </button>
              ))}
            </div>
            <div className="mt-7 flex items-center gap-2 text-xs text-muted-foreground"><Lightbulb className="h-3.5 w-3.5" />You can change direction at any point in the conversation.</div>
          </div>
        )}
        {messages.map((msg) => <MessageBubble key={msg.id} message={msg} ttsLang={ttsLang} onRetry={onRetry} />)}
        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="mb-4 flex items-end gap-2 animate-fade-in"><DipaIcon src="/dipa-icon.png" size="sm" /><div className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"><div className="flex items-center gap-2"><div className="flex gap-1"><span className="h-2 w-2 animate-pulse rounded-full bg-foreground" /><span className="h-2 w-2 animate-pulse rounded-full bg-foreground [animation-delay:200ms]" /><span className="h-2 w-2 animate-pulse rounded-full bg-foreground [animation-delay:400ms]" /></div><span className="text-xs text-muted-foreground">Dipa is thinking…</span></div></div></div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}