// ─────────────────────────────────────────────────────────────
// Dipa AI API — per-key configuration + usage tracking (frontend)
// ─────────────────────────────────────────────────────────────

import { tables, COLLECTIONS, APPWRITE_DATABASE_ID, Query } from "@/integrations/appwrite/client";

export const AVAILABLE_MODELS = [
  "di-v1.1",
  "di-v1.2",
  "di-v2.0",
  "di-v3.0-agent",
] as const;

export type DiModel = (typeof AVAILABLE_MODELS)[number];

export interface KeyConfig {
  monthlyBudgetCredits: number;
  modelWhitelist: DiModel[];
  rateLimitPerMin: number;
}

export interface UsageRecord {
  keyId: string;
  model: DiModel;
  requests: number;
  tokens: number;
  credits: number;
  month: string; // YYYY-MM
}

const DEFAULT_CONFIG: KeyConfig = {
  monthlyBudgetCredits: 0,
  modelWhitelist: [],
  rateLimitPerMin: 0,
};

// ─── Config ───────────────────────────────────────────────

export async function getKeyConfig(keyId: string): Promise<KeyConfig> {
  try {
    const row = await tables.getRow(APPWRITE_DATABASE_ID, COLLECTIONS.apiKeys, keyId);
    return {
      monthlyBudgetCredits: Number(row.monthly_budget_credits) || 0,
      modelWhitelist: (row.model_whitelist as DiModel[]) || [],
      rateLimitPerMin: Number(row.rate_limit_per_min) || 0,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function setKeyConfig(keyId: string, cfg: KeyConfig): Promise<void> {
  await tables.updateRow(APPWRITE_DATABASE_ID, COLLECTIONS.apiKeys, keyId, {
    monthly_budget_credits: cfg.monthlyBudgetCredits,
    model_whitelist: cfg.modelWhitelist,
    rate_limit_per_min: cfg.rateLimitPerMin,
  });
}

// ─── Usage ────────────────────────────────────────────────

export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function getUsage(keyId?: string, month = currentMonth()): Promise<UsageRecord[]> {
  try {
    // Start of month Date
    const [yyyy, mm] = month.split('-');
    const startOfMonth = new Date(parseInt(yyyy), parseInt(mm) - 1, 1).toISOString();
    const endOfMonth = new Date(parseInt(yyyy), parseInt(mm), 0, 23, 59, 59, 999).toISOString();

    const queries = [
      Query.greaterThanEqual("created_at", startOfMonth),
      Query.lessThanEqual("created_at", endOfMonth),
      Query.limit(10000)
    ];

    if (keyId) {
      queries.push(Query.equal("api_key_id", keyId));
    }

    const res = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.usageEvents, queries);

    // Grouping by model and keyId
    const usageMap: Record<string, UsageRecord> = {};

    for (const row of res.rows) {
      const kId = row.api_key_id as string;
      const model = row.model as DiModel;
      const mapKey = `${kId}_${model}`;

      if (!usageMap[mapKey]) {
        usageMap[mapKey] = {
          keyId: kId,
          model,
          requests: 0,
          tokens: 0,
          credits: 0,
          month
        };
      }

      usageMap[mapKey].requests += 1;
      usageMap[mapKey].tokens += Number(row.total_tokens) || 0;
      usageMap[mapKey].credits += Number(row.credits) || 0;
    }

    return Object.values(usageMap);
  } catch {
    return [];
  }
}

export async function getMonthlySpend(keyId: string, month = currentMonth()): Promise<number> {
  const usage = await getUsage(keyId, month);
  return usage.reduce((s, r) => s + r.credits, 0);
}
