import { useEffect, useState } from "react";
import { adminService, type ModelInfo } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ModelsPage() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  useEffect(() => { adminService.listModels().then(setModels); }, []);

  return (
    <>
      <PageHeader
        title="AI Models"
        description="Every registered model — internal ODE AI models and external provider models. Assign defaults per component."
      />
      <DataTable
        columns={[
          { key: "displayName", label: "Model", render: (r) => (
            <div>
              <div className="font-medium text-foreground">{r.displayName}</div>
              <div className="text-xs text-muted-foreground">{r.id}</div>
            </div>
          ) },
          { key: "type", label: "Type", render: (r) => <span className="text-xs uppercase tracking-wider text-muted-foreground">{r.type}</span> },
          { key: "provider", label: "Provider" },
          { key: "version", label: "Version" },
          { key: "contextWindow", label: "Context", render: (r) => `${(r.contextWindow / 1000).toFixed(0)}K` },
          { key: "priority", label: "Priority" },
          { key: "assignedComponents", label: "Assigned", render: (r) => (
            <div className="flex flex-wrap gap-1">
              {r.assignedComponents.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
              {r.assignedComponents.map((c: string) => (
                <span key={c} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{c}</span>
              ))}
            </div>
          ) },
          { key: "status", label: "Status", render: (r) => <StatusPill status={r.status} /> },
          { key: "actions", label: "", render: (r) => (
            <div className="flex gap-1 justify-end">
              <Button size="sm" variant="ghost" className="rounded-lg h-7 text-xs" onClick={() => toast(`Set ${r.displayName} as default`)}>
                {r.isDefault ? "Default" : "Set default"}
              </Button>
            </div>
          ) },
        ]}
        rows={models}
      />
    </>
  );
}
