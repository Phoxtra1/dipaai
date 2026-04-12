import { useState, useCallback, useEffect } from "react";
import { Moon, Sun, Menu, Home, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow } from "@/components/ChatWindow";
import { ChatInput } from "@/components/ChatInput";
import { ChatSidebar } from "@/components/ChatSidebar";
import { OdenehoIcon } from "@/components/OdenehoIcon";
import {
  type ChatMessage,
  type AIProvider,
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
import { getSelectedModel } from "@/services/settingsService";
import { fetchBootstrapConfig, APP_VERSION, type BootstrapConfig } from "@/services/bootstrapService";
import { toast } from "sonner";
import SettingsPage from "@/pages/SettingsPage";
import LibraryPage from "@/pages/LibraryPage";
import StorytellingPage from "@/pages/StorytellingPage";
import LivePage from "@/pages/LivePage";
import NewsPage from "@/pages/NewsPage";
import { SystemStatusBanner } from "@/components/SystemStatusBanner";
import { ExploreDropdown } from "@/components/ExploreDropdown";

const THEME_KEY = "odeneho_theme";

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
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved !== null) return saved === "dark";
    return document.documentElement.classList.contains("dark");
  });
  const [ttsLang] = useState<"en-US" | "ak-GH">("en-US");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [prefillInput, setPrefillInput] = useState("");
  const [bootstrapConfig, setBootstrapConfig] = useState<BootstrapConfig | null>(null);
  const [activeView, setActiveView] = useState<"chat" | "library" | "storytelling" | "live" | "news">("chat");

  // Fetch bootstrap config at startup
  useEffect(() => {
    fetchBootstrapConfig("free").then((config) => {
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

  const handleGoHome = () => {
    setActiveView("chat");
    setMessages([]);
    setSidebarOpen(false);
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
        } catch (err: any) {
          toast.error(err.message || "Failed to generate image");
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
          model: getSelectedModel(),
          onDelta: upsertAssistant,
          onDone: (provider?: AIProvider) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, provider } : m
              )
            );
            setIsLoading(false);
          },
          appVersion: APP_VERSION,
          userPlan: "free",
          platform: window.matchMedia?.("(display-mode: standalone)")?.matches ? "pwa" : "web",
          userId: localStorage.getItem("odeneho_user_id") ?? undefined,
        });
      } catch (err: any) {
        setIsLoading(false);
        toast.error(err.message || "Failed to get response");
      }
    },
    [messages, isLoading]
  );

  return (
    <div className="relative h-dvh overflow-hidden">
      {/* Settings overlay */}
      <div
        className={`absolute inset-0 z-50 transition-all duration-300 ease-in-out ${
          showSettings
            ? "opacity-100 translate-x-0"
            : "opacity-0 translate-x-full pointer-events-none"
        }`}
      >
        <SettingsPage onBack={() => setShowSettings(false)} />
      </div>

      {/* Chat view */}
      <div
        className={`h-full flex transition-all duration-300 ease-in-out ${
          showSettings ? "scale-95 opacity-50 blur-sm" : "scale-100 opacity-100 blur-0"
        }`}
      >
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
          onSelect={handleSelectSession}
          onNew={handleNewChat}
          onDelete={handleDeleteSession}
          onDeleteAll={handleDeleteAll}
          onRename={handleRename}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main chat area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-xl md:hidden"
              title="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <OdenehoIcon src="/odeneho-icon.png" size="sm" />
            <h1 className="text-base font-bold text-foreground tracking-tight">
              Odeneho
            </h1>
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => { setActiveView("chat"); handleGoHome(); }}
              title="Home"
              className="rounded-xl"
            >
              <Home className="w-4 h-4" />
            </Button>
            <ExploreDropdown
              onNavigate={(dest) => {
                if (dest === "library" || dest === "storytelling" || dest === "live" || dest === "news") {
                  setActiveView(dest);
                }
              }}
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowSettings(true)}
              title="Settings"
              className="rounded-xl"
            >
              <Settings className="w-4 h-4" />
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

        <SystemStatusBanner config={bootstrapConfig} />

        {activeView === "library" ? (
          <LibraryPage onBack={() => setActiveView("chat")} />
        ) : activeView === "storytelling" ? (
          <StorytellingPage onBack={() => setActiveView("chat")} />
        ) : activeView === "live" ? (
          <LivePage onBack={() => setActiveView("chat")} />
        ) : activeView === "news" ? (
          <NewsPage onBack={() => setActiveView("chat")} />
        ) : (
          <>
            <ChatWindow messages={messages} isLoading={isLoading} ttsLang={ttsLang} onCapabilityClick={(prompt) => setPrefillInput(prompt)} onRetry={(content) => handleSend(content)} />
            <ChatInput onSend={handleSend} disabled={isLoading} externalInput={prefillInput} onExternalInputConsumed={() => setPrefillInput("")} showSuggestions={messages.length === 0} />
            <footer className="text-center py-2 text-[11px] text-muted-foreground border-t border-border bg-card">
              Powered by <span className="font-semibold text-foreground">Amineva</span>
            </footer>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
