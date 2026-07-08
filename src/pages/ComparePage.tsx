import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Square, Save, Code2, BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sendMessage } from "@/services/aiService";
import { AVAILABLE_MODELS } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import { saveRun, estimateTokens, type SavedRunColumn } from "@/services/savedRunsService";
import { toast } from "sonner";

interface Column extends SavedRunColumn {}

const TIER_ORDER = ["ode v1.1", "ode v1.2", "ode-v2.0", "ode-v3.0-agent"];

const emptyCol = (id: string): Column => {
  const meta = AVAILABLE_MODELS.find((m) => m.id === id);
  return {
    modelId: id,
    label: meta?.label ?? id,
    content: "",
    status: "idle",
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    requestPayload: null,
    responseMeta: null,
  };
};

export default function ComparePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [running, setRunning] = useState(false);
  const [columns, setColumns] = useState<Column[]>(TIER_ORDER.map(emptyCol));
  const [inspectCol, setInspectCol] = useState<Column | null>(null);
  const [lastPrompt, setLastPrompt] = useState("");

  const run = async () => {
    const text = prompt.trim();
    if (!text || running) return;
    setRunning(true);
    setLastPrompt(text);
    const promptTokens = estimateTokens(text);
    setColumns((prev) => prev.map((c) => ({
      ...c, content: "", status: "streaming", ms: undefined,
      promptTokens, completionTokens: 0, totalTokens: promptTokens,
      requestPayload: {
        endpoint: "/functions/v1/chat",
        method: "POST",
        model: c.modelId,
        appVersion: APP_VERSION,
        userPlan: "free",
        platform: "web",
        messages: [{ role: "user", content: text }],
      },
      responseMeta: null,
    })));

    await Promise.all(
      columns.map(async (col) => {
        const start = performance.now();
        try {
          await sendMessage({
            messages: [{ role: "user", content: text }],
            model: col.modelId,
            appVersion: APP_VERSION,
            userPlan: "free",
            platform: "web",
            onDelta: (delta) => {
              setColumns((prev) => prev.map((c) => {
                if (c.modelId !== col.modelId) return c;
                const content = c.content + delta;
                const completionTokens = estimateTokens(content);
                return { ...c, content, completionTokens, totalTokens: c.promptTokens + completionTokens };
              }));
            },
            onDone: (provider) => {
              const ms = Math.round(performance.now() - start);
              setColumns((prev) => prev.map((c) => {
                if (c.modelId !== col.modelId) return c;
                return {
                  ...c,
                  status: "done",
                  ms,
                  responseMeta: {
                    provider: provider ?? "unknown",
                    latencyMs: ms,
                    finishReason: "stop",
                    usage: {
                      prompt_tokens: c.promptTokens,
                      completion_tokens: c.completionTokens,
                      total_tokens: c.totalTokens,
                    },
                    output: c.content,
                  },
                };
              }));
            },
          });
        } catch (e: any) {
          setColumns((prev) => prev.map((c) =>
            c.modelId === col.modelId
              ? { ...c, status: "error", content: e.message ?? "Error", responseMeta: { error: e.message } }
              : c
          ));
          toast.error(`${col.label}: ${e.message ?? "failed"}`);
        }
      })
    );
    setRunning(false);
  };

  const clear = () => setColumns(TIER_ORDER.map(emptyCol));

  const handleSaveRun = () => {
    if (!lastPrompt || running) return toast.error("Run a prompt first");
    saveRun({
      id: crypto.randomUUID(),
      prompt: lastPrompt,
      createdAt: Date.now(),
      columns,
    });
    toast.success("Run saved — view in Saved Runs");
  };

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/")}><ArrowLeft className="w-4 h-4 mr-1" /> Back</Button>
          <div>
            <div className="text-sm font-semibold">Model Comparison</div>
            <div className="text-[11px] text-muted-foreground">Run one prompt across every Odeneho tier, side by side.</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigate("/saved-runs")}>
            <BookMarked className="w-4 h-4 mr-1" /> Saved Runs
          </Button>
          <Button size="sm" className="rounded-lg" onClick={handleSaveRun} disabled={running || !lastPrompt}>
            <Save className="w-4 h-4 mr-1" /> Save Run
          </Button>
        </div>
      </header>

      <div className="p-4 border-b border-border bg-card/40">
        <div className="flex gap-2 items-end max-w-6xl mx-auto">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask something — will run in parallel on Lite, Swift, Turbo, and Pro."
            rows={2}
            className="flex-1 rounded-xl"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !running) { e.preventDefault(); run(); } }}
          />
          <div className="flex flex-col gap-2">
            <Button className="rounded-xl" onClick={run} disabled={running || !prompt.trim()}>
              <Send className="w-4 h-4 mr-1" /> {running ? "Running…" : "Compare"}
            </Button>
            <Button variant="outline" className="rounded-xl" onClick={clear} disabled={running}>
              <Square className="w-4 h-4 mr-1" /> Clear
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 max-w-[1600px] mx-auto">
          {columns.map((c) => (
            <div key={c.modelId} className="bg-card border border-border rounded-xl flex flex-col min-h-[400px]">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">{c.label}</div>
                  <div className="text-[11px] text-muted-foreground font-mono">{c.modelId}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    {c.status === "streaming" && <span className="text-primary">streaming…</span>}
                    {c.status === "done" && <span>{c.ms} ms · {c.totalTokens} tok</span>}
                    {c.status === "error" && <span className="text-red-500">error</span>}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-md"
                    title="Inspect request/response"
                    onClick={() => setInspectCol(c)}
                    disabled={c.status === "idle"}
                  >
                    <Code2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="p-4 text-sm whitespace-pre-wrap leading-relaxed text-foreground/90 flex-1">
                {c.content || <span className="text-muted-foreground italic">Awaiting prompt…</span>}
                {c.status === "streaming" && <span className="inline-block w-2 h-4 align-middle bg-primary/70 ml-0.5 animate-pulse" />}
              </div>
              {c.status !== "idle" && (
                <div className="px-4 py-2 border-t border-border grid grid-cols-3 gap-2 text-[11px] text-muted-foreground">
                  <span>prompt: <span className="text-foreground font-mono">{c.promptTokens}</span></span>
                  <span>output: <span className="text-foreground font-mono">{c.completionTokens}</span></span>
                  <span>total: <span className="text-foreground font-mono">{c.totalTokens}</span></span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <Dialog open={!!inspectCol} onOpenChange={(o) => !o && setInspectCol(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Request Inspector — {inspectCol?.label}</DialogTitle>
          </DialogHeader>
          {inspectCol && (
            <div className="space-y-4 text-sm">
              <section>
                <div className="text-xs font-semibold text-muted-foreground mb-1">Prompt</div>
                <pre className="p-3 rounded-lg bg-muted/50 whitespace-pre-wrap text-xs">{lastPrompt}</pre>
              </section>
              <section className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-lg bg-muted/50">
                  <div className="text-[10px] uppercase text-muted-foreground">Model</div>
                  <div className="font-mono text-xs">{inspectCol.modelId}</div>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <div className="text-[10px] uppercase text-muted-foreground">Latency</div>
                  <div className="font-mono text-xs">{inspectCol.ms ?? "—"} ms</div>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <div className="text-[10px] uppercase text-muted-foreground">Total tokens</div>
                  <div className="font-mono text-xs">{inspectCol.totalTokens}</div>
                </div>
              </section>
              <section>
                <div className="text-xs font-semibold text-muted-foreground mb-1">Gateway request payload</div>
                <pre className="p-3 rounded-lg bg-muted/50 text-xs overflow-x-auto">
{JSON.stringify(inspectCol.requestPayload, null, 2)}
                </pre>
              </section>
              <section>
                <div className="text-xs font-semibold text-muted-foreground mb-1">Gateway response</div>
                <pre className="p-3 rounded-lg bg-muted/50 text-xs overflow-x-auto">
{JSON.stringify(inspectCol.responseMeta, null, 2)}
                </pre>
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
