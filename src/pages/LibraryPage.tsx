import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, NotebookPen, BookMarked, Trash2, Search } from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadSessions, setActiveSessionId, deleteSession } from "@/services/chatSessionService";
import { listNotebooks, deleteNotebook } from "@/services/workspaceService";
import { loadSavedRuns, deleteRun } from "@/services/savedRunsService";
import { toast } from "sonner";

type Tab = "chats" | "notebooks" | "runs";

export default function LibraryPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("chats");
  const [query, setQuery] = useState("");
  const [sessions, setSessions] = useState(loadSessions);
  const [notebooks, setNotebooks] = useState(listNotebooks);
  const [runs, setRuns] = useState(loadSavedRuns);

  const q = query.trim().toLowerCase();
  const filteredChats = sessions.filter((s) => !q || s.title.toLowerCase().includes(q));
  const filteredNbs = notebooks.filter((n) => !q || n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q));
  const filteredRuns = runs.filter((r) => !q || r.prompt.toLowerCase().includes(q));

  return (
    <DipaAppShell headerLeft={<span className="text-sm font-semibold">Library</span>}>
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                All your conversations, notebooks, and saved comparison runs in one place.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter library…"
                className="pl-9 rounded-full bg-card border-0 shadow-sm focus-visible:ring-1"
              />
            </div>
          </div>

          <div className="inline-flex rounded-full bg-muted/70 p-1">
            {(
              [
                { id: "chats", label: `Chats (${sessions.length})` },
                { id: "notebooks", label: `Notebooks (${notebooks.length})` },
                { id: "runs", label: `Saved runs (${runs.length})` },
              ] as { id: Tab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                  tab === t.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "chats" && (
            <div className="grid sm:grid-cols-2 gap-3">
              {filteredChats.length === 0 ? (
                <EmptyState text="No conversations found. Start a new chat from Home." />
              ) : (
                filteredChats.map((s) => (
                  <div
                    key={s.id}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm hover:bg-muted/50 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSessionId(s.id);
                        navigate("/chat");
                      }}
                      className="flex items-start gap-3 min-w-0 flex-1 text-left"
                    >
                      <MessageSquare className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{s.title}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {s.messages.length} messages · {new Date(s.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        deleteSession(s.id);
                        setSessions(loadSessions());
                        toast.success("Chat deleted");
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "notebooks" && (
            <div className="grid sm:grid-cols-2 gap-3">
              {filteredNbs.length === 0 ? (
                <EmptyState text="No notebooks yet. Click + New notebook in the sidebar to create one." />
              ) : (
                filteredNbs.map((n) => (
                  <div
                    key={n.id}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm hover:bg-muted/50 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/notebooks/${n.id}`)}
                      className="flex items-start gap-3 min-w-0 flex-1 text-left"
                    >
                      <NotebookPen className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{n.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {n.description || "Personal notebook"}
                        </div>
                      </div>
                    </button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        deleteNotebook(n.id);
                        setNotebooks(listNotebooks());
                        toast.success("Notebook deleted");
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "runs" && (
            <div className="space-y-3">
              {filteredRuns.length === 0 ? (
                <EmptyState text="No saved comparison runs yet. Save one from Compare Models." />
              ) : (
                filteredRuns.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm hover:bg-muted/50 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => navigate("/saved-runs")}
                      className="flex items-start gap-3 min-w-0 flex-1 text-left"
                    >
                      <BookMarked className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{r.prompt}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {new Date(r.createdAt).toLocaleString()} · {r.columns.length} models
                        </div>
                      </div>
                    </button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        deleteRun(r.id);
                        setRuns(loadSavedRuns());
                        toast.success("Run deleted");
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </DipaAppShell>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="col-span-full rounded-2xl bg-card/60 p-10 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
