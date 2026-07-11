import { useEffect, useState } from "react";
import { PageHeader, Section, StatTile, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bot, ExternalLink, GitPullRequest, Trash2, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  listTasks, listActivity, approveTask, deleteTask, gatewayStatus,
  type DipaTask,
} from "@/services/dipaService";

export default function DipaAdminPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<DipaTask[]>([]);
  const [gwLive, setGwLive] = useState<"live" | "offline" | "unknown">("unknown");

  const refresh = () => setTasks(listTasks());

  useEffect(() => {
    refresh();
    gatewayStatus().then((s) => setGwLive(s.health ? "live" : "offline"));
  }, []);

  const completed = tasks.filter((t) => t.status === "completed").length;
  const review = tasks.filter((t) => t.status === "review").length;
  const failed = tasks.filter((t) => t.status === "failed").length;
  const inflight = tasks.filter((t) => ["queued", "planning", "coding"].includes(t.status)).length;
  const activity = listActivity().slice(0, 12);

  return (
    <>
      <PageHeader
        title="Dipa — Coding Agent"
        description="Autonomous software engineering agent for the Amineva ecosystem. Plans, drafts, and opens pull requests through the OdeAI gateway."
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="rounded-lg" onClick={refresh}>
              <RefreshCw className="w-4 h-4 mr-1" /> Refresh
            </Button>
            <Button size="sm" className="rounded-lg" onClick={() => navigate("/dipa")}>
              <Bot className="w-4 h-4 mr-1" /> Open Dipa workspace
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <StatTile label="Gateway" value={<StatusPill status={gwLive === "live" ? "healthy" : gwLive === "offline" ? "degraded" : "unknown"} />} />
        <StatTile label="In-flight" value={inflight} tone={inflight > 0 ? "warn" : undefined} />
        <StatTile label="Awaiting review" value={review} />
        <StatTile label="Completed" value={completed} tone="good" />
        <StatTile label="Failed" value={failed} tone={failed > 0 ? "bad" : undefined} />
      </div>

      <Section title="Recent tasks" description="Every autonomous run Dipa has executed against Amineva repositories.">
        {tasks.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">No tasks yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr className="text-left border-b border-border">
                  <th className="py-2 pr-3">Task</th>
                  <th className="py-2 pr-3">Repo / Branch</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Files</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2 pr-3">Updated</th>
                  <th className="py-2 pr-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-3">
                      <div className="font-medium">{t.title}</div>
                      {t.summary && <div className="text-[11px] text-muted-foreground line-clamp-1">{t.summary}</div>}
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">
                      <div>{t.repo}</div>
                      <div className="opacity-70">{t.branch}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant="outline" className="rounded-md text-[10px] capitalize">{t.status}</Badge>
                    </td>
                    <td className="py-2 pr-3 text-xs">{t.filesTouched ?? "—"}</td>
                    <td className="py-2 pr-3 text-xs">{t.latencyMs ? `${(t.latencyMs / 1000).toFixed(1)}s` : "—"}</td>
                    <td className="py-2 pr-3 text-xs">{new Date(t.updatedAt).toLocaleString()}</td>
                    <td className="py-2 pr-3 text-right">
                      <div className="inline-flex gap-1">
                        {t.status === "review" && (
                          <Button size="sm" variant="ghost" className="rounded-md h-7 px-2" onClick={async () => { await approveTask(t.id); refresh(); }}>
                            <GitPullRequest className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {t.prUrl && (
                          <a href={t.prUrl} target="_blank" rel="noreferrer">
                            <Button size="sm" variant="ghost" className="rounded-md h-7 px-2">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </a>
                        )}
                        <Button size="sm" variant="ghost" className="rounded-md h-7 px-2 text-muted-foreground" onClick={() => { deleteTask(t.id); refresh(); }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="mt-6">
        <Section title="Activity stream" description="Latest planning, code, PR, and tool events emitted by Dipa.">
          <ul className="space-y-2">
            {activity.length === 0 && <li className="text-xs text-muted-foreground">No activity yet.</li>}
            {activity.map((a) => (
              <li key={a.id} className="text-xs flex gap-3">
                <span className="text-muted-foreground w-24 shrink-0">{new Date(a.ts).toLocaleTimeString()}</span>
                <span className="uppercase text-[10px] font-semibold w-14 shrink-0 text-muted-foreground">{a.kind}</span>
                <span>{a.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
