import ReactMarkdown from "react-markdown";
import { Volume2, Zap, Sparkles, Briefcase, Download, Copy, RefreshCw, Code2, Image as ImageIcon } from "lucide-react";
import { speakText } from "@/services/speechService";
import { CodeBlock } from "@/components/CodeBlock";
import type { ChatMessage } from "@/services/aiService";
import { toast } from "sonner";
import { useState } from "react";


const BUSINESS_DOC_KEYWORDS = [
  "business plan", "pitch deck", "company profile", "investment proposal",
  "grant proposal", "project proposal", "market analysis report",
  "startup documentation", "investor presentation", "executive summary",
  "business overview", "funding requirements", "financial projections",
];

const CODE_KEYWORDS = [
  "```", "function ", "const ", "import ", "export ", "class ",
  "def ", "return ", "console.log", "print(", "async ", "await ",
  "<div", "</div>", "interface ", "type ",
];

function detectBusinessDocMode(msg: ChatMessage): boolean {
  if (msg.role !== "assistant") return false;
  const content = msg.content.toLowerCase();
  return BUSINESS_DOC_KEYWORDS.some((kw) => content.includes(kw));
}

function detectCodingMode(msg: ChatMessage): boolean {
  if (msg.role !== "assistant") return false;
  const content = msg.content;
  const matchCount = CODE_KEYWORDS.filter((kw) => content.includes(kw)).length;
  return matchCount >= 2;
}

interface MessageBubbleProps {
  message: ChatMessage;
  ttsLang: "en-US" | "ak-GH";
  onRetry?: (content: string) => void;
}

export function MessageBubble({ message, ttsLang, onRetry }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isBusinessDoc = detectBusinessDocMode(message);
  const isCoding = detectCodingMode(message);
  const [, setShowExport] = useState(false);
  void setShowExport;


  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  // Check if message contains a generated image
  const hasGeneratedImage = message.imageUrl != null;

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3 animate-fade-in`}>
      <div
        className={`relative max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-2xl ${
          isUser
            ? "bg-chat-user text-chat-user-foreground rounded-br-md"
            : "bg-chat-ai text-chat-ai-foreground rounded-bl-md"
        }`}
      >
        {/* Mode badges */}
        {(isBusinessDoc || isCoding) && (
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {isBusinessDoc && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20 w-fit">
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] font-semibold text-primary tracking-wide uppercase">Business Document Mode</span>
              </div>
            )}
            {isCoding && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-accent border border-border w-fit">
                <Code2 className="w-3.5 h-3.5 text-accent-foreground" />
                <span className="text-[10px] font-semibold text-accent-foreground tracking-wide uppercase">Coding Mode</span>
              </div>
            )}
          </div>
        )}

        {/* Generated image badge */}
        {hasGeneratedImage && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary border border-border w-fit mb-2">
            <ImageIcon className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] font-semibold text-primary tracking-wide uppercase">Generated Image</span>
          </div>
        )}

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

        {/* Generated image display */}
        {hasGeneratedImage && (
          <div className="mt-3">
            <img
              src={message.imageUrl}
              alt="Generated image"
              className="rounded-xl max-w-full max-h-[400px] object-contain border border-border shadow-sm"
            />
            <a
              href={message.imageUrl}
              download="generated-image.png"
              className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
            >
              <Download className="w-3 h-3" />
              Download Image
            </a>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-1 flex items-center gap-2 flex-wrap">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
            title="Copy message"
          >
            <Copy className="w-3 h-3" />
          </button>

          {isUser && onRetry && (
            <button
              onClick={() => onRetry(message.content)}
              className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
              title="Retry this message"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          )}

          {!isUser && message.content && (
            <button
              onClick={() => speakText(message.content, ttsLang)}
              className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
              title={`Speak in ${ttsLang === "en-US" ? "English" : "Twi"}`}
            >
              <Volume2 className="w-3 h-3" />
            </button>
          )}



            </div>
          )}

          {!isUser && message.provider && (
            <span className="inline-flex items-center gap-0.5 text-[10px] opacity-40 select-none" title={message.provider === "pro" ? "OpenAI Pro" : "Fallback model"}>
              {message.provider === "pro" ? (
                <><Zap className="w-2.5 h-2.5" /> Pro</>
              ) : (
                <><Sparkles className="w-2.5 h-2.5" /> Lite</>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
