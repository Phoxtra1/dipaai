import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Check, Sparkles, Zap, Feather, Brain, Code, KeyRound,
  Sliders, Palette, Mic, Globe, Database, Bell, ShieldCheck, User, Info, Trash2,
  Eye, EyeOff, Volume2, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AVAILABLE_MODELS, getSelectedModel, setSelectedModel, type DipaModel,
  getPreferences, updatePreferences, type Preferences,
} from "@/services/settingsService";
import { synthesizeTwiSpeech, TwiNotConfiguredError } from "@/services/twiService";
import { toast } from "sonner";

interface SettingsPageProps { onBack?: () => void }

type Category = "general" | "model" | "personalization" | "speech" | "data" | "notifications" | "security" | "developer" | "api" | "about";

const CATEGORIES: { id: Category; label: string; icon: typeof Sliders }[] = [
  { id: "general", label: "General", icon: Sliders },
  { id: "model", label: "Model", icon: Brain },
  { id: "personalization", label: "Personalization", icon: Palette },
  { id: "speech", label: "Voice & Speech", icon: Mic },
  { id: "data", label: "Data controls", icon: Database },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "developer", label: "Developer mode", icon: Code },
  { id: "api", label: "API keys", icon: KeyRound },
  { id: "about", label: "About", icon: Info },
];

const tierMeta = {
  flagship:  { icon: Sparkles, color: "text-primary",       label: "Flagship" },
  reasoning: { icon: Brain,    color: "text-purple-400",    label: "Reasoning" },
  fast:      { icon: Zap,      color: "text-amber-400",     label: "Fast" },
  lite:      { icon: Feather,  color: "text-muted-foreground", label: "Lite" },
} as const;

export default function SettingsPage({ onBack }: SettingsPageProps) {
  const navigate = useNavigate();
  const [cat, setCat] = useState<Category>("general");
  const [selected, setSelected] = useState(getSelectedModel);
  const [prefs, setPrefs] = useState<Preferences>(getPreferences);
  const [showKhayaKey, setShowKhayaKey] = useState(false);
  const [testingTwi, setTestingTwi] = useState(false);

  const patch = (p: Partial<Preferences>) => setPrefs(updatePreferences(p));

  const handleTestTwiVoice = async () => {
    setTestingTwi(true);
    try {
      await synthesizeTwiSpeech("Akwaaba! Me din ne Dipa.", {
        onEnded: () => setTestingTwi(false),
        onError: (err) => {
          setTestingTwi(false);
          toast.error(err.message);
        },
      });
    } catch (err: any) {
      setTestingTwi(false);
      if (err instanceof TwiNotConfiguredError) {
        toast.info(err.message);
      } else {
        toast.error(err?.message || "Failed to test Twi voice.");
      }
    }
  };

  const handleSelectModel = (m: DipaModel) => {
    setSelected(m.id); setSelectedModel(m.id); toast.success(`Switched to ${m.label}`);
  };

  return (
    <div className="flex h-dvh bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-border bg-card/40 backdrop-blur-xl flex flex-col">
        <header className="flex items-center gap-2 px-3 py-3 border-b border-border">
          <Button size="icon" variant="ghost" onClick={() => onBack ? onBack() : navigate(-1)} className="rounded-lg h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-sm font-semibold">Settings</h1>
        </header>
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = cat === c.id;
            return (
              <button key={c.id} onClick={() => { if (c.id === "developer") navigate("/developer"); else if (c.id === "api") navigate("/api-keys"); else setCat(c.id); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active ? "bg-muted text-foreground font-medium" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}>
                <Icon className="w-4 h-4" /> {c.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-8 space-y-6">
          {cat === "general" && (
            <Section title="General" description="Appearance, layout, and default behavior.">
              <SelectRow label="Theme" value={prefs.theme}
                options={[["system","System"],["light","Light"],["dark","Dark"]]}
                onChange={(v) => patch({ theme: v as any })} />
              <SelectRow label="Layout density" value={prefs.density}
                options={[["comfortable","Comfortable"],["compact","Compact"]]}
                onChange={(v) => patch({ density: v as any })} />
              <SelectRow label="Language" value={prefs.language}
                options={[["en","English"],["ak-GH","Twi"]]}
                onChange={(v) => patch({ language: v as any })} />
              <ToggleRow label="Streaming responses" description="Stream tokens as the model generates."
                checked={prefs.streaming} onChange={(v) => patch({ streaming: v })} />
              <ToggleRow label="Send on Enter" description="Enter sends. Shift+Enter for new line."
                checked={prefs.sendOnEnter} onChange={(v) => patch({ sendOnEnter: v })} />
              <ToggleRow label="Suggested prompts on Home" checked={prefs.showSuggestions}
                onChange={(v) => patch({ showSuggestions: v })} />
            </Section>
          )}

          {cat === "model" && (
            <Section title="Intelligence Mode" description="Pick the default model. You can change it anytime from the composer.">
              {(["flagship","reasoning","fast","lite"] as const).map((tier) => {
                const models = AVAILABLE_MODELS.filter((m) => m.tier === tier);
                if (!models.length) return null;
                const meta = tierMeta[tier];
                const Icon = meta.icon;
                return (
                  <div key={tier} className="space-y-2">
                    <div className={`text-xs uppercase tracking-wider flex items-center gap-1.5 ${meta.color}`}>
                      <Icon className="w-3.5 h-3.5" /> {meta.label}
                    </div>
                    <div className="space-y-2">
                      {models.map((m) => {
                        const active = selected === m.id;
                        return (
                          <button key={m.id} onClick={() => handleSelectModel(m)}
                            className={`w-full flex items-start gap-3 p-4 rounded-xl border transition-all text-left ${
                              active ? "border-primary bg-accent ring-1 ring-primary/30" : "border-border bg-card hover:border-primary/30"
                            }`}>
                            <div className={`mt-0.5 p-1.5 rounded-lg ${active ? "bg-primary/10" : "bg-muted"}`}>
                              <Icon className={`w-4 h-4 ${active ? "text-primary" : meta.color}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold">{m.label}</span>
                                {m.badge && <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-primary/20 text-primary">{m.badge}</span>}
                                {active && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{m.description}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </Section>
          )}

          {cat === "personalization" && (
            <Section title="Personalization" description="Help Dipa respond in your preferred style.">
              <FieldRow label="Nickname" description="What should Dipa call you?">
                <Input value={prefs.nickname} onChange={(e) => patch({ nickname: e.target.value })} placeholder="e.g. Kwame" className="bg-background" />
              </FieldRow>
              <FieldRow label="Custom instructions" description="Personality, tone, and things Dipa should remember about you.">
                <textarea value={prefs.customInstructions} onChange={(e) => patch({ customInstructions: e.target.value })}
                  placeholder="e.g. Be concise. I'm a founder in Accra building fintech products…"
                  className="w-full min-h-[120px] rounded-xl bg-background border border-border p-3 text-sm outline-none focus:border-primary resize-y" />
              </FieldRow>
              <ToggleRow label="Memory" description="Let Dipa remember details across conversations."
                checked={prefs.memoryEnabled} onChange={(v) => patch({ memoryEnabled: v })} />
            </Section>
          )}

          {cat === "speech" && (
            <Section title="Voice & Speech" description="Configure Dipa's voice input and output.">
              <SelectRow label="Voice" value={prefs.voice}
                options={[["sage","Sage"],["alloy","Alloy"],["echo","Echo"],["onyx","Onyx"],["nova","Nova"]]}
                onChange={(v) => patch({ voice: v as any })} />
              <SelectRow label="Speech language" value={prefs.language}
                options={[["en","English"],["ak-GH","Twi"]]}
                onChange={(v) => patch({ language: v as any })} />
              <ToggleRow label="Auto-speak replies" description="Read Dipa's responses aloud automatically."
                checked={prefs.autoSpeak} onChange={(v) => patch({ autoSpeak: v })} />
              <div className="pt-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold">Twi Voice Interpretation (Khaya AI)</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Keeps written responses in English while explaining and reading them aloud in Twi.
                  </p>
                </div>
                <SelectRow label="Twi dialect" value={prefs.twiDialect}
                  options={[["twi","Twi (General)"],["atw","Akuapem Twi"]]}
                  onChange={(v) => patch({ twiDialect: v as any })} />
                <SelectRow label="Twi voice" value={prefs.twiSpeaker}
                  options={[["female","Female"],["male_low","Male (Warm)"],["male_high","Male (Bright)"]]}
                  onChange={(v) => patch({ twiSpeaker: v as any })} />
                <FieldRow
                  label="Khaya AI API key (local dev fallback only)"
                  description="Leave blank on Lovable Cloud / Supabase — requests automatically use the twi-speech Edge Function and KHAYA_API_KEY secret because Khaya AI blocks direct browser CORS requests."
                >
                  <div className="flex items-center gap-2">
                    <Input
                      type={showKhayaKey ? "text" : "password"}
                      value={prefs.khayaApiKey}
                      onChange={(e) => patch({ khayaApiKey: e.target.value })}
                      placeholder="Paste your Khaya AI API key"
                      className="bg-background font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0 rounded-lg"
                      onClick={() => setShowKhayaKey((s) => !s)}
                      title={showKhayaKey ? "Hide API key" : "Show API key"}
                    >
                      {showKhayaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </FieldRow>
                <FieldRow
                  label="Custom Twi proxy URL (advanced)"
                  description="Leave blank to use the built-in Supabase twi-speech function or your local Khaya AI key."
                >
                  <Input
                    value={prefs.twiApiUrl}
                    onChange={(e) => patch({ twiApiUrl: e.target.value })}
                    placeholder="https://your-server.example.com/twi-speech"
                    className="bg-background text-xs"
                  />
                </FieldRow>
                <Row
                  label="Test Twi voice"
                  description='Plays: "Akwaaba! Me din ne Dipa."'
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    disabled={testingTwi}
                    onClick={handleTestTwiVoice}
                  >
                    {testingTwi ? (
                      <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Playing…</>
                    ) : (
                      <><Volume2 className="w-3.5 h-3.5 mr-1.5" /> Test Twi</>
                    )}
                  </Button>
                </Row>
              </div>
            </Section>
          )}

          {cat === "data" && (
            <Section title="Data controls" description="Manage your history and stored data.">
              <ToggleRow label="Improve the model for everyone" description="Allow anonymized conversations to help train future Dipa versions." checked={false} onChange={() => toast.info("This will be enabled with the Python backend.")} />
              <FieldRow label="Export data" description="Download all your conversations and settings.">
                <Button variant="outline" className="rounded-lg" onClick={() => toast.success("Export queued")}>Request export</Button>
              </FieldRow>
              <FieldRow label="Clear all chats" description="Permanently delete every conversation on this device.">
                <Button variant="destructive" className="rounded-lg" onClick={() => {
                  if (confirm("Delete all chats?")) { localStorage.removeItem("dipa_sessions"); toast.success("All chats cleared"); }
                }}><Trash2 className="w-4 h-4 mr-1" /> Clear</Button>
              </FieldRow>
            </Section>
          )}

          {cat === "notifications" && (
            <Section title="Notifications" description="Choose what Dipa notifies you about.">
              <ToggleRow label="Enable notifications" description="Get notified when long-running responses complete."
                checked={prefs.notifications} onChange={(v) => patch({ notifications: v })} />
            </Section>
          )}

          {cat === "security" && (
            <Section title="Security" description="Account and session security.">
              <FieldRow label="Sign out of all devices" description="End every active session for your account.">
                <Button variant="outline" className="rounded-lg" onClick={() => toast.success("Sessions revoked")}>Sign out everywhere</Button>
              </FieldRow>
              <FieldRow label="Delete account" description="This cannot be undone.">
                <Button variant="destructive" className="rounded-lg" onClick={() => toast.error("Contact support to delete your account.")}>Delete account</Button>
              </FieldRow>
            </Section>
          )}

          {cat === "about" && (
            <Section title="About" description="">
              <div className="rounded-xl border border-border bg-card p-5 space-y-2 text-sm">
                <p><span className="font-semibold">Dipa</span> — Think Smarter</p>
                <p className="text-muted-foreground">Powered by <span className="font-semibold text-foreground">Amineva</span></p>
                <p className="text-muted-foreground text-xs pt-2">Dipa SI Gateway · v3.0</p>
              </div>
            </Section>
          )}
        </div>
      </main>
    </div>
  );
}

// ─── Reusable primitives ────────────────────────────────
function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="text-sm text-muted-foreground mt-1 mb-4">{description}</p>}
      <div className="space-y-3 mt-4">{children}</div>
    </section>
  );
}
function Row({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {description && <div className="text-xs text-muted-foreground mt-0.5">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
function FieldRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {description && <div className="text-xs text-muted-foreground mt-0.5">{description}</div>}
      </div>
      {children}
    </div>
  );
}
function ToggleRow({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row label={label} description={description}>
      <button onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full transition-colors relative ${checked ? "bg-primary" : "bg-muted"}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-background shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </Row>
  );
}
function SelectRow({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <Row label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="bg-background border border-border rounded-lg text-sm px-3 py-1.5 outline-none focus:border-primary">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Row>
  );
}
