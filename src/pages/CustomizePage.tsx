import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Gem, Plus, Trash2, Sparkles } from "lucide-react";
import { DipaAppShell } from "@/components/DipaAppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { getPreferences, updatePreferences } from "@/services/settingsService";
import { listGems, saveGem, deleteGem, type DipaGem } from "@/services/workspaceService";
import { createSession, setActiveSessionId } from "@/services/chatSessionService";
import { toast } from "sonner";

export default function CustomizePage() {
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState(getPreferences);
  const [gems, setGems] = useState<DipaGem[]>(listGems);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [instructions, setInstructions] = useState("");

  const patch = (p: Parameters<typeof updatePreferences>[0]) =>
    setPrefs(updatePreferences(p));

  const handleSaveGem = () => {
    if (!name.trim() || !instructions.trim()) {
      toast.error("Please enter a Gem name and instructions");
      return;
    }
    setGems(saveGem({ name, role: role || "Custom assistant", instructions }));
    setName("");
    setRole("");
    setInstructions("");
    toast.success("Gem created");
  };

  const handleUseGem = (gem: DipaGem) => {
    const s = createSession();
    setActiveSessionId(s.id);
    navigate("/chat", {
      state: { initialPrompt: `Adopt this role — ${gem.name}: ${gem.instructions}` },
    });
  };

  return (
    <DipaAppShell headerLeft={<span className="text-sm font-semibold">Customize</span>}>
      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Customize Dipa</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Tune Dipa&apos;s personal intelligence and create reusable Gems for recurring workflows.
            </p>
          </div>

          <section className="rounded-2xl bg-card shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Personal Intelligence
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Instructions applied across your Dipa workspace.
                </p>
              </div>
              <Switch
                checked={prefs.memoryEnabled}
                onCheckedChange={(v) => patch({ memoryEnabled: v })}
              />
            </div>
            <Input
              value={prefs.nickname}
              onChange={(e) => patch({ nickname: e.target.value })}
              placeholder="Preferred nickname"
              className="rounded-xl bg-background"
            />
            <Textarea
              value={prefs.customInstructions}
              onChange={(e) => patch({ customInstructions: e.target.value })}
              placeholder="Tell Dipa how you like answers structured, your background, and tone preferences…"
              className="rounded-xl bg-background min-h-[100px]"
            />
            <div className="flex justify-end">
              <Button size="sm" className="rounded-xl" onClick={() => toast.success("Preferences saved")}>
                Save preferences
              </Button>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Gem className="w-4 h-4 text-primary" />
              Gems
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {gems.map((gem) => (
                <div
                  key={gem.id}
                  className="rounded-2xl bg-card shadow-sm p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">{gem.name}</div>
                        <div className="text-[11px] text-primary font-medium">{gem.role}</div>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          setGems(deleteGem(gem.id));
                          toast.success("Gem deleted");
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-3">
                      {gem.instructions}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl w-full"
                    onClick={() => handleUseGem(gem)}
                  >
                    Start chat with Gem
                  </Button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-card/60 p-5 space-y-3">
              <div className="text-sm font-semibold">Create a new Gem</div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Gem name"
                  className="rounded-xl bg-background"
                />
                <Input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Role or focus"
                  className="rounded-xl bg-background"
                />
              </div>
              <Textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Instructions for how this Gem should think and respond…"
                className="rounded-xl bg-background min-h-[85px]"
              />
              <Button className="rounded-xl" onClick={handleSaveGem}>
                <Plus className="w-4 h-4 mr-1.5" />
                Save Gem
              </Button>
            </div>
          </section>
        </div>
      </main>
    </DipaAppShell>
  );
}
