import { useEffect, useRef, useState } from "react";
import { Section, StatusPill } from "./AdminPrimitives";
import { Wifi, WifiOff } from "lucide-react";

/**
 * Live metrics panel.
 *
 * Connects to the OdeAI Gateway metrics WebSocket when
 * `VITE_ODEAI_METRICS_WS` is set (e.g. wss://gateway.amineva.com/admin/metrics).
 * Falls back to a client-side simulator so the UI stays live during preview.
 *
 * Expected message shape from the backend:
 *   { ts:number, gatewayHealth:"healthy"|"degraded"|"critical",
 *     queueDepth:number, activeRequests:number, rps:number,
 *     workers:{ id:string, status:string, jobs:number }[] }
 */

type Tick = {
  ts: number;
  gatewayHealth: "healthy" | "degraded" | "critical";
  queueDepth: number;
  activeRequests: number;
  rps: number;
};

const WS_URL = (import.meta as any).env?.VITE_ODEAI_METRICS_WS as string | undefined;
const MAX_POINTS = 40;

export function LiveMetricsPanel() {
  const [connected, setConnected] = useState(false);
  const [source, setSource] = useState<"websocket" | "simulated">("simulated");
  const [ticks, setTicks] = useState<Tick[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let sim: number | undefined;

    const push = (t: Tick) => setTicks((prev) => [...prev.slice(-(MAX_POINTS - 1)), t]);

    const startSimulator = () => {
      setSource("simulated");
      setConnected(true);
      sim = window.setInterval(() => {
        const rps = 40 + Math.round(Math.random() * 40);
        push({
          ts: Date.now(),
          gatewayHealth: rps > 70 ? "degraded" : "healthy",
          queueDepth: Math.max(0, Math.round(rps / 4 + (Math.random() * 10 - 5))),
          activeRequests: Math.round(rps / 2),
          rps,
        });
      }, 1500);
    };

    if (WS_URL) {
      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        ws.onopen = () => { setSource("websocket"); setConnected(true); };
        ws.onmessage = (ev) => {
          try { push(JSON.parse(ev.data) as Tick); } catch { /* ignore */ }
        };
        ws.onerror = () => { setConnected(false); startSimulator(); };
        ws.onclose = () => { setConnected(false); if (!sim) startSimulator(); };
      } catch {
        startSimulator();
      }
    } else {
      startSimulator();
    }

    return () => {
      if (sim) clearInterval(sim);
      wsRef.current?.close();
    };
  }, []);

  const latest = ticks[ticks.length - 1];
  const peakRps = Math.max(1, ...ticks.map((t) => t.rps));

  return (
    <Section
      title="Live Metrics (WebSocket)"
      right={
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          {connected ? <Wifi className="w-3.5 h-3.5 text-emerald-500" /> : <WifiOff className="w-3.5 h-3.5 text-red-500" />}
          <span>{source === "websocket" ? "gateway ws" : "simulated stream"}</span>
        </div>
      }
    >
      <div className="grid grid-cols-4 gap-3 mb-3 text-center">
        <div className="p-2 rounded-lg bg-muted/40">
          <div className="text-[10px] uppercase text-muted-foreground">Health</div>
          <div className="mt-1"><StatusPill status={latest?.gatewayHealth ?? "info"} /></div>
        </div>
        <div className="p-2 rounded-lg bg-muted/40">
          <div className="text-[10px] uppercase text-muted-foreground">RPS</div>
          <div className="text-sm font-semibold">{latest?.rps ?? 0}</div>
        </div>
        <div className="p-2 rounded-lg bg-muted/40">
          <div className="text-[10px] uppercase text-muted-foreground">Queue</div>
          <div className="text-sm font-semibold">{latest?.queueDepth ?? 0}</div>
        </div>
        <div className="p-2 rounded-lg bg-muted/40">
          <div className="text-[10px] uppercase text-muted-foreground">Active</div>
          <div className="text-sm font-semibold">{latest?.activeRequests ?? 0}</div>
        </div>
      </div>
      <div className="flex items-end gap-[2px] h-24">
        {ticks.map((t, i) => (
          <div
            key={i}
            className="flex-1 bg-primary/70 rounded-t"
            style={{ height: `${(t.rps / peakRps) * 100}%` }}
            title={`${new Date(t.ts).toLocaleTimeString()} · ${t.rps} rps`}
          />
        ))}
      </div>
      <div className="text-[10px] text-muted-foreground mt-2">
        Streaming live · updates every ~1.5s · set <code>VITE_ODEAI_METRICS_WS</code> to point at the Python gateway.
      </div>
    </Section>
  );
}
