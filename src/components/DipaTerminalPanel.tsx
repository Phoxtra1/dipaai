import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Terminal as TerminalIcon,
  Plus,
  Trash2,
  X,
  Maximize2,
  Minimize2,
  Plug,
  PlugZap,
  ChevronRight,
  Copy,
} from "lucide-react";
import {
  AVAILABLE_MODELS,
  getSelectedModel,
  setSelectedModel,
  getPreferences,
  updatePreferences,
  type Theme,
} from "@/services/settingsService";
import {
  loadSessions,
  createSession,
  setActiveSessionId,
} from "@/services/chatSessionService";
import {
  listNotebooks,
  createNotebook,
  listGems,
  listScheduledTasks,
} from "@/services/workspaceService";
import { getCurrentUser } from "@/services/authFrontendService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type PanelTab = "terminal" | "output";
type BridgeStatus = "disconnected" | "connecting" | "connected" | "error";

interface TerminalLine {
  id: string;
  kind: "input" | "output" | "muted" | "error" | "accent" | "success";
  text: string;
}

interface TerminalSession {
  id: string;
  name: string;
  cwd: string;
  lines: TerminalLine[];
  history: string[];
}

interface DipaTerminalPanelProps {
  open: boolean;
  onClose: () => void;
  activityLogs: string[];
  onLog: (msg: string) => void;
  onWorkspaceChange?: () => void;
}

const BRIDGE_URL_KEY = "dipa_terminal_bridge_url";

const KNOWN_COMMANDS = [
  "help",
  "clear",
  "cls",
  "ls",
  "pwd",
  "whoami",
  "date",
  "echo",
  "status",
  "ver",
  "history",
  "models",
  "model",
  "chats",
  "notebooks",
  "gems",
  "scheduled",
  "new",
  "ask",
  "goto",
  "theme",
  "bridge",
  "connect",
  "disconnect",
];

const LOCAL_TOOL_HINTS = new Set([
  "git",
  "gh",
  "code",
  "npm",
  "npx",
  "bun",
  "pnpm",
  "node",
  "python",
  "py",
  "pip",
  "docker",
  "curl",
  "ssh",
  "dir",
  "cat",
  "grep",
  "powershell",
  "bash",
  "zsh",
  "ubuntu",
  "wsl",
]);

const ROUTE_MAP: Record<string, string> = {
  home: "/",
  chat: "/chat",
  library: "/library",
  images: "/images",
  scheduled: "/scheduled",
  customize: "/customize",
  compare: "/compare",
  developer: "/developer",
  dipa: "/dipa",
  coder: "/dipa",
  settings: "/settings",
  "api-keys": "/api-keys",
};

function makeLine(kind: TerminalLine["kind"], text: string): TerminalLine {
  return { id: crypto.randomUUID(), kind, text };
}

function createTerminalSession(index: number): TerminalSession {
  return {
    id: crypto.randomUUID(),
    name: `amineva-${index}`,
    cwd: "~/workspace",
    history: [],
    lines: [
      makeLine("accent", "Amineva · Command terminal"),
      makeLine(
        "muted",
        "Connect your local machine for real PowerShell, Bash, Ubuntu and Git commands. Disconnected mode only runs workspace shortcuts."
      ),
      makeLine("muted", "Type `help` or `bridge` to get started."),
    ],
  };
}

export function DipaTerminalPanel({
  open,
  onClose,
  activityLogs,
  onLog,
  onWorkspaceChange,
}: DipaTerminalPanelProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<PanelTab>("terminal");
  const [sessions, setSessions] = useState<TerminalSession[]>(() => [
    createTerminalSession(1),
  ]);
  const [activeId, setActiveId] = useState<string>("");
  const [input, setInput] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [width, setWidth] = useState<number>(420);
  const [maximized, setMaximized] = useState(false);

  // Local machine WebSocket bridge state
  const [showBridgePanel, setShowBridgePanel] = useState(false);
  const [bridgeUrl, setBridgeUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(BRIDGE_URL_KEY) || "ws://127.0.0.1:7681";
    } catch {
      return "ws://127.0.0.1:7681";
    }
  });
  const [shell, setShell] = useState("default");
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatus>("disconnected");

  const wsRef = useRef<WebSocket | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ startX: number; startW: number } | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeId) ?? sessions[0];

  useEffect(() => {
    if (!activeId && sessions[0]) setActiveId(sessions[0].id);
  }, [activeId, sessions]);

  useEffect(() => {
    if (open && tab === "terminal" && !showBridgePanel) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, tab, showBridgePanel, activeSession?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.lines.length, activityLogs.length, tab, open]);

  // Clean up WebSocket on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  // Horizontal resize handle (dragging left edge)
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const delta = draggingRef.current.startX - e.clientX;
      const maxW = Math.round(window.innerWidth * 0.72);
      setWidth(Math.max(300, Math.min(maxW, draggingRef.current.startW + delta)));
      setMaximized(false);
    };
    const onUp = () => {
      draggingRef.current = null;
      document.body.style.cursor = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  if (!open || !activeSession) return null;

  const appendLines = (
    sessionId: string,
    newLines: TerminalLine[],
    cmd?: string
  ) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          lines: [...s.lines, ...newLines].slice(-600),
          history: cmd ? [...s.history, cmd].slice(-120) : s.history,
        };
      })
    );
  };

  const clearActive = () => {
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, lines: [] } : s))
    );
  };

  const addSession = () => {
    if (wsRef.current) disconnectBridge();
    const next = createTerminalSession(sessions.length + 1);
    setSessions((prev) => [...prev, next]);
    setActiveId(next.id);
    setTab("terminal");
    onLog(`terminal: opened ${next.name}`);
  };

  const closeSession = (id: string) => {
    if (id === activeSession.id && wsRef.current) disconnectBridge();
    if (sessions.length === 1) {
      onClose();
      return;
    }
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSession.id === id) setActiveId(remaining[remaining.length - 1].id);
  };

  const disconnectBridge = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setBridgeStatus("disconnected");
    appendLines(activeSession.id, [
      makeLine("muted", "Disconnected from local bridge. Switched back to workspace shell."),
    ]);
    onLog("terminal: disconnected from local bridge");
  };

  const connectBridge = (targetUrl?: string) => {
    let url = (targetUrl ?? bridgeUrl).trim();
    if (!url || !/^wss?:\/\//i.test(url)) {
      toast.error("Enter a valid ws:// or wss:// bridge URL");
      return;
    }

    let target: URL;
    try { target = new URL(url); } catch { toast.error("Enter a valid bridge URL."); return; }
    if (!["127.0.0.1", "localhost", "[::1]"].includes(target.hostname)) {
      toast.error("Amineva connects only to your local machine. Use a localhost bridge URL.");
      return;
    }
    if (!target.searchParams.get("token")) { toast.error("Paste the private connection URL printed by the Amineva bridge."); return; }
    target.searchParams.set("shell", shell);
    url = target.toString();

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    // Store base URL without one-time token query param
    try {
      const parsed = new URL(url);
      localStorage.setItem(BRIDGE_URL_KEY, `${parsed.protocol}//${parsed.host}${parsed.pathname}`);
    } catch {
      // ignore invalid storage parse
    }

    setBridgeUrl(url);
    setBridgeStatus("connecting");
    appendLines(activeSession.id, [
      makeLine("muted", `Connecting to local bridge at ${url.split("?")[0]}…`),
    ]);
    onLog(`terminal: connecting to ${url.split("?")[0]}`);

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        setBridgeStatus("connected");
        setShowBridgePanel(false);
        appendLines(activeSession.id, [
          makeLine("success", "Connected to local machine shell. Real git, gh, code & npm commands are live."),
        ]);
        onLog("terminal: local bridge connected");
        setTimeout(() => inputRef.current?.focus(), 40);
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        const text = typeof event.data === "string" ? event.data : "";
        if (!text) return;
        const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
        const formatted: TerminalLine[] = [];
        for (let i = 0; i < lines.length; i++) {
          if (i === lines.length - 1 && lines[i] === "") continue;
          formatted.push(makeLine("output", lines[i]));
        }
        if (formatted.length > 0) {
          appendLines(activeSession.id, formatted);
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        setBridgeStatus("error");
        appendLines(activeSession.id, [
          makeLine(
            "error",
            "Could not reach local bridge. Start it locally with: node scripts/dipa-terminal-bridge.mjs"
          ),
        ]);
        onLog("terminal: local bridge connection error");
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        setBridgeStatus((cur) => (cur === "error" ? "error" : "disconnected"));
      };
    } catch (err) {
      setBridgeStatus("error");
      appendLines(activeSession.id, [
        makeLine("error", err instanceof Error ? err.message : "Failed to open WebSocket"),
      ]);
    }
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    const user = getCurrentUser();
    const prefs = getPreferences();
    const userLabel = (prefs.nickname || user?.name || "amineva")
      .toLowerCase()
      .replace(/\s+/g, "");

    // Allow disconnecting even while connected to local bridge
    if (trimmed.toLowerCase() === "disconnect" && wsRef.current) {
      disconnectBridge();
      return;
    }

    // Forward directly to live local machine shell when connected
    if (bridgeStatus === "connected" && wsRef.current?.readyState === WebSocket.OPEN) {
      appendLines(
        activeSession.id,
        [makeLine("input", `> ${raw}`)],
        trimmed || undefined
      );
      wsRef.current.send(raw + "\n");
      return;
    }

    const safeCommand = trimmed.toLowerCase().startsWith("connect ") ? "connect [private connection]" : raw;
    const promptLine = makeLine(
      "input",
      `${userLabel}@amineva:${activeSession.cwd}$ ${safeCommand}`
    );

    if (!trimmed) {
      appendLines(activeSession.id, [promptLine]);
      return;
    }

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = trimmed.slice(parts[0].length).trim();
    const out: TerminalLine[] = [];

    switch (cmd) {
      case "clear":
      case "cls":
        clearActive();
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? { ...s, history: [...s.history, trimmed].slice(-120) }
              : s
          )
        );
        return;

      case "bridge":
        setShowBridgePanel(true);
        out.push(
          makeLine("accent", "Local Machine Bridge"),
          makeLine("output", "  1. Run locally:  node scripts/dipa-terminal-bridge.mjs"),
          makeLine("output", "  2. Copy the printed ws://127.0.0.1:7681?token=… URL"),
          makeLine("output", "  3. Paste it into the Bridge panel (or run `connect <url>`)"),
          makeLine("muted", "Supports real PowerShell/Bash, git, gh, code, npm, and node.")
        );
        break;

      case "connect":
        if (!arg) {
          setShowBridgePanel(true);
          out.push(makeLine("muted", "Opened Bridge connection panel."));
        } else {
          appendLines(activeSession.id, [promptLine], "connect");
          connectBridge(arg);
          return;
        }
        break;

      case "disconnect":
        out.push(makeLine("muted", "No active local bridge connection."));
        break;

      case "help":
        out.push(
          makeLine("accent", "Local Machine Bridge:"),
          makeLine("output", "  bridge                Show local shell setup steps"),
          makeLine("output", "  connect <ws-url>      Connect to local bridge server"),
          makeLine("output", "  disconnect            Return to workspace shell"),
          makeLine("accent", "Workspace Commands:"),
          makeLine("output", "  ls                    List workspace collections"),
          makeLine("output", "  models                List registered Di models"),
          makeLine("output", "  model [id]            Show or switch active model"),
          makeLine("output", "  chats | notebooks | gems | scheduled"),
          makeLine("output", "  new chat              Create a new chat"),
          makeLine("output", "  new notebook <title>  Create and open a notebook"),
          makeLine("output", "  ask <prompt>          Send prompt to Dipa Chat"),
          makeLine("output", "  goto <page>           Navigate to a Dipa page"),
          makeLine("output", "  theme [light|dark|system]"),
          makeLine("output", "  status | whoami | pwd | date | echo | history | clear")
        );
        break;

      case "ls":
        out.push(
          makeLine(
            "output",
            `chats/ (${loadSessions().length})  notebooks/ (${listNotebooks().length})  gems/ (${listGems().length})  scheduled/ (${listScheduledTasks().length})  models/ (${AVAILABLE_MODELS.length})`
          )
        );
        break;

      case "pwd":
        out.push(makeLine("output", `/home/${userLabel}/workspace`));
        break;

      case "whoami":
        out.push(
          makeLine(
            "output",
            `${prefs.nickname || user?.name || "User"} (${user?.email || "local session"})`
          )
        );
        break;

      case "date":
        out.push(makeLine("output", new Date().toString()));
        break;

      case "ver":
        out.push(makeLine("output", "Amineva · PowerShell / Bash / Ubuntu command shell"));
        break;

      case "echo":
        out.push(makeLine("output", arg));
        break;

      case "history":
        if (!activeSession.history.length) {
          out.push(makeLine("muted", "No commands yet."));
        } else {
          activeSession.history.forEach((h, i) =>
            out.push(makeLine("output", `  ${String(i + 1).padStart(3)}  ${h}`))
          );
        }
        break;

      case "models": {
        const cur = getSelectedModel();
        out.push(makeLine("accent", "Registered Dipa Models:"));
        for (const m of AVAILABLE_MODELS) {
          const marker = m.id === cur ? "*" : " ";
          out.push(
            makeLine(
              m.id === cur ? "success" : "output",
              `  ${marker} ${m.id.padEnd(15)} ${m.label}`
            )
          );
        }
        break;
      }

      case "model": {
        if (!arg) {
          const cur = getSelectedModel();
          const meta = AVAILABLE_MODELS.find((m) => m.id === cur);
          out.push(
            makeLine("output", `Active model: ${meta ? `${meta.label} (${meta.id})` : cur}`)
          );
        } else {
          const match = AVAILABLE_MODELS.find(
            (m) =>
              m.id.toLowerCase() === arg.toLowerCase() ||
              m.label.toLowerCase().includes(arg.toLowerCase())
          );
          if (!match) {
            out.push(
              makeLine("error", `Unknown model "${arg}". Run \`models\` to list valid IDs.`)
            );
          } else {
            setSelectedModel(match.id);
            onLog(`model: switched to ${match.id}`);
            out.push(makeLine("success", `Switched to ${match.label} (${match.id})`));
          }
        }
        break;
      }

      case "chats": {
        const list = loadSessions();
        if (!list.length) out.push(makeLine("muted", "No saved chats."));
        else
          list
            .slice(0, 12)
            .forEach((s) =>
              out.push(
                makeLine("output", `  ${s.id.slice(0, 8)}  ${s.title} (${s.messages.length})`)
              )
            );
        break;
      }

      case "notebooks": {
        const list = listNotebooks();
        if (!list.length) out.push(makeLine("muted", "No notebooks yet."));
        else
          list.forEach((n) =>
            out.push(makeLine("output", `  ${n.id.slice(0, 8)}  ${n.title}`))
          );
        break;
      }

      case "gems":
        listGems().forEach((g) =>
          out.push(makeLine("output", `  • ${g.name} — ${g.role}`))
        );
        break;

      case "scheduled": {
        const list = listScheduledTasks();
        if (!list.length) out.push(makeLine("muted", "No scheduled prompts."));
        else
          list.forEach((t) =>
            out.push(
              makeLine("output", `  [${t.enabled ? "ON" : "OFF"}] ${t.title} (${t.cadence} ${t.time})`)
            )
          );
        break;
      }

      case "new": {
        const sub = (parts[1] || "").toLowerCase();
        if (sub === "chat") {
          const s = createSession();
          setActiveSessionId(s.id);
          onWorkspaceChange?.();
          onLog(`chat: created ${s.id.slice(0, 8)}`);
          out.push(makeLine("success", `Created chat ${s.id.slice(0, 8)}`));
          navigate("/chat");
        } else if (sub === "notebook") {
          const title = parts.slice(2).join(" ").trim() || "Untitled notebook";
          const nb = createNotebook(title);
          onWorkspaceChange?.();
          onLog(`notebook: created "${nb.title}"`);
          out.push(makeLine("success", `Created notebook "${nb.title}"`));
          navigate(`/notebooks/${nb.id}`);
        } else {
          out.push(makeLine("error", "Usage: new chat | new notebook <title>"));
        }
        break;
      }

      case "ask":
        if (!arg) {
          out.push(makeLine("error", "Usage: ask <prompt>"));
        } else {
          const s = createSession();
          setActiveSessionId(s.id);
          onWorkspaceChange?.();
          onLog(`chat: asked "${arg.slice(0, 44)}"`);
          out.push(makeLine("success", "Sending to Dipa Chat…"));
          navigate("/chat", { state: { initialPrompt: arg } });
        }
        break;

      case "goto": {
        const path = ROUTE_MAP[arg.toLowerCase()];
        if (!path) {
          out.push(
            makeLine("error", `Unknown page "${arg}". Options: ${Object.keys(ROUTE_MAP).join(", ")}`)
          );
        } else {
          navigate(path);
          onLog(`nav: ${path}`);
          out.push(makeLine("success", `Opened ${path}`));
        }
        break;
      }

      case "theme":
        if (!arg) {
          out.push(makeLine("output", `Current theme: ${getPreferences().theme}`));
        } else if (["light", "dark", "system"].includes(arg.toLowerCase())) {
          const next = arg.toLowerCase() as Theme;
          updatePreferences({ theme: next });
          onLog(`theme: ${next}`);
          out.push(makeLine("success", `Theme set to ${next}`));
        } else {
          out.push(makeLine("error", "Usage: theme [light|dark|system]"));
        }
        break;

      case "status":
        out.push(
          makeLine("accent", "Workspace Status"),
          makeLine("output", `  Bridge       : ${bridgeStatus}`),
          makeLine("output", `  Active model : ${getSelectedModel()}`),
          makeLine("output", `  Theme        : ${getPreferences().theme}`),
          makeLine("output", `  Chats        : ${loadSessions().length}`),
          makeLine("output", `  Notebooks    : ${listNotebooks().length}`)
        );
        break;

      default:
        if (LOCAL_TOOL_HINTS.has(cmd)) {
          out.push(
            makeLine("error", `\`${cmd}\` requires a connected local machine bridge.`),
            makeLine(
              "muted",
              "Browsers cannot run local OS tools directly. Start `node scripts/dipa-terminal-bridge.mjs` on your machine, then run `bridge` or click the plug icon above."
            )
          );
        } else {
          out.push(
            makeLine("error", `command not found: ${cmd}`),
            makeLine("muted", "Type `help` for workspace commands or `bridge` to connect your local shell.")
          );
        }
        break;
    }

    appendLines(activeSession.id, [promptLine, ...out], trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runCommand(input);
      setInput("");
      setHistoryIndex(-1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const hist = activeSession.history;
      if (!hist.length) return;
      const nextIdx =
        historyIndex === -1 ? hist.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(hist[nextIdx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const hist = activeSession.history;
      if (historyIndex === -1) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= hist.length) {
        setHistoryIndex(-1);
        setInput("");
      } else {
        setHistoryIndex(nextIdx);
        setInput(hist[nextIdx]);
      }
    } else if (e.key === "Tab" && bridgeStatus !== "connected") {
      e.preventDefault();
      const prefix = input.trim().toLowerCase();
      if (!prefix) return;
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(prefix));
      if (match) setInput(match + " ");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      clearActive();
    } else if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "c" &&
      !window.getSelection()?.toString()
    ) {
      e.preventDefault();
      if (bridgeStatus === "connected" && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send("\x03");
      } else {
        appendLines(activeSession.id, [makeLine("muted", `${input}^C`)]);
      }
      setInput("");
    }
  };

  const user = getCurrentUser();
  const userLabel = (getPreferences().nickname || user?.name || "dipa")
    .toLowerCase()
    .replace(/\s+/g, "");

  return (
    <aside
      className="relative shrink-0 h-full bg-sidebar-background text-sidebar-foreground flex flex-col shadow-[-10px_0_28px_-14px_rgba(0,0,0,0.35)] z-30 max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:!w-[92vw]"
      style={{ width: maximized ? "68vw" : `${width}px`, fontFamily: "Calibri, Arial, sans-serif" }}
    >
      {/* Left-edge vertical drag resize handle */}
      <div
        onMouseDown={(e) => {
          draggingRef.current = { startX: e.clientX, startW: width };
          document.body.style.cursor = "col-resize";
        }}
        title="Drag to resize terminal"
        className="hidden md:block absolute -left-1 inset-y-0 w-2 cursor-col-resize z-20 group"
      >
        <div className="ml-1 h-full w-[2px] bg-transparent group-hover:bg-accent/60 transition-colors" />
      </div>

      {/* Header bar */}
      <div className="h-12 shrink-0 px-3 flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <TerminalIcon className="w-4 h-4 text-accent shrink-0" />
          <span className="text-[13px] font-semibold tracking-tight text-foreground truncate">
            Amineva
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium shrink-0",
              bridgeStatus === "connected"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : bridgeStatus === "connecting"
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : bridgeStatus === "error"
                ? "bg-destructive/15 text-destructive"
                : "bg-muted text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                bridgeStatus === "connected"
                  ? "bg-emerald-500"
                  : bridgeStatus === "connecting"
                  ? "bg-amber-500 animate-pulse"
                  : bridgeStatus === "error"
                  ? "bg-destructive"
                  : "bg-muted-foreground/70"
              )}
            />
            {bridgeStatus === "connected"
              ? "Local"
              : bridgeStatus === "connecting"
              ? "Connecting"
              : bridgeStatus === "error"
              ? "Offline"
              : "Workspace"}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowBridgePanel((v) => !v)}
            title="Connect local machine bridge" aria-label="Connect Amineva bridge"
            className={cn(
              "h-7 w-7 rounded-lg flex items-center justify-center transition-colors",
              showBridgePanel || bridgeStatus === "connected"
                ? "text-accent bg-sidebar-accent"
                : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
            )}
          >
            {bridgeStatus === "connected" ? (
              <PlugZap className="w-3.5 h-3.5" />
            ) : (
              <Plug className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={addSession}
            title="New terminal tab"
            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={clearActive}
            title="Clear terminal"
            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMaximized((v) => !v)}
            title={maximized ? "Restore width" : "Expand panel"}
            className="hidden md:flex h-7 w-7 rounded-lg items-center justify-center text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
          >
            {maximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close terminal (Ctrl+`)"
            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact tab strip */}
      <div className="px-2.5 pb-1.5 flex items-center gap-1 overflow-x-auto select-none shrink-0">
        {sessions.map((s) => {
          const active = tab === "terminal" && s.id === activeSession.id;
          return (
            <div
              key={s.id}
              onClick={() => {
                if (s.id !== activeSession.id && wsRef.current) disconnectBridge();
                setTab("terminal");
                setActiveId(s.id);
              }}
              className={cn(
                "group flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-[Calibri] cursor-pointer transition-colors shrink-0",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <span>{s.name}</span>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeSession(s.id);
                  }}
                  className="opacity-60 hover:opacity-100 hover:text-destructive"
                  title="Close tab"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setTab("output")}
          className={cn(
            "px-2.5 py-1 rounded-lg text-[11px] font-[Calibri] transition-colors shrink-0",
            tab === "output"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          )}
        >
          output
        </button>
      </div>

      {/* Optional inline Local Machine Bridge setup card */}
      {showBridgePanel && (
        <div className="mx-2.5 mb-2 p-3 rounded-xl bg-card/80 shadow-sm space-y-2.5 text-xs shrink-0">
          <div className="font-semibold text-foreground">
            Connect Amineva to your machine
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Run this private localhost bridge in your project folder to execute real{" "}
            <code className="font-[Calibri] text-foreground">git</code>,{" "}
            <code className="font-[Calibri] text-foreground">gh</code>,{" "}
            <code className="font-[Calibri] text-foreground">code</code>, and{" "}
            <code className="font-[Calibri] text-foreground">npm</code> commands here:
          </p>
          <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/70 px-2.5 py-1.5 font-[Calibri] text-[11px]">
            <span className="truncate">node scripts/dipa-terminal-bridge.mjs</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText("node scripts/dipa-terminal-bridge.mjs");
                toast.success("Command copied");
              }}
              className="text-muted-foreground hover:text-foreground shrink-0"
              title="Copy command"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">PowerShell requires PowerShell installed; Ubuntu uses WSL on Windows. Interactive editors and password prompts need your system terminal.</p>
          <Select value={shell} onValueChange={setShell} disabled={bridgeStatus === "connected" || bridgeStatus === "connecting"}>
            <SelectTrigger aria-label="Amineva shell"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="default">System shell</SelectItem><SelectItem value="powershell">PowerShell</SelectItem><SelectItem value="bash">Bash</SelectItem><SelectItem value="ubuntu">Ubuntu / WSL</SelectItem></SelectContent>
          </Select>
          <div className="flex items-center gap-1.5">
            <input
              aria-label="Amineva bridge URL"
              type="password"
              value={bridgeUrl}
              onChange={(e) => setBridgeUrl(e.target.value)}
              placeholder="ws://127.0.0.1:7681?token=..."
              className="flex-1 min-w-0 rounded-lg bg-muted/70 px-2.5 py-1.5 text-[11px] font-[Calibri] outline-none text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-accent"
            />
            {bridgeStatus === "connected" ? (
              <button
                type="button"
                onClick={disconnectBridge}
                className="px-2.5 py-1.5 rounded-lg bg-destructive/15 text-destructive text-[11px] font-medium shrink-0 hover:bg-destructive/25 transition-colors"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => connectBridge()}
                className="px-2.5 py-1.5 rounded-lg bg-accent text-accent-foreground text-[11px] font-medium shrink-0 hover:opacity-90 transition-opacity"
              >
                Connect
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main vertical console body */}
      {tab === "terminal" ? (
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          className="flex-1 overflow-y-auto chat-scroll px-3.5 py-2 font-[Calibri] text-[12.5px] leading-[1.6] cursor-text"
        >
          {activeSession.lines.map((line) => (
            <div
              key={line.id}
              className={cn(
                "whitespace-pre-wrap break-words",
                line.kind === "input" && "text-foreground font-medium",
                line.kind === "output" && "text-foreground/85",
                line.kind === "muted" && "text-muted-foreground",
                line.kind === "error" && "text-destructive",
                line.kind === "accent" && "text-accent font-semibold",
                line.kind === "success" && "text-emerald-600 dark:text-emerald-400"
              )}
            >
              {line.text}
            </div>
          ))}

          {/* Active prompt line */}
          <div className="flex items-center gap-1.5 mt-1 pb-2">
            {bridgeStatus === "connected" ? (
              <span className="text-emerald-500 font-semibold shrink-0 flex items-center">
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            ) : (
              <span className="text-accent font-semibold shrink-0 flex items-center gap-0.5 text-[12px]">
                <ChevronRight className="w-3 h-3" />
                {userLabel}$
              </span>
            )}
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Amineva command"
              spellCheck={false}
              autoComplete="off"
              placeholder={
                bridgeStatus === "connected"
                  ? "Type a local shell command…"
                  : "Type a command (`help`)"
              }
              className="flex-1 min-w-0 bg-transparent outline-none text-foreground font-[Calibri] text-[12.5px] placeholder:text-muted-foreground/60 caret-accent"
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto chat-scroll px-3.5 py-2 font-[Calibri] text-[11.5px] leading-relaxed space-y-1">
          {activityLogs.length === 0 ? (
            <div className="text-muted-foreground">No workspace output yet.</div>
          ) : (
            activityLogs.map((entry, idx) => (
              <div key={idx} className="text-muted-foreground break-words">
                {entry}
              </div>
            ))
          )}
        </div>
      )}

      {/* Subtle bottom status bar */}
      <div className="h-7 shrink-0 px-3 flex items-center justify-between text-[10.5px] font-[Calibri] text-muted-foreground select-none bg-background/40">
        <span className="truncate">
          {bridgeStatus === "connected" ? "shell: local bridge" : `model: ${getSelectedModel()}`}
        </span>
        <span className="shrink-0">Ctrl+`</span>
      </div>
    </aside>
  );
}
