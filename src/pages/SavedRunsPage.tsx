import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loadSavedRuns, deleteRun, type SavedRun, type SavedRunColumn } from "@/services/savedRunsService";
import { toast } from "sonner";

export default function SavedRunsPage() {
  const navigate = useNavigate();
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [openRun, setOpenRun] = useState<SavedRun | null>(null);
  const [inspect, setInspect] = useState<SavedRunColumn | null>(null);

  const refresh = () => setRuns(loadSavedRuns());
  useEffect(refresh, []);

  const handleDelete = (id: string) => {
    deleteRun(id);
    toast.success("Run deleted");
    if (openRun?.id === id) setOpenRun(null);
    refresh();
  };

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center px-4 gap-2">
        <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/chat")}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div>
          <div className="text-sm font-semibold">Saved Comparison Runs</div>
          <div className="text-[11px] text-muted-foreground">Snapshots of side-by-side multi-tier prompt runs.</div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 max-w-5xl w-full mx-auto">
        {runs.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground text-sm">
            No saved runs yet. Save one from the <button className="underline text-primary" onClick={() => navigate("/compare")}>Compare page</button>.
          </div>
        ) : (
          <ul className="space-y-3">
            {runs.map((r) => (
              <li key={r.id} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <button className="text-left flex-1 min-w-0" onClick={() => setOpenRun(r)}>
                    <div className="text-sm font-medium truncate">{r.prompt}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {new Date(r.createdAt).toLocaleString()} · {r.columns.length} tiers ·{" "}
                      {r.columns.reduce((a, c) => a + c.totalTokens, 0)} total tokens
                    </div>
                  </button>
                  <Button size="icon" variant="ghost" className="rounded-lg" onClick={() => handleDelete(r.id)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={!!openRun} onOpenChange={(o) => !o && setOpenRun(null)}>
        <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Saved run · {openRun && new Date(openRun.createdAt).toLocaleString()}</DialogTitle>
          </DialogHeader>
          {openRun && (
            <>
              <div className="mb-3">
                <div className="text-xs font-semibold text-muted-foreground mb-1">Prompt</div>
                <pre className="p-3 rounded-lg bg-muted/50 whitespace-pre-wrap text-xs">{openRun.prompt}</pre>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {openRun.columns.map((c) => (
                  <div key={c.modelId} className="border border-border rounded-lg flex flex-col">
                    <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold">{c.label}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{c.modelId}</div>
                      </div>
                      <Button size="icon" variant="ghost" className="h-6 w-6 rounded" onClick={() => setInspect(c)}>
                        <Code2 className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="p-3 text-xs whitespace-pre-wrap flex-1 max-h-64 overflow-y-auto">{c.content}</div>
                    <div className="px-3 py-2 border-t border-border text-[10px] text-muted-foreground flex justify-between">
                      <span>{c.ms ?? "—"} ms</span>
                      <span>{c.totalTokens} tok</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!inspect} onOpenChange={(o) => !o && setInspect(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Request Inspector — {inspect?.label}</DialogTitle>
          </DialogHeader>
          {inspect && (
            <div className="space-y-3 text-sm">
              <section>
                <div className="text-xs font-semibold text-muted-foreground mb-1">Request payload</div>
                <pre className="p-3 rounded-lg bg-muted/50 text-xs overflow-x-auto">{JSON.stringify(inspect.requestPayload, null, 2)}</pre>
              </section>
              <section>
                <div className="text-xs font-semibold text-muted-foreground mb-1">Response</div>
                <pre className="p-3 rounded-lg bg-muted/50 text-xs overflow-x-auto">{JSON.stringify(inspect.responseMeta, null, 2)}</pre>
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
