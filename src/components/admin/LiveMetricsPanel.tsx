import { useEffect, useRef, useState } from "react";
import { Section, StatusPill } from "./AdminPrimitives";
import { Wifi, WifiOff } from "lucide-react";

/**
 * Live metrics panel.
 *
 * Connects to the Dipa SI Gateway metrics WebSocket when
 * `VITE_DIPA_METRICS_WS` is set (e.g. wss://gateway.amineva.com/admin/metrics).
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

import { openMetricsSocket } from "@/services/gatewayClient";

const MAX_POINTS = 40;

export function LiveMetricsPanel({ onSample }: { onSample?: (t: Tick) => void } = {}) {
  const [connected, setConnected] = useState(false);
  const [source, setSource] = useState<"websocket" | "simulated">("simulated");
  const [ticks, setTicks] = useState<Tick[]>([]);
  const onSampleRef = useRef(onSample);
  onSampleRef.current = onSample;

  useEffect(() => {
    let sim: number | undefined;

    const push = (t: Tick) => {
      setTicks((prev) => [...prev.slice(-(MAX_POINTS - 1)), t]);
      onSampleRef.current?.({
        ...t,
        gatewayStatus: t.gatewayHealth === "critical" ? "down" : t.gatewayHealth,
      } as Tick);
    };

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

    const close = openMetricsSocket(
      (tick) => push(tick as Tick),
      (status) => {
        if (status === "open") { setSource("websocket"); setConnected(true); }
        if (status === "closed" || status === "error") {
          setConnected(false);
          if (!sim) startSimulator();
        }
      },
    );

    if (!close) startSimulator();

    return () => {
      if (sim) clearInterval(sim);
      close?.();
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
        Streaming live · updates every ~1.5s · set <code>VITE_DIPA_GATEWAY_WS</code> to point at the Python gateway.
      </div>
    </Section>
  );
}
