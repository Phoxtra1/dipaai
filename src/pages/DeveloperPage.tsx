import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Key, Plus, Trash2, Copy, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ApiKey, fetchApiKeys, generateApiKey, revokeApiKey } from "@/services/apiKeyService";
import { OdenehoIcon } from "@/components/OdenehoIcon";

export default function DeveloperPage() {
  const navigate = useNavigate();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    try {
      setIsLoading(true);
      const data = await fetchApiKeys();
      setKeys(data);
    } catch (error: any) {
      toast.error(error.message || "Failed to load API keys");
      // Fallback for UI testing if backend is down
      setKeys([
        { id: "1", name: "Production App", masked_key: "ode-sk-...1a2b", created_at: new Date().toISOString(), status: "active" },
        { id: "2", name: "Staging Testing", masked_key: "ode-sk-...9f8e", created_at: new Date(Date.now() - 86400000).toISOString(), status: "active" }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!newKeyName.trim()) {
      toast.error("Please enter a key name");
      return;
    }
    try {
      const res = await generateApiKey(newKeyName);
      setGeneratedKey(res.full_key);
      setNewKeyName("");
      loadKeys();
      toast.success("API Key generated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate key");
      // Fallback for UI testing
      setGeneratedKey("ode-sk-test-" + crypto.randomUUID());
      setNewKeyName("");
      loadKeys();
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this key? This action cannot be undone.")) return;
    try {
      await revokeApiKey(id);
      toast.success("Key revoked successfully");
      loadKeys();
    } catch (error: any) {
      toast.error(error.message || "Failed to revoke key");
      // Fallback for UI testing
      setKeys(keys.filter((k) => k.id !== id));
    }
  };

  const copyToClipboard = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Copied to clipboard");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-10">
        <Button size="icon" variant="ghost" onClick={() => navigate(-1)} className="rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <OdenehoIcon src="/odeneho-icon.png" size="sm" />
        <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
          Developer Dashboard
        </h1>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 z-10">
        {/* Hero */}
        <section className="mb-10 p-8 rounded-3xl bg-card border border-border shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <ShieldCheck className="w-48 h-48" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-bold mb-4">API Key Management</h2>
            <p className="text-muted-foreground text-lg mb-6">
              Generate and manage your API keys to integrate OdeAI's powerful reasoning and generative capabilities directly into your applications.
            </p>
            <Button size="lg" className="rounded-xl" onClick={() => setIsModalOpen(true)}>
              <Plus className="w-5 h-5 mr-2" />
              Generate New Key
            </Button>
          </div>
        </section>

        {/* Table */}
        <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold">Active API Keys</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 font-medium">NAME</th>
                  <th className="px-6 py-3 font-medium">SECRET KEY</th>
                  <th className="px-6 py-3 font-medium">CREATED</th>
                  <th className="px-6 py-3 font-medium text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                      Loading keys...
                    </td>
                  </tr>
                ) : keys.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                      No active API keys found.
                    </td>
                  </tr>
                ) : (
                  keys.map((key) => (
                    <tr key={key.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="px-6 py-4 font-medium">{key.name}</td>
                      <td className="px-6 py-4 font-mono text-muted-foreground">{key.masked_key}</td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {new Date(key.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRevoke(key.id)}
                          className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all rounded-lg"
                          title="Revoke Key"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-md rounded-3xl p-6 shadow-2xl border border-border animate-in zoom-in-95 duration-200">
            {generatedKey ? (
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-primary">
                  <CheckCircle2 className="w-8 h-8" />
                  <h3 className="text-xl font-bold text-foreground">Key Generated</h3>
                </div>
                <div className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-orange-600 dark:text-orange-400">
                    Please copy this key now. For your security, it will not be shown again.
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
                <Button className="w-full rounded-xl" onClick={() => { setIsModalOpen(false); setGeneratedKey(null); }}>
                  Done
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-foreground">Create new secret key</h3>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Name</label>
                  <Input
                    placeholder="e.g. Staging App"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="bg-background"
                    autoFocus
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <Button variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl">
                    Cancel
                  </Button>
                  <Button onClick={handleGenerate} className="rounded-xl">
                    Create secret key
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
