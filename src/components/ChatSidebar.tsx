import { useState } from "react";
import {
  Plus,
  Trash2,
  MessageSquare,
  MoreVertical,
  Settings,
  User,
  History,
  X,
  Pencil,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatSession } from "@/services/chatSessionService";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onRename?: (id: string, newTitle: string) => void;
  onClose?: () => void;
}

type SidebarView = "icons" | "history" | "settings";

export function ChatSidebar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onDeleteAll,
  onRename,
  onClose,
}: ChatSidebarProps) {
  const [view, setView] = useState<SidebarView>("icons");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const navigate = useNavigate();

  const toggleView = (v: SidebarView) => setView((cur) => (cur === v ? "icons" : v));

  const startEditing = (session: ChatSession) => {
    setEditingId(session.id);
    setEditValue(session.title);
    setMenuOpenId(null);
  };

  const confirmEdit = () => {
    if (editingId && editValue.trim()) {
      onRename?.(editingId, editValue.trim());
    }
    setEditingId(null);
    setEditValue("");
  };

  return (
    <aside className="flex h-full bg-sidebar-background text-sidebar-foreground border-r border-sidebar-border">
      {/* Icon rail */}
      <div className="flex flex-col items-center w-14 shrink-0 py-3 gap-1 border-r border-sidebar-border">
        <Button
          size="icon"
          variant="ghost"
          onClick={onNew}
          title="New chat"
          className="h-9 w-9 rounded-xl"
        >
          <Plus className="w-5 h-5" />
        </Button>

        <Button
          size="icon"
          variant={view === "history" ? "secondary" : "ghost"}
          onClick={() => toggleView("history")}
          title="Chat history"
          className="h-9 w-9 rounded-xl"
        >
          <History className="w-5 h-5" />
        </Button>

        <div className="flex-1" />

        <Button
          size="icon"
          variant="ghost"
          onClick={() => navigate("/settings")}
          title="Settings"
          className="h-9 w-9 rounded-xl"
        >
          <Settings className="w-5 h-5" />
        </Button>

        {onClose && (
          <Button
            size="icon"
            variant="ghost"
            onClick={onClose}
            title="Close"
            className="h-9 w-9 rounded-xl md:hidden"
          >
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* Expandable panel */}
      {view !== "icons" && (
        <div className="w-56 flex flex-col overflow-hidden bg-sidebar-background animate-in slide-in-from-left-2 duration-200">
          {view === "history" && (
            <>
              <div className="px-3 py-3 border-b border-sidebar-border">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Chat History
                </h2>
              </div>
              <div className="flex-1 overflow-y-auto chat-scroll">
                {sessions.length === 0 ? (
                  <div className="p-4 text-xs text-muted-foreground text-center">
                    No conversations yet.
                  </div>
                ) : (
                  <ul className="p-1.5 space-y-0.5">
                    {sessions.map((session) => (
                      <li key={session.id} className="relative">
                        {editingId === session.id ? (
                          <div className="flex items-center gap-1 px-2 py-1.5">
                            <input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") confirmEdit();
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              autoFocus
                              className="flex-1 text-xs bg-muted rounded-md px-2 py-1 border border-border focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
                            />
                            <button
                              onClick={confirmEdit}
                              className="p-1 rounded hover:bg-sidebar-accent transition-colors"
                              title="Confirm"
                            >
                              <Check className="w-3.5 h-3.5 text-primary" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => onSelect(session.id)}
                            className={cn(
                              "w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-sm transition-colors group",
                              activeId === session.id
                                ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                                : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
                            )}
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
                            <span className="flex-1 truncate text-xs">{session.title}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpenId(menuOpenId === session.id ? null : session.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 shrink-0 p-0.5 rounded hover:bg-sidebar-accent transition-opacity"
                              title="Options"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </button>
                        )}

                        {menuOpenId === session.id && (
                          <div className="absolute right-2 top-full z-50 mt-1 w-36 rounded-xl border border-border bg-card shadow-xl py-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditing(session);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted rounded-lg mx-auto transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Rename
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDelete(session.id);
                                setMenuOpenId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-destructive hover:bg-muted rounded-lg mx-auto transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete chat
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {sessions.length > 0 && (
                <div className="p-2 border-t border-sidebar-border">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onDeleteAll}
                    className="w-full text-xs text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Clear all
                  </Button>
                </div>
              )}
            </>
          )}

          {view === "settings" && (
            <>
              <div className="px-3 py-3 border-b border-sidebar-border">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Settings
                </h2>
              </div>
              <div className="flex-1 p-3 space-y-2">
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground">
                  <User className="w-4 h-4 opacity-60" />
                  <div className="text-left">
                    <div className="font-medium text-xs">Profile</div>
                    <div className="text-[11px] text-muted-foreground">Account & preferences</div>
                  </div>
                </button>
                <div className="px-3 py-3 text-xs text-muted-foreground leading-relaxed">
                  Sign in to save chats across devices and customize your experience.
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
