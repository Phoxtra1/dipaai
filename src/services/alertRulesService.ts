/**
 * Configurable admin alerting for the Dipa AI Gateway.
 *
 * Rules are evaluated on every dashboard telemetry tick (gateway poll or
 * WebSocket sample). Thresholds are admin-editable and persisted locally until
 * the Python gateway exposes `/admin/alert-rules`.
 */

export type AlertRuleId = "gateway_errors" | "queue_backlog" | "worker_downtime";

export interface AlertRule {
  id: AlertRuleId;
  label: string;
  description: string;
  enabled: boolean;
  /** Threshold value — units depend on the rule (see `unit`). */
  threshold: number;
  unit: string;
  severity: "warning" | "critical";
  /** Minimum seconds between repeat notifications for the same rule. */
  cooldownSeconds: number;
  /** Also raise a browser (OS-level) notification when permission is granted. */
  browserNotify: boolean;
}

export interface AlertSample {
  errorRatePct?: number;
  queueDepth?: number;
  workers?: number;
  gatewayStatus?: string;
}

export interface FiredAlert {
  id: string;
  ruleId: AlertRuleId;
  severity: "warning" | "critical";
  title: string;
  detail: string;
  createdAt: number;
}

const RULES_STORE = "dipa_admin_alert_rules";
const LOG_STORE = "dipa_admin_alert_log";
const MAX_LOG = 50;

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: "gateway_errors",
    label: "Gateway error rate",
    description: "Notify when the gateway error rate rises above the threshold.",
    enabled: true,
    threshold: 2,
    unit: "%",
    severity: "critical",
    cooldownSeconds: 120,
    browserNotify: false,
  },
  {
    id: "queue_backlog",
    label: "Queue backlog",
    description: "Notify when queued requests pile up beyond the threshold.",
    enabled: true,
    threshold: 25,
    unit: "requests",
    severity: "warning",
    cooldownSeconds: 120,
    browserNotify: false,
  },
  {
    id: "worker_downtime",
    label: "Worker downtime",
    description: "Notify when healthy gateway workers drop below the threshold.",
    enabled: true,
    threshold: 4,
    unit: "workers",
    severity: "critical",
    cooldownSeconds: 120,
    browserNotify: false,
  },
];

export function getAlertRules(): AlertRule[] {
  try {
    const saved: AlertRule[] = JSON.parse(localStorage.getItem(RULES_STORE) || "[]");
    return DEFAULT_ALERT_RULES.map((d) => ({ ...d, ...saved.find((s) => s.id === d.id) }));
  } catch {
    return DEFAULT_ALERT_RULES;
  }
}

export function saveAlertRules(rules: AlertRule[]) {
  localStorage.setItem(RULES_STORE, JSON.stringify(rules));
}

export function getAlertLog(): FiredAlert[] {
  try {
    return JSON.parse(localStorage.getItem(LOG_STORE) || "[]");
  } catch {
    return [];
  }
}

export function clearAlertLog() {
  localStorage.removeItem(LOG_STORE);
}

function appendLog(alerts: FiredAlert[]) {
  if (!alerts.length) return;
  const next = [...alerts, ...getAlertLog()].slice(0, MAX_LOG);
  localStorage.setItem(LOG_STORE, JSON.stringify(next));
}

const lastFiredAt: Partial<Record<AlertRuleId, number>> = {};

function breach(rule: AlertRule, sample: AlertSample): string | null {
  switch (rule.id) {
    case "gateway_errors": {
      const v = sample.errorRatePct;
      if (v == null) return null;
      if (sample.gatewayStatus === "down") return "Gateway reported as down.";
      return v > rule.threshold ? `Error rate ${v.toFixed(2)}% > ${rule.threshold}%.` : null;
    }
    case "queue_backlog": {
      const v = sample.queueDepth;
      if (v == null) return null;
      return v > rule.threshold ? `Queue depth ${v} > ${rule.threshold} requests.` : null;
    }
    case "worker_downtime": {
      const v = sample.workers;
      if (v == null) return null;
      return v < rule.threshold ? `Only ${v} healthy workers (min ${rule.threshold}).` : null;
    }
  }
}

/**
 * Evaluate every enabled rule against a telemetry sample. Returns the alerts
 * that fired (respecting each rule's cooldown) and records them in the log.
 */
export function evaluateAlerts(sample: AlertSample, rules = getAlertRules()): FiredAlert[] {
  const now = Date.now();
  const fired: FiredAlert[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const detail = breach(rule, sample);
    if (!detail) continue;
    const last = lastFiredAt[rule.id] ?? 0;
    if (now - last < rule.cooldownSeconds * 1000) continue;
    lastFiredAt[rule.id] = now;
    fired.push({
      id: `${rule.id}_${now}`,
      ruleId: rule.id,
      severity: rule.severity,
      title: rule.label,
      detail,
      createdAt: now,
    });

    if (rule.browserNotify && typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification(`Dipa AI · ${rule.label}`, { body: detail });
      } catch {
        /* notifications unavailable */
      }
    }
  }

  appendLog(fired);
  return fired;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  try {
    return (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}
