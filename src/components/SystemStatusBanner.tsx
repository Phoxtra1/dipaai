import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";
import type { BootstrapConfig } from "@/services/bootstrapService";

interface Props {
  config: BootstrapConfig | null;
}

export function SystemStatusBanner({ config }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (!config || dismissed) return null;

  const { systemStatus, version } = config;

  // Determine banner content
  let message = "";
  let severity: "error" | "warning" | "info" | null = null;

  if (!systemStatus.operational) {
    message = systemStatus.message;
    severity = "error";
  } else if (version.updateType === "required") {
    message = "Your app version is no longer supported. Please update to continue.";
    severity = "error";
  } else if (version.updateType === "recommended") {
    message = "A new version is available. Update for the best experience.";
    severity = "info";
  }

  if (!severity) return null;

  const styles = {
    error: "bg-destructive/10 border-destructive/30 text-destructive",
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-700 dark:text-yellow-400",
    info: "bg-primary/10 border-primary/30 text-primary",
  };

  return (
    <div className={`flex items-center gap-2 px-4 py-2.5 border-b text-sm ${styles[severity]} animate-fade-in`}>
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span className="flex-1 font-medium">{message}</span>
      {severity !== "error" && (
        <button
          onClick={() => setDismissed(true)}
          className="p-0.5 rounded hover:bg-foreground/10 transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
