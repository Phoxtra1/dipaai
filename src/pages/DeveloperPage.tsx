import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sendMessage } from "@/services/aiService";
import { AVAILABLE_MODELS } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

export default function DeveloperPage() {
  const navigate = useNavigate();
  const [model, setModel] = useState("ode-v2.0");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const send = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }, { role: "assistant", content: "" }];
    setMessages(next);
    setStreaming(true);
    try {
      await sendMessage({
        messages: next.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
        model,
        appVersion: APP_VERSION,
        userPlan: "free",
        platform: "web",
        onDelta: (d) => {
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + d };
            return copy;
          });
        },
        onDone: () => setStreaming(false),
      });
    } catch (e: any) {
      toast.error(e.message ?? "Request failed");
      setStreaming(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/")}><ArrowLeft className="w-4 h-4 mr-1" /> Back</Button>
          <div>
            <div className="text-sm font-semibold">OdeAI API — Playground</div>
            <div className="text-[11px] text-muted-foreground">Streaming token-by-token, live from the Gateway.</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger className="h-8 w-[220px] text-xs rounded-lg"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AVAILABLE_MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-xs">{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigate("/compare")}>
            <Sparkles className="w-4 h-4 mr-1" /> Compare tiers
          </Button>
          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigate("/admin")}>Admin</Button>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-16">
              <div className="text-lg font-medium text-foreground mb-1">Playground</div>
              <div className="text-sm">Send a prompt to see live streaming responses from {model}.</div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div className={m.role === "user"
                ? "bg-primary text-primary-foreground rounded-2xl px-4 py-2 max-w-[80%] whitespace-pre-wrap"
                : "text-foreground/90 whitespace-pre-wrap max-w-full"}>
                {m.content || <span className="text-muted-foreground italic">Thinking…</span>}
                {streaming && i === messages.length - 1 && m.role === "assistant" && (
                  <span className="inline-block w-2 h-4 align-middle bg-primary/70 ml-0.5 animate-pulse" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border bg-card/40 p-4">
        <div className="max-w-3xl mx-auto flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message the Gateway…"
            rows={2}
            className="rounded-xl flex-1"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <Button onClick={send} disabled={streaming || !input.trim()} className="rounded-xl">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
