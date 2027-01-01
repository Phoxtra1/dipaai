import { useEffect, useState } from "react";
import { adminService, type DashboardMetrics } from "@/services/adminService";
import { PageHeader, StatTile, Section, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertTriangle, Radio, Download, FileText } from "lucide-react";
import { LiveMetricsPanel } from "@/components/admin/LiveMetricsPanel";
import { AlertRulesPanel } from "@/components/admin/AlertRulesPanel";
import { evaluateAlerts } from "@/services/alertRulesService";
import { exportMetricsCsv, exportMetricsPdf } from "@/lib/exportMetrics";
import { toast } from "sonner";

export default function AdminDashboardPage() {
  const [m, setM] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [live, setLive] = useState(true);
  const [lastTick, setLastTick] = useState<number | null>(null);
  const [alertTick, setAlertTick] = useState(0);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await adminService.getDashboardMetrics();
      setM(data);
      setLastTick(Date.now());

      // Real-time alerting: evaluate admin-configured rules on every tick.
      const fired = evaluateAlerts({
        errorRatePct: data.errorRatePct,
        queueDepth: data.queueDepth,
        workers: data.workers,
        gatewayStatus: data.gatewayStatus,
      });
      if (fired.length) {
        setAlertTick((t) => t + 1);
        for (const a of fired) {
          toast[a.severity === "critical" ? "error" : "warning"](a.title, { description: a.detail });
        }
      }
    } catch (e: any) {
      console.error("[AdminDashboardPage] getDashboardMetrics failed", e);
      setError(e?.message || "Failed to load dashboard metrics.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);


  // Live wiring: poll the gateway (or simulated telemetry) every 10s.
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => load(true), 10_000);
    return () => clearInterval(id);
  }, [live]);

  if (loading && !m) {
    return <div className="text-sm text-muted-foreground p-6">Loading executive dashboard…</div>;
  }

  if (error && !m) {
    return (
      <div className="p-6">
        <PageHeader
          title="Executive Dashboard"
          description="Live health, cost, and usage across the Dipa SI Gateway."
          actions={
            <Button size="sm" variant="outline" className="rounded-lg" onClick={() => load()}>
              <RefreshCw className="w-4 h-4 mr-1" /> Retry
            </Button>
          }
        />
        <div className="mt-6 p-4 rounded-lg border border-destructive/40 bg-destructive/5 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-destructive mt-0.5" />
          <div>
            <div className="font-medium text-destructive">Dashboard temporarily unavailable</div>
            <div className="text-muted-foreground">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!m) return null;

  const timeline = m.requestsTimeline ?? [];
  const componentUsage = m.componentUsage ?? [];
  const alerts = m.alerts ?? [];
  const peak = timeline.length ? Math.max(...timeline.map((p) => p.requests)) : 0;
  const usageMax = componentUsage.length
    ? Math.max(...componentUsage.map((x) => x.requests))
    : 0;

  return (
    <>
      <PageHeader
        title="Executive Dashboard"
        description="Live health, cost, and usage across the Dipa SI Gateway and every SI-powered application."
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-full border border-border text-muted-foreground">
              <Radio className={`w-3 h-3 ${live ? "text-emerald-500 animate-pulse" : "text-muted-foreground"}`} />
              {m.source === "cloud" ? "Lovable Cloud activity" : m.source === "gateway" ? "live gateway" : "gateway offline"}
              {lastTick && <span>· {new Date(lastTick).toLocaleTimeString()}</span>}
            </span>
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => setLive((v) => !v)}>
              {live ? "Pause live" : "Resume live"}
            </Button>
            <Button
              size="sm" variant="outline" className="rounded-lg"
              onClick={() => { exportMetricsCsv(m); toast.success("CSV export downloaded"); }}
            >
              <Download className="w-4 h-4 mr-1" /> CSV
            </Button>
            <Button
              size="sm" variant="outline" className="rounded-lg"
              onClick={() => {
                const ok = exportMetricsPdf(m);
                if (!ok) toast.error("Allow pop-ups to export the PDF report");
              }}
            >
              <FileText className="w-4 h-4 mr-1" /> PDF
            </Button>
            <Button size="sm" variant="outline" className="rounded-lg" onClick={() => load()}>
              <RefreshCw className="w-4 h-4 mr-1" /> Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatTile label="Dipa SI Health" value={<StatusPill status={m.health} />} />

        <StatTile label="Gateway" value={<StatusPill status={m.gatewayStatus} />} />
        <StatTile label="Active Providers" value={m.activeProviders} />
        <StatTile label="Active Models" value={m.activeModels} />
        <StatTile label="Requests / min" value={m.requestsPerMin.toLocaleString()} tone="good" />
        <StatTile label="Total Requests (24h)" value={m.totalRequests24h.toLocaleString()} />
        <StatTile label="Avg Response" value={`${m.avgResponseMs} ms`} />
        <StatTile label="Active Sessions" value={m.source === "cloud" ? "—" : m.activeSessions.toLocaleString()} />
        <StatTile label="Tokens Today" value={m.tokensToday.toLocaleString()} />
        <StatTile label="Estimated Cost" value={m.source === "cloud" ? "—" : `$${m.estimatedCostUSD.toFixed(2)}`} />
        <StatTile
          label="Error Rate"
          value={`${m.errorRatePct}%`}
          tone={m.errorRatePct > 1 ? "warn" : "good"}
        />
        <StatTile label="Monthly Requests" value={m.monthlyRequests.toLocaleString()} />
        <StatTile label="Queue Depth" value={m.queueDepth ?? "—"} tone={(m.queueDepth ?? 0) > 25 ? "warn" : "good"} />
        <StatTile label="Workers" value={m.workers ?? "—"} />
        <StatTile
          label="Uptime"
          value={m.uptimeSeconds != null ? `${Math.floor(m.uptimeSeconds / 3600)}h` : "—"}
        />
      </div>

      <LiveMetricsPanel onSample={(s) => {
        const fired = evaluateAlerts(s);
        if (fired.length) {
          setAlertTick((t) => t + 1);
          for (const a of fired) {
            toast[a.severity === "critical" ? "error" : "warning"](a.title, { description: a.detail });
          }
        }
      }} />

      <AlertRulesPanel refreshKey={alertTick} />


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Section title="Requests — last 24h">
            {timeline.length === 0 ? (
              <div className="text-xs text-muted-foreground py-6 text-center">
                No traffic recorded in the last 24 hours.
              </div>
            ) : (
              <div className="flex items-end gap-1 h-40">
                {timeline.map((p, i) => (
                  <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
                    <div
                      className="w-full bg-primary/70 rounded-t min-h-[2px]"
                      style={{ height: peak > 0 ? `${(p.requests / peak) * 100}%` : "0%" }}
                      title={`${p.t}: ${p.requests.toLocaleString()}`}
                    />
                    {i % 3 === 0 && (
                      <div className="text-[10px] text-muted-foreground">{p.t}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Component Usage">
            {componentUsage.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No component usage data yet.</div>
            ) : (
              <ul className="space-y-2">
                {componentUsage.map((c) => (
                  <li key={c.component}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-foreground">{c.component}</span>
                      <span className="text-muted-foreground">
                        {c.requests.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{
                          width: usageMax > 0 ? `${(c.requests / usageMax) * 100}%` : "0%",
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div>
          <Section title="System Alerts">
            {alerts.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No active alerts.</div>
            ) : (
              <ul className="space-y-3">
                {alerts.map((a) => (
                  <li key={a.id} className="p-3 rounded-lg border border-border bg-background">
                    <div className="flex items-center justify-between mb-1">
                      <StatusPill status={a.severity} />
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(a.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm font-medium">{a.title}</div>
                    <div className="text-xs text-muted-foreground">{a.detail}</div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
