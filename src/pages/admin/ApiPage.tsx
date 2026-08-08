import { useEffect, useState } from "react";
import { adminService, type ApiEndpoint } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill, StatTile } from "@/components/admin/AdminPrimitives";

export default function ApiPage() {
  const [rows, setRows] = useState<ApiEndpoint[]>([]);
  useEffect(() => { adminService.listApiEndpoints().then(setRows); }, []);

  return (
    <>
      <PageHeader title="API Management" description="Endpoints exposed by the Dipa AI Gateway — health, auth, and traffic at a glance." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Endpoints" value={rows.length} />
        <StatTile label="Requests (24h)" value={rows.reduce((a, b) => a + b.requests24h, 0).toLocaleString()} />
        <StatTile label="Avg Latency" value={`${Math.round(rows.reduce((a, b) => a + b.avgLatencyMs, 0) / (rows.length || 1))} ms`} />
        <StatTile label="Uptime" value="99.98%" tone="good" />
      </div>
      <DataTable
        columns={[
          { key: "method", label: "Method", render: (r) => <span className="text-xs font-mono font-semibold text-primary">{r.method}</span> },
          { key: "path", label: "Path", render: (r) => <span className="font-mono text-xs">{r.path}</span> },
          { key: "auth", label: "Auth" },
          { key: "status", label: "Status", render: (r) => <StatusPill status={r.status} /> },
          { key: "requests24h", label: "Requests (24h)", render: (r) => r.requests24h.toLocaleString() },
          { key: "avgLatencyMs", label: "Latency", render: (r) => `${r.avgLatencyMs} ms` },
        ]}
        rows={rows}
      />
    </>
  );
}
