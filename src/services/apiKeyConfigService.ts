// ─────────────────────────────────────────────────────────────
// Dipa SI API — per-key configuration + usage tracking (frontend)
// ─────────────────────────────────────────────────────────────
// Config lives on the `api_keys` row. Usage is aggregated per
// key + model + month in the `api_usage` table:
//   key_id (string) · model (string) · tokens (int) · requests (int)
//   credits (float) · month (string "YYYY-MM")

import {
  tables,
  COLLECTIONS,
  APPWRITE_DATABASE_ID,
  Query,
  createRowTolerant,
  updateRowTolerant,
} from "@/integrations/appwrite/client";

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
    const whitelist = row.model_whitelist;
    return {
      monthlyBudgetCredits: Number(row.monthly_budget_credits) || 0,
      modelWhitelist: Array.isArray(whitelist)
        ? (whitelist as DiModel[])
        : typeof whitelist === "string" && whitelist
          ? (JSON.parse(whitelist) as DiModel[])
          : [],
      rateLimitPerMin: Number(row.rate_limit_per_min) || 0,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function setKeyConfig(keyId: string, cfg: KeyConfig): Promise<void> {
  await updateRowTolerant(COLLECTIONS.apiKeys, keyId, {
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

/** Monthly aggregates for one key (or every key the signer can read). */
export async function getUsage(keyId?: string, month = currentMonth()): Promise<UsageRecord[]> {
  try {
    const queries = [Query.equal("month", month), Query.limit(1000)];
    if (keyId) queries.push(Query.equal("key_id", keyId));

    const res = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.apiUsage, queries);

    return res.rows.map((row) => ({
      keyId: String((row as Record<string, unknown>).key_id ?? ""),
      model: String((row as Record<string, unknown>).model ?? "") as DiModel,
      requests: Number((row as Record<string, unknown>).requests) || 0,
      tokens: Number((row as Record<string, unknown>).tokens) || 0,
      credits: Number((row as Record<string, unknown>).credits) || 0,
      month,
    }));
  } catch {
    return [];
  }
}

export async function getMonthlySpend(keyId: string, month = currentMonth()): Promise<number> {
  const usage = await getUsage(keyId, month);
  return usage.reduce((s, r) => s + r.credits, 0);
}

/**
 * Adds one request to the running monthly aggregate for a key + model.
 * Safe to call from the browser for app-side traffic; gateway traffic is
 * metered server-side by the Python gateway against the same table.
 */
export async function recordUsage(opts: {
  keyId: string;
  model: string;
  tokens: number;
  credits?: number;
  requests?: number;
  month?: string;
}): Promise<void> {
  const month = opts.month ?? currentMonth();
  const addTokens = Math.max(0, Math.round(opts.tokens || 0));
  const addRequests = opts.requests ?? 1;
  const addCredits = opts.credits ?? addTokens / 1000;

  try {
    const existing = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.apiUsage, [
      Query.equal("key_id", opts.keyId),
      Query.equal("model", opts.model),
      Query.equal("month", month),
      Query.limit(1),
    ]);

    const row = existing.rows[0] as (Record<string, unknown> & { $id: string }) | undefined;

    if (row) {
      await updateRowTolerant(COLLECTIONS.apiUsage, row.$id, {
        tokens: (Number(row.tokens) || 0) + addTokens,
        requests: (Number(row.requests) || 0) + addRequests,
        credits: (Number(row.credits) || 0) + addCredits,
      });
      return;
    }

    await createRowTolerant(COLLECTIONS.apiUsage, {
      key_id: opts.keyId,
      model: opts.model,
      tokens: addTokens,
      requests: addRequests,
      credits: addCredits,
      month,
    });
  } catch {
    // Metering must never break a conversation.
  }
}
