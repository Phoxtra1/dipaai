import ReactMarkdown from "react-markdown";
import { Volume2, Zap, Sparkles } from "lucide-react";
import { speakText } from "@/services/speechService";
import { CodeBlock } from "@/components/CodeBlock";
import type { ChatMessage } from "@/services/aiService";

interface MessageBubbleProps {
  message: ChatMessage;
  ttsLang: "en-US" | "ak-GH";
}

export function MessageBubble({ message, ttsLang }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      <div
        className={`relative max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-2xl ${
          isUser
            ? "bg-chat-user text-chat-user-foreground rounded-br-md"
            : "bg-chat-ai text-chat-ai-foreground rounded-bl-md"
        }`}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose-chat text-sm leading-relaxed">
            <ReactMarkdown
              components={{
                code({ className, children, ...props }) {
                  const isBlock = className?.includes("language-") || String(children).includes("\n");
                  if (isBlock) {
                    return <CodeBlock className={className}>{String(children).replace(/\n$/, "")}</CodeBlock>;
                  }
                  return <code className={className} {...props}>{children}</code>;
                },
                pre({ children }) {
                  return <>{children}</>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {!isUser && message.content && (
          <button
            onClick={() => speakText(message.content, ttsLang)}
            className="mt-1 inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
            title={`Speak in ${ttsLang === "en-US" ? "English" : "Twi"}`}
          >
            <Volume2 className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
