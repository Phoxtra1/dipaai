import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Plus, Copy, Trash2, ShieldOff, Sliders, Check, KeyRound, RefreshCw,
  Eye, RotateCw, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { refreshSession } from "@/services/authFrontendService";
import {
  listKeys, createKey, revokeKey, deleteKey, revealSecretOnce, canReveal,
  rotateKey, KEY_ENVS,
  type DipaApiKey, type KeySource, type KeyEnv,
} from "@/services/dipaKeyService";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AVAILABLE_MODELS, getKeyConfig, setKeyConfig,
  getUsage, getMonthlySpend,
  type KeyConfig, type DiModel, type UsageRecord
} from "@/services/apiKeyConfigService";

export default function ApiKeysPage() {
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState(false);
  const [keys, setKeys] = useState<DipaApiKey[]>([]);
  const [source, setSource] = useState<KeySource>("supabase");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [newEnv, setNewEnv] = useState<KeyEnv>("development");
  const [freshSecret, setFreshSecret] = useState<string | null>(null);
  const [secretTitle, setSecretTitle] = useState("Save your key");

  const [configId, setConfigId] = useState<string | null>(null);
  const [draft, setDraft] = useState<KeyConfig | null>(null);
  const [configs, setConfigs] = useState<Record<string, KeyConfig>>({});
  const [usages, setUsages] = useState<UsageRecord[]>([]);


    const load = async () => {
    setLoading(true);
    try {
      const res = await listKeys();
      setKeys(res.keys);
      setSource(res.source);

      const newConfigs: Record<string, KeyConfig> = {};
      const newUsages: UsageRecord[] = [];
      for (const k of res.keys) {
        newConfigs[k.id] = await getKeyConfig(k.id);
        const kUsages = await getUsage(k.id);
        newUsages.push(...kUsages);
      }
      setConfigs(newConfigs);
      setUsages(newUsages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    refreshSession().then((user) => {
      if (cancelled) return;
      if (user) { setSignedIn(true); void load(); }
      else setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const usage = usages;
  const totals = useMemo(() => usage.reduce(
    (a, r) => ({
      requests: a.requests + r.requests,
      tokens: a.tokens + r.tokens,
      credits: a.credits + r.credits,
    }),
    { requests: 0, tokens: 0, credits: 0 },
  ), [usage]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const { key, secret } = await createKey(newName, newEnv);
      setSecretTitle("Save your key");
      setFreshSecret(secret);
      setNewName("");
      setKeys((prev) => [key, ...prev]);
      toast.success("Dipa API key created");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create key");
    } finally {
      setCreating(false);
    }
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

    const openConfig = (id: string) => {
    setConfigId(id);
    setDraft(configs[id] || { monthlyBudgetCredits: 0, modelWhitelist: [], rateLimitPerMin: 0 });
  };

    const saveConfig = async () => {
    if (!configId || !draft) return;
    await setKeyConfig(configId, draft);
    setConfigs(prev => ({ ...prev, [configId]: draft }));
    toast.success("Key limits saved");
    setConfigId(null);
  };

  const toggleModel = (m: DiModel) => {
    if (!draft) return;
    const has = draft.modelWhitelist.includes(m);
    setDraft({
      ...draft,
      modelWhitelist: has
        ? draft.modelWhitelist.filter((x) => x !== m)
        : [...draft.modelWhitelist, m],
    });
  };

  if (!signedIn) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="max-w-lg rounded-2xl border border-border bg-card p-7 text-center">
          <KeyRound className="mx-auto mb-4 h-9 w-9 text-primary" />
          <h1 className="text-xl font-semibold">Dipa API keys</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The Developer Playground is available without an account. Issuing and managing personal API keys is temporarily paused while Dipa is operating in public guest mode. API keys must be tied to a verified owner so they can be secured, limited and revoked.
          </p>
          <Button className="mt-5" onClick={() => navigate("/admin/developer")}>Open Developer Playground</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 border-b border-border flex items-center gap-3 px-4">
        <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/chat")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-primary" />
          <h1 className="text-sm font-semibold">Dipa API keys</h1>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {source === "supabase" ? "secure cloud vault" : "local vault"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="outline" className="rounded-lg" onClick={load}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button size="sm" className="rounded-lg" onClick={() => { setFreshSecret(null); setCreateOpen(true); }}>
            <Plus className="w-4 h-4 mr-1" /> Create key
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-3 gap-3">
          <Tile label="Requests (month)" value={totals.requests.toLocaleString()} />
          <Tile label="Tokens (month)" value={totals.tokens.toLocaleString()} />
          <Tile label="Credits used" value={totals.credits.toFixed(2)} />
        </div>

        <section className="border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border text-sm font-medium">Keys</div>
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading keys…</div>
          ) : keys.length === 0 ? (
            <div className="p-10 text-center">
              <div className="text-sm font-medium mb-1">No API keys yet</div>
              <p className="text-xs text-muted-foreground mb-4">
                Create a Dipa API key to call the Dipa SI Gateway from your own apps.
              </p>
              <Button size="sm" className="rounded-lg" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4 mr-1" /> Create your first key
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {keys.map((k) => {
                                const cfg = configs[k.id] || { monthlyBudgetCredits: 0, modelWhitelist: [], rateLimitPerMin: 0 };
                const spend = usages.filter(r => r.keyId === k.id).reduce((s, r) => s + r.credits, 0);
                const revealable = canReveal(k.id) && k.status === "active";
                return (
                  <li key={k.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
                    <div className="min-w-[180px]">
                      <div className="text-sm font-medium flex items-center gap-2">
                        {k.name}
                        {k.status === "revoked" && (
                          <span className="text-[10px] uppercase text-destructive">revoked</span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-mono">{k.masked_key}</div>
                      <span className={`inline-flex items-center gap-1 mt-1 text-[10px] px-1.5 py-0.5 rounded-full ${
                        k.env === "production"
                          ? "bg-destructive/10 text-destructive"
                          : k.env === "staging"
                            ? "bg-amber-500/10 text-amber-600"
                            : "bg-muted text-muted-foreground"
                      }`}>
                        <ShieldCheck className="w-3 h-3" /> {k.env ?? "development"}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      created {new Date(k.created_at).toLocaleDateString()}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {cfg.monthlyBudgetCredits > 0
                        ? `${spend.toFixed(1)} / ${cfg.monthlyBudgetCredits} credits`
                        : `${spend.toFixed(1)} credits · no cap`}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {cfg.rateLimitPerMin > 0 ? `${cfg.rateLimitPerMin}/min` : "unlimited rate"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {cfg.modelWhitelist.length ? `${cfg.modelWhitelist.length} models` : "all models"}
                    </div>
                    <div className="ml-auto flex items-center gap-1">
                      {revealable ? (
                        <Button
                          size="sm" variant="ghost" className="rounded-lg" title="Reveal once"
                          onClick={() => {
                            const secret = revealSecretOnce(k.id);
                            if (!secret) return toast.error("Secret is no longer retrievable");
                            setSecretTitle("Your key — shown once");
                            setFreshSecret(secret);
                            setCreateOpen(true);
                            setKeys((p) => p.map((x) => (x.id === k.id ? { ...x, revealed: true } : x)));
                          }}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      ) : (
                        <span className="text-[10px] text-muted-foreground px-1">revealed</span>
                      )}
                      <Button
                        size="sm" variant="ghost" className="rounded-lg" title="Rotate secret"
                        onClick={async () => {
                          const res = await rotateKey(k.id);
                          if (!res) return toast.error("Could not rotate key");
                          setKeys((p) => p.map((x) => (x.id === k.id ? res.key : x)));
                          setSecretTitle("Rotated key — shown once");
                          setFreshSecret(res.secret);
                          setCreateOpen(true);
                          toast.success("Key rotated — previous secret is now invalid");
                        }}
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => openConfig(k.id)}>
                        <Sliders className="w-3.5 h-3.5" />
                      </Button>
                      {k.status === "active" && (
                        <Button
                          size="sm" variant="ghost" className="rounded-lg"
                          onClick={async () => {
                            await revokeKey(k.id);
                            setKeys((p) => p.map((x) => (x.id === k.id ? { ...x, status: "revoked" } : x)));
                            toast.success("Key revoked");
                          }}
                        >
                          <ShieldOff className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button
                        size="sm" variant="ghost" className="rounded-lg text-destructive"
                        onClick={async () => {
                                            await deleteKey(k.id);
                          setKeys((p) => p.filter((x) => x.id !== k.id));
                          toast.success("Key deleted");
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="border border-border rounded-xl p-4">
          <div className="text-sm font-medium mb-2">Usage by model (this month)</div>
          {usage.length === 0 ? (
            <div className="text-xs text-muted-foreground py-3">No usage recorded yet.</div>
          ) : (
            <ul className="space-y-2">
              {AVAILABLE_MODELS.map((m) => {
                const rows = usage.filter((r) => r.model === m);
                const req = rows.reduce((s, r) => s + r.requests, 0);
                const tok = rows.reduce((s, r) => s + r.tokens, 0);
                const max = Math.max(1, ...AVAILABLE_MODELS.map((mm) =>
                  usage.filter((r) => r.model === mm).reduce((s, r) => s + r.requests, 0)));
                return (
                  <li key={m}>
                    <div className="flex justify-between text-xs mb-1">
                      <span>{m}</span>
                      <span className="text-muted-foreground">
                        {req.toLocaleString()} req · {tok.toLocaleString()} tok
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${(req / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      {/* Create key */}
      <Dialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (!o) setFreshSecret(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{freshSecret ? secretTitle : "Create Dipa API key"}</DialogTitle>
            <DialogDescription>
              {freshSecret
                ? "This secret is shown once and cannot be retrieved again. Store it somewhere safe — rotate the key if you lose it."
                : "Name this key so you can recognise it in usage and logs."}
            </DialogDescription>
          </DialogHeader>

          {freshSecret ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-muted rounded-lg p-3 break-all font-mono">{freshSecret}</code>
                <Button size="sm" variant="outline" className="rounded-lg" onClick={() => copy(freshSecret)}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <Button className="w-full rounded-lg" onClick={() => { setCreateOpen(false); setFreshSecret(null); }}>
                <Check className="w-4 h-4 mr-1" /> Done
              </Button>
            </div>
          ) : (
            <>
              <div>
                <Label className="text-xs">Key name</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Production · Adesua"
                  className="mt-1.5 rounded-lg"
                />
              </div>
              <div>
                <Label className="text-xs">Environment scope</Label>
                <Select value={newEnv} onValueChange={(v) => setNewEnv(v as KeyEnv)}>
                  <SelectTrigger className="mt-1.5 rounded-lg h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KEY_ENVS.map((e) => (
                      <SelectItem key={e} value={e} className="text-sm capitalize">{e}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Scoped keys only authenticate against their own environment on the Dipa SI Gateway.
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" className="rounded-lg" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button className="rounded-lg" disabled={creating} onClick={handleCreate}>
                  {creating ? "Creating…" : "Create key"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Configure key */}
      <Dialog open={configId !== null} onOpenChange={(o) => !o && setConfigId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Key limits</DialogTitle>
            <DialogDescription>Budget cap, model whitelist and rate limit for this key.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-5">
              <div>
                <Label className="text-xs">Monthly budget (credits, 0 = unlimited)</Label>
                <Input
                  type="number" min={0} value={draft.monthlyBudgetCredits}
                  onChange={(e) => setDraft({ ...draft, monthlyBudgetCredits: Number(e.target.value) || 0 })}
                  className="mt-1.5 rounded-lg"
                />
              </div>
              <div>
                <Label className="text-xs">Rate limit (requests / minute, 0 = unlimited)</Label>
                <Input
                  type="number" min={0} value={draft.rateLimitPerMin}
                  onChange={(e) => setDraft({ ...draft, rateLimitPerMin: Number(e.target.value) || 0 })}
                  className="mt-1.5 rounded-lg"
                />
              </div>
              <div>
                <Label className="text-xs">Model whitelist (none selected = all allowed)</Label>
                <div className="mt-2 space-y-2">
                  {AVAILABLE_MODELS.map((m) => (
                    <div key={m} className="flex items-center justify-between">
                      <span className="text-xs font-mono">{m}</span>
                      <Switch
                        checked={draft.modelWhitelist.includes(m)}
                        onCheckedChange={() => toggleModel(m)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => setConfigId(null)}>Cancel</Button>
            <Button className="rounded-lg" onClick={saveConfig}>Save limits</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border rounded-xl p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
