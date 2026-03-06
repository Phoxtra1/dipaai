import { useState, useCallback, useEffect } from "react";
import { Moon, Sun, Trash2, Plus, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow } from "@/components/ChatWindow";
import { ChatInput } from "@/components/ChatInput";
import {
  type ChatMessage,
  loadChatHistory,
  saveChatHistory,
  clearChatHistory,
  sendMessage,
} from "@/services/aiService";
import { toast } from "sonner";
import odenehoLogo from "@/assets/odeneho.png";

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadChatHistory);
  const [isLoading, setIsLoading] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );
  const [ttsLang, setTtsLang] = useState<"en-US" | "ak-GH">("en-US");

  // Persist messages
  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const handleNewChat = () => {
    clearChatHistory();
    setMessages([]);
  };

  const handleDeleteHistory = () => {
    handleNewChat();
    toast.success("Chat history cleared");
  };

  const handleSend = useCallback(
    async (text: string) => {
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      let assistantContent = "";
      const assistantId = crypto.randomUUID();

      const upsertAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.id === assistantId) {
            return prev.map((m) =>
              m.id === assistantId ? { ...m, content: assistantContent } : m
            );
          }
          return [
            ...prev,
            {
              id: assistantId,
              role: "assistant" as const,
              content: assistantContent,
              timestamp: Date.now(),
            },
          ];
        });
      };

      try {
        const allMessages = [...messages, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        await sendMessage({
          messages: allMessages,
          onDelta: upsertAssistant,
          onDone: () => setIsLoading(false),
        });
      } catch (err: any) {
        setIsLoading(false);
        toast.error(err.message || "Failed to get response");
      }
    },
    [messages]
  );

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <img src={odenehoLogo} alt="Odeneho" className="w-9 h-9 rounded-full" />
          <div>
            <h1 className="text-base font-bold text-foreground leading-tight">
              Odeneho
            </h1>
            <p className="text-xs text-muted-foreground">AI Coding Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setTtsLang((l) => (l === "en-US" ? "ak-GH" : "en-US"))}
            title={`TTS: ${ttsLang === "en-US" ? "English" : "Twi"}`}
            className="rounded-xl"
          >
            <Languages className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleNewChat}
            title="New chat"
            className="rounded-xl"
          >
            <Plus className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleDeleteHistory}
            title="Delete history"
            className="rounded-xl"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            title="Toggle theme"
            className="rounded-xl"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Chat */}
      <ChatWindow messages={messages} isLoading={isLoading} ttsLang={ttsLang} />

      {/* Input */}
      <ChatInput onSend={handleSend} disabled={isLoading} />

      {/* Footer */}
      <footer className="text-center py-2 text-xs text-muted-foreground border-t border-border bg-card">
        Powered by <span className="font-medium text-foreground">Amineva</span>
      </footer>
    </div>
  );
}
