import { useEffect, useState } from "react";
import { adminService, type ToolEntry } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";

export default function ToolsPage() {
  const [tools, setTools] = useState<ToolEntry[]>([]);
  useEffect(() => { adminService.listTools().then(setTools); }, []);

  return (
    <>
      <PageHeader title="Tool Registry" description="Every tool a model can call — internal capabilities and external integrations." />
      <DataTable
        columns={[
          { key: "name", label: "Tool" },
          { key: "category", label: "Category", render: (r) => <span className="text-xs uppercase tracking-wider text-muted-foreground">{r.category}</span> },
          { key: "status", label: "Status", render: (r) => <StatusPill status={r.status} /> },
          { key: "invocations24h", label: "Invocations (24h)", render: (r) => r.invocations24h.toLocaleString() },
          { key: "permissions", label: "Permissions", render: (r) => (
            <div className="flex gap-1 flex-wrap">
              {r.permissions.map((p: string) => (
                <span key={p} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{p}</span>
              ))}
            </div>
          ) },
        ]}
        rows={tools}
      />
    </>
  );
}
