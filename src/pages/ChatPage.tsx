import { useState, useCallback, useEffect, useRef } from "react";
import { ChatWindow } from "@/components/ChatWindow";
import { ChatInput } from "@/components/ChatInput";
import { DipaAppShell } from "@/components/DipaAppShell";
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
  getActiveSessionId,
  setActiveSessionId,
  getSession,
} from "@/services/chatSessionService";
import { getPreferences, getSelectedModel } from "@/services/settingsService";
import { fetchBootstrapConfig, APP_VERSION, type BootstrapConfig } from "@/services/bootstrapService";
import { getCurrentUser } from "@/services/authFrontendService";
import { toast } from "sonner";
import { SystemStatusBanner } from "@/components/SystemStatusBanner";
import { useLocation, useNavigate } from "react-router-dom";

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
  const [ttsLang] = useState<"en-GH" | "ak-GH">(() =>
    getPreferences().language === "ak-GH" ? "ak-GH" : "en-GH"
  );
  const [prefillInput, setPrefillInput] = useState("");
  const [bootstrapConfig, setBootstrapConfig] = useState<BootstrapConfig | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const initialPromptHandled = useRef<string | null>(null);
  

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

  const refreshSessions = () => setSessions(loadSessions());

  useEffect(() => {
    if (activeId && messages.length > 0) {
      updateSession(activeId, messages);
      refreshSessions();
    }
  }, [messages, activeId]);

  const handleNewChat = () => {
    const session = createSession();
    setActiveId(session.id);
    setActiveSessionId(session.id);
    setMessages([]);
    refreshSessions();
  };

  const handleSelectSession = (id: string) => {
    setActiveId(id);
    setActiveSessionId(id);
    setMessages(getSession(id)?.messages ?? []);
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

  // Auto-send initial prompt passed from HomePage hero composer
  useEffect(() => {
    const state = location.state as { initialPrompt?: string } | null;
    const initial = state?.initialPrompt?.trim();
    if (initial && initialPromptHandled.current !== initial) {
      initialPromptHandled.current = initial;
      const latestId = getActiveSessionId();
      if (latestId && latestId !== activeId) {
        setActiveId(latestId);
        setMessages([]);
      }
      navigate(location.pathname, { replace: true, state: null });
      handleSend(initial);
    }
  }, [location.state, location.pathname, activeId, navigate, handleSend]);

  return (
    <DipaAppShell
      onNewChat={handleNewChat}
      sessionsOverride={sessions}
      activeSessionId={activeId}
      onSelectSession={handleSelectSession}
      onDeleteSession={handleDeleteSession}
      headerLeft={
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-foreground truncate">
            {sessions.find((s) => s.id === activeId)?.title || "Dipa Chat"}
          </span>
        </div>
      }
    >
      <SystemStatusBanner config={bootstrapConfig} />

      <ChatWindow
        messages={messages}
        isLoading={isLoading}
        ttsLang={ttsLang}
        userName={user?.name}
        onCapabilityClick={(prompt) => setPrefillInput(prompt)}
        onRetry={(content) => handleSend(content)}
      />
      <ChatInput
        onSend={handleSend}
        disabled={isLoading}
        externalInput={prefillInput}
        onExternalInputConsumed={() => setPrefillInput("")}
        mode={chatMode}
        onModeChange={setChatMode}
      />
      <footer className="text-center py-1.5 text-[11px] text-muted-foreground bg-background">
        Powered by <span className="font-semibold text-foreground">Amineva</span>
      </footer>
    </DipaAppShell>
  );
}
