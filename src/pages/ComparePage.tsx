import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "@/services/aiService";
import { AVAILABLE_MODELS } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import { toast } from "sonner";

interface Column {
  modelId: string;
  label: string;
  content: string;
  status: "idle" | "streaming" | "done" | "error";
  ms?: number;
}

const TIER_ORDER = ["ode v1.1", "ode v1.2", "ode-v2.0", "ode-v3.0-agent"];

export default function ComparePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [running, setRunning] = useState(false);
  const [columns, setColumns] = useState<Column[]>(
    TIER_ORDER.map((id) => {
      const meta = AVAILABLE_MODELS.find((m) => m.id === id);
      return { modelId: id, label: meta?.label ?? id, content: "", status: "idle" };
    })
  );

  const run = async () => {
    const text = prompt.trim();
    if (!text || running) return;
    setRunning(true);
    setColumns((prev) => prev.map((c) => ({ ...c, content: "", status: "streaming" })));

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
              setColumns((prev) => prev.map((c) =>
                c.modelId === col.modelId ? { ...c, content: c.content + delta } : c
              ));
            },
            onDone: () => {
              const ms = Math.round(performance.now() - start);
              setColumns((prev) => prev.map((c) =>
                c.modelId === col.modelId ? { ...c, status: "done", ms } : c
              ));
            },
          });
        } catch (e: any) {
          setColumns((prev) => prev.map((c) =>
            c.modelId === col.modelId ? { ...c, status: "error", content: e.message ?? "Error" } : c
          ));
          toast.error(`${col.label}: ${e.message ?? "failed"}`);
        }
      })
    );
    setRunning(false);
  };

  const clear = () => setColumns((prev) => prev.map((c) => ({ ...c, content: "", status: "idle", ms: undefined })));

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
                <div className="text-[11px] text-muted-foreground">
                  {c.status === "streaming" && <span className="text-primary">streaming…</span>}
                  {c.status === "done" && <span>{c.ms} ms</span>}
                  {c.status === "error" && <span className="text-red-500">error</span>}
                </div>
              </div>
              <div className="p-4 text-sm whitespace-pre-wrap leading-relaxed text-foreground/90 flex-1">
                {c.content || <span className="text-muted-foreground italic">Awaiting prompt…</span>}
                {c.status === "streaming" && <span className="inline-block w-2 h-4 align-middle bg-primary/70 ml-0.5 animate-pulse" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
