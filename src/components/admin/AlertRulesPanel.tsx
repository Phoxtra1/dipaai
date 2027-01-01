import { useEffect, useState } from "react";
import { Section, StatusPill } from "./AdminPrimitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BellRing, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  getAlertRules, saveAlertRules, getAlertLog, clearAlertLog,
  requestNotificationPermission, type AlertRule, type FiredAlert,
} from "@/services/alertRulesService";

/** Admin-configurable alert thresholds + the live feed of alerts they raised. */
export function AlertRulesPanel({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [log, setLog] = useState<FiredAlert[]>([]);

  useEffect(() => { setRules(getAlertRules()); }, []);
  useEffect(() => { setLog(getAlertLog()); }, [refreshKey]);

  const update = (id: string, patch: Partial<AlertRule>) => {
    const next = rules.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setRules(next);
    saveAlertRules(next);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Section
        title="Alert rules"
        right={
          <Button
            size="sm" variant="ghost" className="rounded-lg text-xs"
            onClick={async () => {
              const ok = await requestNotificationPermission();
              toast[ok ? "success" : "error"](
                ok ? "Browser notifications enabled" : "Browser notifications blocked",
              );
            }}
          >
            <BellRing className="w-3.5 h-3.5 mr-1" /> Enable desktop alerts
          </Button>
        }
      >
        <ul className="space-y-3">
          {rules.map((r) => (
            <li key={r.id} className="p-3 rounded-lg border border-border bg-background">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium flex items-center gap-2">
                    {r.label}
                    <StatusPill status={r.severity} />
                  </div>
                  <div className="text-xs text-muted-foreground">{r.description}</div>
                </div>
                <Switch checked={r.enabled} onCheckedChange={(v) => update(r.id, { enabled: v })} />
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div>
                  <Label className="text-[10px] uppercase text-muted-foreground">
                    Threshold ({r.unit})
                  </Label>
                  <Input
                    type="number" className="h-8 mt-1 rounded-lg text-xs" value={r.threshold}
                    onChange={(e) => update(r.id, { threshold: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label className="text-[10px] uppercase text-muted-foreground">Cooldown (s)</Label>
                  <Input
                    type="number" className="h-8 mt-1 rounded-lg text-xs" value={r.cooldownSeconds}
                    onChange={(e) => update(r.id, { cooldownSeconds: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="flex items-end justify-between gap-2">
                  <Label className="text-[10px] uppercase text-muted-foreground">Desktop</Label>
                  <Switch
                    checked={r.browserNotify}
                    onCheckedChange={(v) => update(r.id, { browserNotify: v })}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Triggered alerts (real time)"
        right={
          <Button
            size="sm" variant="ghost" className="rounded-lg text-xs"
            onClick={() => { clearAlertLog(); setLog([]); }}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" /> Clear
          </Button>
        }
      >
        {log.length === 0 ? (
          <div className="text-xs text-muted-foreground py-6 text-center">
            No alerts triggered. Rules are evaluated on every telemetry tick.
          </div>
        ) : (
          <ul className="space-y-2 max-h-[420px] overflow-y-auto">
            {log.map((a) => (
              <li key={a.id} className="p-3 rounded-lg border border-border bg-background">
                <div className="flex items-center justify-between mb-1">
                  <StatusPill status={a.severity} />
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(a.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-sm font-medium">{a.title}</div>
                <div className="text-xs text-muted-foreground">{a.detail}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
