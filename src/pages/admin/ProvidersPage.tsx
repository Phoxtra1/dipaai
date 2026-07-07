import { useEffect, useState } from "react";
import { adminService, type ProviderInfo } from "@/services/adminService";
import { PageHeader, StatusPill, Section } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  useEffect(() => { adminService.listProviders().then(setProviders); }, []);

  return (
    <>
      <PageHeader
        title="AI Providers"
        description="Manage external providers connected to the ODE AI Gateway. New providers can be plugged into the same interface."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {providers.map((p) => (
          <Section key={p.id} title={p.name} right={<StatusPill status={p.status} />}>
            <dl className="grid grid-cols-2 gap-y-1.5 text-sm mb-3">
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
              <Button size="sm" variant="outline" className="rounded-lg" onClick={() => toast.success(`Testing ${p.name}…`)}>Test</Button>
              <Button size="sm" variant="outline" className="rounded-lg" onClick={() => toast(`${p.name} refreshed`)}>Refresh</Button>
              <Button size="sm" variant={p.status === "down" ? "default" : "ghost"} className="rounded-lg" onClick={() => toast(`Toggled ${p.name}`)}>
                {p.status === "down" ? "Enable" : "Disable"}
              </Button>
            </div>
          </Section>
        ))}
      </div>
    </>
  );
}
