import { useEffect, useState } from "react";
import { adminService, type PromptEntry } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<PromptEntry[]>([]);
  useEffect(() => { adminService.listPrompts().then(setPrompts); }, []);

  return (
    <>
      <PageHeader
        title="Prompt Library"
        description="Version-controlled system, component, and template prompts."
        actions={<Button size="sm" className="rounded-lg" onClick={() => toast("Prompt editor opens in a follow-up.")}><Plus className="w-4 h-4 mr-1" /> New prompt</Button>}
      />
      <DataTable
        columns={[
          { key: "name", label: "Name", render: (r) => (
            <div>
              <div className="font-medium text-foreground">{r.name}</div>
              <div className="text-xs text-muted-foreground line-clamp-1">{r.preview}</div>
            </div>
          ) },
          { key: "category", label: "Category", render: (r) => <span className="text-xs uppercase tracking-wider text-muted-foreground">{r.category}</span> },
          { key: "version", label: "Version", render: (r) => `v${r.version}` },
          { key: "status", label: "Status", render: (r) => <StatusPill status={r.status} /> },
          { key: "updatedAt", label: "Updated", render: (r) => new Date(r.updatedAt).toLocaleString() },
          { key: "actions", label: "", render: () => (
            <div className="flex gap-1 justify-end">
              <Button size="sm" variant="ghost" className="rounded-lg h-7 text-xs" onClick={() => toast("Preview")}>Preview</Button>
              <Button size="sm" variant="ghost" className="rounded-lg h-7 text-xs" onClick={() => toast("Test")}>Test</Button>
            </div>
          ) },
        ]}
        rows={prompts}
      />
    </>
  );
}
