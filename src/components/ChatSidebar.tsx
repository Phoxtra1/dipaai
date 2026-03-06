import { Plus, Trash2, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatSession } from "@/services/chatSessionService";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onClose?: () => void;
}

export function ChatSidebar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onDeleteAll,
  onClose,
}: ChatSidebarProps) {
  return (
    <aside className="flex flex-col h-full bg-sidebar-background text-sidebar-foreground border-r border-sidebar-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-sidebar-border">
        <h2 className="text-sm font-semibold">Chat History</h2>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={onNew} title="New chat" className="h-7 w-7 rounded-lg">
            <Plus className="w-4 h-4" />
          </Button>
          {onClose && (
            <Button size="icon" variant="ghost" onClick={onClose} title="Close sidebar" className="h-7 w-7 rounded-lg md:hidden">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Session List */}
      <div className="flex-1 overflow-y-auto chat-scroll">
        {sessions.length === 0 ? (
          <div className="p-4 text-xs text-muted-foreground text-center">
            No conversations yet. Start a new chat!
          </div>
        ) : (
          <ul className="p-2 space-y-1">
            {sessions.map((session) => (
              <li key={session.id}>
                <button
                  onClick={() => onSelect(session.id)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left text-sm transition-colors group",
                    activeId === session.id
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
                  )}
                >
                  <MessageSquare className="w-4 h-4 shrink-0 opacity-60" />
                  <span className="flex-1 truncate">{session.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity shrink-0"
                    title="Delete chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      {sessions.length > 0 && (
        <div className="p-3 border-t border-sidebar-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={onDeleteAll}
            className="w-full text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Clear all chats
          </Button>
        </div>
      )}
    </aside>
  );
}
