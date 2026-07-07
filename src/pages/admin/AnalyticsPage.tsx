import { PageHeader, Section, StatTile } from "@/components/admin/AdminPrimitives";

export default function AnalyticsPage() {
  const providers = [
    { name: "Google", pct: 64 }, { name: "OpenAI", pct: 27 }, { name: "Anthropic", pct: 9 },
  ];
  const models = [
    { name: "ode-v3.0-agent", pct: 48 }, { name: "ode-v2.0", pct: 22 }, { name: "ode v1.2", pct: 18 },
    { name: "gpt-5", pct: 8 }, { name: "ode v1.1", pct: 4 },
  ];
  const trend = Array.from({ length: 14 }, (_, i) => ({ d: `D${i + 1}`, v: Math.round(3000 + Math.random() * 5000) }));
  const peak = Math.max(...trend.map((p) => p.v));

  return (
    <>
      <PageHeader title="Analytics" description="Deep usage, cost, and performance analytics across the platform." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Tokens (30d)" value="284.1M" />
        <StatTile label="Cost (30d)" value="$8,412" />
        <StatTile label="Active users" value="12,402" />
        <StatTile label="Avg tokens/req" value="1,204" />
      </div>

      <Section title="Requests trend — 14 days">
        <div className="flex items-end gap-1 h-40">
          {trend.map((p, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full bg-primary/70 rounded-t" style={{ height: `${(p.v / peak) * 100}%` }} />
              <div className="text-[10px] text-muted-foreground">{p.d}</div>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="By Provider">
          {providers.map((p) => (
            <div key={p.name} className="mb-2">
              <div className="flex justify-between text-xs mb-1"><span>{p.name}</span><span className="text-muted-foreground">{p.pct}%</span></div>
              <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary" style={{ width: `${p.pct}%` }} /></div>
            </div>
          ))}
        </Section>
        <Section title="By Model">
          {models.map((m) => (
            <div key={m.name} className="mb-2">
              <div className="flex justify-between text-xs mb-1"><span className="font-mono">{m.name}</span><span className="text-muted-foreground">{m.pct}%</span></div>
              <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary/70" style={{ width: `${m.pct}%` }} /></div>
            </div>
          ))}
        </Section>
      </div>
    </>
  );
}
