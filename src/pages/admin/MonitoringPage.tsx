import { useEffect, useState } from "react";
import { PageHeader, Section, StatTile, StatusPill, DataTable } from "@/components/admin/AdminPrimitives";

export default function MonitoringPage() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick((t) => t + 1), 3000); return () => clearInterval(i); }, []);
  const active = 40 + (tick % 12);
  const workers = [
    { id: "w1", status: "healthy", jobs: 4 }, { id: "w2", status: "healthy", jobs: 3 },
    { id: "w3", status: "degraded", jobs: 8 }, { id: "w4", status: "healthy", jobs: 2 },
  ];
  const logs = [
    { id: 1, ts: "12:04:22", level: "info", msg: `Serving ${active} active requests` },
    { id: 2, ts: "12:04:20", level: "warn", msg: "Worker w3 approaching queue depth" },
    { id: 3, ts: "12:04:15", level: "info", msg: "Background job jobs.tokenize completed" },
    { id: 4, ts: "12:04:02", level: "error", msg: "External tool code_exec timed out" },
  ];

  return (
    <>
      <PageHeader title="Monitoring" description="Live health of workers, queues, background jobs, and error signals." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Active requests" value={active} />
        <StatTile label="Queue depth" value={workers.reduce((a, w) => a + w.jobs, 0)} />
        <StatTile label="Workers" value={workers.length} />
        <StatTile label="Error rate" value="0.42%" tone="good" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Workers">
          <DataTable
            columns={[
              { key: "id", label: "Worker" },
              { key: "status", label: "Status", render: (r) => <StatusPill status={r.status} /> },
              { key: "jobs", label: "Active jobs" },
            ]}
            rows={workers}
          />
        </Section>
        <Section title="Live Logs">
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
