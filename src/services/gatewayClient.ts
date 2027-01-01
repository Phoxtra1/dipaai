import { supabase } from "@/integrations/supabase/client";
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export type GatewayConfig = { url: string | null; key: null; wsUrl: null; configured: boolean };
export function getGatewayConfig(): GatewayConfig {
  const url = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/admin-gateway` : null;
  return { url, key: null, wsUrl: null, configured: Boolean(url && PUBLISHABLE_KEY) };
}
export function isGatewayConfigured() { return getGatewayConfig().configured; }

async function adminHeaders(): Promise<Record<string, string>> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error("Administrator session required.");
  return { Authorization: `Bearer ${data.session.access_token}`, apikey: PUBLISHABLE_KEY || "", Accept: "application/json" };
}

export type GwMessage = { role: "system" | "user" | "assistant" | "tool"; content: string };
type TokenUsage = { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
type ChatResponsePayload = { model?: string; choices?: Array<{ message?: { content?: string }; delta?: { content?: string; tool_calls?: unknown[] } }>; usage?: TokenUsage };
type GatewayUsage = {
  activeProviders?: number; activeModels?: number; requestsPerMin?: number;
  totalRequests24h?: number; requests?: number; avgResponseMs?: number;
  activeSessions?: number; dailyRequests?: number; monthlyRequests?: number;
  tokensToday?: number; totalTokens?: number; estimatedCostUSD?: number;
  costUsd?: number; errorRatePct?: number;
  alerts?: { id: string; severity: "info" | "warning" | "critical"; title: string; detail: string; createdAt: string }[];
  componentUsage?: { component: string; requests: number }[];
  requestsTimeline?: { t: string; requests: number }[];
};
export type ChatCompletionOptions = {
  model: string; messages: GwMessage[]; temperature?: number; max_tokens?: number; top_p?: number;
  response_format?: { type: "json_object" | "text" }; tools?: unknown[]; stream?: boolean; apiKey?: string;
  signal?: AbortSignal; onDelta?: (chunk: string) => void; onToolCall?: (call: unknown) => void;
  onDone?: (meta: { provider?: string | null; model?: string | null; latencyMs: number; promptTokens?: number; completionTokens?: number; totalTokens?: number }) => void;
};
export type ChatCompletionResult = { content: string; provider: string | null; model: string | null; latencyMs: number; promptTokens?: number; completionTokens?: number; totalTokens?: number; raw?: unknown };
export class GatewayNotConfiguredError extends Error {
  constructor() { super("The platform gateway is not connected by the administrator."); this.name = "GatewayNotConfiguredError"; }
}

export async function chatCompletion(opts: ChatCompletionOptions): Promise<ChatCompletionResult> {
  const cfg = getGatewayConfig();
  if (!cfg.configured || !cfg.url) throw new GatewayNotConfiguredError();
  const headers = await adminHeaders();
  const stream = opts.stream !== false;
  const started = performance.now();
  const body: Record<string, unknown> = { model: opts.model, messages: opts.messages, stream };
  if (opts.temperature != null) body.temperature = opts.temperature;
  if (opts.max_tokens != null) body.max_tokens = opts.max_tokens;
  if (opts.top_p != null) body.top_p = opts.top_p;
  if (opts.response_format) body.response_format = opts.response_format;
  if (opts.tools?.length) body.tools = opts.tools;

  const endpoint = `${cfg.url}?path=${encodeURIComponent("/v1/chat/completions")}`;
  const response = await fetch(endpoint, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: opts.signal });
  if (!response.ok) {
    const error = await response.text().catch(() => "");
    throw new Error(`Gateway request failed (${response.status}): ${error.slice(0, 250) || response.statusText}`);
  }
  const provider = response.headers.get("X-AI-Provider");
  const modelHeader = response.headers.get("X-AI-Model");
  if (!stream) {
    const json = await response.json() as ChatResponsePayload;
    const content = json.choices?.[0]?.message?.content ?? "";
    const usage = json.usage ?? {};
    const meta = { provider, model: modelHeader ?? json.model ?? opts.model, latencyMs: Math.round(performance.now() - started), promptTokens: usage.prompt_tokens, completionTokens: usage.completion_tokens, totalTokens: usage.total_tokens };
    opts.onDelta?.(content); opts.onDone?.(meta); return { content, ...meta, raw: json };
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Gateway stream unavailable.");
  const decoder = new TextDecoder();
  let buffer = "", content = "", usage: TokenUsage | null = null, streamModel: string | null = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n"); buffer = lines.pop() || "";
    for (const line of lines) {
      const item = line.trim(); if (!item.startsWith("data:")) continue;
      const payload = item.slice(5).trim(); if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload) as ChatResponsePayload;
        if (json.model && !streamModel) streamModel = json.model;
        if (json.usage) usage = json.usage;
        const choice = json.choices?.[0], delta = choice?.delta?.content;
        if (delta) { content += delta; opts.onDelta?.(delta); }
        const calls = choice?.delta?.tool_calls;
        if (calls && opts.onToolCall) calls.forEach((call) => opts.onToolCall?.(call));
      } catch { /* ignore malformed stream frames */ }
    }
  }
  const meta = { provider, model: modelHeader ?? streamModel ?? opts.model, latencyMs: Math.round(performance.now() - started), promptTokens: usage?.prompt_tokens, completionTokens: usage?.completion_tokens, totalTokens: usage?.total_tokens };
  opts.onDone?.(meta); return { content, ...meta };
}

async function safeGet<T>(path: string): Promise<T | null> {
  const cfg = getGatewayConfig();
  if (!cfg.configured || !cfg.url) return null;
  try {
    const headers = await adminHeaders();
    const response = await fetch(`${cfg.url}?path=${encodeURIComponent(path)}`, { headers });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch { return null; }
}
export const gatewayApi = {
  health: () => safeGet<{ status: string; service?: string; workers: number | null; queueDepth: number | null; uptimeSeconds: number | null }>("/admin/health"),
  usage: (range = "24h") => safeGet<GatewayUsage>(`/admin/usage?range=${encodeURIComponent(range)}`),
  requests: (limit = 50) => safeGet<unknown[]>(`/admin/requests?limit=${limit}`),
  models: () => safeGet<unknown[]>("/v1/models"),
};
/** Privileged WebSocket credentials are never placed in the browser. */
export function openMetricsSocket(_onTick: (tick: unknown) => void, _onStatus?: (s: "connecting" | "open" | "closed" | "error") => void): (() => void) | null { return null; }
