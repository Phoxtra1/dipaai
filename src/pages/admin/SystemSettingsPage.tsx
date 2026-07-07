import { PageHeader, Section } from "@/components/admin/AdminPrimitives";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export default function SystemSettingsPage() {
  const [maintenance, setMaintenance] = useState(false);
  const [notify, setNotify] = useState(true);
  const [logsRetentionDays, setLogsRetentionDays] = useState(30);

  return (
    <>
      <PageHeader title="System Settings" description="Global configuration for the ODE AI platform." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="OdeAI Defaults">
          <div className="space-y-3 text-sm">
            <div><Label>Default model</Label><Input defaultValue="ode-v3.0-agent" className="mt-1" /></div>
            <div><Label>Default provider</Label><Input defaultValue="google" className="mt-1" /></div>
            <div><Label>Default temperature</Label><Input type="number" defaultValue={0.7} step={0.1} className="mt-1 w-32" /></div>
          </div>
        </Section>
        <Section title="Gateway">
          <div className="space-y-3 text-sm">
            <div><Label>Request timeout (ms)</Label><Input type="number" defaultValue={30000} className="mt-1 w-40" /></div>
            <div><Label>Rate limit / min</Label><Input type="number" defaultValue={600} className="mt-1 w-40" /></div>
            <div><Label>Max retries</Label><Input type="number" defaultValue={3} className="mt-1 w-32" /></div>
          </div>
        </Section>
        <Section title="Logging & Backup">
          <div className="space-y-3">
            <div><Label>Log retention (days)</Label><Input type="number" value={logsRetentionDays} onChange={(e) => setLogsRetentionDays(+e.target.value)} className="mt-1 w-32" /></div>
            <div className="flex items-center justify-between"><Label>Nightly backup</Label><Switch defaultChecked /></div>
          </div>
        </Section>
        <Section title="Notifications & Maintenance">
          <div className="space-y-3">
            <div className="flex items-center justify-between"><Label>Alert emails</Label><Switch checked={notify} onCheckedChange={setNotify} /></div>
            <div className="flex items-center justify-between">
              <div><Label>Maintenance mode</Label><div className="text-xs text-muted-foreground">Rejects new traffic with a friendly page.</div></div>
              <Switch checked={maintenance} onCheckedChange={setMaintenance} />
            </div>
          </div>
        </Section>
      </div>
      <div className="flex justify-end mt-4">
        <Button className="rounded-lg" onClick={() => toast.success("Settings saved")}>Save settings</Button>
      </div>
    </>
  );
}
