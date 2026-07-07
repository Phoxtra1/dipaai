import { useEffect, useState } from "react";
import { adminService, type ComponentInfo } from "@/services/adminService";
import { PageHeader, Section, StatusPill } from "@/components/admin/AdminPrimitives";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ComponentsPage() {
  const [items, setItems] = useState<ComponentInfo[]>([]);
  useEffect(() => { adminService.listComponents().then(setItems); }, []);

  return (
    <>
      <PageHeader
        title="Platform Components"
        description="Every AI-powered application in the Amineva ecosystem, and the model, prompt, and tools driving it."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((c) => (
          <Section key={c.id} title={c.name} right={<StatusPill status={c.status} />}>
            <p className="text-sm text-muted-foreground mb-3">{c.description}</p>
            <dl className="grid grid-cols-2 gap-y-1.5 text-sm mb-3">
              <dt className="text-muted-foreground">Model</dt><dd className="font-mono text-xs">{c.assignedModel}</dd>
              <dt className="text-muted-foreground">Prompt</dt><dd className="font-mono text-xs">{c.assignedPromptId}</dd>
              <dt className="text-muted-foreground">Usage 24h</dt><dd>{c.usage24h.toLocaleString()}</dd>
            </dl>
            <div className="flex flex-wrap gap-1 mb-3">
              {c.assignedTools.map((t) => (
                <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{t}</span>
              ))}
            </div>
            <Button size="sm" variant="outline" className="rounded-lg w-full" onClick={() => toast(`Configure ${c.name}`)}>Configure</Button>
          </Section>
        ))}
      </div>
    </>
  );
}
