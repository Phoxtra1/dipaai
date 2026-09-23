import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { PageHeader, StatusPill, Section } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  applyProviderOverrides, setProviderOverride, type AdminProvider,
} from "@/services/providerModelService";

export default function ProvidersPage() {
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [editing, setEditing] = useState<AdminProvider | null>(null);

  const load = () =>
    adminService.listProviders().then((p) => setProviders(applyProviderOverrides(p)));

  useEffect(() => { load(); }, []);

  const toggle = (p: AdminProvider) => {
    setProviderOverride(p.id, { enabled: !p.enabled });
    setProviders((prev) => prev.map((x) => (x.id === p.id ? { ...x, enabled: !p.enabled } : x)));
    toast.success(`${p.name} ${p.enabled ? "disabled" : "enabled"}`);
  };

  const save = () => {
    if (!editing) return;
    setProviderOverride(editing.id, {
      rateLimitPerMin: editing.rateLimitPerMin,
      failoverOrder: editing.failoverOrder,
    });
    setProviders((prev) => prev.map((x) => (x.id === editing.id ? editing : x)));
    setEditing(null);
    toast.success("Provider configuration saved");
  };

  return (
    <>
      <PageHeader
        title="SI Providers"
        description="Manage external providers connected to the Dipa SI Gateway — enable or disable traffic, tune rate limits, and set failover order."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {providers.map((p) => (
          <Section
            key={p.id}
            title={p.name}
            right={
              <div className="flex items-center gap-2">
                <StatusPill status={p.enabled ? p.status : "down"} />
                <Switch checked={p.enabled} onCheckedChange={() => toggle(p)} />
              </div>
            }
          >
            <dl className="grid grid-cols-2 gap-y-1.5 text-sm mb-3">
              <dt className="text-muted-foreground">Routing</dt>
              <dd>{p.enabled ? "Accepting traffic" : "Disabled"}</dd>
              <dt className="text-muted-foreground">Authenticated</dt><dd>{p.authenticated ? "Yes" : "No"}</dd>
              <dt className="text-muted-foreground">Models</dt><dd>{p.models.length}</dd>
              <dt className="text-muted-foreground">Requests today</dt><dd>{p.requestsToday.toLocaleString()}</dd>
              <dt className="text-muted-foreground">Cost today</dt><dd>${p.estimatedCostUSD.toFixed(2)}</dd>
              <dt className="text-muted-foreground">Rate limit</dt><dd>{p.rateLimitPerMin}/min</dd>
              <dt className="text-muted-foreground">Failover order</dt><dd>#{p.failoverOrder}</dd>
            </dl>
            <div className="flex flex-wrap gap-1 mb-3">
              {p.models.map((m) => (
                <span key={m} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{m}</span>
              ))}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="rounded-lg" onClick={() => setEditing(p)}>Configure</Button>
              <Button size="sm" variant="outline" className="rounded-lg" onClick={() => toast.success(`Testing ${p.name}…`)}>Test</Button>
              <Button size="sm" variant="ghost" className="rounded-lg" onClick={load}>Refresh</Button>
            </div>
          </Section>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {editing?.name}</DialogTitle>
            <DialogDescription>Gateway routing controls for this provider.</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Rate limit (requests / minute)</Label>
                <Input
                  type="number" min={0} className="mt-1.5 rounded-lg" value={editing.rateLimitPerMin}
                  onChange={(e) => setEditing({ ...editing, rateLimitPerMin: Number(e.target.value) || 0 })}
                />
              </div>
              <div>
                <Label className="text-xs">Failover order (1 = first)</Label>
                <Input
                  type="number" min={1} className="mt-1.5 rounded-lg" value={editing.failoverOrder}
                  onChange={(e) => setEditing({ ...editing, failoverOrder: Number(e.target.value) || 1 })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Enabled</Label>
                <Switch
                  checked={editing.enabled}
                  onCheckedChange={(v) => setEditing({ ...editing, enabled: v })}
                />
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
