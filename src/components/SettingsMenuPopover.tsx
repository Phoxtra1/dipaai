import { useState } from "react";
import {
  Clock,
  Sparkles,
  UserCog,
  Smile,
  Gem,
  SunMoon,
  WandSparkles,
  Globe,
  Image as ImageIcon,
  Code2,
  Keyboard,
  Upload,
  Link2,
  MessageSquareText,
  ChevronRight,
  Check,
  Settings,
  LogOut,
  Monitor,
  Sun,
  Moon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  getPreferences,
  updatePreferences,
  type Theme,
  type MediaWatermark,
  type Preferences,
} from "@/services/settingsService";
import { type SettingsDialogId } from "@/components/SettingsDialogs";
import { logout } from "@/services/authFrontendService";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface SettingsMenuPopoverProps {
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenDialog: (id: SettingsDialogId) => void;
  onPrefsChanged?: (prefs: Preferences) => void;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

type SubmenuType = null | "theme" | "watermark";

export function SettingsMenuPopover({
  children,
  open,
  onOpenChange,
  onOpenDialog,
  onPrefsChanged,
  side = "right",
  align = "end",
}: SettingsMenuPopoverProps) {
  const navigate = useNavigate();
  const [submenu, setSubmenu] = useState<SubmenuType>(null);
  const [prefs, setPrefs] = useState<Preferences>(getPreferences);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setPrefs(getPreferences());
      setSubmenu(null);
    }
    onOpenChange(next);
  };

  const patch = (p: Partial<Preferences>) => {
    const next = updatePreferences(p);
    setPrefs(next);
    onPrefsChanged?.(next);
  };

  const openModal = (id: SettingsDialogId) => {
    onOpenChange(false);
    setSubmenu(null);
    onOpenDialog(id);
  };

  const handleLogout = async () => {
    onOpenChange(false);
    await logout();
    navigate("/auth");
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={10}
        className="w-[272px] p-1.5 rounded-2xl bg-popover text-popover-foreground border-0 shadow-2xl overflow-visible"
      >
        <div className="max-h-[min(82vh,640px)] overflow-y-auto chat-scroll space-y-0.5">
          {/* Account */}
          <SectionLabel>Account</SectionLabel>
          <MenuItem icon={Clock} label="Usage limits" onClick={() => openModal("usage")} />
          <MenuItem
            icon={Sparkles}
            label="Upgrade to Dipa Plus"
            accent
            onClick={() => openModal("upgrade")}
          />

          <Divider />

          {/* Preferences */}
          <SectionLabel>Preferences</SectionLabel>
          <MenuItem
            icon={UserCog}
            label="Personal Intelligence"
            onClick={() => openModal("personal-intelligence")}
          />
          <MenuItem icon={Smile} label="Avatar" onClick={() => openModal("avatar")} />
          <MenuItem icon={Gem} label="Gems" onClick={() => openModal("gems")} />

          {/* Theme submenu */}
          <div className="relative">
            <MenuItem
              icon={SunMoon}
              label="Theme"
              trailing={
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground capitalize">
                  {prefs.theme}
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              }
              active={submenu === "theme"}
              onClick={() => setSubmenu((s) => (s === "theme" ? null : "theme"))}
            />
            {submenu === "theme" && (
              <div className="mx-1.5 my-1 rounded-xl bg-muted/50 p-1 space-y-0.5">
                {(
                  [
                    { id: "system", label: "System", icon: Monitor },
                    { id: "light", label: "Light", icon: Sun },
                    { id: "dark", label: "Dark", icon: Moon },
                  ] as { id: Theme; label: string; icon: typeof Sun }[]
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = prefs.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        patch({ theme: opt.id });
                        toast.success(`Theme set to ${opt.label}`);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                        active
                          ? "bg-accent text-accent-foreground font-medium"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="flex-1 text-left">{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-primary" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <MenuItem
            icon={WandSparkles}
            label="Task settings"
            onClick={() => openModal("task-settings")}
          />
          <MenuItem icon={Globe} label="Browser" onClick={() => openModal("browser")} />

          {/* Media watermark submenu */}
          <div className="relative">
            <MenuItem
              icon={ImageIcon}
              label="Media watermark"
              trailing={
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground capitalize">
                  {prefs.mediaWatermark}
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              }
              active={submenu === "watermark"}
              onClick={() => setSubmenu((s) => (s === "watermark" ? null : "watermark"))}
            />
            {submenu === "watermark" && (
              <div className="mx-1.5 my-1 rounded-xl bg-muted/50 p-1 space-y-0.5">
                {(
                  [
                    { id: "visible", label: "Visible badge" },
                    { id: "subtle", label: "Subtle corner" },
                    { id: "off", label: "Off" },
                  ] as { id: MediaWatermark; label: string }[]
                ).map((opt) => {
                  const active = prefs.mediaWatermark === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        patch({ mediaWatermark: opt.id });
                        toast.success(`Media watermark: ${opt.label}`);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                        active
                          ? "bg-accent text-accent-foreground font-medium"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-primary" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <MenuItem
            icon={Code2}
            label="Developer Mode"
            trailing={
              prefs.developerMode ? (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                  ON
                </span>
              ) : null
            }
            onClick={() => openModal("developer")}
          />
          <MenuItem
            icon={Keyboard}
            label="Keyboard shortcuts"
            trailing={
              <span className="text-[11px] font-mono text-muted-foreground">Ctrl+/</span>
            }
            onClick={() => openModal("shortcuts")}
          />

          <Divider />

          {/* Data & privacy */}
          <SectionLabel>Data &amp; privacy</SectionLabel>
          <MenuItem
            icon={Upload}
            label="Import memory to Dipa"
            onClick={() => openModal("import-memory")}
          />
          <MenuItem
            icon={Link2}
            label="Your public links"
            onClick={() => openModal("public-links")}
          />
          <MenuItem
            icon={MessageSquareText}
            label="Send feedback"
            onClick={() => openModal("feedback")}
          />

          <Divider />

          <MenuItem
            icon={Settings}
            label="All settings"
            onClick={() => {
              onOpenChange(false);
              navigate("/settings");
            }}
          />
          <MenuItem
            icon={LogOut}
            label="Sign out"
            destructive
            onClick={handleLogout}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">
      {children}
    </div>
  );
}

function Divider() {
  return <div className="my-2" />;
}

function MenuItem({
  icon: Icon,
  label,
  trailing,
  accent,
  destructive,
  active,
  onClick,
}: {
  icon: typeof Clock;
  label: string;
  trailing?: React.ReactNode;
  accent?: boolean;
  destructive?: boolean;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-colors text-left ${
        active
          ? "bg-muted text-foreground"
          : destructive
          ? "text-destructive hover:bg-destructive/10"
          : "text-foreground/90 hover:bg-muted/80 hover:text-foreground"
      }`}
    >
      <Icon
        className={`w-4 h-4 shrink-0 ${
          accent
            ? "text-primary"
            : destructive
            ? "text-destructive"
            : "text-muted-foreground"
        }`}
      />
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}
