import ReactMarkdown from "react-markdown";
import { Volume2, Zap, Sparkles, Briefcase, Download, FileText, FileSpreadsheet, FileType } from "lucide-react";
import { speakText } from "@/services/speechService";
import { CodeBlock } from "@/components/CodeBlock";
import { exportToPDF, exportToDocx, exportToCSV, exportToXLSX } from "@/services/documentExportService";
import type { ChatMessage } from "@/services/aiService";
import { toast } from "sonner";
import { useState } from "react";

const BUSINESS_DOC_KEYWORDS = [
  "business plan", "pitch deck", "company profile", "investment proposal",
  "grant proposal", "project proposal", "market analysis report",
  "startup documentation", "investor presentation", "executive summary",
  "business overview", "funding requirements", "financial projections",
];

function detectBusinessDocMode(msg: ChatMessage): boolean {
  if (msg.role !== "assistant") return false;
  const content = msg.content.toLowerCase();
  return BUSINESS_DOC_KEYWORDS.some((kw) => content.includes(kw));
}

interface MessageBubbleProps {
  message: ChatMessage;
  ttsLang: "en-US" | "ak-GH";
}

const exportOptions = [
  { label: "PDF", icon: FileText, action: (c: string) => exportToPDF(c) },
  { label: "Word", icon: FileType, action: (c: string) => exportToDocx(c) },
  { label: "CSV", icon: FileSpreadsheet, action: (c: string) => exportToCSV(c) },
  { label: "Excel", icon: FileSpreadsheet, action: (c: string) => exportToXLSX(c) },
];

export function MessageBubble({ message, ttsLang }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isBusinessDoc = detectBusinessDocMode(message);
  const [showExport, setShowExport] = useState(false);

  const handleExport = async (action: (c: string) => void | Promise<void>, label: string) => {
    try {
      await action(message.content);
      toast.success(`Exported as ${label}`);
    } catch {
      toast.error(`Failed to export as ${label}`);
    }
    setShowExport(false);
  };

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      <div
        className={`relative max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-2xl ${
          isUser
            ? "bg-chat-user text-chat-user-foreground rounded-br-md"
            : "bg-chat-ai text-chat-ai-foreground rounded-bl-md"
        }`}
      >
        {isBusinessDoc && (
          <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20 w-fit">
            <Briefcase className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] font-semibold text-primary tracking-wide uppercase">Business Document Mode</span>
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

        {!isUser && message.content && (
          <div className="mt-1 flex items-center gap-2 flex-wrap">
            <button
              onClick={() => speakText(message.content, ttsLang)}
              className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity"
              title={`Speak in ${ttsLang === "en-US" ? "English" : "Twi"}`}
            >
              <Volume2 className="w-3 h-3" />
            </button>

            {isBusinessDoc && (
              <div className="relative">
                <button
                  onClick={() => setShowExport((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs opacity-50 hover:opacity-100 transition-opacity text-primary"
                  title="Export document"
                >
                  <Download className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Export</span>
                </button>

                {showExport && (
                  <div className="absolute bottom-6 left-0 z-50 bg-popover border border-border rounded-lg shadow-lg p-1 min-w-[120px] animate-in fade-in-0 zoom-in-95">
                    {exportOptions.map(({ label, icon: Icon, action }) => (
                      <button
                        key={label}
                        onClick={() => handleExport(action, label)}
                        className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-popover-foreground hover:bg-accent rounded-md transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {message.provider && (
              <span className="inline-flex items-center gap-0.5 text-[10px] opacity-40 select-none" title={message.provider === "pro" ? "OpenAI Pro" : "Fallback model"}>
                {message.provider === "pro" ? (
                  <><Zap className="w-2.5 h-2.5" /> Pro</>
                ) : (
                  <><Sparkles className="w-2.5 h-2.5" /> Lite</>
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
