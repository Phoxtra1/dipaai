import { useState } from "react";
import {
  Plus, MessageSquare, MoreHorizontal, Pencil, Check, Trash2, Code2,
  KeyRound, SlidersHorizontal, GitCompareArrows, Bookmark, Sun, Moon, LogOut, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DipaIcon } from "@/components/DipaIcon";
import type { ChatSession } from "@/services/chatSessionService";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  userName: string;
  userEmail?: string;
  isDark: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onRename?: (id: string, newTitle: string) => void;
  onClose?: () => void;
  onCompare: () => void;
  onSavedRuns: () => void;
  onDeveloper: () => void;
  onApiKeys: () => void;
  onSettings: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

export function ChatSidebar({
  sessions, activeId, userName, userEmail, isDark, onSelect, onNew,
  onDelete, onDeleteAll, onRename, onClose, onCompare, onSavedRuns,
  onDeveloper, onApiKeys, onSettings, onToggleTheme, onSignOut,
}: ChatSidebarProps) {
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const startEditing = (session: ChatSession) => {
    setEditingId(session.id);
    setEditValue(session.title);
    setMenuOpenId(null);
  };

  const confirmEdit = () => {
    if (editingId && editValue.trim()) onRename?.(editingId, editValue.trim());
    setEditingId(null);
    setEditValue("");
  };

  const navItem = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent/60";
  const firstName = userName.trim().split(/\\s+/)[0] || "Account";

  return (
    <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar-background text-sidebar-foreground">
      <header className="flex h-16 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <DipaIcon src="/dipa-icon.png" size="sm" />
          <div>
            <div className="text-sm font-semibold leading-5">Dipa</div>
            <div className="text-[10px] text-muted-foreground">Amineva Intelligence</div>
          </div>
        </div>
        {onClose && (
          <Button size="icon" variant="ghost" onClick={onClose} title="Close navigation" className="h-8 w-8 rounded-lg md:hidden">
            <X className="h-4 w-4" />
          </Button>
        )}
      </header>

      <div className="px-3 pb-3">
        <Button onClick={onNew} className="h-10 w-full justify-start rounded-full px-4 text-sm">
          <Plus className="mr-2 h-4 w-4" /> New chat
        </Button>
      </div>

      <nav className="shrink-0 space-y-1 px-2 pb-3" aria-label="Main navigation">
        <button type="button" onClick={onCompare} className={navItem}>
          <GitCompareArrows className="h-4 w-4 text-muted-foreground" /> Compare models
        </button>
        <button type="button" onClick={onSavedRuns} className={navItem}>
          <Bookmark className="h-4 w-4 text-muted-foreground" /> Saved runs
        </button>
      </nav>

      <div className="mx-4 border-t border-sidebar-border" />

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3 chat-scroll">
        <div className="mb-2 flex items-center justify-between px-3">
          <h2 className="text-xs font-medium text-muted-foreground">Recent conversations</h2>
          {sessions.length > 0 && (
            <button type="button" onClick={onDeleteAll} className="text-[10px] text-muted-foreground hover:text-destructive">
              Clear
            </button>
          )}
        </div>
        {sessions.length === 0 ? (
          <p className="px-3 py-3 text-xs text-muted-foreground">Your conversations will appear here.</p>
        ) : (
          <ul className="space-y-0.5">
            {sessions.slice(0, 30).map((session) => (
              <li key={session.id} className="group relative">
                {editingId === session.id ? (
                  <div className="flex items-center gap-1 px-2 py-1">
                    <input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") confirmEdit();
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
                    />
                    <button type="button" onClick={confirmEdit} className="rounded p-1 hover:bg-muted" title="Save name">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className={cn(
                    "flex items-center rounded-lg transition-colors",
                    activeId === session.id ? "bg-sidebar-accent/70" : "hover:bg-sidebar-accent/40"
                  )}>
                    <button type="button" onClick={() => onSelect(session.id)} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate text-xs">{session.title || "New conversation"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuOpenId(menuOpenId === session.id ? null : session.id)}
                      className="mr-1 rounded p-1 text-muted-foreground opacity-0 hover:bg-muted group-hover:opacity-100 focus:opacity-100"
                      title="Conversation options"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {menuOpenId === session.id && (
                  <div className="absolute right-2 top-full z-50 mt-1 w-36 rounded-lg border border-border bg-card p-1 shadow-lg">
                    <button type="button" onClick={() => startEditing(session)} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs hover:bg-muted">
                      <Pencil className="h-3.5 w-3.5" /> Rename
                    </button>
                    <button type="button" onClick={() => { onDelete(session.id); setMenuOpenId(null); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-destructive hover:bg-muted">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mb-2 mt-5 px-3 text-xs font-medium text-muted-foreground">Developer</div>
        <button type="button" onClick={onDeveloper} className={navItem}>
          <Code2 className="h-4 w-4 text-muted-foreground" /> Developer playground
        </button>
        <button type="button" onClick={onApiKeys} className={navItem}>
          <KeyRound className="h-4 w-4 text-muted-foreground" /> API keys
        </button>
      </div>

      <div className="shrink-0 border-t border-sidebar-border p-2">
        <button type="button" onClick={onSettings} className={navItem}>
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" /> Settings
        </button>
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-xs text-muted-foreground">Appearance</span>
          <button type="button" onClick={onToggleTheme} className="rounded-lg p-2 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground" title={isDark ? "Switch to light theme" : "Switch to dark theme"}>
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <div className="mt-1 flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-sidebar-accent/40">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-foreground">
            {firstName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium">{userName || "Dipa account"}</div>
            <div className="truncate text-[10px] text-muted-foreground">{userEmail || "Signed in"}</div>
          </div>
          <button type="button" onClick={onSignOut} title="Sign out" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
