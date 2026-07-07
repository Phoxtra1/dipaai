import { useEffect, useMemo, useState } from "react";
import { adminService, type AuditEvent } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";
import { Input } from "@/components/ui/input";

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { adminService.listAudit().then(setEvents); }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return events.filter((e) => !s || [e.actor, e.action, e.target, e.category].join(" ").toLowerCase().includes(s));
  }, [q, events]);

  return (
    <>
      <PageHeader
        title="Audit Logs"
        description="Every administrative, gateway, and security event — filterable and searchable."
        actions={<Input placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-64 rounded-lg" />}
      />
      <DataTable
        columns={[
          { key: "timestamp", label: "Time", render: (r) => new Date(r.timestamp).toLocaleString() },
          { key: "actor", label: "Actor" },
          { key: "action", label: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
          { key: "target", label: "Target", render: (r) => <span className="font-mono text-xs">{r.target}</span> },
          { key: "category", label: "Category" },
          { key: "severity", label: "Severity", render: (r) => <StatusPill status={r.severity} /> },
        ]}
        rows={filtered}
      />
    </>
  );
}
