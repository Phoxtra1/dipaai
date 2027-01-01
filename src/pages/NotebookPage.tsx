import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Sparkles, Trash2 } from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  listNotebooks,
  updateNotebook,
  deleteNotebook,
  type Notebook,
} from "@/services/workspaceService";
import { createSession, setActiveSessionId } from "@/services/chatSessionService";
import { toast } from "sonner";

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [nb, setNb] = useState<Notebook | undefined>(() =>
    listNotebooks().find((n) => n.id === id)
  );

  useEffect(() => {
    setNb(listNotebooks().find((n) => n.id === id));
  }, [id]);

  if (!nb) {
    return (
      <DipaAppShell>
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-muted-foreground">Notebook not found.</p>
          <Button variant="outline" className="rounded-xl" onClick={() => navigate("/library")}>
            Back to Library
          </Button>
        </div>
      </DipaAppShell>
    );
  }

  const handlePatch = (patch: Partial<Pick<Notebook, "title" | "description" | "notes">>) => {
    const updated = updateNotebook(nb.id, patch);
    if (updated) setNb(updated);
  };

  const handleAskDipa = () => {
    const s = createSession();
    setActiveSessionId(s.id);
    const context = nb.notes.trim()
      ? `Here are notes from my notebook "${nb.title}":\n\n${nb.notes}\n\nSummarize the key takeaways and suggest next steps.`
      : `Let's brainstorm ideas for my notebook "${nb.title}"${nb.description ? ` (${nb.description})` : ""}.`;
    navigate("/chat", { state: { initialPrompt: context } });
  };

  const handleDelete = () => {
    deleteNotebook(nb.id);
    toast.success("Notebook deleted");
    navigate("/library");
  };

  return (
    <DipaAppShell
      headerLeft={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/library")}
          className="rounded-full gap-1.5 text-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Library
        </Button>
      }
    >
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <Input
                value={nb.title}
                onChange={(e) => handlePatch({ title: e.target.value })}
                className="text-2xl font-semibold border-0 bg-transparent px-0 focus-visible:ring-0 h-auto"
              />
              <Input
                value={nb.description}
                onChange={(e) => handlePatch({ description: e.target.value })}
                placeholder="Add a short description…"
                className="text-sm text-muted-foreground border-0 bg-transparent px-0 focus-visible:ring-0 h-auto"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" className="rounded-full gap-1.5" onClick={handleAskDipa}>
                <Sparkles className="w-3.5 h-3.5" />
                Ask Dipa
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="rounded-full text-muted-foreground hover:text-destructive"
                onClick={handleDelete}
                title="Delete notebook"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Textarea
            value={nb.notes}
            onChange={(e) => handlePatch({ notes: e.target.value })}
            placeholder="Write notes, research snippets, outlines, or drafts here. Changes save automatically…"
            className="min-h-[420px] rounded-2xl bg-card shadow-sm border-0 p-5 text-sm leading-relaxed resize-y focus-visible:ring-1"
          />
          <div className="text-[11px] text-muted-foreground text-right">
            Last updated {new Date(nb.updatedAt).toLocaleString()}
          </div>
        </div>
      </main>
    </DipaAppShell>
  );
}
