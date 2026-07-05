// ─────────────────────────────────────────────────────────────
// OdeAI API — per-key configuration + usage tracking (frontend)
// ─────────────────────────────────────────────────────────────
// Stores per-key budget caps, model whitelists, and rate limits
// in localStorage as a scaffold. When the Python backend
// (`backend/`) is wired in, these values are read/written by
// mirrored REST endpoints; the shape below is the contract.

export const AVAILABLE_MODELS = [
  "ode v1.1",
  "ode v1.2",
  "ode-v2.0",
  "ode-v3.0-agent",
] as const;

export type OdeModel = (typeof AVAILABLE_MODELS)[number];

export interface KeyConfig {
  monthlyBudgetCredits: number; // 0 = unlimited
  modelWhitelist: OdeModel[]; // empty = all allowed
  rateLimitPerMin: number; // 0 = unlimited
}

export interface UsageRecord {
  keyId: string;
  model: OdeModel;
  requests: number;
  tokens: number;
  credits: number;
  month: string; // YYYY-MM
}

const CONFIG_KEY = "odeai_key_configs";
const USAGE_KEY = "odeai_key_usage";
const RATE_KEY = "odeai_rate_window";

const DEFAULT_CONFIG: KeyConfig = {
  monthlyBudgetCredits: 0,
  modelWhitelist: [],
  rateLimitPerMin: 0,
};

// ─── Config ───────────────────────────────────────────────
function readConfigs(): Record<string, KeyConfig> {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeConfigs(all: Record<string, KeyConfig>) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(all));
}

export function getKeyConfig(keyId: string): KeyConfig {
  return { ...DEFAULT_CONFIG, ...(readConfigs()[keyId] || {}) };
}

export function setKeyConfig(keyId: string, cfg: KeyConfig) {
  const all = readConfigs();
  all[keyId] = cfg;
  writeConfigs(all);
}

export function deleteKeyConfig(keyId: string) {
  const all = readConfigs();
  delete all[keyId];
  writeConfigs(all);
}

// ─── Usage ────────────────────────────────────────────────
function readUsage(): UsageRecord[] {
  try {
    return JSON.parse(localStorage.getItem(USAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeUsage(all: UsageRecord[]) {
  localStorage.setItem(USAGE_KEY, JSON.stringify(all));
}

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function recordUsage(
  keyId: string,
  model: OdeModel,
  tokens: number,
  credits: number,
) {
  const month = currentMonth();
  const all = readUsage();
  const idx = all.findIndex(
    (r) => r.keyId === keyId && r.model === model && r.month === month,
  );
  if (idx >= 0) {
    all[idx].requests += 1;
    all[idx].tokens += tokens;
    all[idx].credits += credits;
  } else {
    all.push({ keyId, model, requests: 1, tokens, credits, month });
  }
  writeUsage(all);
}

export function getUsage(keyId?: string, month = currentMonth()): UsageRecord[] {
  return readUsage().filter(
    (r) => r.month === month && (!keyId || r.keyId === keyId),
  );
}

export function getMonthlySpend(keyId: string, month = currentMonth()): number {
  return getUsage(keyId, month).reduce((s, r) => s + r.credits, 0);
}

// ─── Enforcement helpers ──────────────────────────────────
export interface EnforceResult {
  allowed: boolean;
  reason?: string;
}

export function enforceRequest(keyId: string, model: OdeModel): EnforceResult {
  const cfg = getKeyConfig(keyId);

  // Whitelist
  if (cfg.modelWhitelist.length > 0 && !cfg.modelWhitelist.includes(model)) {
    return { allowed: false, reason: `Model "${model}" is not whitelisted for this key.` };
  }

  // Budget
  if (cfg.monthlyBudgetCredits > 0) {
    const spent = getMonthlySpend(keyId);
    if (spent >= cfg.monthlyBudgetCredits) {
      return { allowed: false, reason: "Monthly budget cap reached for this key." };
    }
  }

  // Rate limit — sliding 60s window
  if (cfg.rateLimitPerMin > 0) {
    const now = Date.now();
    let windows: Record<string, number[]> = {};
    try {
      windows = JSON.parse(localStorage.getItem(RATE_KEY) || "{}");
    } catch {
      windows = {};
    }
    const arr = (windows[keyId] || []).filter((t) => now - t < 60_000);
    if (arr.length >= cfg.rateLimitPerMin) {
      return { allowed: false, reason: `Rate limit exceeded (${cfg.rateLimitPerMin}/min).` };
    }
    arr.push(now);
    windows[keyId] = arr;
    localStorage.setItem(RATE_KEY, JSON.stringify(windows));
  }

  return { allowed: true };
}

// ─── Demo seeder (only if empty, for a live dashboard preview) ─
export function seedDemoUsage(keyIds: string[]) {
  if (readUsage().length > 0 || keyIds.length === 0) return;
  const models: OdeModel[] = [...AVAILABLE_MODELS];
  const month = currentMonth();
  const seed: UsageRecord[] = [];
  keyIds.forEach((keyId, i) => {
    models.forEach((model, j) => {
      const requests = 40 + ((i + 1) * (j + 3) * 7) % 220;
      seed.push({
        keyId,
        model,
        requests,
        tokens: requests * (280 + j * 90),
        credits: +(requests * (0.4 + j * 0.35)).toFixed(2),
        month,
      });
    });
  });
  writeUsage(seed);
}
