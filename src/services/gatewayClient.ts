/**
 * OdeAI Gateway Client (frontend only)
 *
 * Thin, production-ready client that talks directly to the Python OdeAI
 * Gateway (backend/) once it is deployed. It is intentionally
 * OpenAI-compatible so it can front the same endpoints without an
 * intermediate Edge Function.
 *
 * Configuration (all optional — client fails soft when missing so the UI
 * keeps working with mock data during development):
 *
 *   VITE_ODEAI_GATEWAY_URL       e.g. https://gateway.amineva.com
 *   VITE_ODEAI_GATEWAY_KEY       API key for browser-side calls (dev only;
 *                                in production route through a per-user
 *                                short-lived token)
 *   VITE_ODEAI_GATEWAY_WS        e.g. wss://gateway.amineva.com/admin/metrics
 *
 * Endpoints the Python gateway is expected to expose (OpenAI-compatible
 * where possible):
 *
 *   POST  /v1/chat/completions           (stream=true SSE)
 *   GET   /v1/models
 *   GET   /admin/health
 *   GET   /admin/usage?range=24h
 *   GET   /admin/requests?limit=50
 *   WS    /admin/metrics                 (live health/queue/rps ticks)
 */

export type GatewayConfig = {
  url: string | null;
  key: string | null;
  wsUrl: string | null;
  configured: boolean;
};

export function getGatewayConfig(): GatewayConfig {
  const env = (import.meta as any).env ?? {};
  const url = (env.VITE_ODEAI_GATEWAY_URL as string | undefined)?.replace(/\/$/, "") || null;
  const key = (env.VITE_ODEAI_GATEWAY_KEY as string | undefined) || null;
  const wsUrl = (env.VITE_ODEAI_GATEWAY_WS as string | undefined) || null;
  return { url, key, wsUrl, configured: Boolean(url) };
}

export function isGatewayConfigured(): boolean {
  return getGatewayConfig().configured;
}

function authHeaders(overrideKey?: string): Record<string, string> {
  const { key } = getGatewayConfig();
  const k = overrideKey || key;
  return k ? { Authorization: `Bearer ${k}` } : {};
}

/* -------------------------------------------------------------------------- */
/*  Chat Completions (SSE streaming, OpenAI-compatible)                       */
/* -------------------------------------------------------------------------- */

export type GwMessage = { role: "system" | "user" | "assistant" | "tool"; content: string };

export type ChatCompletionOptions = {
  model: string;
  messages: GwMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  response_format?: { type: "json_object" | "text" };
  tools?: any[];
  stream?: boolean;
  apiKey?: string;
  signal?: AbortSignal;
  onDelta?: (chunk: string) => void;
  onToolCall?: (call: any) => void;
  onDone?: (meta: {
    provider?: string | null;
    model?: string | null;
    latencyMs: number;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  }) => void;
};

export type ChatCompletionResult = {
  content: string;
  provider: string | null;
  model: string | null;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  raw?: any;
};

/**
 * Streams a chat completion from the OdeAI gateway when configured.
 * Throws `GatewayNotConfiguredError` when no gateway URL is set so the
 * caller can fall back to the Supabase edge function.
 */
export class GatewayNotConfiguredError extends Error {
  constructor() {
    super("OdeAI gateway not configured (set VITE_ODEAI_GATEWAY_URL).");
    this.name = "GatewayNotConfiguredError";
  }
}

export async function chatCompletion(opts: ChatCompletionOptions): Promise<ChatCompletionResult> {
  const cfg = getGatewayConfig();
  if (!cfg.url) throw new GatewayNotConfiguredError();

  const stream = opts.stream !== false;
  const started = performance.now();

  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    stream,
  };
  if (opts.temperature != null) body.temperature = opts.temperature;
  if (opts.max_tokens != null) body.max_tokens = opts.max_tokens;
  if (opts.top_p != null) body.top_p = opts.top_p;
  if (opts.response_format) body.response_format = opts.response_format;
  if (opts.tools && opts.tools.length) body.tools = opts.tools;

  const resp = await fetch(`${cfg.url}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: stream ? "text/event-stream" : "application/json",
      ...authHeaders(opts.apiKey),
    },
    body: JSON.stringify(body),
    signal: opts.signal,
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(`Gateway ${resp.status}: ${errText.slice(0, 300) || resp.statusText}`);
  }

  const provider = resp.headers.get("X-AI-Provider");
  const modelHeader = resp.headers.get("X-AI-Model");

  if (!stream) {
    const json = await resp.json();
    const latencyMs = Math.round(performance.now() - started);
    const content: string = json.choices?.[0]?.message?.content ?? "";
    const usage = json.usage ?? {};
    opts.onDelta?.(content);
    const meta = {
      provider,
      model: modelHeader ?? json.model ?? opts.model,
      latencyMs,
      promptTokens: usage.prompt_tokens,
      completionTokens: usage.completion_tokens,
      totalTokens: usage.total_tokens,
    };
    opts.onDone?.(meta);
    return { content, ...meta, raw: json };
  }

  const reader = resp.body?.getReader();
  if (!reader) throw new Error("Gateway stream: no response body");
  const decoder = new TextDecoder();

  let buffer = "";
  let content = "";
  let usage: any = null;
  let modelFromStream: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const t = line.trim();
      if (!t || !t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        if (json.model && !modelFromStream) modelFromStream = json.model;
        if (json.usage) usage = json.usage;
        const choice = json.choices?.[0];
        const delta = choice?.delta?.content;
        if (delta) {
          content += delta;
          opts.onDelta?.(delta);
        }
        const toolCalls = choice?.delta?.tool_calls;
        if (toolCalls && opts.onToolCall) toolCalls.forEach((c: any) => opts.onToolCall?.(c));
      } catch {
        /* ignore malformed chunk */
      }
    }
  }

  const latencyMs = Math.round(performance.now() - started);
  const meta = {
    provider,
    model: modelHeader ?? modelFromStream ?? opts.model,
    latencyMs,
    promptTokens: usage?.prompt_tokens,
    completionTokens: usage?.completion_tokens,
    totalTokens: usage?.total_tokens,
  };
  opts.onDone?.(meta);
  return { content, ...meta };
}

/* -------------------------------------------------------------------------- */
/*  Admin REST (soft-fail — returns null when gateway not reachable)          */
/* -------------------------------------------------------------------------- */

async function safeGet<T>(path: string, init?: RequestInit): Promise<T | null> {
  const cfg = getGatewayConfig();
  if (!cfg.url) return null;
  try {
    const resp = await fetch(`${cfg.url}${path}`, {
      headers: { Accept: "application/json", ...authHeaders() },
      ...init,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

export const gatewayApi = {
  health: () => safeGet<{ status: string; workers: number; queueDepth: number; uptimeSeconds: number }>("/admin/health"),
  usage:  (range = "24h") => safeGet<any>(`/admin/usage?range=${encodeURIComponent(range)}`),
  requests: (limit = 50) => safeGet<any[]>(`/admin/requests?limit=${limit}`),
  models: () => safeGet<any[]>("/v1/models"),
};

/* -------------------------------------------------------------------------- */
/*  Live metrics WebSocket helper                                             */
/* -------------------------------------------------------------------------- */

export function openMetricsSocket(
  onTick: (tick: any) => void,
  onStatus?: (s: "connecting" | "open" | "closed" | "error") => void,
): (() => void) | null {
  const { wsUrl } = getGatewayConfig();
  if (!wsUrl) return null;
  onStatus?.("connecting");
  let ws: WebSocket | null = null;
  try {
    ws = new WebSocket(wsUrl);
  } catch {
    onStatus?.("error");
    return null;
  }
  ws.onopen = () => onStatus?.("open");
  ws.onclose = () => onStatus?.("closed");
  ws.onerror = () => onStatus?.("error");
  ws.onmessage = (ev) => {
    try { onTick(JSON.parse(ev.data)); } catch { /* ignore */ }
  };
  return () => { try { ws?.close(); } catch { /* noop */ } };
}
