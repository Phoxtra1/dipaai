import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot, Send, GitBranch, GitPullRequest, Loader2, CheckCircle2, XCircle,
  Trash2, Home, ArrowLeft, Sparkles, Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  listTasks, submitTask, approveTask, deleteTask, listActivity,
  gatewayStatus, type DipaTask,
} from "@/services/dipaService";
import { toast } from "sonner";

export default function DipaPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<DipaTask[]>(listTasks());
  const [activeId, setActiveId] = useState<string | null>(tasks[0]?.id ?? null);
  const [title, setTitle] = useState("");
  const [repo, setRepo] = useState("amineva/odeai-gateway");
  const [prompt, setPrompt] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [output, setOutput] = useState("");
  const [gwLive, setGwLive] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gatewayStatus().then((s) => setGwLive(Boolean(s.health)));
  }, []);

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [output]);

  const refresh = () => setTasks(listTasks());
  const active = tasks.find((t) => t.id === activeId) ?? null;
  const activity = active ? listActivity(active.id) : [];

  const handleSubmit = async () => {
    if (!title.trim() || !prompt.trim() || streaming) return;
    setStreaming(true);
    setOutput("");
    try {
      const t = await submitTask({
        title: title.trim(),
        repo: repo.trim() || undefined,
        prompt: prompt.trim(),
        onDelta: (c) => setOutput((prev) => prev + c),
      });
      refresh();
      setActiveId(t.id);
      setTitle("");
      setPrompt("");
      toast.success("Dipa completed a draft — ready for review.");
    } catch (err: any) {
      toast.error(err?.message || "Dipa run failed");
      refresh();
    } finally {
      setStreaming(false);
    }
  };

  const handleApprove = async (id: string) => {
    await approveTask(id);
    refresh();
    toast.success("PR marked as opened.");
  };

  const handleDelete = (id: string) => {
    deleteTask(id);
    refresh();
    if (activeId === id) setActiveId(null);
  };

  return (
    <div className="h-dvh flex bg-background">
      {/* Sidebar */}
      <aside className="w-72 shrink-0 border-r border-border bg-card/40 flex flex-col">
        <div className="p-4 border-b border-border flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">Dipa</div>
            <div className="text-[11px] text-muted-foreground">Amineva coding agent</div>
          </div>
        </div>
        <div className="p-3 flex items-center gap-2 text-[11px]">
          <span className={`w-1.5 h-1.5 rounded-full ${gwLive ? "bg-emerald-500" : "bg-amber-500"}`} />
          <span className="text-muted-foreground">
            {gwLive ? "Gateway online" : "Gateway offline — local simulation"}
          </span>
        </div>
        <div className="px-3 pb-2 text-[10px] uppercase tracking-wider text-muted-foreground">Tasks</div>
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
          {tasks.length === 0 && (
            <div className="text-xs text-muted-foreground px-3 py-6 text-center">
              No tasks yet. Submit one to see Dipa work.
            </div>
          )}
          {tasks.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                activeId === t.id ? "bg-primary/10 text-foreground" : "hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <div className="font-medium text-foreground truncate">{t.title}</div>
              <div className="flex items-center gap-2 mt-0.5">
                <StatusDot status={t.status} />
                <span className="capitalize">{t.status}</span>
                <span className="opacity-50">·</span>
                <span className="truncate">{t.branch}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-border bg-card/60 flex items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/")}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Odeneho
            </Button>
            <div className="text-xs text-muted-foreground">/</div>
            <div className="text-sm font-medium">Dipa Agent</div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] rounded-md gap-1"><Cpu className="w-3 h-3" /> ode-pro</Badge>
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/")}>
              <Home className="w-4 h-4" />
            </Button>
          </div>
        </header>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
          {/* Composer + stream */}
          <section className="border-r border-border flex flex-col min-h-0">
            <div className="p-5 border-b border-border space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <div className="text-sm font-semibold">New engineering task</div>
              </div>
              <Input
                placeholder="Task title (e.g. Add /v1/models cache layer)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-lg"
                disabled={streaming}
              />
              <Input
                placeholder="Repository (org/repo)"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                className="rounded-lg"
                disabled={streaming}
              />
              <Textarea
                placeholder="Describe the change. Reference files, endpoints, or acceptance criteria."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="rounded-lg min-h-[110px] resize-none"
                disabled={streaming}
              />
              <div className="flex justify-end">
                <Button className="rounded-lg" onClick={handleSubmit} disabled={streaming || !title.trim() || !prompt.trim()}>
                  {streaming ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Send className="w-4 h-4 mr-1" />}
                  {streaming ? "Dipa is working…" : "Dispatch to Dipa"}
                </Button>
              </div>
            </div>

            <div ref={outputRef} className="flex-1 overflow-y-auto p-5 font-mono text-xs whitespace-pre-wrap leading-relaxed">
              {output || (
                <div className="text-muted-foreground font-sans">
                  Dipa will stream its plan, diffs, and PR summary here.
                </div>
              )}
            </div>
          </section>

          {/* Task detail */}
          <section className="flex flex-col min-h-0 bg-muted/20">
            {!active ? (
              <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                Select a task to view details.
              </div>
            ) : (
              <>
                <div className="p-5 border-b border-border space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{active.title}</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-1">
                        <GitBranch className="w-3 h-3" />
                        <span className="truncate">{active.repo}</span>
                        <span className="opacity-40">·</span>
                        <span className="truncate">{active.branch}</span>
                      </div>
                    </div>
                    <StatusPill status={active.status} />
                  </div>
                  {active.summary && (
                    <div className="text-xs text-muted-foreground">{active.summary}</div>
                  )}
                  <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground pt-1">
                    <div>Files: <span className="text-foreground">{active.filesTouched ?? "—"}</span></div>
                    <div>Latency: <span className="text-foreground">{active.latencyMs ? `${(active.latencyMs / 1000).toFixed(1)}s` : "—"}</span></div>
                    <div>Updated: <span className="text-foreground">{new Date(active.updatedAt).toLocaleTimeString()}</span></div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    {active.status === "review" && (
                      <Button size="sm" className="rounded-lg" onClick={() => handleApprove(active.id)}>
                        <GitPullRequest className="w-4 h-4 mr-1" /> Approve & open PR
                      </Button>
                    )}
                    {active.prUrl && (
                      <a href={active.prUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline" className="rounded-lg">
                          <GitPullRequest className="w-4 h-4 mr-1" /> View PR
                        </Button>
                      </a>
                    )}
                    <Button size="sm" variant="ghost" className="rounded-lg text-muted-foreground" onClick={() => handleDelete(active.id)}>
                      <Trash2 className="w-4 h-4 mr-1" /> Delete
                    </Button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Activity</div>
                  <ul className="space-y-2">
                    {activity.length === 0 && (
                      <li className="text-xs text-muted-foreground">No activity recorded.</li>
                    )}
                    {activity.map((a) => (
                      <li key={a.id} className="text-xs flex gap-2">
                        <span className="text-muted-foreground shrink-0 w-14">{new Date(a.ts).toLocaleTimeString().slice(0, 8)}</span>
                        <span className={`shrink-0 w-14 uppercase text-[10px] font-semibold ${activityColor(a.kind)}`}>{a.kind}</span>
                        <span className="text-foreground">{a.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function StatusDot({ status }: { status: DipaTask["status"] }) {
  const color =
    status === "completed" ? "bg-emerald-500" :
    status === "review" ? "bg-sky-500" :
    status === "failed" ? "bg-red-500" :
    status === "queued" ? "bg-muted-foreground" :
    "bg-amber-500 animate-pulse";
  return <span className={`w-1.5 h-1.5 rounded-full ${color}`} />;
}

function StatusPill({ status }: { status: DipaTask["status"] }) {
  const map: Record<DipaTask["status"], { cls: string; icon: any }> = {
    queued: { cls: "bg-muted text-muted-foreground", icon: Loader2 },
    planning: { cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400", icon: Loader2 },
    coding: { cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400", icon: Loader2 },
    review: { cls: "bg-sky-500/15 text-sky-600 dark:text-sky-400", icon: GitPullRequest },
    completed: { cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", icon: CheckCircle2 },
    failed: { cls: "bg-red-500/15 text-red-600 dark:text-red-400", icon: XCircle },
  };
  const { cls, icon: Icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium capitalize ${cls}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

function activityColor(k: string) {
  switch (k) {
    case "error": return "text-red-500";
    case "pr": return "text-emerald-500";
    case "code": return "text-sky-500";
    case "plan": return "text-amber-500";
    case "tool": return "text-purple-500";
    default: return "text-muted-foreground";
  }
}
