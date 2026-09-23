import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { PageHeader, DataTable, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  applyModelOverrides, setModelOverride, setDefaultModel, type AdminModel,
} from "@/services/providerModelService";

export default function ModelsPage() {
  const [models, setModels] = useState<AdminModel[]>([]);
  const [editing, setEditing] = useState<AdminModel | null>(null);

  const load = () => adminService.listModels().then((m) => setModels(applyModelOverrides(m)));
  useEffect(() => { load(); }, []);

  const toggle = (m: AdminModel) => {
    setModelOverride(m.id, { enabled: !m.enabled });
    setModels((prev) => prev.map((x) => (x.id === m.id ? { ...x, enabled: !m.enabled } : x)));
    toast.success(`${m.displayName} ${m.enabled ? "disabled" : "enabled"}`);
  };

  const makeDefault = (m: AdminModel) => {
    setDefaultModel(m.id, models.map((x) => x.id));
    setModels((prev) => prev.map((x) => ({ ...x, isDefault: x.id === m.id })));
    toast.success(`${m.displayName} is now the gateway default`);
  };

  const save = () => {
    if (!editing) return;
    setModelOverride(editing.id, {
      priority: editing.priority,
      tokenLimit: editing.tokenLimit,
      temperature: editing.temperature,
      notes: editing.notes,
      enabled: editing.enabled,
    });
    setModels((prev) => prev.map((x) => (x.id === editing.id ? editing : x)));
    setEditing(null);
    toast.success("Model configuration saved");
  };

  return (
    <>
      <PageHeader
        title="SI Models"
        description="Every registered model — internal Dipa SI models and external provider models. Enable, configure and assign defaults per component."
        actions={<Button size="sm" variant="outline" className="rounded-lg" onClick={load}>Refresh</Button>}
      />
      <DataTable
        columns={[
          { key: "displayName", label: "Model", render: (r: AdminModel) => (
            <div>
              <div className="font-medium text-foreground flex items-center gap-2">
                {r.displayName}
                {r.isDefault && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">default</span>}
              </div>
              <div className="text-xs text-muted-foreground">{r.id}</div>
            </div>
          ) },
          { key: "type", label: "Type", render: (r: AdminModel) => <span className="text-xs uppercase tracking-wider text-muted-foreground">{r.type}</span> },
          { key: "provider", label: "Provider" },
          { key: "version", label: "Version" },
          { key: "contextWindow", label: "Context", render: (r: AdminModel) => `${(r.contextWindow / 1000).toFixed(0)}K` },
          { key: "tokenLimit", label: "Max out", render: (r: AdminModel) => r.tokenLimit.toLocaleString() },
          { key: "priority", label: "Priority" },
          { key: "assignedComponents", label: "Assigned", render: (r: AdminModel) => (
            <div className="flex flex-wrap gap-1">
              {r.assignedComponents.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
              {r.assignedComponents.map((c: string) => (
                <span key={c} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{c}</span>
              ))}
            </div>
          ) },
          { key: "status", label: "Status", render: (r: AdminModel) => (
            <div className="flex items-center gap-2">
              <StatusPill status={r.enabled ? r.status : "down"} />
              <Switch checked={r.enabled} onCheckedChange={() => toggle(r)} />
            </div>
          ) },
          { key: "actions", label: "", render: (r: AdminModel) => (
            <div className="flex gap-1 justify-end">
              <Button size="sm" variant="ghost" className="rounded-lg h-7 text-xs" onClick={() => setEditing(r)}>
                Configure
              </Button>
              <Button
                size="sm" variant="ghost" className="rounded-lg h-7 text-xs"
                disabled={r.isDefault || !r.enabled}
                onClick={() => makeDefault(r)}
              >
                {r.isDefault ? "Default" : "Set default"}
              </Button>
            </div>
          ) },
        ]}
        rows={models}
      />

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {editing?.displayName}</DialogTitle>
            <DialogDescription>Routing priority and generation defaults for this model.</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Routing priority (1 = highest)</Label>
                  <Input
                    type="number" min={1} className="mt-1.5 rounded-lg" value={editing.priority}
                    onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) || 1 })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Max output tokens</Label>
                  <Input
                    type="number" min={1} className="mt-1.5 rounded-lg" value={editing.tokenLimit}
                    onChange={(e) => setEditing({ ...editing, tokenLimit: Number(e.target.value) || 1 })}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Default temperature</Label>
                <Input
                  type="number" step="0.1" min={0} max={2} className="mt-1.5 rounded-lg" value={editing.temperature}
                  onChange={(e) => setEditing({ ...editing, temperature: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label className="text-xs">Operator notes</Label>
                <Input
                  className="mt-1.5 rounded-lg" value={editing.notes}
                  placeholder="e.g. reserved for Dipa agent workloads"
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Enabled</Label>
                <Switch checked={editing.enabled} onCheckedChange={(v) => setEditing({ ...editing, enabled: v })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => setEditing(null)}>Cancel</Button>
            <Button className="rounded-lg" onClick={save}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
