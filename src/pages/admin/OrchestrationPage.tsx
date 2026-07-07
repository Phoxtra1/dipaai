import { PageHeader, Section } from "@/components/admin/AdminPrimitives";

export default function OrchestrationPage() {
  return (
    <>
      <PageHeader
        title="Model Orchestration"
        description="Visualize how the Gateway routes a request across providers, models, and fallbacks."
      />
      <Section title="Decision Flow">
        <pre className="text-xs bg-muted/40 rounded-lg p-4 overflow-x-auto text-foreground/90 leading-relaxed">
{`  ┌──────────────┐
  │  Incoming    │
  │  Request     │
  └──────┬───────┘
         ▼
  ┌──────────────┐        ┌──────────────────┐
  │ Auth + Rate  │───▶ 429│ Return rate-limit│
  │ Limit Check  │        └──────────────────┘
  └──────┬───────┘
         ▼
  ┌──────────────┐
  │ Route Engine │  ← plan tier, A/B, rollout %, kill switch
  └──────┬───────┘
         ▼
  ┌──────────────────────────────┐
  │ Primary: google/gemini-3     │──ok──▶ stream
  └──────┬───────────────────────┘
         │ error / timeout
         ▼
  ┌──────────────────────────────┐
  │ Fallback: openai/gpt-5-mini  │──ok──▶ stream
  └──────┬───────────────────────┘
         │ error
         ▼
  ┌──────────────────────────────┐
  │ Final:  anthropic/claude-3.5 │──ok──▶ stream
  └──────────────────────────────┘`}
        </pre>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Section title="Routing Priorities">
          <ol className="list-decimal list-inside text-sm space-y-1">
            <li>Google Gemini (primary)</li>
            <li>OpenAI (fallback)</li>
            <li>Anthropic (final)</li>
          </ol>
        </Section>
        <Section title="Load Distribution">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Google</span><span className="text-muted-foreground">64%</span></div>
            <div className="flex justify-between"><span>OpenAI</span><span className="text-muted-foreground">27%</span></div>
            <div className="flex justify-between"><span>Anthropic</span><span className="text-muted-foreground">9%</span></div>
          </div>
        </Section>
        <Section title="Failover Rules">
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• Retry 3× with 400ms backoff</li>
            <li>• Fall back on 5xx, timeout, 429 (global)</li>
            <li>• Circuit-break provider for 60s after 5 consecutive failures</li>
          </ul>
        </Section>
      </div>
    </>
  );
}
