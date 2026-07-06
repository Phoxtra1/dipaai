import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Home as HomeIcon,
  MessageSquare,
  AudioLines,
  Image as ImageIcon,
  Code2,
  Key,
  BarChart3,
  ScrollText,
  Layers,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Settings2,
  Zap,
  Wallet,
  Gauge,
  ArrowUpRight,
  Search,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ApiKey, fetchApiKeys, generateApiKey, revokeApiKey } from "@/services/apiKeyService";
import {
  AVAILABLE_MODELS,
  OdeModel,
  getKeyConfig,
  setKeyConfig,
  getUsage,
  getMonthlySpend,
  seedDemoUsage,
} from "@/services/apiKeyConfigService";
import { OdenehoIcon } from "@/components/OdenehoIcon";

type Section = "home" | "chat" | "audio" | "images" | "codex" | "keys" | "usage" | "logs" | "batches";

const NAV: { id: Section; label: string; icon: typeof HomeIcon }[] = [
  { id: "home", label: "Home", icon: HomeIcon },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "audio", label: "Audio", icon: AudioLines },
  { id: "images", label: "Images", icon: ImageIcon },
  { id: "codex", label: "Codex", icon: Code2 },
  { id: "keys", label: "API Keys", icon: Key },
  { id: "usage", label: "Usage", icon: BarChart3 },
  { id: "logs", label: "Logs", icon: ScrollText },
  { id: "batches", label: "Batches", icon: Layers },
];

const RANGES = ["24h", "7d", "30d", "90d"] as const;
type Range = (typeof RANGES)[number];

export default function DeveloperPage() {
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("home");
  const [range, setRange] = useState<Range>("24h");
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [configKey, setConfigKey] = useState<ApiKey | null>(null);
  const [usageTick, setUsageTick] = useState(0);

  useEffect(() => { loadKeys(); }, []);

  const loadKeys = async () => {
    try {
      setIsLoading(true);
      const data = await fetchApiKeys();
      applyKeys(data);
    } catch {
      applyKeys([
        { id: "1", name: "Production App", masked_key: "ode-sk-...1a2b", created_at: new Date().toISOString(), status: "active" },
        { id: "2", name: "Staging Testing", masked_key: "ode-sk-...9f8e", created_at: new Date(Date.now() - 86400000).toISOString(), status: "active" },
      ]);
    } finally { setIsLoading(false); }
  };

  const applyKeys = (data: ApiKey[]) => {
    setKeys(data);
    seedDemoUsage(data.map((k) => k.id));
    setUsageTick((t) => t + 1);
  };

  const handleGenerate = async () => {
    if (!newKeyName.trim()) return toast.error("Please enter a key name");
    try {
      const res = await generateApiKey(newKeyName);
      setGeneratedKey(res.full_key);
      setNewKeyName("");
      loadKeys();
      toast.success("API Key generated");
    } catch {
      setGeneratedKey("ode-sk-test-" + crypto.randomUUID());
      setNewKeyName("");
      loadKeys();
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this key? This action cannot be undone.")) return;
    try { await revokeApiKey(id); toast.success("Key revoked"); loadKeys(); }
    catch { setKeys(keys.filter((k) => k.id !== id)); }
  };

  const copyToClipboard = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-border bg-card/40 backdrop-blur-xl flex flex-col">
        <div className="px-4 py-4 border-b border-border flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={() => navigate(-1)} className="rounded-lg h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <OdenehoIcon src="/odeneho-icon.png" size="sm" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">OdeAI</div>
            <div className="text-[10px] text-muted-foreground truncate">Platform</div>
          </div>
        </div>

        <div className="px-3 py-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search"
              className="w-full h-8 pl-8 pr-10 rounded-lg bg-muted/50 border border-border text-xs outline-none focus:border-primary"
            />
            <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground bg-background border border-border px-1.5 py-0.5 rounded">⌘K</kbd>
          </div>
        </div>

        <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = section === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setSection(n.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active ? "bg-muted text-foreground font-medium" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
                {n.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="rounded-xl bg-muted/50 border border-border p-3">
            <div className="text-xs font-medium">Odeneho Workspace</div>
            <div className="text-[10px] text-muted-foreground">Organization</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between px-8 py-5 border-b border-border">
          <h1 className="text-3xl font-semibold tracking-tight capitalize">
            {section === "keys" ? "API Keys" : section}
          </h1>
          <div className="flex items-center gap-1 rounded-full border border-border p-0.5 bg-card">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  range === r ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {section === "home" && (
            <HomeSection
              keys={keys}
              usageTick={usageTick}
              onCreateKey={() => setIsModalOpen(true)}
              onGoto={setSection}
            />
          )}
          {section === "keys" && (
            <KeysSection
              keys={keys}
              isLoading={isLoading}
              usageTick={usageTick}
              onNew={() => setIsModalOpen(true)}
              onConfigure={setConfigKey}
              onRevoke={handleRevoke}
            />
          )}
          {section === "usage" && <UsageSection keys={keys} usageTick={usageTick} />}
          {section === "logs" && <PlaceholderSection title="Logs" description="Every request routed through OdeAI. Logs stream here once the Python backend is connected." icon={<ScrollText className="w-6 h-6" />} />}
          {section === "batches" && <PlaceholderSection title="Batches" description="Submit large asynchronous jobs and download results when they complete." icon={<Layers className="w-6 h-6" />} />}
          {section === "chat" && <PlaceholderSection title="Chat playground" description="Test prompts against ode v1.1 → ode-v3.0-agent side-by-side." icon={<MessageSquare className="w-6 h-6" />} />}
          {section === "audio" && <PlaceholderSection title="Audio" description="Speech-to-text and text-to-speech tools (English & Twi)." icon={<AudioLines className="w-6 h-6" />} />}
          {section === "images" && <PlaceholderSection title="Images" description="Generate and edit images from prompts." icon={<ImageIcon className="w-6 h-6" />} />}
          {section === "codex" && <PlaceholderSection title="Codex" description="OdeAI coding agent for repository-level tasks." icon={<Code2 className="w-6 h-6" />} />}
        </div>
      </main>

      {isModalOpen && (
        <ModalShell onClose={() => { setIsModalOpen(false); setGeneratedKey(null); }}>
          {generatedKey ? (
            <div className="space-y-6">
              <div className="flex items-center gap-3 text-primary">
                <CheckCircle2 className="w-8 h-8" />
                <h3 className="text-xl font-bold text-foreground">Key Generated</h3>
              </div>
              <div className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Copy this key now. It will not be shown again.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-muted px-4 py-3 rounded-xl border border-border text-sm break-all font-mono">
                  {generatedKey}
                </code>
                <Button size="icon" onClick={copyToClipboard} className="shrink-0 h-11 w-11 rounded-xl">
                  {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                </Button>
              </div>
              <Button className="w-full rounded-xl" onClick={() => { setIsModalOpen(false); setGeneratedKey(null); }}>Done</Button>
            </div>
          ) : (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-foreground">Create new secret key</h3>
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input
                  placeholder="e.g. Staging App"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="bg-background"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl">Cancel</Button>
                <Button onClick={handleGenerate} className="rounded-xl">Create secret key</Button>
              </div>
            </div>
          )}
        </ModalShell>
      )}

      {configKey && (
        <ConfigureKeyModal
          apiKey={configKey}
          onClose={() => { setConfigKey(null); setUsageTick((t) => t + 1); }}
        />
      )}
    </div>
  );
}

// ────── Home Section ──────
function HomeSection({
  keys, usageTick, onCreateKey, onGoto,
}: {
  keys: ApiKey[]; usageTick: number; onCreateKey: () => void; onGoto: (s: Section) => void;
}) {
  const data = useMemo(() => getUsage(), [usageTick, keys.length]);
  const totals = data.reduce((a, r) => {
    a.requests += r.requests; a.tokens += r.tokens; a.credits += r.credits; return a;
  }, { requests: 0, tokens: 0, credits: 0 });

  const creditRemaining = Math.max(0, 100 - totals.credits);
  const hasKey = keys.length > 0;

  return (
    <div className="max-w-6xl space-y-8">
      {/* Get started */}
      <section className="rounded-3xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="text-lg font-semibold">Get started</h2>
          <button className="text-xs text-muted-foreground hover:text-foreground">✕ Dismiss</button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="p-6 space-y-4">
            <StepRow done={hasKey} n={1} label="Create an API key" onClick={onCreateKey} />
            <StepRow done={false} n={2} label="Test models" onClick={() => onGoto("chat")} />
            <StepRow done={false} n={3} label="Add credits" onClick={() => toast.info("Credits will be enabled with the Python backend.")} />
          </div>
          <div className="relative bg-gradient-to-br from-purple-500/20 via-pink-500/10 to-emerald-500/20 p-6 grid grid-cols-2 gap-3">
            <QuickCard title="Developer quickstart" subtitle="Make your first API request in minutes" onClick={() => onGoto("keys")} />
            <QuickCard title="Start building with Codex" subtitle="Build with OdeAI's coding agent" onClick={() => onGoto("codex")} />
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BigStatCard label="Total tokens" value={totals.tokens.toLocaleString()} accent onClick={() => onGoto("usage")} />
        <BigStatCard label="Responses and Chat Completions" value={totals.requests.toLocaleString()} onClick={() => onGoto("usage")} />
        <BigStatCard
          label="Credit remaining"
          value={`$${creditRemaining.toFixed(2)}`}
          warn
          cta="Add credits"
          onCtaClick={() => toast.info("Add credits — coming soon")}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <BigStatCard label="Total requests" value={totals.requests.toLocaleString()} onClick={() => onGoto("logs")} />
        <div className="rounded-2xl border border-border bg-gradient-to-br from-orange-500/10 via-fuchsia-500/10 to-cyan-500/10 p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-semibold">Safety insights</div>
            <div className="text-xs text-muted-foreground mt-1">
              A new home for requests blocked by OdeAI's safety filters.
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="rounded-lg h-7 text-xs">Learn more</Button>
              <Button size="sm" variant="ghost" className="rounded-lg h-7 text-xs">Dismiss</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepRow({ done, n, label, onClick }: { done: boolean; n: number; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-4 group">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
        done ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground border border-border"
      }`}>
        {done ? <CheckCircle2 className="w-4 h-4" /> : n}
      </div>
      <span className={`text-sm ${done ? "text-muted-foreground line-through" : "text-foreground group-hover:text-primary"}`}>
        {n}. {label}
      </span>
    </button>
  );
}

function QuickCard({ title, subtitle, onClick }: { title: string; subtitle: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-left rounded-2xl bg-background/70 backdrop-blur border border-border p-4 hover:border-primary transition-colors group"
    >
      <div className="flex items-center gap-1 text-sm font-semibold">
        {title} <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
      </div>
      <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>
    </button>
  );
}

function BigStatCard({
  label, value, accent, warn, cta, onCtaClick, onClick,
}: {
  label: string; value: string; accent?: boolean; warn?: boolean;
  cta?: string; onCtaClick?: () => void; onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border p-5 cursor-pointer transition-colors ${
        warn ? "border-yellow-600/40 bg-yellow-600/10"
             : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="text-sm text-muted-foreground flex items-center gap-1">
        {label} <ArrowUpRight className="w-3 h-3 opacity-50" />
      </div>
      <div className="text-4xl font-semibold tracking-tight mt-2">{value}</div>
      {accent && <div className="mt-3 h-0.5 bg-gradient-to-r from-pink-500 to-transparent rounded-full" />}
      {!accent && !warn && <div className="mt-3 h-0.5 border-t border-dashed border-border" />}
      {cta && (
        <button
          onClick={(e) => { e.stopPropagation(); onCtaClick?.(); }}
          className="mt-4 inline-flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-medium px-3 py-1.5 rounded-lg"
        >
          <CreditCard className="w-3.5 h-3.5" /> {cta}
        </button>
      )}
    </div>
  );
}

// ────── Keys Section ──────
function KeysSection({
  keys, isLoading, usageTick, onNew, onConfigure, onRevoke,
}: {
  keys: ApiKey[]; isLoading: boolean; usageTick: number;
  onNew: () => void; onConfigure: (k: ApiKey) => void; onRevoke: (id: string) => void;
}) {
  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">Manage secret keys, budgets, whitelists and rate limits.</p>
        <Button size="sm" className="rounded-lg" onClick={onNew}><Plus className="w-4 h-4 mr-1" /> Create key</Button>
      </div>
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Secret</th>
                <th className="px-6 py-3 font-medium">Budget</th>
                <th className="px-6 py-3 font-medium">Rate</th>
                <th className="px-6 py-3 font-medium">Models</th>
                <th className="px-6 py-3 font-medium">Spent (mo.)</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">Loading keys...</td></tr>
              ) : keys.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">No active API keys.</td></tr>
              ) : keys.map((k) => {
                void usageTick;
                const cfg = getKeyConfig(k.id);
                const spent = getMonthlySpend(k.id);
                const pct = cfg.monthlyBudgetCredits > 0 ? Math.min(100, (spent / cfg.monthlyBudgetCredits) * 100) : 0;
                return (
                  <tr key={k.id} className="hover:bg-muted/30">
                    <td className="px-6 py-4 font-medium">{k.name}</td>
                    <td className="px-6 py-4 font-mono text-muted-foreground">{k.masked_key}</td>
                    <td className="px-6 py-4 text-muted-foreground">{cfg.monthlyBudgetCredits > 0 ? `${cfg.monthlyBudgetCredits} cr` : "∞"}</td>
                    <td className="px-6 py-4 text-muted-foreground">{cfg.rateLimitPerMin > 0 ? `${cfg.rateLimitPerMin}/min` : "∞"}</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{cfg.modelWhitelist.length === 0 ? "All" : cfg.modelWhitelist.join(", ")}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">{spent.toFixed(2)} cr</span>
                        {cfg.monthlyBudgetCredits > 0 && (
                          <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full ${pct > 90 ? "bg-destructive" : pct > 70 ? "bg-orange-500" : "bg-primary"}`} style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="icon" onClick={() => onConfigure(k)} className="rounded-lg" title="Configure"><Settings2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => onRevoke(k.id)} className="text-muted-foreground hover:text-destructive rounded-lg" title="Revoke"><Trash2 className="w-4 h-4" /></Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ────── Usage Section ──────
function UsageSection({ keys, usageTick }: { keys: ApiKey[]; usageTick: number }) {
  const data = useMemo(() => getUsage(), [usageTick, keys.length]);
  const keyName = (id: string) => keys.find((k) => k.id === id)?.name || id;
  const totals = data.reduce((a, r) => { a.requests += r.requests; a.tokens += r.tokens; a.credits += r.credits; return a; }, { requests: 0, tokens: 0, credits: 0 });

  const byKey = new Map<string, { requests: number; tokens: number; credits: number }>();
  const byModel = new Map<string, { requests: number; tokens: number; credits: number }>();
  data.forEach((r) => {
    const k = byKey.get(r.keyId) || { requests: 0, tokens: 0, credits: 0 };
    k.requests += r.requests; k.tokens += r.tokens; k.credits += r.credits; byKey.set(r.keyId, k);
    const m = byModel.get(r.model) || { requests: 0, tokens: 0, credits: 0 };
    m.requests += r.requests; m.tokens += r.tokens; m.credits += r.credits; byModel.set(r.model, m);
  });
  const maxKeyReq = Math.max(1, ...Array.from(byKey.values()).map((v) => v.requests));
  const maxModelReq = Math.max(1, ...Array.from(byModel.values()).map((v) => v.requests));

  return (
    <div className="max-w-6xl space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MiniStat icon={<Zap className="w-4 h-4" />} label="Total Requests" value={totals.requests.toLocaleString()} />
        <MiniStat icon={<Gauge className="w-4 h-4" />} label="Total Tokens" value={totals.tokens.toLocaleString()} />
        <MiniStat icon={<Wallet className="w-4 h-4" />} label="Credits Used" value={totals.credits.toFixed(2)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreakdownCard title="Usage by API Key" empty={byKey.size === 0}>
          {Array.from(byKey.entries()).map(([id, v]) => (
            <BreakdownRow key={id} label={keyName(id)} requests={v.requests} tokens={v.tokens} pct={(v.requests / maxKeyReq) * 100} />
          ))}
        </BreakdownCard>
        <BreakdownCard title="Usage by Model" empty={byModel.size === 0}>
          {Array.from(byModel.entries()).map(([m, v]) => (
            <BreakdownRow key={m} label={m} requests={v.requests} tokens={v.tokens} pct={(v.requests / maxModelReq) * 100} />
          ))}
        </BreakdownCard>
      </div>

      <section className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border"><h3 className="text-lg font-semibold">Detailed Breakdown (this month)</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr><th className="px-6 py-3">Key</th><th className="px-6 py-3">Model</th><th className="px-6 py-3 text-right">Requests</th><th className="px-6 py-3 text-right">Tokens</th><th className="px-6 py-3 text-right">Credits</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No usage recorded yet.</td></tr>
              ) : data.map((r, i) => (
                <tr key={i} className="hover:bg-muted/30">
                  <td className="px-6 py-3">{keyName(r.keyId)}</td>
                  <td className="px-6 py-3 font-mono text-xs">{r.model}</td>
                  <td className="px-6 py-3 text-right">{r.requests.toLocaleString()}</td>
                  <td className="px-6 py-3 text-right">{r.tokens.toLocaleString()}</td>
                  <td className="px-6 py-3 text-right">{r.credits.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">{icon}{label}</div>
      <div className="text-3xl font-bold tracking-tight">{value}</div>
    </div>
  );
}
function BreakdownCard({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <div className="space-y-3">{empty ? <p className="text-sm text-muted-foreground text-center py-6">No usage yet</p> : children}</div>
    </div>
  );
}
function BreakdownRow({ label, requests, tokens, pct }: { label: string; requests: number; tokens: number; pct: number }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-sm font-medium truncate pr-2">{label}</span>
        <span className="text-xs text-muted-foreground shrink-0">{requests.toLocaleString()} req · {tokens.toLocaleString()} tok</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function PlaceholderSection({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="max-w-3xl mx-auto text-center py-20">
      <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">{icon}</div>
      <h2 className="text-2xl font-semibold mb-2">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

// ────── Configure key modal ──────
function ConfigureKeyModal({ apiKey, onClose }: { apiKey: ApiKey; onClose: () => void }) {
  const initial = getKeyConfig(apiKey.id);
  const [budget, setBudget] = useState(String(initial.monthlyBudgetCredits));
  const [rate, setRate] = useState(String(initial.rateLimitPerMin));
  const [whitelist, setWhitelist] = useState<OdeModel[]>(initial.modelWhitelist);
  const toggleModel = (m: OdeModel) => setWhitelist((cur) => cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]);
  const save = () => {
    setKeyConfig(apiKey.id, {
      monthlyBudgetCredits: Math.max(0, parseFloat(budget) || 0),
      rateLimitPerMin: Math.max(0, parseInt(rate) || 0),
      modelWhitelist: whitelist,
    });
    toast.success("Configuration saved");
    onClose();
  };
  return (
    <ModalShell onClose={onClose} wide>
      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold">Configure Key</h3>
          <p className="text-sm text-muted-foreground mt-1">{apiKey.name} · <span className="font-mono">{apiKey.masked_key}</span></p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2"><Wallet className="w-4 h-4" /> Monthly Budget (credits)</label>
            <Input type="number" min="0" step="0.01" value={budget} onChange={(e) => setBudget(e.target.value)} className="bg-background" />
            <p className="text-xs text-muted-foreground">0 = unlimited</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2"><Gauge className="w-4 h-4" /> Rate Limit (req/min)</label>
            <Input type="number" min="0" step="1" value={rate} onChange={(e) => setRate(e.target.value)} className="bg-background" />
            <p className="text-xs text-muted-foreground">0 = unlimited</p>
          </div>
        </div>
        <div className="space-y-3">
          <label className="text-sm font-medium">Model Whitelist</label>
          <p className="text-xs text-muted-foreground">Leave all unchecked to allow every model.</p>
          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_MODELS.map((m) => {
              const active = whitelist.includes(m);
              return (
                <button key={m} type="button" onClick={() => toggleModel(m)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm text-left transition-colors ${
                    active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground hover:bg-muted/50"
                  }`}>
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${active ? "bg-primary border-primary" : "border-border"}`}>
                    {active && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                  </div>
                  <span className="font-mono">{m}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <Button variant="ghost" className="rounded-xl" onClick={onClose}>Cancel</Button>
          <Button className="rounded-xl" onClick={save}>Save Configuration</Button>
        </div>
      </div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className={`bg-card w-full ${wide ? "max-w-xl" : "max-w-md"} rounded-3xl p-6 shadow-2xl border border-border animate-in zoom-in-95 duration-200`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
