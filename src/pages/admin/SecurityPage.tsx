import { PageHeader, Section, StatTile, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";
import { ADMIN_ROLE_LABELS } from "@/services/adminRoleService";

export default function SecurityPage() {
  const authLogs = [
    { id: 1, ts: "12:04", actor: "admin@amineva.com", event: "sign_in", severity: "info" },
    { id: 2, ts: "11:58", actor: "unknown", event: "sign_in_failed", severity: "warning" },
    { id: 3, ts: "11:42", actor: "api_key:sk_***4h2", event: "invalid_key", severity: "critical" },
  ];
  const matrix = [
    { section: "Providers", roles: ["Super Admin", "Administrator", "Operations"] },
    { section: "Models", roles: ["Super Admin", "Administrator", "SI Engineer"] },
    { section: "Security", roles: ["Super Admin", "Administrator", "Security Auditor"] },
    { section: "Audit Logs", roles: ["Super Admin", "Administrator", "Security Auditor"] },
    { section: "Feature Flags", roles: ["Super Admin", "Administrator", "Operations"] },
  ];

  return (
    <>
      <PageHeader title="Security Center" description="RBAC, sessions, API keys, and security signals." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Roles" value={Object.keys(ADMIN_ROLE_LABELS).length} />
        <StatTile label="Active sessions" value="1,284" />
        <StatTile label="API keys" value="42" />
        <StatTile label="Critical alerts (24h)" value="1" tone="warn" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Authentication log">
          <DataTable
            columns={[
              { key: "ts", label: "Time" },
              { key: "actor", label: "Actor" },
              { key: "event", label: "Event" },
              { key: "severity", label: "Severity", render: (r) => <StatusPill status={r.severity} /> },
            ]}
            rows={authLogs}
          />
        </Section>
        <Section title="Permission matrix">
          <DataTable
            columns={[
              { key: "section", label: "Section" },
              { key: "roles", label: "Allowed roles", render: (r) => (
                <div className="flex flex-wrap gap-1">
                  {r.roles.map((n: string) => <span key={n} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{n}</span>)}
                </div>
              ) },
            ]}
            rows={matrix}
          />
        </Section>
      </div>
    </>
  );
}
