import { useState } from "react";
import { ArrowLeft, Check, Sparkles, Zap, Feather } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AVAILABLE_MODELS,
  getSelectedModel,
  setSelectedModel,
  type OdenehoModel,
} from "@/services/settingsService";
import { toast } from "sonner";

interface SettingsPageProps {
  onBack: () => void;
}

const tierIcons: Record<string, typeof Sparkles> = {
  plus: Sparkles,
  standard: Zap,
  lite: Feather,
};

const tierColors: Record<string, string> = {
  plus: "text-primary",
  standard: "text-accent-foreground",
  lite: "text-muted-foreground",
};

export default function SettingsPage({ onBack }: SettingsPageProps) {
  const [selected, setSelected] = useState(getSelectedModel);

  const handleSelect = (model: OdenehoModel) => {
    setSelected(model.id);
    setSelectedModel(model.id);
    toast.success(`Switched to ${model.label}`);
  };

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <Button
          size="icon"
          variant="ghost"
          onClick={onBack}
          className="rounded-xl"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-base font-bold text-foreground tracking-tight">
          Settings
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4 max-w-lg mx-auto w-full">
        {/* Model Selection */}
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-foreground mb-1">
            Intelligence Mode
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Choose how Odeneho thinks. Each mode is tuned for different needs.
          </p>

          <div className="space-y-3">
            {AVAILABLE_MODELS.map((model) => {
              const Icon = tierIcons[model.tier];
              const isActive = selected === model.id;

              return (
                <button
                  key={model.id}
                  onClick={() => handleSelect(model)}
                  className={`
                    w-full flex items-start gap-3 p-4 rounded-xl border transition-all text-left
                    ${
                      isActive
                        ? "border-primary bg-accent ring-1 ring-primary/30"
                        : "border-border bg-card hover:border-primary/30"
                    }
                  `}
                >
                  <div
                    className={`mt-0.5 p-1.5 rounded-lg ${
                      isActive ? "bg-primary/10" : "bg-muted"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-primary" : tierColors[model.tier]
                      }`}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {model.label}
                      </span>
                      {isActive && (
                        <Check className="w-3.5 h-3.5 text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      {model.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* About */}
        <div className="border-t border-border pt-4">
          <h2 className="text-sm font-semibold text-foreground mb-2">About</h2>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              <span className="font-medium text-foreground">Odeneho</span> —
              Think Smarter
            </p>
            <p>
              Powered by{" "}
              <span className="font-semibold text-foreground">Amineva</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
