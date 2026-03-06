import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/MessageBubble";
import type { ChatMessage } from "@/services/aiService";

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  ttsLang: "en-US" | "ak-GH";
}

export function ChatWindow({ messages, isLoading, ttsLang }: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto chat-scroll p-4">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-center px-4">
          <div className="w-20 h-20 mb-4 rounded-full bg-accent flex items-center justify-center">
            <img
              src="/odeneho-192.png"
              alt="Odeneho"
              className="w-16 h-16 rounded-full"
            />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-1">
            Hello! I'm Odeneho
          </h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            Your intelligent AI assistant — ready to help with research, writing, analysis, planning, coding, and more. How can I assist you today?
          </p>
        </div>
      )}

      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} ttsLang={ttsLang} />
      ))}

      {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
        <div className="flex justify-start mb-3">
          <div className="bg-chat-ai text-chat-ai-foreground px-4 py-3 rounded-2xl rounded-bl-md">
            <div className="flex gap-1">
              <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot" />
              <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot [animation-delay:0.4s]" />
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
