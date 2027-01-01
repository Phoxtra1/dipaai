import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  Copy,
  ExternalLink,
  Gem,
  Keyboard,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getPreferences,
  updatePreferences,
  type Preferences,
} from "@/services/settingsService";
import {
  AVATAR_PRESETS,
  listGems,
  saveGem,
  deleteGem,
  listPublicLinks,
  revokePublicLink,
  saveFeedback,
  getAvatarClass,
  type DipaGem,
  type PublicLinkItem,
  type FeedbackEntry,
} from "@/services/workspaceService";
import { loadSessions } from "@/services/chatSessionService";
import { getCurrentUser } from "@/services/authFrontendService";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export type SettingsDialogId =
  | null
  | "usage"
  | "upgrade"
  | "personal-intelligence"
  | "avatar"
  | "gems"
  | "task-settings"
  | "browser"
  | "developer"
  | "shortcuts"
  | "import-memory"
  | "public-links"
  | "feedback"
  | "get-app";

interface SettingsDialogsProps {
  openDialog: SettingsDialogId;
  onClose: () => void;
  onPrefsChanged?: (prefs: Preferences) => void;
}

const SHORTCUTS = [
  { keys: "Ctrl + /", action: "Open keyboard shortcuts" },
  { keys: "Ctrl + K", action: "Search chats & notebooks" },
  { keys: "Ctrl + Shift + O", action: "Start a new chat" },
  { keys: "Enter", action: "Send prompt" },
  { keys: "Shift + Enter", action: "Insert new line" },
  { keys: "Esc", action: "Close open menu or dialog" },
];

export function SettingsDialogs({
  openDialog,
  onClose,
  onPrefsChanged,
}: SettingsDialogsProps) {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [prefs, setPrefs] = useState<Preferences>(getPreferences);
  const [gems, setGems] = useState<DipaGem[]>(listGems);
  const [newGemName, setNewGemName] = useState("");
  const [newGemRole, setNewGemRole] = useState("");
  const [newGemInstructions, setNewGemInstructions] = useState("");
  const [memoryDraft, setMemoryDraft] = useState("");
  const [links, setLinks] = useState<PublicLinkItem[]>(listPublicLinks);
  const [feedbackCat, setFeedbackCat] = useState<FeedbackEntry["category"]>("idea");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  useEffect(() => {
    if (openDialog) {
      setPrefs(getPreferences());
      setGems(listGems());
      setLinks(listPublicLinks());
    }
  }, [openDialog]);

  const patch = (p: Partial<Preferences>) => {
    const next = updatePreferences(p);
    setPrefs(next);
    onPrefsChanged?.(next);
  };

  const sessions = loadSessions();
  const totalMessages = sessions.reduce((acc, s) => acc + s.messages.length, 0);
  const imageCount = sessions.reduce(
    (acc, s) => acc + s.messages.filter((m) => m.imageUrl).length,
    0
  );
  const initials = (prefs.nickname || user?.name || "U")
    .slice(0, 2)
    .toUpperCase();

  const handleAddGem = () => {
    if (!newGemName.trim() || !newGemInstructions.trim()) {
      toast.error("Please enter a name and instructions");
      return;
    }
    const updated = saveGem({
      name: newGemName,
      role: newGemRole || "Custom assistant",
      instructions: newGemInstructions,
    });
    setGems(updated);
    setNewGemName("");
    setNewGemRole("");
    setNewGemInstructions("");
    toast.success("Gem saved");
  };

  const handleImportMemory = () => {
    const lines = memoryDraft
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) {
      toast.error("Paste at least one memory note to import");
      return;
    }
    const merged = [...lines, ...(prefs.importedMemories || [])].slice(0, 100);
    patch({ importedMemories: merged, memoryEnabled: true });
    setMemoryDraft("");
    toast.success(`Imported ${lines.length} memory note${lines.length > 1 ? "s" : ""}`);
  };

  const handleFileMemoryImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMemoryDraft((prev) => (prev ? `${prev}\n${reader.result}` : reader.result as string));
      }
    };
    reader.readAsText(file);
  };

  const handleSendFeedback = () => {
    if (!feedbackMsg.trim()) {
      toast.error("Please write a short message");
      return;
    }
    saveFeedback(feedbackCat, feedbackMsg);
    setFeedbackMsg("");
    toast.success("Thanks for your feedback!");
    onClose();
  };

  return (
    <>
      {/* Usage limits */}
      <Dialog open={openDialog === "usage"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Usage limits</DialogTitle>
            <DialogDescription>
              Your current activity on the Dipa Free plan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <UsageBar label="Messages today" used={Math.min(totalMessages, 50)} limit={50} />
            <UsageBar label="Image generations" used={Math.min(imageCount, 10)} limit={10} />
            <UsageBar label="Saved chats" used={sessions.length} limit={100} />
            <div className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
              Limits reset daily at 00:00 UTC. Upgrade for higher priority routing and unlimited history.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={onClose}>
              Close
            </Button>
            <Button
              className="rounded-xl"
              onClick={() => {
                onClose();
                toast.info("Dipa Plus billing is coming soon.");
              }}
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              Upgrade plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade */}
      <Dialog open={openDialog === "upgrade"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Upgrade to Dipa Plus
            </DialogTitle>
            <DialogDescription>
              Unlock flagship Di Pro reasoning, faster responses, and higher limits.
            </DialogDescription>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-3 py-2">
            <div className="rounded-xl bg-muted/50 p-4 space-y-2">
              <div className="text-sm font-semibold">Free</div>
              <div className="text-2xl font-bold">$0</div>
              <ul className="text-xs text-muted-foreground space-y-1.5 pt-1">
                <li>• Everyday chat & writing</li>
                <li>• Di Swift & Di Lite models</li>
                <li>• Local notebooks & history</li>
              </ul>
            </div>
            <div className="rounded-xl bg-accent/60 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Dipa Plus</span>
                <Badge className="bg-primary text-primary-foreground text-[10px]">Popular</Badge>
              </div>
              <div className="text-2xl font-bold text-foreground">
                $12<span className="text-xs font-normal text-muted-foreground">/mo</span>
              </div>
              <ul className="text-xs text-foreground/80 space-y-1.5 pt-1">
                <li>• Priority Di Pro (v3.0 Agent)</li>
                <li>• Extended Dipa Coder runs</li>
                <li>• Higher image & API limits</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={onClose}>
              Maybe later
            </Button>
            <Button
              className="rounded-xl"
              onClick={() => {
                toast.info("Waitlist noted — Dipa Plus checkout is launching soon.");
                onClose();
              }}
            >
              Join Plus waitlist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Personal Intelligence */}
      <Dialog
        open={openDialog === "personal-intelligence"}
        onOpenChange={(o) => !o && onClose()}
      >
        <DialogContent className="sm:max-w-lg rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Personal Intelligence</DialogTitle>
            <DialogDescription>
              Customize how Dipa addresses you and remembers your preferences.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Memory across chats</div>
                <div className="text-xs text-muted-foreground">
                  Allow Dipa to reference your saved context.
                </div>
              </div>
              <Switch
                checked={prefs.memoryEnabled}
                onCheckedChange={(v) => patch({ memoryEnabled: v })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Display nickname</label>
              <Input
                value={prefs.nickname}
                onChange={(e) => patch({ nickname: e.target.value })}
                placeholder={user?.name || "How should Dipa call you?"}
                className="rounded-xl bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Custom instructions</label>
              <Textarea
                value={prefs.customInstructions}
                onChange={(e) => patch({ customInstructions: e.target.value })}
                placeholder="Share your role, tone preferences, or goals so Dipa can tailor every answer…"
                className="rounded-xl bg-background min-h-[110px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={() => { toast.success("Preferences saved"); onClose(); }}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Avatar */}
      <Dialog open={openDialog === "avatar"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-sm rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Avatar</DialogTitle>
            <DialogDescription>
              Choose the avatar style shown in your sidebar and account menu.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-5 py-3">
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold shadow-sm transition-colors ${getAvatarClass(
                prefs.avatarStyle
              )}`}
            >
              {initials}
            </div>
            <div className="grid grid-cols-2 gap-2.5 w-full">
              {AVATAR_PRESETS.map((preset) => {
                const active = prefs.avatarStyle === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => patch({ avatarStyle: preset.id })}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-colors ${
                      active
                        ? "bg-accent"
                        : "bg-muted/40 hover:bg-muted/70"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${preset.className}`}
                    >
                      {initials}
                    </span>
                    <span className="text-xs font-medium flex-1 truncate">{preset.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Gems */}
      <Dialog open={openDialog === "gems"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-popover border-0 shadow-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gem className="w-4 h-4 text-primary" />
              Gems
            </DialogTitle>
            <DialogDescription>
              Reusable custom Dipa assistants with tailored system instructions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {gems.map((gem) => (
              <div
                key={gem.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-muted/50 p-3.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{gem.name}</div>
                  <div className="text-[11px] text-primary font-medium">{gem.role}</div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {gem.instructions}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-lg h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    setGems(deleteGem(gem.id));
                    toast.success("Gem removed");
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
            <div className="rounded-xl bg-muted/40 p-3.5 space-y-2.5">
              <div className="text-xs font-semibold">Create new Gem</div>
              <div className="grid sm:grid-cols-2 gap-2">
                <Input
                  value={newGemName}
                  onChange={(e) => setNewGemName(e.target.value)}
                  placeholder="Gem name"
                  className="rounded-lg bg-background h-9 text-xs"
                />
                <Input
                  value={newGemRole}
                  onChange={(e) => setNewGemRole(e.target.value)}
                  placeholder="Short role"
                  className="rounded-lg bg-background h-9 text-xs"
                />
              </div>
              <Textarea
                value={newGemInstructions}
                onChange={(e) => setNewGemInstructions(e.target.value)}
                placeholder="Instructions for how this Gem should respond…"
                className="rounded-lg bg-background min-h-[70px] text-xs"
              />
              <Button size="sm" className="rounded-lg" onClick={handleAddGem}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Save Gem
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => {
                onClose();
                navigate("/customize");
              }}
            >
              Open Customize
            </Button>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task settings */}
      <Dialog open={openDialog === "task-settings"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Task settings</DialogTitle>
            <DialogDescription>
              Configure defaults for Dipa Task mode and Dipa Coder.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Auto-run task steps</div>
                <div className="text-xs text-muted-foreground">
                  Proceed through planning without pausing.
                </div>
              </div>
              <Switch
                checked={prefs.taskAutoRun}
                onCheckedChange={(v) => patch({ taskAutoRun: v })}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Task completion alerts</div>
                <div className="text-xs text-muted-foreground">
                  Notify when a task finishes or needs review.
                </div>
              </div>
              <Switch
                checked={prefs.notifications}
                onCheckedChange={(v) => patch({ notifications: v })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Default repository</label>
              <Input
                value={prefs.defaultTaskRepo}
                onChange={(e) => patch({ defaultTaskRepo: e.target.value })}
                placeholder="org/repo"
                className="rounded-xl bg-background"
              />
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Browser */}
      <Dialog open={openDialog === "browser"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Browser</DialogTitle>
            <DialogDescription>
              Manage how Dipa accesses web context while answering prompts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Web browsing access</div>
                <div className="text-xs text-muted-foreground">
                  Allow Dipa to look up up-to-date pages when needed.
                </div>
              </div>
              <Switch
                checked={prefs.browserAccess}
                onCheckedChange={(v) => patch({ browserAccess: v })}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Safe browsing filter</div>
                <div className="text-xs text-muted-foreground">
                  Skip low-trust or unsafe web sources.
                </div>
              </div>
              <Switch
                checked={prefs.safeSearch}
                onCheckedChange={(v) => patch({ safeSearch: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Developer Mode */}
      <Dialog open={openDialog === "developer"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Developer Mode</DialogTitle>
            <DialogDescription>
              Enable API inspection, model comparison tools, and raw payloads.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3.5">
              <div>
                <div className="text-sm font-medium">Developer Mode</div>
                <div className="text-xs text-muted-foreground">
                  Show developer shortcuts and API console links.
                </div>
              </div>
              <Switch
                checked={prefs.developerMode}
                onCheckedChange={(v) => patch({ developerMode: v })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="rounded-xl justify-between"
                onClick={() => {
                  onClose();
                  navigate("/developer");
                }}
              >
                Dipa AI API <ExternalLink className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="outline"
                className="rounded-xl justify-between"
                onClick={() => {
                  onClose();
                  navigate("/compare");
                }}
              >
                Compare <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Keyboard shortcuts */}
      <Dialog open={openDialog === "shortcuts"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-primary" />
              Keyboard shortcuts
            </DialogTitle>
            <DialogDescription>Move faster around Dipa with shortcuts.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1 py-1">
            {SHORTCUTS.map((s) => (
              <div key={s.keys} className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-muted/40 text-sm">
                <span className="text-foreground">{s.action}</span>
                <kbd className="px-2 py-0.5 rounded-md bg-muted text-xs font-mono text-muted-foreground">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import memory */}
      <Dialog open={openDialog === "import-memory"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary" />
              Import memory to Dipa
            </DialogTitle>
            <DialogDescription>
              Bring over preferences or notes from another assistant (one per line).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Textarea
              value={memoryDraft}
              onChange={(e) => setMemoryDraft(e.target.value)}
              placeholder={"I prefer concise answers.\nI build TypeScript and React apps."}
              className="rounded-xl bg-background min-h-[120px] text-sm"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-primary hover:underline cursor-pointer">
                Upload .txt or .json file
                <input
                  type="file"
                  accept=".txt,.md,.json"
                  className="hidden"
                  onChange={handleFileMemoryImport}
                />
              </label>
              <span className="text-xs text-muted-foreground">
                {prefs.importedMemories?.length || 0} saved notes
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={onClose}>
              Cancel
            </Button>
            <Button className="rounded-xl" onClick={handleImportMemory}>
              Import memory
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Public links */}
      <Dialog open={openDialog === "public-links"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary" />
              Your public links
            </DialogTitle>
            <DialogDescription>
              Manage conversations you have shared publicly.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-2">
            {links.length === 0 ? (
              <div className="rounded-xl bg-muted/40 p-6 text-center text-xs text-muted-foreground">
                You haven&apos;t created any public share links yet.
              </div>
            ) : (
              links.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 p-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{link.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{link.url}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg"
                      onClick={() => {
                        navigator.clipboard?.writeText(link.url);
                        toast.success("Link copied");
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-lg text-destructive"
                      onClick={() => {
                        setLinks(revokePublicLink(link.id));
                        toast.success("Link revoked");
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send feedback */}
      <Dialog open={openDialog === "feedback"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Send feedback</DialogTitle>
            <DialogDescription>
              Help shape Dipa. Share ideas, bugs, or polish notes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex gap-2">
              {(["idea", "bug", "general"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFeedbackCat(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                    feedbackCat === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Textarea
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              placeholder="Tell us what you think…"
              className="rounded-xl bg-background min-h-[110px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={onClose}>
              Cancel
            </Button>
            <Button className="rounded-xl" onClick={handleSendFeedback}>
              Submit feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Get app */}
      <Dialog open={openDialog === "get-app"} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-sm rounded-2xl bg-popover border-0 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Get the Dipa app</DialogTitle>
            <DialogDescription>
              Install Dipa as a fast standalone desktop or mobile web app.
            </DialogDescription>
          </DialogHeader>
          <div className="text-xs text-muted-foreground space-y-2 py-2 leading-relaxed">
            <p>
              In Chrome, Edge, or Brave, open the browser menu and select{" "}
              <span className="font-medium text-foreground">Install Dipa</span> (or click the install icon in the address bar).
            </p>
            <p>
              On iOS Safari, tap <span className="font-medium text-foreground">Share → Add to Home Screen</span>.
            </p>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={onClose}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground">
          {used} / {limit}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
