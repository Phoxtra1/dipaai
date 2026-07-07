import { PageHeader, Section, StatTile } from "@/components/admin/AdminPrimitives";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export default function OdenehoAdminPage() {
  const [prompt, setPrompt] = useState("You are Odeneho, a distinguished AI assistant built by Amineva…");
  const [memory, setMemory] = useState(true);
  const [safety, setSafety] = useState(true);
  const [sessionCap, setSessionCap] = useState(50);

  return (
    <>
      <PageHeader
        title="Odeneho"
        description="Administer the Odeneho AI chat interface — the flagship consumer surface of ODE AI."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Active sessions" value="1,284" />
        <StatTile label="Messages (24h)" value="128,402" />
        <StatTile label="Default model" value="ode-v3.0-agent" />
        <StatTile label="Avg latency" value="612 ms" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="System Prompt">
          <Textarea rows={8} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="font-mono text-xs" />
          <div className="flex justify-end mt-2">
            <Button size="sm" className="rounded-lg" onClick={() => toast.success("System prompt saved")}>Save</Button>
          </div>
        </Section>

        <Section title="Chat Configuration">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div><Label>Memory</Label><div className="text-xs text-muted-foreground">Persist context across sessions.</div></div>
              <Switch checked={memory} onCheckedChange={setMemory} />
            </div>
            <div className="flex items-center justify-between">
              <div><Label>Safety policies</Label><div className="text-xs text-muted-foreground">Enable moderate-content check on all inputs.</div></div>
              <Switch checked={safety} onCheckedChange={setSafety} />
            </div>
            <div>
              <Label>Max messages / session</Label>
              <Input type="number" value={sessionCap} onChange={(e) => setSessionCap(+e.target.value)} className="mt-1 w-40" />
            </div>
            <div>
              <Label>Feature availability</Label>
              <div className="mt-2 flex flex-wrap gap-1">
                {["Voice", "Image gen", "File upload", "Web search", "Agent mode"].map((f) => (
                  <span key={f} className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{f}</span>
                ))}
              </div>
            </div>
          </div>
        </Section>
      </div>
    </>
  );
}
