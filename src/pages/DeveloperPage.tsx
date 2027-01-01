import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Send, Sparkles, Square, RotateCcw, Bug, Wifi, WifiOff, Settings2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { sendMessage } from "@/services/aiService";
import { AVAILABLE_MODELS } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import {
  chatCompletion,
  gatewayApi,
  getGatewayConfig,
  GatewayNotConfiguredError,
  type GwMessage,
} from "@/services/gatewayClient";
import { toast } from "sonner";

type TurnMeta = {
  latencyMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  provider?: string | null;
  model?: string | null;
  transport: "gateway" | "edge";
  requestPayload?: unknown;
  responseSnippet?: string;
};

type Msg = { role: "user" | "assistant"; content: string; meta?: TurnMeta };

const DEFAULT_SYSTEM =
  "You are Dipa, Amineva's flagship reasoning model. Be concise, accurate, and helpful.";

// Rough per-1k token pricing (Di branded tiers). Update once billing is live.
const PRICING: Record<string, { in: number; out: number }> = {
  "di-v3.0-agent": { in: 0.01, out: 0.03 },
  "di-v2.0":      { in: 0.003, out: 0.009 },
  "di-v1.2":      { in: 0.0006, out: 0.0018 },
  "di-v1.1":      { in: 0.0002, out: 0.0006 },
};

function estimateCost(model: string, promptTok?: number, complTok?: number) {
  const p = PRICING[model];
  if (!p || (promptTok == null && complTok == null)) return null;
  return ((promptTok ?? 0) / 1000) * p.in + ((complTok ?? 0) / 1000) * p.out;
}

function approxTokens(text: string) {
  return Math.max(1, Math.ceil(text.length / 4));
}

export default function DeveloperPage() {
  const navigate = useNavigate();

  // ── model & params ────────────────────────────────
  const [model, setModel] = useState("di-v2.0");
  const [system, setSystem] = useState(DEFAULT_SYSTEM);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [jsonMode, setJsonMode] = useState(false);
  const [toolsEnabled, setToolsEnabled] = useState(false);
  const [streamOn, setStreamOn] = useState(true);

  // ── chat state ────────────────────────────────────
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [inspectIdx, setInspectIdx] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // ── gateway status ────────────────────────────────
  const cfg = useMemo(() => getGatewayConfig(), []);
  const [gwOnline, setGwOnline] = useState<boolean | null>(cfg.configured ? null : false);

  useEffect(() => {
    if (!cfg.configured) return;
    let cancelled = false;
    (async () => {
      try {
        const health = await gatewayApi.health();
        if (!cancelled) setGwOnline(Boolean(health && ["ok", "healthy", "up"].includes(String(health.status).toLowerCase())));
      } catch { if (!cancelled) setGwOnline(false); }
    })();
    return () => { cancelled = true; };
  }, [cfg]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const stop = () => { abortRef.current?.abort(); setStreaming(false); };

  const reset = () => { if (streaming) return; setMessages([]); setInput(""); };

  const send = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    const userMsg: Msg = { role: "user", content: text };
    const assistantMsg: Msg = { role: "assistant", content: "" };
    const next: Msg[] = [...messages, userMsg, assistantMsg];
    setMessages(next);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const gwMessages: GwMessage[] = [
      { role: "system", content: system },
      ...next.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
    ];

    const requestPayload = {
      model,
      messages: gwMessages,
      temperature,
      max_tokens: maxTokens,
      stream: streamOn,
      ...(jsonMode ? { response_format: { type: "json_object" as const } } : {}),
      ...(toolsEnabled ? { tools: [] } : {}),
    };

    const appendDelta = (d: string) => {
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = { ...last, content: last.content + d };
        return copy;
      });
    };

    const finalize = (meta: TurnMeta) => {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], meta };
        return copy;
      });
      setStreaming(false);
    };

    try {
      if (cfg.configured) {
        const result = await chatCompletion({
          ...requestPayload,
          signal: controller.signal,
          onDelta: appendDelta,
        });
        finalize({
          latencyMs: result.latencyMs,
          promptTokens: result.promptTokens ?? approxTokens(gwMessages.map((m) => m.content).join("\n")),
          completionTokens: result.completionTokens ?? approxTokens(result.content),
          totalTokens: result.totalTokens,
          provider: result.provider,
          model: result.model,
          transport: "gateway",
          requestPayload,
          responseSnippet: result.content.slice(0, 500),
        });
      } else {
        // Fallback: existing Supabase edge chat pipeline
        const started = performance.now();
        let acc = "";
        await sendMessage({
          messages: next.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
          model,
          appVersion: APP_VERSION,
          userPlan: "free",
          platform: "web",
          onDelta: (d) => { acc += d; appendDelta(d); },
          onDone: (provider) => {
            const latencyMs = Math.round(performance.now() - started);
            finalize({
              latencyMs,
              promptTokens: approxTokens(gwMessages.map((m) => m.content).join("\n")),
              completionTokens: approxTokens(acc),
              provider: provider ?? "edge-fallback",
              model,
              transport: "edge",
              requestPayload,
              responseSnippet: acc.slice(0, 500),
            });
          },
        });
      }
    } catch (e: unknown) {
      const error = e instanceof Error ? e : new Error("Request failed");
      if (error.name === "AbortError") {
        appendDelta("\n\n_[stopped]_");
      } else if (e instanceof GatewayNotConfiguredError) {
        toast.error("The platform gateway is not connected. Contact the platform administrator.");
      } else {
        toast.error(error.message);
      }
      setStreaming(false);
    } finally {
      abortRef.current = null;
    }
  };

  const lastMeta = [...messages].reverse().find((m) => m.meta)?.meta;

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/chat")}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <div>
            <div className="text-sm font-semibold flex items-center gap-2">
              Dipa SI API — Playground
              <span className={`inline-flex items-center gap-1 text-[10px] font-medium rounded-full px-2 py-0.5 ${
                cfg.configured
                  ? gwOnline ? "bg-emerald-500/10 text-emerald-500" : gwOnline === false ? "bg-red-500/10 text-red-500" : "bg-muted text-muted-foreground"
                  : "bg-amber-500/10 text-amber-600"
              }`}>
                {cfg.configured
                  ? gwOnline ? <><Wifi className="w-3 h-3" /> gateway online</>
                    : gwOnline === false ? <><WifiOff className="w-3 h-3" /> gateway offline</>
                    : "checking…"
                  : <><WifiOff className="w-3 h-3" /> edge fallback</>}
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {cfg.configured ? "Managed platform connection" : "The gateway connection is managed securely by the platform."}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger className="h-8 w-[200px] text-xs rounded-lg"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AVAILABLE_MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-xs">{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Sheet>
            <SheetTrigger asChild>
              <Button size="sm" variant="outline" className="rounded-lg"><Settings2 className="w-4 h-4 mr-1" /> Params</Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[380px] sm:w-[420px]">
              <SheetHeader><SheetTitle>Request Parameters</SheetTitle></SheetHeader>
              <div className="mt-6 space-y-5">
                <div>
                  <Label className="text-xs">System prompt</Label>
                  <Textarea rows={6} value={system} onChange={(e) => setSystem(e.target.value)} className="mt-1.5 text-xs rounded-lg" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-2"><span>Temperature</span><span className="text-muted-foreground">{temperature.toFixed(2)}</span></div>
                  <Slider value={[temperature]} min={0} max={2} step={0.05} onValueChange={(v) => setTemperature(v[0])} />
                </div>
                <div>
                  <Label className="text-xs">Max tokens</Label>
                  <Input type="number" value={maxTokens} min={16} max={16384} onChange={(e) => setMaxTokens(parseInt(e.target.value || "0") || 0)} className="mt-1.5 h-9 text-xs rounded-lg" />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Stream tokens</Label>
                  <Switch checked={streamOn} onCheckedChange={setStreamOn} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">JSON mode</Label>
                  <Switch checked={jsonMode} onCheckedChange={setJsonMode} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Enable tools</Label>
                  <Switch checked={toolsEnabled} onCheckedChange={setToolsEnabled} />
                </div>
                <div className="text-[10px] text-muted-foreground pt-2 border-t border-border">
                  Fallback active when the gateway isn't configured — the chat is routed through the Supabase edge function to keep the experience live.
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Button size="sm" variant="ghost" className="rounded-lg" onClick={reset} disabled={streaming || !messages.length}>
            <RotateCcw className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigate("/api-keys")}>
            API Keys
          </Button>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-16">
              <div className="text-lg font-medium text-foreground mb-1">Playground</div>
              <div className="text-sm">Send a prompt to see live streaming responses from {model}.</div>
              <div className="text-[11px] mt-2">Params drawer sets system prompt, temperature, JSON mode, tools.</div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div className="max-w-[85%] w-full">
                <div className={m.role === "user"
                  ? "bg-primary text-primary-foreground rounded-2xl px-4 py-2 whitespace-pre-wrap inline-block"
                  : "text-foreground/90 whitespace-pre-wrap"}>
                  {m.content || <span className="text-muted-foreground italic">Thinking…</span>}
                  {streaming && i === messages.length - 1 && m.role === "assistant" && (
                    <span className="inline-block w-2 h-4 align-middle bg-primary/70 ml-0.5 animate-pulse" />
                  )}
                </div>
                {m.meta && m.role === "assistant" && (
                  <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span>{m.meta.latencyMs}ms</span>
                    <span>·</span>
                    <span>{m.meta.promptTokens ?? "?"}→{m.meta.completionTokens ?? "?"} tok</span>
                    {(() => {
                      const c = estimateCost(model, m.meta.promptTokens, m.meta.completionTokens);
                      return c != null ? <><span>·</span><span>${c.toFixed(5)}</span></> : null;
                    })()}
                    <span>·</span>
                    <span>{m.meta.transport}</span>
                    {m.meta.provider && <><span>·</span><span>{m.meta.provider}</span></>}
                    <button className="ml-1 inline-flex items-center gap-1 hover:text-foreground" onClick={() => setInspectIdx(i)}>
                      <Bug className="w-3 h-3" /> inspect
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border bg-card/40">
        {lastMeta && (
          <div className="max-w-3xl mx-auto px-4 pt-2 text-[10px] text-muted-foreground flex flex-wrap gap-x-4">
            <span>last turn: {lastMeta.latencyMs}ms</span>
            <span>tokens {lastMeta.totalTokens ?? ((lastMeta.promptTokens ?? 0) + (lastMeta.completionTokens ?? 0))}</span>
            <span>transport {lastMeta.transport}</span>
            {lastMeta.model && <span>model {lastMeta.model}</span>}
          </div>
        )}
        <div className="max-w-3xl mx-auto p-4 flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message the Gateway…"
            rows={2}
            className="rounded-xl flex-1"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          {streaming ? (
            <Button onClick={stop} variant="outline" className="rounded-xl">
              <Square className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={send} disabled={!input.trim()} className="rounded-xl">
              <Send className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Request Inspector */}
      <Sheet open={inspectIdx !== null} onOpenChange={(o) => !o && setInspectIdx(null)}>
        <SheetContent side="right" className="w-[520px] sm:w-[620px] overflow-y-auto">
          <SheetHeader><SheetTitle>Request Inspector</SheetTitle></SheetHeader>
          {inspectIdx !== null && messages[inspectIdx]?.meta && (
            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Latency" value={`${messages[inspectIdx].meta!.latencyMs} ms`} />
                <Stat label="Transport" value={messages[inspectIdx].meta!.transport} />
                <Stat label="Model" value={messages[inspectIdx].meta!.model ?? "—"} />
                <Stat label="Provider" value={messages[inspectIdx].meta!.provider ?? "—"} />
                <Stat label="Prompt tok" value={String(messages[inspectIdx].meta!.promptTokens ?? "—")} />
                <Stat label="Compl. tok" value={String(messages[inspectIdx].meta!.completionTokens ?? "—")} />
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground mb-1">Request payload</div>
                <pre className="bg-muted/40 rounded-lg p-3 overflow-x-auto text-[10px]">
{JSON.stringify(messages[inspectIdx].meta!.requestPayload, null, 2)}
                </pre>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted-foreground mb-1">Response (first 500 chars)</div>
                <pre className="bg-muted/40 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap text-[10px]">
{messages[inspectIdx].meta!.responseSnippet ?? messages[inspectIdx].content.slice(0, 500)}
                </pre>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2 rounded-lg bg-muted/40">
      <div className="text-[9px] uppercase text-muted-foreground">{label}</div>
      <div className="text-xs font-medium">{value}</div>
    </div>
  );
}
