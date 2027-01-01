import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Image as ImageIcon, Sparkles, ArrowUp, Download } from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import { Button } from "@/components/ui/button";
import { loadSessions, createSession, setActiveSessionId } from "@/services/chatSessionService";

const STYLE_IDEAS = [
  "Generate an image of a minimalist workspace in soft daylight",
  "Generate an image of a futuristic Accra skyline at dusk",
  "Generate an image of an editorial product photo on slate stone",
  "Generate an image of a cozy architectural library in winter",
];

export default function ImagesPage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");

  const gallery = useMemo(() => {
    const sessions = loadSessions();
    const items: { id: string; url: string; title: string; ts: number }[] = [];
    for (const s of sessions) {
      for (const m of s.messages) {
        if (m.imageUrl) {
          items.push({ id: m.id, url: m.imageUrl, title: s.title, ts: m.timestamp });
        }
      }
    }
    return items.sort((a, b) => b.ts - a.ts);
  }, []);

  const handleGenerate = (raw?: string) => {
    const text = (raw ?? prompt).trim();
    if (!text) return;
    const normalized = text.toLowerCase().includes("image")
      ? text
      : `Generate an image of ${text}`;
    const s = createSession();
    setActiveSessionId(s.id);
    navigate("/chat", { state: { initialPrompt: normalized } });
  };

  return (
    <DipaAppShell headerLeft={<span className="text-sm font-semibold">Images</span>}>
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-4 text-center max-w-2xl mx-auto pt-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <ImageIcon className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">Create images with Dipa</h1>
            <p className="text-sm text-muted-foreground">
              Describe what you want to visualize and Dipa will generate it in a new chat.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGenerate();
              }}
              className="flex items-center gap-2 rounded-full bg-card shadow-lg shadow-black/5 dark:shadow-black/30 px-4 py-2 focus-within:ring-2 focus-within:ring-primary/20"
            >
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe an image to generate…"
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground py-1.5"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!prompt.trim()}
                className="rounded-full h-9 w-9 shrink-0"
              >
                <ArrowUp className="w-4 h-4" />
              </Button>
            </form>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {STYLE_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => handleGenerate(idea)}
                  className="text-xs px-3 py-1.5 rounded-full bg-card shadow-sm hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                >
                  {idea.replace("Generate an image of ", "")}
                </button>
              ))}
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Generated gallery
            </h2>
            {gallery.length === 0 ? (
              <div className="rounded-2xl bg-card/60 p-12 text-center text-sm text-muted-foreground">
                Images you generate in Dipa will appear here automatically.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {gallery.map((img) => (
                  <div
                    key={img.id}
                    className="group relative rounded-2xl overflow-hidden bg-card shadow-sm"
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      className="w-full aspect-square object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[11px] text-white truncate">{img.title}</span>
                      <a
                        href={img.url}
                        download={`dipa-${img.id}.png`}
                        className="p-1.5 rounded-full bg-white/20 text-white hover:bg-white/30"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </DipaAppShell>
  );
}
