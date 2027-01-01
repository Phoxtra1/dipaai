import { useState, useCallback, useEffect } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow } from "@/components/ChatWindow";
import { ChatInput } from "@/components/ChatInput";
import { ChatSidebar } from "@/components/ChatSidebar";
import { getCurrentUser, logout } from "@/services/authFrontendService";
import {
  type ChatMessage,
  sendMessage,
  generateImage,
} from "@/services/aiService";
import {
  type ChatSession,
  loadSessions,
  createSession,
  updateSession,
  deleteSession,
  deleteAllSessions,
  getActiveSessionId,
  setActiveSessionId,
  getSession,
  renameSession,
} from "@/services/chatSessionService";
import { fetchBootstrapConfig, APP_VERSION, type BootstrapConfig } from "@/services/bootstrapService";
import { toast } from "sonner";
import { SystemStatusBanner } from "@/components/SystemStatusBanner";
import { useNavigate } from "react-router-dom";


const THEME_KEY = "dipa_theme";

const IMAGE_KEYWORDS = [
  "generate an image",
  "create an image",
  "draw ",
  "generate a picture",
  "create a picture",
  "make an image",
  "generate image",
  "create image",
  "text to image",
  "imagine ",
  "generate art",
  "create artwork",
  "illustrate ",
  "paint ",
  "design an image",
  "visualize ",
];

function isImageRequest(text: string): boolean {
  const lower = text.toLowerCase();
  return IMAGE_KEYWORDS.some((kw) => lower.includes(kw));
}

export default function ChatPage() {
  const user = getCurrentUser();
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const stored = getActiveSessionId();
    const allSessions = loadSessions();
    if (stored && allSessions.some((s) => s.id === stored)) return stored;
    if (allSessions.length > 0) return allSessions[0].id;
    const first = createSession();
    return first.id;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (!activeId) return [];
    return getSession(activeId)?.messages ?? [];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [chatMode, setChatMode] = useState<"chat" | "code">("chat");
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved !== null) return saved === "dark";
    return document.documentElement.classList.contains("dark");
  });
  const [ttsLang] = useState<"en-US" | "ak-GH">("en-US");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prefillInput, setPrefillInput] = useState(() => new URLSearchParams(window.location.search).get("prompt") ?? "");
  const [bootstrapConfig, setBootstrapConfig] = useState<BootstrapConfig | null>(null);
  

  // Fetch bootstrap config at startup
  useEffect(() => {
    fetchBootstrapConfig().then((config) => {
      setBootstrapConfig(config);
      if (!config.systemStatus.operational) {
        toast.error(config.systemStatus.message);
      }
      if (config.version.updateType === "recommended") {
        toast.info("A new version is available. Please update for the best experience.");
      }
      if (config.version.updateType === "required") {
        toast.error("Your app version is no longer supported. Please update to continue.");
      }
    });
  }, []);

  // Apply persisted theme on mount
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const refreshSessions = () => setSessions(loadSessions());

  useEffect(() => {
    if (activeId && messages.length > 0) {
      updateSession(activeId, messages);
      refreshSessions();
    }
  }, [messages, activeId]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  const handleNewChat = () => {
    const session = createSession();
    setActiveId(session.id);
    setActiveSessionId(session.id);
    setMessages([]);
    refreshSessions();
    setSidebarOpen(false);
  };

  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate("/auth", { replace: true });
  };

  const handleSelectSession = (id: string) => {
    setActiveId(id);
    setActiveSessionId(id);
    setMessages(getSession(id)?.messages ?? []);
    setSidebarOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    deleteSession(id);
    const remaining = loadSessions();
    if (id === activeId) {
      if (remaining.length > 0) {
        handleSelectSession(remaining[0].id);
      } else {
        handleNewChat();
      }
    }
    refreshSessions();
    toast.success("Chat deleted");
  };

  const handleDeleteAll = () => {
    deleteAllSessions();
    refreshSessions();
    handleNewChat();
    toast.success("All chats cleared");
  };

  const handleRename = (id: string, newTitle: string) => {
    renameSession(id, newTitle);
    refreshSessions();
  };

  const handleSend = useCallback(
    async (text: string) => {
      if (isLoading) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      // Check if this is an image generation request
      if (isImageRequest(text)) {
        try {
          const imageUrl = await generateImage(text);
          const assistantMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "Here is the generated image based on your description.",
            timestamp: Date.now(),
            imageUrl,
          };
          setMessages((prev) => [...prev, assistantMsg]);
        } catch (err: unknown) {
          toast.error(err instanceof Error ? err.message : "Failed to generate image");
        } finally {
          setIsLoading(false);
        }
        return;
      }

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
          mode: chatMode,
          onDelta: upsertAssistant,
          onDone: () => setIsLoading(false),
          appVersion: APP_VERSION,
          platform: window.matchMedia?.("(display-mode: standalone)")?.matches ? "pwa" : "web",
        });
      } catch (err: unknown) {
        setIsLoading(false);
        toast.error(err instanceof Error ? err.message : "Failed to get response");
      }
    },
    [messages, isLoading, chatMode]
  );

  return (
    <div className="relative h-dvh overflow-hidden flex transition-all duration-300 ease-in-out">
      {/* Sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 ease-in-out
          md:relative md:translate-x-0 md:z-auto
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <ChatSidebar
          sessions={sessions}
          activeId={activeId}
          userName={user?.name || "Dipa account"}
          userEmail={user?.email}
          isDark={isDark}
          onSelect={handleSelectSession}
          onNew={handleNewChat}
          onDelete={handleDeleteSession}
          onDeleteAll={handleDeleteAll}
          onRename={handleRename}
          onClose={() => setSidebarOpen(false)}
          onCompare={() => { navigate("/compare"); setSidebarOpen(false); }}
          onSavedRuns={() => { navigate("/saved-runs"); setSidebarOpen(false); }}
          onDeveloper={() => { navigate("/developer"); setSidebarOpen(false); }}
          onApiKeys={() => { navigate("/api-keys"); setSidebarOpen(false); }}
          onSettings={() => { navigate("/settings"); setSidebarOpen(false); }}
          onToggleTheme={toggleTheme}
          onSignOut={handleSignOut}
        />
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/80 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main chat area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex h-[60px] items-center gap-3 border-b border-border/70 bg-background/90 px-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-xl md:hidden"
            title="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-foreground">
              {sessions.find((session) => session.id === activeId)?.title || "New chat"}
            </div>
            <div className="text-[10px] text-muted-foreground">Amineva Intelligence</div>
          </div>
        </header>

        <SystemStatusBanner config={bootstrapConfig} />

        <ChatWindow messages={messages} isLoading={isLoading} ttsLang={ttsLang} userName={user?.name} onCapabilityClick={(prompt) => setPrefillInput(prompt)} onRetry={(content) => handleSend(content)} />
        <ChatInput onSend={handleSend} disabled={isLoading} externalInput={prefillInput} onExternalInputConsumed={() => setPrefillInput("")} showSuggestions={false} mode={chatMode} onModeChange={setChatMode} />
        <footer className="text-center py-2 text-[11px] text-muted-foreground border-t border-border bg-card">
          Powered by <span className="font-semibold text-foreground">Amineva</span>
        </footer>

      </div>
    </div>
  );
}
