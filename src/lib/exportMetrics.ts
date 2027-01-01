/** Export helpers for the Executive Dashboard (CSV + printable PDF). */

import type { DashboardMetrics } from "@/services/adminService";
import { getAlertLog } from "@/services/alertRulesService";

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function esc(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportMetricsCsv(m: DashboardMetrics) {
  const rows: (string | number)[][] = [
    ["section", "metric", "value"],
    ["health", "gateway health", m.health],
    ["health", "gateway status", m.gatewayStatus],
    ["health", "queue depth", m.queueDepth ?? ""],
    ["health", "workers", m.workers ?? ""],
    ["health", "uptime (s)", m.uptimeSeconds ?? ""],
    ["health", "data source", m.source ?? "unknown"],
    ["traffic", "requests / min", m.requestsPerMin],
    ["traffic", "requests 24h", m.totalRequests24h],
    ["traffic", "monthly requests", m.monthlyRequests],
    ["traffic", "avg response (ms)", m.avgResponseMs],
    ["traffic", "active sessions", m.source === "cloud" ? "Not measured" : m.activeSessions],
    ["traffic", "error rate (%)", m.errorRatePct],
    ["cost", "tokens today", m.tokensToday],
    ["cost", "estimated cost (USD)", m.source === "cloud" ? "Not measured" : m.estimatedCostUSD.toFixed(2)],
    ["capacity", "active providers", m.activeProviders],
    ["capacity", "active models", m.activeModels],
  ];

  for (const p of m.requestsTimeline ?? []) rows.push(["timeline", p.t, p.requests]);
  for (const c of m.componentUsage ?? []) rows.push(["component usage", c.component, c.requests]);
  for (const a of m.alerts ?? []) rows.push(["alert", `${a.severity}: ${a.title}`, a.detail]);
  for (const a of getAlertLog()) {
    rows.push(["alert history", `${a.severity}: ${a.title}`, `${new Date(a.createdAt).toLocaleString()} — ${a.detail}`]);
  }

  download(
    `dipa-executive-dashboard-${stamp()}.csv`,
    "text/csv;charset=utf-8",
    rows.map((r) => r.map(esc).join(",")).join("\n"),
  );
}

/** Opens a print-ready report; the browser print dialog saves it as PDF. */
export function exportMetricsPdf(m: DashboardMetrics) {
  const tile = (label: string, value: string) =>
    `<div class="tile"><span>${label}</span><strong>${value}</strong></div>`;

  const html = `<!doctype html><html><head><meta charset="utf-8">
<title>Dipa SI — Executive Dashboard ${new Date().toLocaleString()}</title>
<style>
  body{font-family:ui-sans-serif,system-ui,sans-serif;color:#111;margin:32px}
  h1{font-size:20px;margin:0} .sub{color:#666;font-size:12px;margin:4px 0 20px}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:20px}
  .tile{border:1px solid #ddd;border-radius:8px;padding:10px}
  .tile span{display:block;font-size:10px;color:#666;text-transform:uppercase}
  .tile strong{font-size:16px}
  h2{font-size:13px;margin:18px 0 6px}
  table{width:100%;border-collapse:collapse;font-size:11px}
  th,td{border-bottom:1px solid #eee;text-align:left;padding:4px 6px}
</style></head><body>
<h1>Dipa SI — Executive Dashboard</h1>
<div class="sub">Generated ${new Date().toLocaleString()} · source: ${m.source ?? "unknown"}</div>
<div class="grid">
  ${tile("Health", m.health)}
  ${tile("Gateway", m.gatewayStatus)}
  ${tile("Requests / min", m.requestsPerMin.toLocaleString())}
  ${tile("Requests 24h", m.totalRequests24h.toLocaleString())}
  ${tile("Avg response", `${m.avgResponseMs} ms`)}
  ${tile("Error rate", `${m.errorRatePct}%`)}
  ${tile("Tokens today", m.tokensToday.toLocaleString())}
  ${tile("Estimated cost", m.source === "cloud" ? "Not measured" : `$${m.estimatedCostUSD.toFixed(2)}`)}
  ${tile("Queue depth", String(m.queueDepth ?? "—"))}
  ${tile("Workers", String(m.workers ?? "—"))}
  ${tile("Active sessions", m.source === "cloud" ? "Not measured" : m.activeSessions.toLocaleString())}
  ${tile("Active models", String(m.activeModels))}
</div>
<h2>Requests — last 24h</h2>
<table><thead><tr><th>Bucket</th><th>Requests</th></tr></thead><tbody>
${(m.requestsTimeline ?? []).map((p) => `<tr><td>${p.t}</td><td>${p.requests.toLocaleString()}</td></tr>`).join("")}
</tbody></table>
<h2>Component usage</h2>
<table><thead><tr><th>Component</th><th>Requests</th></tr></thead><tbody>
${(m.componentUsage ?? []).map((c) => `<tr><td>${c.component}</td><td>${c.requests.toLocaleString()}</td></tr>`).join("")}
</tbody></table>
<h2>Health & alert history</h2>
<table><thead><tr><th>Time</th><th>Severity</th><th>Alert</th><th>Detail</th></tr></thead><tbody>
${[...(m.alerts ?? []).map((a) => ({ createdAt: new Date(a.createdAt).getTime(), severity: a.severity, title: a.title, detail: a.detail })), ...getAlertLog()]
  .map((a) => `<tr><td>${new Date(a.createdAt).toLocaleString()}</td><td>${a.severity}</td><td>${a.title}</td><td>${a.detail}</td></tr>`)
  .join("") || `<tr><td colspan="4">No alerts recorded.</td></tr>`}
</tbody></table>
<script>window.onload = () => window.print();</script>
</body></html>`;

  const w = window.open("", "_blank", "width=1024,height=768");
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  return true;
}
