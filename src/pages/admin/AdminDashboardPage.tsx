import { useEffect, useState } from "react";
import { adminService, type DashboardMetrics } from "@/services/adminService";
import { PageHeader, StatTile, Section, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { LiveMetricsPanel } from "@/components/admin/LiveMetricsPanel";

export default function AdminDashboardPage() {
  const [m, setM] = useState<DashboardMetrics | null>(null);
  const load = () => adminService.getDashboardMetrics().then(setM);
  useEffect(() => { load(); }, []);

  if (!m) return <div className="text-sm text-muted-foreground">Loading executive dashboard…</div>;

  const peak = Math.max(...m.requestsTimeline.map((p) => p.requests));

  return (
    <>
      <PageHeader
        title="Executive Dashboard"
        description="Live health, cost, and usage across the ODE AI Gateway and every AI-powered application."
        actions={<Button size="sm" variant="outline" className="rounded-lg" onClick={load}><RefreshCw className="w-4 h-4 mr-1" /> Refresh</Button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatTile label="ODE AI Health" value={<StatusPill status={m.health} />} />
        <StatTile label="Gateway" value={<StatusPill status={m.gatewayStatus} />} />
        <StatTile label="Active Providers" value={m.activeProviders} />
        <StatTile label="Active Models" value={m.activeModels} />
        <StatTile label="Requests / min" value={m.requestsPerMin.toLocaleString()} tone="good" />
        <StatTile label="Total Requests (24h)" value={m.totalRequests24h.toLocaleString()} />
        <StatTile label="Avg Response" value={`${m.avgResponseMs} ms`} />
        <StatTile label="Active Sessions" value={m.activeSessions.toLocaleString()} />
        <StatTile label="Tokens Today" value={m.tokensToday.toLocaleString()} />
        <StatTile label="Estimated Cost" value={`$${m.estimatedCostUSD.toFixed(2)}`} />
        <StatTile label="Error Rate" value={`${m.errorRatePct}%`} tone={m.errorRatePct > 1 ? "warn" : "good"} />
        <StatTile label="Monthly Requests" value={m.monthlyRequests.toLocaleString()} />
      </div>

      <LiveMetricsPanel />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Section title="Requests — last 24h">
            <div className="flex items-end gap-1 h-40">
              {m.requestsTimeline.map((p, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-primary/70 rounded-t"
                    style={{ height: `${(p.requests / peak) * 100}%` }}
                    title={`${p.t}: ${p.requests.toLocaleString()}`}
                  />
                  {i % 3 === 0 && <div className="text-[10px] text-muted-foreground">{p.t}</div>}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Component Usage">
            <ul className="space-y-2">
              {m.componentUsage.map((c) => {
                const max = Math.max(...m.componentUsage.map((x) => x.requests));
                return (
                  <li key={c.component}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-foreground">{c.component}</span>
                      <span className="text-muted-foreground">{c.requests.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${(c.requests / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        </div>

        <div>
          <Section title="System Alerts">
            <ul className="space-y-3">
              {m.alerts.map((a) => (
                <li key={a.id} className="p-3 rounded-lg border border-border bg-background">
                  <div className="flex items-center justify-between mb-1">
                    <StatusPill status={a.severity} />
                    <span className="text-[11px] text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="text-sm font-medium">{a.title}</div>
                  <div className="text-xs text-muted-foreground">{a.detail}</div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
