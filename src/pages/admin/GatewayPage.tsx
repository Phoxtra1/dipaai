import { useEffect, useState } from "react";
import { adminService, type GatewayStatus } from "@/services/adminService";
import { PageHeader, Section, StatTile, StatusPill, DataTable } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCw } from "lucide-react";
import { toast } from "sonner";

export default function GatewayPage() {
  const [g, setG] = useState<GatewayStatus | null>(null);
  useEffect(() => { adminService.getGatewayStatus().then(setG); }, []);
  if (!g) return null;

  const logs = [
    { id: 1, ts: "12:04:22", level: "info", msg: "Provider google/gemini-3-flash-preview responded in 412ms" },
    { id: 2, ts: "12:04:20", level: "warn", msg: "Retry attempt 1 on anthropic/claude-3.5-sonnet" },
    { id: 3, ts: "12:04:15", level: "info", msg: "Worker #7 acquired job q_18402" },
    { id: 4, ts: "12:04:11", level: "info", msg: "Rate limit remaining 82% for openai" },
    { id: 5, ts: "12:04:02", level: "error", msg: "Timeout on external tool 'code_exec' (30s)" },
  ];

  return (
    <>
      <PageHeader
        title="Dipa AI Gateway"
        description="Central request router and orchestration layer for every AI-powered application."
        actions={
          <>
            <Button size="sm" variant="outline" className="rounded-lg" onClick={() => toast.success("Gateway healthcheck triggered")}><RotateCw className="w-4 h-4 mr-1" /> Healthcheck</Button>
            <Button size="sm" variant="outline" className="rounded-lg" onClick={() => toast("Gateway paused (mock)")}><Pause className="w-4 h-4 mr-1" /> Pause</Button>
            <Button size="sm" className="rounded-lg" onClick={() => toast.success("Gateway resumed (mock)")}><Play className="w-4 h-4 mr-1" /> Resume</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Status" value={<StatusPill status={g.status} />} />
        <StatTile label="Gateway Version" value={g.version} />
        <StatTile label="API Version" value={g.apiVersion} />
        <StatTile label="Workers" value={g.workers} />
        <StatTile label="Queue Depth" value={g.queueDepth} tone={g.queueDepth > 100 ? "warn" : "good"} />
        <StatTile label="Processing / min" value={g.processingRatePerMin} />
        <StatTile label="Rate Limit / min" value={g.rateLimitPerMin} />
        <StatTile label="Uptime" value={`${Math.round(g.uptimeSeconds / 3600)}h`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Configuration">
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Timeout</dt><dd>{g.timeoutMs} ms</dd>
            <dt className="text-muted-foreground">Retry policy</dt><dd>{g.retryPolicy.maxRetries} retries · {g.retryPolicy.backoffMs}ms backoff</dd>
            <dt className="text-muted-foreground">Rate limit</dt><dd>{g.rateLimitPerMin}/min</dd>
            <dt className="text-muted-foreground">Failover</dt><dd>google → openai → anthropic</dd>
          </dl>
        </Section>
        <Section title="Gateway Logs (live tail)">
          <DataTable
            columns={[
              { key: "ts", label: "Time", className: "w-24" },
              { key: "level", label: "Level", className: "w-24", render: (r) => <StatusPill status={r.level === "error" ? "critical" : r.level === "warn" ? "warning" : "info"} /> },
              { key: "msg", label: "Message" },
            ]}
            rows={logs}
          />
        </Section>
      </div>
    </>
  );
}
