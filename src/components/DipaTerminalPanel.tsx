import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Terminal as TerminalIcon,
  Plus,
  Trash2,
  X,
  Maximize2,
  Minimize2,
  ChevronRight,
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
import { cn } from "@/lib/utils";

type PanelTab = "terminal" | "output" | "problems";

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
];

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
    name: `dipa-${index}`,
    cwd: "~/workspace",
    history: [],
    lines: [
      makeLine("accent", "Dipa Interactive Terminal · Amineva Workspace"),
      makeLine("muted", "Built-in browser shell. Type `help` for available commands."),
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
  const [activeId, setActiveId] = useState<string>(() => "");
  const [input, setInput] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [height, setHeight] = useState<number>(240);
  const [maximized, setMaximized] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ startY: number; startH: number } | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeId) ?? sessions[0];

  useEffect(() => {
    if (!activeId && sessions[0]) setActiveId(sessions[0].id);
  }, [activeId, sessions]);

  useEffect(() => {
    if (open && tab === "terminal") {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, tab, activeSession?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.lines.length, activityLogs.length, tab, open]);

  // Drag resize handlers
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const delta = draggingRef.current.startY - e.clientY;
      const maxH = Math.round(window.innerHeight * 0.65);
      setHeight(Math.max(150, Math.min(maxH, draggingRef.current.startH + delta)));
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

  const appendLines = (sessionId: string, newLines: TerminalLine[], cmd?: string) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          lines: [...s.lines, ...newLines].slice(-400),
          history: cmd ? [...s.history, cmd].slice(-100) : s.history,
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
    const next = createTerminalSession(sessions.length + 1);
    setSessions((prev) => [...prev, next]);
    setActiveId(next.id);
    setTab("terminal");
    onLog(`terminal: opened session ${next.name}`);
  };

  const closeSession = (id: string) => {
    if (sessions.length === 1) {
      onClose();
      return;
    }
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSession.id === id) setActiveId(remaining[remaining.length - 1].id);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    const user = getCurrentUser();
    const prefs = getPreferences();
    const userLabel = (prefs.nickname || user?.name || "dipa").toLowerCase().replace(/\s+/g, "");
    const promptLine = makeLine("input", `${userLabel}@amineva:${activeSession.cwd}$ ${raw}`);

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
              ? { ...s, history: [...s.history, trimmed].slice(-100) }
              : s
          )
        );
        return;

      case "help":
        out.push(
          makeLine("accent", "Available commands:"),
          makeLine("output", "  help                  Show this help message"),
          makeLine("output", "  ls                    List workspace collections"),
          makeLine("output", "  models                List registered Di models"),
          makeLine("output", "  model [id]            Show or switch the active model"),
          makeLine("output", "  chats                 List saved conversations"),
          makeLine("output", "  notebooks             List workspace notebooks"),
          makeLine("output", "  gems                  List custom Dipa Gems"),
          makeLine("output", "  scheduled             List scheduled prompts"),
          makeLine("output", "  new chat              Create a new chat session"),
          makeLine("output", "  new notebook <title>  Create and open a notebook"),
          makeLine("output", "  ask <prompt>          Send a prompt straight to Dipa Chat"),
          makeLine("output", "  goto <page>           Navigate (home, chat, library, images, scheduled, customize, dipa, compare, developer, settings, api-keys)"),
          makeLine("output", "  theme [light|dark|system]  Show or switch theme"),
          makeLine("output", "  status                Show workspace summary"),
          makeLine("output", "  whoami | pwd | date | echo <text> | history | ver"),
          makeLine("output", "  clear                 Clear terminal output"),
          makeLine("muted", "Tip: Use ↑/↓ for history, Tab to autocomplete, Ctrl+` to toggle.")
        );
        break;

      case "ls":
        out.push(
          makeLine(
            "output",
            `chats/ (${loadSessions().length})   notebooks/ (${listNotebooks().length})   gems/ (${listGems().length})   scheduled/ (${listScheduledTasks().length})   models/ (${AVAILABLE_MODELS.length})`
          )
        );
        break;

      case "pwd":
        out.push(makeLine("output", `/home/${userLabel}/workspace`));
        break;

      case "whoami":
        out.push(makeLine("output", `${prefs.nickname || user?.name || "User"} (${user?.email || "local session"})`));
        break;

      case "date":
        out.push(makeLine("output", new Date().toString()));
        break;

      case "ver":
        out.push(makeLine("output", "Dipa Web Terminal v1.0 · Amineva Workspace"));
        break;

      case "echo":
        out.push(makeLine("output", arg));
        break;

      case "history":
        if (activeSession.history.length === 0) {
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
          out.push(makeLine(m.id === cur ? "success" : "output", `  ${marker} ${m.id.padEnd(15)} ${m.label} — ${m.tier}`));
        }
        break;
      }

      case "model": {
        if (!arg) {
          const cur = getSelectedModel();
          const meta = AVAILABLE_MODELS.find((m) => m.id === cur);
          out.push(makeLine("output", `Active model: ${meta ? `${meta.label} (${meta.id})` : cur}`));
        } else {
          const match = AVAILABLE_MODELS.find(
            (m) => m.id.toLowerCase() === arg.toLowerCase() || m.label.toLowerCase().includes(arg.toLowerCase())
          );
          if (!match) {
            out.push(makeLine("error", `Unknown model "${arg}". Run \`models\` to list valid IDs.`));
          } else {
            setSelectedModel(match.id);
            onLog(`model: switched to ${match.id}`);
            out.push(makeLine("success", `Switched active model to ${match.label} (${match.id})`));
          }
        }
        break;
      }

      case "chats": {
        const list = loadSessions();
        if (!list.length) out.push(makeLine("muted", "No saved chats."));
        else list.slice(0, 12).forEach((s) => out.push(makeLine("output", `  ${s.id.slice(0, 8)}  ${s.title} (${s.messages.length} msgs)`)));
        break;
      }

      case "notebooks": {
        const list = listNotebooks();
        if (!list.length) out.push(makeLine("muted", "No notebooks yet. Try: new notebook My Notes"));
        else list.forEach((n) => out.push(makeLine("output", `  ${n.id.slice(0, 8)}  ${n.title}`)));
        break;
      }

      case "gems": {
        listGems().forEach((g) => out.push(makeLine("output", `  • ${g.name} — ${g.role}`)));
        break;
      }

      case "scheduled": {
        const list = listScheduledTasks();
        if (!list.length) out.push(makeLine("muted", "No scheduled prompts."));
        else list.forEach((t) => out.push(makeLine("output", `  [${t.enabled ? "ON" : "OFF"}] ${t.title} (${t.cadence} ${t.time})`)));
        break;
      }

      case "new": {
        const sub = (parts[1] || "").toLowerCase();
        if (sub === "chat") {
          const s = createSession();
          setActiveSessionId(s.id);
          onWorkspaceChange?.();
          onLog(`chat: created session ${s.id.slice(0, 8)}`);
          out.push(makeLine("success", `Created new chat (${s.id.slice(0, 8)}) — opening /chat`));
          navigate("/chat");
        } else if (sub === "notebook") {
          const title = parts.slice(2).join(" ").trim() || "Untitled notebook";
          const nb = createNotebook(title);
          onWorkspaceChange?.();
          onLog(`notebook: created "${nb.title}"`);
          out.push(makeLine("success", `Created notebook "${nb.title}" — opening`));
          navigate(`/notebooks/${nb.id}`);
        } else {
          out.push(makeLine("error", "Usage: new chat | new notebook <title>"));
        }
        break;
      }

      case "ask": {
        if (!arg) {
          out.push(makeLine("error", "Usage: ask <prompt>"));
        } else {
          const s = createSession();
          setActiveSessionId(s.id);
          onWorkspaceChange?.();
          onLog(`chat: sent prompt "${arg.slice(0, 48)}"`);
          out.push(makeLine("success", "Sending prompt to Dipa Chat…"));
          navigate("/chat", { state: { initialPrompt: arg } });
        }
        break;
      }

      case "goto": {
        const target = arg.toLowerCase();
        const path = ROUTE_MAP[target];
        if (!path) {
          out.push(makeLine("error", `Unknown page "${arg}". Options: ${Object.keys(ROUTE_MAP).join(", ")}`));
        } else {
          navigate(path);
          onLog(`nav: ${path}`);
          out.push(makeLine("success", `Navigated to ${path}`));
        }
        break;
      }

      case "theme": {
        if (!arg) {
          out.push(makeLine("output", `Current theme: ${getPreferences().theme}`));
        } else if (["light", "dark", "system"].includes(arg.toLowerCase())) {
          const next = arg.toLowerCase() as Theme;
          updatePreferences({ theme: next });
          onLog(`theme: set to ${next}`);
          out.push(makeLine("success", `Theme set to ${next}`));
        } else {
          out.push(makeLine("error", "Usage: theme [light|dark|system]"));
        }
        break;
      }

      case "status":
        out.push(
          makeLine("accent", "Workspace Status"),
          makeLine("output", `  Active model : ${getSelectedModel()}`),
          makeLine("output", `  Theme        : ${getPreferences().theme}`),
          makeLine("output", `  Chats        : ${loadSessions().length}`),
          makeLine("output", `  Notebooks    : ${listNotebooks().length}`),
          makeLine("output", `  Gems         : ${listGems().length}`),
          makeLine("output", `  Scheduled    : ${listScheduledTasks().length}`)
        );
        break;

      default:
        out.push(
          makeLine("error", `command not found: ${cmd}`),
          makeLine("muted", "Note: This is Dipa's in-browser workspace terminal (not a host OS shell). Type `help` for available commands.")
        );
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
      const nextIdx = historyIndex === -1 ? hist.length - 1 : Math.max(0, historyIndex - 1);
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
    } else if (e.key === "Tab") {
      e.preventDefault();
      const prefix = input.trim().toLowerCase();
      if (!prefix) return;
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(prefix));
      if (match) setInput(match + " ");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      clearActive();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && !window.getSelection()?.toString()) {
      e.preventDefault();
      appendLines(activeSession.id, [makeLine("muted", `${input}^C`)]);
      setInput("");
    }
  };

  const user = getCurrentUser();
  const userLabel = (getPreferences().nickname || user?.name || "dipa").toLowerCase().replace(/\s+/g, "");

  return (
    <div
      className="relative shrink-0 bg-sidebar-background text-sidebar-foreground flex flex-col shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)]"
      style={{ height: maximized ? "62vh" : `${height}px` }}
    >
      {/* Invisible drag resize handle */}
      <div
        onMouseDown={(e) => {
          draggingRef.current = { startY: e.clientY, startH: height };
          document.body.style.cursor = "row-resize";
        }}
        title="Drag to resize terminal"
        className="absolute -top-1 inset-x-0 h-2 cursor-row-resize z-20 group"
      >
        <div className="mx-auto mt-1 h-[2px] w-full bg-transparent group-hover:bg-accent/60 transition-colors" />
      </div>

      {/* Antigravity-style panel header bar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-3 bg-sidebar-background/95 select-none">
        <div className="flex items-center gap-4 text-[11px] font-medium tracking-wider uppercase">
          {(
            [
              { id: "terminal", label: "Terminal" },
              { id: "output", label: "Output" },
              { id: "problems", label: "Problems" },
            ] as { id: PanelTab; label: string }[]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "h-9 flex items-center gap-1.5 transition-colors relative",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{t.label}</span>
                {t.id === "problems" && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-muted text-muted-foreground font-mono">
                    0
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] bg-accent rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={addSession}
            title="New terminal session"
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={clearActive}
            title="Clear terminal"
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMaximized((v) => !v)}
            title={maximized ? "Restore panel size" : "Maximize panel"}
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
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
            title="Close panel (Ctrl+`)"
            className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {tab === "terminal" && (
          <>
            {/* Terminal output & prompt */}
            <div
              ref={scrollRef}
              onClick={() => inputRef.current?.focus()}
              className="flex-1 overflow-y-auto chat-scroll px-4 py-2.5 font-mono text-[12.5px] leading-[1.55] cursor-text"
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

              {/* Active input prompt */}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-accent font-semibold shrink-0 flex items-center gap-0.5">
                  <ChevronRight className="w-3 h-3" />
                  {userLabel}@amineva
                </span>
                <span className="text-muted-foreground shrink-0">
                  {activeSession.cwd}$
                </span>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoComplete="off"
                  className="flex-1 min-w-0 bg-transparent outline-none text-foreground font-mono text-[12.5px] caret-accent"
                />
              </div>
            </div>

            {/* Right-side session switcher rail (just like Antigravity/VS Code) */}
            {sessions.length > 1 && (
              <div className="w-36 shrink-0 py-2 px-1.5 space-y-0.5 overflow-y-auto bg-background/40">
                {sessions.map((s) => {
                  const active = s.id === activeSession.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveId(s.id)}
                      className={cn(
                        "group flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[11px] font-mono cursor-pointer transition-colors",
                        active
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <TerminalIcon className="w-3 h-3 shrink-0" />
                        {s.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeSession(s.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === "output" && (
          <div className="flex-1 overflow-y-auto chat-scroll px-4 py-2.5 font-mono text-[12px] leading-relaxed space-y-0.5">
            {activityLogs.length === 0 ? (
              <div className="text-muted-foreground">No workspace output yet.</div>
            ) : (
              activityLogs.map((entry, idx) => (
                <div key={idx} className="text-muted-foreground">
                  {entry}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "problems" && (
          <div className="flex-1 flex items-center px-4 text-xs text-muted-foreground font-mono">
            No problems have been detected in the workspace.
          </div>
        )}
      </div>
    </div>
  );
}
