import { useEffect, useState } from "react";
import { adminService, type FeatureFlag } from "@/services/adminService";
import { PageHeader, DataTable } from "@/components/admin/AdminPrimitives";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function FlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  useEffect(() => { adminService.listFlags().then(setFlags); }, []);

  const toggle = (key: string) => {
    setFlags((f) => f.map((x) => x.key === key ? { ...x, enabled: !x.enabled } : x));
    toast.success(`Toggled ${key}`);
  };

  return (
    <>
      <PageHeader title="Feature Flags" description="Enable, disable, and roll out features across stages." />
      <DataTable
        columns={[
          { key: "label", label: "Feature", render: (r) => (
            <div><div className="font-medium">{r.label}</div><div className="text-xs text-muted-foreground font-mono">{r.key}</div></div>
          ) },
          { key: "stage", label: "Stage", render: (r) => <span className="text-xs uppercase tracking-wider text-muted-foreground">{r.stage}</span> },
          { key: "rolloutPercent", label: "Rollout", render: (r) => `${r.rolloutPercent}%` },
          { key: "enabled", label: "Enabled", render: (r) => <Switch checked={r.enabled} onCheckedChange={() => toggle(r.key)} /> },
        ]}
        rows={flags}
      />
    </>
  );
}
