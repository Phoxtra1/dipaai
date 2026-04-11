import { AlertTriangle, Clock, X } from "lucide-react";
import { useState, useEffect } from "react";
import type { BootstrapConfig } from "@/services/bootstrapService";

interface Props {
  config: BootstrapConfig | null;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "any moment now";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function SystemStatusBanner({ config }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!config?.systemStatus?.estimatedRecovery) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [config?.systemStatus?.estimatedRecovery]);

  if (!config || dismissed) return null;

  const { systemStatus, version } = config;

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

  const etaTimestamp = systemStatus.estimatedRecovery;
  let etaDisplay: string | null = null;
  if (etaTimestamp && !systemStatus.operational) {
    const remaining = new Date(etaTimestamp).getTime() - now;
    etaDisplay = remaining > 0 ? formatCountdown(remaining) : "any moment now";
  }

  const styles = {
    error: "bg-destructive/10 border-destructive/30 text-destructive",
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-700 dark:text-yellow-400",
    info: "bg-primary/10 border-primary/30 text-primary",
  };

  return (
    <div className={`flex items-center gap-2 px-4 py-2.5 border-b text-sm ${styles[severity]} animate-fade-in`}>
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span className="flex-1 font-medium">
        {message}
        {etaDisplay && (
          <span className="inline-flex items-center gap-1 ml-2 text-xs opacity-80">
            <Clock className="w-3 h-3" />
            Estimated recovery: {etaDisplay}
          </span>
        )}
      </span>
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
