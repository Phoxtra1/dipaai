/**
 * Di AI Gateway — API key authentication, metering and enforcement.
 *
 * Control plane lives in the database:
 *   api_keys      hashed secrets + per-key budget / whitelist / rate limit
 *   usage_events  one row per metered request
 *   request_logs  raw payload snapshots for the request inspector
 *
 * Secrets are never stored in plaintext — only a SHA-256 hash of the key.
 */

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export type ApiKeyRow = {
  id: string;
  user_id: string;
  name: string;
  env: string;
  status: string;
  monthly_budget_credits: number;
  model_whitelist: string[];
  rate_limit_per_min: number;
};

export type DenyReason =
  | "missing_key"
  | "invalid_key"
  | "revoked_key"
  | "model_not_allowed"
  | "budget_exceeded"
  | "rate_limited";

export type AuthResult =
  | { ok: true; key: ApiKeyRow; admin: SupabaseClient }
  | { ok: false; status: number; reason: DenyReason; message: string };

/** Internal Di model id -> upstream provider model served by Lovable AI. */
export const MODEL_MAP: Record<string, string> = {
  "di-v1.1": "google/gemini-2.5-flash-lite",
  "di-v1.2": "google/gemini-2.5-flash",
  "di-v2.0": "google/gemini-3-flash-preview",
  "di-v3.0-agent": "google/gemini-2.5-pro",
};

/** Credits per 1K total tokens, per internal model. */
export const MODEL_PRICING: Record<string, number> = {
  "di-v1.1": 0.15,
  "di-v1.2": 0.4,
  "di-v2.0": 0.8,
  "di-v3.0-agent": 2.0,
};

export function creditsFor(model: string, totalTokens: number): number {
  const rate = MODEL_PRICING[model] ?? 0.4;
  return +((totalTokens / 1000) * rate).toFixed(4);
}

export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

export async function hashKey(secret: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function monthStartIso(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

/**
 * Authenticates the `Authorization: Bearer di_sk_...` header and enforces the
 * key's model whitelist, monthly credit budget and per-minute rate limit.
 */
export async function authenticateAndEnforce(
  req: Request,
  model: string,
): Promise<AuthResult> {
  const header = req.headers.get("authorization") || "";
  const secret = header.replace(/^Bearer\s+/i, "").trim();
  if (!secret) {
    return { ok: false, status: 401, reason: "missing_key", message: "Missing API key. Send 'Authorization: Bearer <di_sk_...>'." };
  }

  const admin = serviceClient();
  const key_hash = await hashKey(secret);

  const { data: key, error } = await admin
    .from("api_keys")
    .select("id,user_id,name,env,status,monthly_budget_credits,model_whitelist,rate_limit_per_min")
    .eq("key_hash", key_hash)
    .maybeSingle();

  if (error || !key) {
    return { ok: false, status: 401, reason: "invalid_key", message: "Invalid API key." };
  }
  if (key.status !== "active") {
    return { ok: false, status: 401, reason: "revoked_key", message: "This API key has been revoked." };
  }

  const whitelist = key.model_whitelist ?? [];
  if (whitelist.length > 0 && !whitelist.includes(model)) {
    return {
      ok: false, status: 403, reason: "model_not_allowed",
      message: `Model "${model}" is not allowed for this key.`,
    };
  }

  if (Number(key.monthly_budget_credits) > 0) {
    const { data: spendRows } = await admin
      .from("usage_events")
      .select("credits")
      .eq("api_key_id", key.id)
      .gte("created_at", monthStartIso());
    const spent = (spendRows ?? []).reduce((s: number, r: any) => s + Number(r.credits || 0), 0);
    if (spent >= Number(key.monthly_budget_credits)) {
      return {
        ok: false, status: 402, reason: "budget_exceeded",
        message: `Monthly budget of ${key.monthly_budget_credits} credits reached for this key.`,
      };
    }
  }

  if (Number(key.rate_limit_per_min) > 0) {
    const since = new Date(Date.now() - 60_000).toISOString();
    const { count } = await admin
      .from("usage_events")
      .select("id", { count: "exact", head: true })
      .eq("api_key_id", key.id)
      .gte("created_at", since);
    if ((count ?? 0) >= Number(key.rate_limit_per_min)) {
      return {
        ok: false, status: 429, reason: "rate_limited",
        message: `Rate limit exceeded (${key.rate_limit_per_min} requests/minute).`,
      };
    }
  }

  await admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", key.id);

  return { ok: true, key: key as ApiKeyRow, admin };
}

export type MeterInput = {
  admin: SupabaseClient;
  key: ApiKeyRow | null;
  user_id: string;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  latency_ms: number;
  status_code: number;
  streamed: boolean;
  error_message?: string | null;
  request_payload?: unknown;
  response_payload?: unknown;
};

/** Writes one usage event plus its raw request/response snapshot. */
export async function meterRequest(input: MeterInput): Promise<string | null> {
  const total = (input.prompt_tokens || 0) + (input.completion_tokens || 0);
  const { data, error } = await input.admin
    .from("usage_events")
    .insert({
      api_key_id: input.key?.id ?? null,
      user_id: input.user_id,
      model: input.model,
      tier: input.model,
      prompt_tokens: input.prompt_tokens || 0,
      completion_tokens: input.completion_tokens || 0,
      total_tokens: total,
      credits: creditsFor(input.model, total),
      latency_ms: input.latency_ms,
      status_code: input.status_code,
      streamed: input.streamed,
      error_message: input.error_message ?? null,
    })
    .select("id")
    .maybeSingle();

  if (error) return null;

  await input.admin.from("request_logs").insert({
    usage_event_id: data?.id ?? null,
    api_key_id: input.key?.id ?? null,
    user_id: input.user_id,
    model: input.model,
    request_payload: (input.request_payload ?? null) as any,
    response_payload: (input.response_payload ?? null) as any,
  });

  return data?.id ?? null;
}

/** Rough token estimate used when the upstream omits a usage block. */
export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil((text || "").length / 4));
}
