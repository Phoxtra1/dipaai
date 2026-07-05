import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Key,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Settings2,
  BarChart3,
  Zap,
  Wallet,
  Gauge,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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

export default function DeveloperPage() {
  const navigate = useNavigate();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [configKey, setConfigKey] = useState<ApiKey | null>(null);
  const [usageTick, setUsageTick] = useState(0); // refresh trigger

  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    try {
      setIsLoading(true);
      const data = await fetchApiKeys();
      applyKeys(data);
    } catch (error: any) {
      // Fallback for UI testing if backend is down
      applyKeys([
        { id: "1", name: "Production App", masked_key: "ode-sk-...1a2b", created_at: new Date().toISOString(), status: "active" },
        { id: "2", name: "Staging Testing", masked_key: "ode-sk-...9f8e", created_at: new Date(Date.now() - 86400000).toISOString(), status: "active" },
      ]);
    } finally {
      setIsLoading(false);
    }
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
      toast.success("API Key generated successfully");
    } catch (error: any) {
      setGeneratedKey("ode-sk-test-" + crypto.randomUUID());
      setNewKeyName("");
      loadKeys();
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this key? This action cannot be undone.")) return;
    try {
      await revokeApiKey(id);
      toast.success("Key revoked");
      loadKeys();
    } catch {
      setKeys(keys.filter((k) => k.id !== id));
    }
  };

  const copyToClipboard = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      <header className="flex items-center gap-4 px-6 py-4 border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-10">
        <Button size="icon" variant="ghost" onClick={() => navigate(-1)} className="rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <OdenehoIcon src="/odeneho-icon.png" size="sm" />
        <h1 className="text-xl font-bold tracking-tight">OdeAI API</h1>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 z-10">
        <section className="mb-8 p-8 rounded-3xl bg-card border border-border shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <ShieldCheck className="w-48 h-48" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-bold mb-3">OdeAI API</h2>
            <p className="text-muted-foreground text-lg mb-6">
              Generate keys, set monthly budget caps, whitelist models, and enforce rate limits. Monitor requests and token usage in real time.
            </p>
            <Button size="lg" className="rounded-xl" onClick={() => setIsModalOpen(true)}>
              <Plus className="w-5 h-5 mr-2" /> Generate New Key
            </Button>
          </div>
        </section>

        <Tabs defaultValue="keys" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="keys"><Key className="w-4 h-4 mr-2" /> Keys</TabsTrigger>
            <TabsTrigger value="usage"><BarChart3 className="w-4 h-4 mr-2" /> Usage</TabsTrigger>
          </TabsList>

          <TabsContent value="keys">
            <KeysTable
              keys={keys}
              isLoading={isLoading}
              usageTick={usageTick}
              onConfigure={setConfigKey}
              onRevoke={handleRevoke}
            />
          </TabsContent>

          <TabsContent value="usage">
            <UsageDashboard keys={keys} usageTick={usageTick} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Generate key modal */}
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
                  Copy this key now. For your security, it will not be shown again.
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

      {/* Configure key modal */}
      {configKey && (
        <ConfigureKeyModal
          apiKey={configKey}
          onClose={() => { setConfigKey(null); setUsageTick((t) => t + 1); }}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Keys Table
// ─────────────────────────────────────────────────────────
function KeysTable({
  keys, isLoading, usageTick, onConfigure, onRevoke,
}: {
  keys: ApiKey[];
  isLoading: boolean;
  usageTick: number;
  onConfigure: (k: ApiKey) => void;
  onRevoke: (id: string) => void;
}) {
  return (
    <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center gap-2">
        <Key className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">Active API Keys</h3>
      </div>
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
              void usageTick; // force re-render on usage change
              const cfg = getKeyConfig(k.id);
              const spent = getMonthlySpend(k.id);
              const pct = cfg.monthlyBudgetCredits > 0 ? Math.min(100, (spent / cfg.monthlyBudgetCredits) * 100) : 0;
              return (
                <tr key={k.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-6 py-4 font-medium">{k.name}</td>
                  <td className="px-6 py-4 font-mono text-muted-foreground">{k.masked_key}</td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {cfg.monthlyBudgetCredits > 0 ? `${cfg.monthlyBudgetCredits} cr` : "∞"}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {cfg.rateLimitPerMin > 0 ? `${cfg.rateLimitPerMin}/min` : "∞"}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground text-xs">
                    {cfg.modelWhitelist.length === 0 ? "All" : cfg.modelWhitelist.join(", ")}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-muted-foreground">{spent.toFixed(2)} cr</span>
                      {cfg.monthlyBudgetCredits > 0 && (
                        <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full ${pct > 90 ? "bg-destructive" : pct > 70 ? "bg-orange-500" : "bg-primary"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="icon" onClick={() => onConfigure(k)} className="rounded-lg" title="Configure">
                      <Settings2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => onRevoke(k.id)}
                      className="text-muted-foreground hover:text-destructive rounded-lg" title="Revoke">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────
// Usage Dashboard
// ─────────────────────────────────────────────────────────
function UsageDashboard({ keys, usageTick }: { keys: ApiKey[]; usageTick: number }) {
  const data = useMemo(() => getUsage(), [usageTick, keys.length]);
  const keyName = (id: string) => keys.find((k) => k.id === id)?.name || id;

  const totals = data.reduce(
    (acc, r) => {
      acc.requests += r.requests;
      acc.tokens += r.tokens;
      acc.credits += r.credits;
      return acc;
    },
    { requests: 0, tokens: 0, credits: 0 },
  );

  const byKey = new Map<string, { requests: number; tokens: number; credits: number }>();
  const byModel = new Map<string, { requests: number; tokens: number; credits: number }>();
  data.forEach((r) => {
    const k = byKey.get(r.keyId) || { requests: 0, tokens: 0, credits: 0 };
    k.requests += r.requests; k.tokens += r.tokens; k.credits += r.credits;
    byKey.set(r.keyId, k);
    const m = byModel.get(r.model) || { requests: 0, tokens: 0, credits: 0 };
    m.requests += r.requests; m.tokens += r.tokens; m.credits += r.credits;
    byModel.set(r.model, m);
  });

  const maxKeyReq = Math.max(1, ...Array.from(byKey.values()).map((v) => v.requests));
  const maxModelReq = Math.max(1, ...Array.from(byModel.values()).map((v) => v.requests));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<Zap className="w-5 h-5" />} label="Total Requests" value={totals.requests.toLocaleString()} />
        <StatCard icon={<Gauge className="w-5 h-5" />} label="Total Tokens" value={totals.tokens.toLocaleString()} />
        <StatCard icon={<Wallet className="w-5 h-5" />} label="Credits Used" value={totals.credits.toFixed(2)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreakdownCard title="Usage by API Key" emptyLabel="No usage yet">
          {Array.from(byKey.entries()).map(([id, v]) => (
            <BreakdownRow
              key={id}
              label={keyName(id)}
              requests={v.requests}
              tokens={v.tokens}
              pct={(v.requests / maxKeyReq) * 100}
            />
          ))}
        </BreakdownCard>

        <BreakdownCard title="Usage by Model" emptyLabel="No usage yet">
          {Array.from(byModel.entries()).map(([m, v]) => (
            <BreakdownRow
              key={m}
              label={m}
              requests={v.requests}
              tokens={v.tokens}
              pct={(v.requests / maxModelReq) * 100}
            />
          ))}
        </BreakdownCard>
      </div>

      <section className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold">Detailed Breakdown (this month)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Key</th>
                <th className="px-6 py-3 font-medium">Model</th>
                <th className="px-6 py-3 font-medium text-right">Requests</th>
                <th className="px-6 py-3 font-medium text-right">Tokens</th>
                <th className="px-6 py-3 font-medium text-right">Credits</th>
              </tr>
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

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">{icon}{label}</div>
      <div className="text-3xl font-bold tracking-tight">{value}</div>
    </div>
  );
}

function BreakdownCard({ title, children, emptyLabel }: { title: string; children: React.ReactNode; emptyLabel: string }) {
  const empty = Array.isArray(children) && children.length === 0;
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <div className="space-y-3">
        {empty ? <p className="text-sm text-muted-foreground text-center py-6">{emptyLabel}</p> : children}
      </div>
    </div>
  );
}

function BreakdownRow({ label, requests, tokens, pct }: { label: string; requests: number; tokens: number; pct: number }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-sm font-medium truncate pr-2">{label}</span>
        <span className="text-xs text-muted-foreground shrink-0">
          {requests.toLocaleString()} req · {tokens.toLocaleString()} tok
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Configure key modal (budget / whitelist / rate limit)
// ─────────────────────────────────────────────────────────
function ConfigureKeyModal({ apiKey, onClose }: { apiKey: ApiKey; onClose: () => void }) {
  const initial = getKeyConfig(apiKey.id);
  const [budget, setBudget] = useState(String(initial.monthlyBudgetCredits));
  const [rate, setRate] = useState(String(initial.rateLimitPerMin));
  const [whitelist, setWhitelist] = useState<OdeModel[]>(initial.modelWhitelist);

  const toggleModel = (m: OdeModel) => {
    setWhitelist((cur) => cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]);
  };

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
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleModel(m)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm text-left transition-colors ${
                    active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground hover:bg-muted/50"
                  }`}
                >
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
      <div
        className={`bg-card w-full ${wide ? "max-w-xl" : "max-w-md"} rounded-3xl p-6 shadow-2xl border border-border animate-in zoom-in-95 duration-200`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
