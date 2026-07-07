import { PageHeader, StatTile, Section } from "@/components/admin/AdminPrimitives";

export default function MemoryPage() {
  return (
    <>
      <PageHeader
        title="Memory Management"
        description="Session, persistent, and cached memory across all AI components. Ready for vector database integration."
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatTile label="Active sessions" value="1,284" />
        <StatTile label="Session memory" value="812 MB" />
        <StatTile label="Persistent records" value="48,204" />
        <StatTile label="Cache hit rate" value="87%" tone="good" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="Vector Database">
          <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Provider</dt><dd>Not connected</dd>
            <dt className="text-muted-foreground">Embeddings</dt><dd>text-embedding-3-large</dd>
            <dt className="text-muted-foreground">Dimensions</dt><dd>3072</dd>
            <dt className="text-muted-foreground">Index size</dt><dd>—</dd>
          </dl>
        </Section>
        <Section title="Context Storage">
          <ul className="text-sm space-y-1">
            <li className="flex justify-between"><span>Short-term (Redis)</span><span className="text-muted-foreground">healthy</span></li>
            <li className="flex justify-between"><span>Long-term (Postgres)</span><span className="text-muted-foreground">healthy</span></li>
            <li className="flex justify-between"><span>Vector store</span><span className="text-muted-foreground">pending integration</span></li>
          </ul>
        </Section>
      </div>
    </>
  );
}
