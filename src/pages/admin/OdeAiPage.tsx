import { PageHeader, Section, StatTile, StatusPill } from "@/components/admin/AdminPrimitives";

export default function OdeAiPage() {
  return (
    <>
      <PageHeader
        title="ODE AI"
        description="The brain behind Amineva — a unified AI platform routing every product through the ODE AI Gateway."
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Platform status" value={<StatusPill status="healthy" />} />
        <StatTile label="Internal models" value={4} />
        <StatTile label="External models" value={5} />
        <StatTile label="Applications" value={5} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="What is ODE AI?">
          <p className="text-sm text-muted-foreground leading-relaxed">
            ODE AI is Amineva's proprietary AI platform. It exposes a single, versioned Gateway that unifies
            multiple providers (OpenAI, Anthropic, Google) and internal Odeneho models behind a consistent
            interface — giving every Amineva product (Odeneho, Docs, Sheets, Slides, AGCollect) a common
            substrate for reasoning, streaming, tools, and memory.
          </p>
        </Section>
        <Section title="Architecture">
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• Gateway routes requests based on plan, rollout %, and A/B experiments.</li>
            <li>• Failover chain guarantees availability across providers.</li>
            <li>• Internal Odeneho models (v1.1 → v3.0-agent) live alongside external ones.</li>
            <li>• Tools registry gives models controlled access to platform capabilities.</li>
            <li>• Central prompt library provides versioned, testable system prompts.</li>
          </ul>
        </Section>
      </div>
    </>
  );
}
