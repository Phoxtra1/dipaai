import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  SquarePen,
  LayoutGrid,
  Image as ImageIcon,
  Clock,
  Hexagon,
  MoreHorizontal,
  Plus,
  Download,
  Sparkles,
  Menu,
  X,
  Bot,
  Columns3,
  Key,
  BookMarked,
  Settings,
  NotebookPen,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DipaIcon } from "@/components/DipaIcon";
import { SettingsMenuPopover } from "@/components/SettingsMenuPopover";
import { SettingsDialogs, type SettingsDialogId } from "@/components/SettingsDialogs";
import { DipaTerminalPanel } from "@/components/DipaTerminalPanel";
import { getCurrentUser } from "@/services/authFrontendService";
import {
  createSession,
  loadSessions,
  setActiveSessionId,
  deleteSession,
  type ChatSession,
} from "@/services/chatSessionService";
import {
  getPreferences,
  applyTheme,
  type Preferences,
} from "@/services/settingsService";
import {
  listNotebooks,
  createNotebook,
  getAvatarClass,
  type Notebook,
} from "@/services/workspaceService";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const SIDEBAR_COLLAPSED_KEY = "dipa_sidebar_collapsed";

interface DipaAppShellProps {
  children: React.ReactNode;
  headerLeft?: React.ReactNode;
  onNewChat?: () => void;
  sessionsOverride?: ChatSession[];
  activeSessionId?: string | null;
  onSelectSession?: (id: string) => void;
  onDeleteSession?: (id: string) => void;
  showTopRightActions?: boolean;
  className?: string;
}

export function DipaAppShell({
  children,
  headerLeft,
  onNewChat,
  sessionsOverride,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  showTopRightActions = true,
  className,
}: DipaAppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getCurrentUser();

  const [prefs, setPrefs] = useState<Preferences>(getPreferences);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState<SettingsDialogId>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notebooks, setNotebooks] = useState<Notebook[]>(listNotebooks);
  const [newNbOpen, setNewNbOpen] = useState(false);
  const [newNbTitle, setNewNbTitle] = useState("");
  const [newNbDesc, setNewNbDesc] = useState("");
  const [localSessions, setLocalSessions] = useState<ChatSession[]>(loadSessions);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [activityLogs, setActivityLogs] = useState<string[]>(() => [
    `[${new Date().toLocaleTimeString()}] Dipa workspace ready`,
  ]);

  const sessions = sessionsOverride ?? localSessions;

  const addLog = useCallback((message: string) => {
    setActivityLogs((prev) =>
      [...prev, `[${new Date().toLocaleTimeString()}] ${message}`].slice(-120)
    );
  }, []);

  const refreshWorkspace = useCallback(() => {
    setNotebooks(listNotebooks());
    if (!sessionsOverride) setLocalSessions(loadSessions());
  }, [sessionsOverride]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    applyTheme(prefs.theme);
  }, [prefs.theme]);

  // Refresh notebooks/sessions when route changes
  useEffect(() => {
    refreshWorkspace();
    setMobileOpen(false);
    addLog(`route: ${location.pathname}`);
  }, [location.pathname, refreshWorkspace, addLog]);

  // Global keyboard shortcuts: Ctrl+/, Ctrl+K, Ctrl+`
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setOpenDialog("shortcuts");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        refreshWorkspace();
        setSearchOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "`") {
        e.preventDefault();
        setTerminalOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [refreshWorkspace]);

  const displayName = prefs.nickname?.trim() || user?.name || "User";
  const initials = displayName.slice(0, 2).toUpperCase();

  const handleNewChat = () => {
    setMobileOpen(false);
    if (onNewChat) {
      onNewChat();
      addLog("chat: started new session");
      return;
    }
    const s = createSession();
    setActiveSessionId(s.id);
    setLocalSessions(loadSessions());
    addLog("chat: started new session");
    navigate("/chat");
  };

  const handleOpenChat = (id: string) => {
    setMobileOpen(false);
    if (onSelectSession) {
      onSelectSession(id);
      return;
    }
    setActiveSessionId(id);
    navigate("/chat");
  };

  const handleRemoveChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (onDeleteSession) {
      onDeleteSession(id);
      return;
    }
    deleteSession(id);
    setLocalSessions(loadSessions());
    addLog("chat: deleted session");
    toast.success("Chat deleted");
  };

  const handleCreateNotebook = () => {
    const title = newNbTitle.trim();
    if (!title) {
      toast.error("Please enter a notebook title");
      return;
    }
    const nb = createNotebook(title, newNbDesc);
    setNotebooks(listNotebooks());
    setNewNbTitle("");
    setNewNbDesc("");
    setNewNbOpen(false);
    addLog(`notebook: created "${nb.title}"`);
    navigate(`/notebooks/${nb.id}`);
  };

  const filteredSessions = searchQuery.trim()
    ? sessions.filter((s) =>
        s.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : sessions.slice(0, 6);

  const filteredNotebooks = searchQuery.trim()
    ? notebooks.filter((n) =>
        n.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notebooks.slice(0, 4);

  const navItems = [
    { label: "New chat", icon: SquarePen, onClick: handleNewChat, active: false },
    {
      label: "Library",
      icon: LayoutGrid,
      path: "/library",
      active: location.pathname === "/library",
    },
    {
      label: "Images",
      icon: ImageIcon,
      path: "/images",
      active: location.pathname === "/images",
    },
    {
      label: "Scheduled",
      icon: Clock,
      path: "/scheduled",
      active: location.pathname === "/scheduled",
    },
    {
      label: "Customize",
      icon: Hexagon,
      path: "/customize",
      active: location.pathname === "/customize",
    },
  ];

  const renderSidebar = (isCollapsed: boolean, isMobile = false) => (
    <div
      className={cn(
        "flex flex-col h-full bg-sidebar-background text-sidebar-foreground border-r border-sidebar-border select-none transition-[width] duration-200 ease-out",
        isCollapsed && !isMobile ? "w-[60px]" : "w-[248px]"
      )}
    >
      {/* Brand + Collapse / Search */}
      <div
        className={cn(
          "flex items-center pt-3.5 pb-2.5",
          isCollapsed && !isMobile
            ? "flex-col gap-2 px-1.5"
            : "justify-between px-3.5"
        )}
      >
        {isCollapsed && !isMobile ? (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="hover:opacity-90 transition-opacity"
                  aria-label="Dipa Home"
                >
                  <DipaIcon src="/dipa-icon.png" size="sm" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Dipa</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={toggleCollapsed}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    refreshWorkspace();
                    setSearchOpen(true);
                  }}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                  aria-label="Search"
                >
                  <Search className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Search (Ctrl+K)</TooltipContent>
            </Tooltip>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2.5 hover:opacity-90 transition-opacity min-w-0"
            >
              <DipaIcon src="/dipa-icon.png" size="sm" />
              <span className="text-[17px] font-semibold tracking-tight text-foreground truncate">
                Dipa
              </span>
            </button>
            <div className="flex items-center gap-0.5 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  refreshWorkspace();
                  setSearchOpen(true);
                }}
                title="Search (Ctrl+K)"
                className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
              >
                <Search className="w-4 h-4" />
              </Button>
              {!isMobile ? (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={toggleCollapsed}
                  title="Collapse sidebar"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setMobileOpen(false)}
                  className="h-8 w-8 rounded-lg text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Scrollable Navigation */}
      <div
        className={cn(
          "flex-1 overflow-y-auto chat-scroll pb-3",
          isCollapsed && !isMobile ? "px-1.5 space-y-1.5" : "px-2.5 space-y-5"
        )}
      >
        {/* Primary nav */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const button = (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.onClick) item.onClick();
                  else if (item.path) navigate(item.path);
                }}
                className={cn(
                  "flex items-center rounded-xl text-[13.5px] font-medium transition-colors",
                  isCollapsed && !isMobile
                    ? "w-full h-9 justify-center"
                    : "w-full gap-3 px-3 py-2 text-left",
                  item.active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                )}
                aria-label={item.label}
              >
                <Icon className="w-[17px] h-[17px] shrink-0 opacity-85" />
                {!(isCollapsed && !isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );

            return isCollapsed && !isMobile ? (
              <Tooltip key={item.label}>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            ) : (
              button
            );
          })}

          {/* More overflow menu */}
          <Popover open={moreOpen} onOpenChange={setMoreOpen}>
            {isCollapsed && !isMobile ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="More"
                      className="w-full h-9 flex items-center justify-center rounded-xl text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground transition-colors"
                    >
                      <MoreHorizontal className="w-[17px] h-[17px] shrink-0 opacity-85" />
                    </button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="right">More</TooltipContent>
              </Tooltip>
            ) : (
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground transition-colors text-left"
                >
                  <MoreHorizontal className="w-[17px] h-[17px] shrink-0 opacity-85" />
                  <span>More</span>
                </button>
              </PopoverTrigger>
            )}
            <PopoverContent
              side="right"
              align="start"
              sideOffset={8}
              className="w-52 p-1.5 rounded-2xl bg-popover border-0 shadow-2xl"
            >
              <MoreItem
                icon={Bot}
                label="Dipa Coder"
                onClick={() => {
                  setMoreOpen(false);
                  navigate("/dipa");
                }}
              />
              <MoreItem
                icon={Columns3}
                label="Compare Models"
                onClick={() => {
                  setMoreOpen(false);
                  navigate("/compare");
                }}
              />
              <MoreItem
                icon={BookMarked}
                label="Saved Runs"
                onClick={() => {
                  setMoreOpen(false);
                  navigate("/saved-runs");
                }}
              />
              <MoreItem
                icon={Key}
                label="Dipa AI API"
                onClick={() => {
                  setMoreOpen(false);
                  navigate("/developer");
                }}
              />
              <div className="my-1.5" />
              <MoreItem
                icon={Settings}
                label="Settings"
                onClick={() => {
                  setMoreOpen(false);
                  navigate("/settings");
                }}
              />
            </PopoverContent>
          </Popover>

          {/* Terminal toggle item in sidebar */}
          {isCollapsed && !isMobile ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setTerminalOpen((v) => !v)}
                  aria-label="Terminal"
                  className={cn(
                    "w-full h-9 flex items-center justify-center rounded-xl transition-colors",
                    terminalOpen
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Terminal className="w-[17px] h-[17px] shrink-0 opacity-85" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Terminal (Ctrl+`)</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setTerminalOpen((v) => !v)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium transition-colors text-left",
                terminalOpen
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
              )}
            >
              <Terminal className="w-[17px] h-[17px] shrink-0 opacity-85" />
              <span>Terminal</span>
            </button>
          )}
        </nav>

        {/* Notebooks section */}
        {isCollapsed && !isMobile ? (
          <div className="space-y-0.5 pt-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setNewNbOpen(true)}
                  aria-label="New notebook"
                  className="w-full h-9 flex items-center justify-center rounded-xl text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground transition-colors"
                >
                  <Plus className="w-[17px] h-[17px] shrink-0 opacity-85" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">New notebook</TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="px-3 text-[11px] font-medium text-muted-foreground">
              Notebooks
            </div>
            <button
              type="button"
              onClick={() => setNewNbOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground transition-colors text-left"
            >
              <Plus className="w-[17px] h-[17px] shrink-0 opacity-85" />
              <span>New notebook</span>
            </button>
            {notebooks.length > 0 && (
              <div className="space-y-0.5 pt-0.5">
                {notebooks.slice(0, 6).map((nb) => {
                  const isActive = location.pathname === `/notebooks/${nb.id}`;
                  return (
                    <button
                      key={nb.id}
                      type="button"
                      onClick={() => navigate(`/notebooks/${nb.id}`)}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] transition-colors text-left",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <NotebookPen className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{nb.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Recent chats section (hidden when collapsed) */}
        {!(isCollapsed && !isMobile) && sessions.length > 0 && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setChatsExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>Recent</span>
              {chatsExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
            {chatsExpanded && (
              <div className="space-y-0.5">
                {sessions.slice(0, 10).map((s) => {
                  const isActive =
                    location.pathname === "/chat" && activeSessionId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleOpenChat(s.id)}
                      className={cn(
                        "w-full group flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12.5px] transition-colors text-left",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      <span className="flex-1 truncate">{s.title}</span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => handleRemoveChat(e, s.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            handleRemoveChat(e as any, s.id);
                          }
                        }}
                        title="Delete chat"
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-destructive transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom account trigger → Settings dialogue list */}
      <div className={cn(isCollapsed && !isMobile ? "p-1.5" : "p-2.5")}>
        <SettingsMenuPopover
          open={settingsMenuOpen}
          onOpenChange={setSettingsMenuOpen}
          onOpenDialog={setOpenDialog}
          onPrefsChanged={(next) => {
            setPrefs(next);
            addLog(`theme: ${next.theme}`);
          }}
          side="right"
          align="end"
        >
          <button
            type="button"
            className={cn(
              "w-full flex items-center rounded-xl transition-colors",
              isCollapsed && !isMobile
                ? "h-10 justify-center"
                : "gap-2.5 px-2.5 py-2 text-left",
              settingsMenuOpen
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "hover:bg-sidebar-accent/70"
            )}
            title="Account & Settings"
          >
            <div
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0",
                getAvatarClass(prefs.avatarStyle)
              )}
            >
              {initials}
            </div>
            {!(isCollapsed && !isMobile) && (
              <>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate text-foreground">
                    {displayName}
                  </div>
                </div>
                <Settings className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              </>
            )}
          </button>
        </SettingsMenuPopover>
      </div>
    </div>
  );

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar — the ONLY border separating nav panel from main workspace */}
      <aside className="hidden md:flex shrink-0 h-full">
        {renderSidebar(collapsed, false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 md:hidden shadow-2xl">
            {renderSidebar(false, true)}
          </aside>
        </>
      )}

      {/* Main canvas */}
      <div
        className={cn(
          "flex-1 min-w-0 flex flex-col relative h-full overflow-hidden bg-background",
          className
        )}
      >
        {/* Subtle floating header */}
        <header className="h-14 shrink-0 px-4 flex items-center justify-between gap-3 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setMobileOpen(true)}
              className="h-9 w-9 rounded-full md:hidden shrink-0"
              title="Open menu"
            >
              <Menu className="w-5 h-5" />
            </Button>
            {headerLeft}
          </div>

          {showTopRightActions && (
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant={terminalOpen ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setTerminalOpen((v) => !v)}
                title="Toggle Terminal (Ctrl+`)"
                className="rounded-full h-9 w-9 text-muted-foreground hover:text-foreground"
              >
                <Terminal className="w-4 h-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setOpenDialog("get-app")}
                className="rounded-full h-9 px-3.5 text-xs font-medium gap-1.5 hidden sm:inline-flex"
              >
                <Download className="w-3.5 h-3.5" />
                Get app
              </Button>
              <Button
                size="sm"
                onClick={() => setOpenDialog("upgrade")}
                className="rounded-full h-9 px-4 text-xs font-medium gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Upgrade
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleNewChat}
                title="New chat"
                className="rounded-full h-9 w-9 text-muted-foreground hover:text-foreground"
              >
                <SquarePen className="w-4 h-4" />
              </Button>
            </div>
          )}
        </header>

        {/* Active page content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Antigravity-style bottom Terminal panel */}
        <DipaTerminalPanel
          open={terminalOpen}
          onClose={() => setTerminalOpen(false)}
          activityLogs={activityLogs}
          onLog={addLog}
          onWorkspaceChange={refreshWorkspace}
        />
      </div>

      {/* Settings Dialogs */}
      <SettingsDialogs
        openDialog={openDialog}
        onClose={() => setOpenDialog(null)}
        onPrefsChanged={(next) => {
          setPrefs(next);
          addLog("preferences updated");
        }}
      />

      {/* Search Dialog (Ctrl+K) */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-popover border-0 shadow-2xl p-0 overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 bg-muted/40">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats and notebooks…"
              autoFocus
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground text-foreground"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2 space-y-3">
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                Chats
              </div>
              {filteredSessions.length === 0 ? (
                <div className="px-2.5 py-3 text-xs text-muted-foreground">
                  No matching chats.
                </div>
              ) : (
                filteredSessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      handleOpenChat(s.id);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm hover:bg-muted transition-colors text-left"
                  >
                    <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate flex-1">{s.title}</span>
                  </button>
                ))
              )}
            </div>
            {filteredNotebooks.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  Notebooks
                </div>
                {filteredNotebooks.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      navigate(`/notebooks/${n.id}`);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm hover:bg-muted transition-colors text-left"
                  >
                    <NotebookPen className="w-4 h-4 text-accent shrink-0" />
                    <span className="truncate flex-1">{n.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* New Notebook Dialog */}
      <Dialog open={newNbOpen} onOpenChange={setNewNbOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>New notebook</DialogTitle>
            <DialogDescription>
              Create a dedicated space for notes, research, and Dipa prompts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              value={newNbTitle}
              onChange={(e) => setNewNbTitle(e.target.value)}
              placeholder="Notebook title"
              className="rounded-xl bg-muted/60 border-0 focus-visible:ring-1"
              onKeyDown={(e) => e.key === "Enter" && handleCreateNotebook()}
              autoFocus
            />
            <Input
              value={newNbDesc}
              onChange={(e) => setNewNbDesc(e.target.value)}
              placeholder="Optional description"
              className="rounded-xl bg-muted/60 border-0 focus-visible:ring-1"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl border-0 bg-muted/60" onClick={() => setNewNbOpen(false)}>
              Cancel
            </Button>
            <Button className="rounded-xl" onClick={handleCreateNotebook}>
              Create notebook
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MoreItem({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Bot;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-foreground/90 hover:bg-muted hover:text-foreground transition-colors text-left"
    >
      <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
      <span>{label}</span>
    </button>
  );
}
