// Typed service layer for the Admin Dashboard.
// All methods return mock data today. Swap the bodies with real Dipa SI Gateway
// calls without changing shapes or call sites.

import { gatewayApi, isGatewayConfigured } from "./gatewayClient";

export type HealthStatus = "healthy" | "degraded" | "down" | "unknown";
export type ProviderId = "openai" | "anthropic" | "google" | "lovable";

export interface GatewayStatus {
  status: HealthStatus;
  version: string;
  apiVersion: string;
  workers: number;
  queueDepth: number;
  processingRatePerMin: number;
  rateLimitPerMin: number;
  timeoutMs: number;
  retryPolicy: { maxRetries: number; backoffMs: number };
  uptimeSeconds: number;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  status: HealthStatus;
  authenticated: boolean;
  models: string[];
  requestsToday: number;
  estimatedCostUSD: number;
  rateLimitPerMin: number;
  failoverOrder: number;
}

export interface ModelInfo {
  id: string;
  displayName: string;
  provider: ProviderId;
  type: "internal" | "external";
  contextWindow: number;
  tokenLimit: number;
  version: string;
  status: HealthStatus;
  priority: number;
  isDefault: boolean;
  assignedComponents: string[];
}

export interface ComponentInfo {
  id: string;
  name: string;
  description: string;
  status: HealthStatus;
  assignedModel: string;
  assignedPromptId: string;
  assignedTools: string[];
  usage24h: number;
}

export interface PromptEntry {
  id: string;
  name: string;
  category: "system" | "component" | "template";
  version: number;
  status: "active" | "draft" | "archived";
  updatedAt: string;
  preview: string;
}

export interface ToolEntry {
  id: string;
  name: string;
  category: "internal" | "external";
  status: HealthStatus;
  invocations24h: number;
  permissions: string[];
}

export interface ApiEndpoint {
  path: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  auth: "public" | "api_key" | "admin";
  status: HealthStatus;
  requests24h: number;
  avgLatencyMs: number;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: "info" | "warning" | "critical";
  category: "config" | "auth" | "gateway" | "security" | "system";
}

export interface FeatureFlag {
  key: string;
  label: string;
  enabled: boolean;
  stage: "ga" | "beta" | "experimental" | "internal";
  rolloutPercent: number;
}

export interface AlertEntry {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  createdAt: string;
}

export interface DashboardMetrics {
  health: HealthStatus;
  gatewayStatus: HealthStatus;
  activeProviders: number;
  activeModels: number;
  requestsPerMin: number;
  totalRequests24h: number;
  avgResponseMs: number;
  activeSessions: number;
  dailyRequests: number;
  monthlyRequests: number;
  tokensToday: number;
  estimatedCostUSD: number;
  errorRatePct: number;
  alerts: AlertEntry[];
  componentUsage: { component: string; requests: number }[];
  requestsTimeline: { t: string; requests: number }[];
  queueDepth?: number;
  workers?: number;
  uptimeSeconds?: number;
  /** Where the numbers came from: live gateway, simulated fallback, or gateway offline. */
  source?: "gateway" | "cloud" | "simulated" | "offline";
  fetchedAt?: number;
}

// ─── Mock data ─────────────────────────────────────────

const now = () => new Date().toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

function normalizeHealth(s?: string): HealthStatus {
  const v = (s || "").toLowerCase();
  if (["healthy", "ok", "up", "pass"].includes(v)) return "healthy";
  if (["degraded", "warning", "warn"].includes(v)) return "degraded";
  if (["down", "critical", "fail", "error"].includes(v)) return "down";
  return "unknown";
}

function simulatedDashboard(): DashboardMetrics {
  const rpm = 120 + Math.round(Math.random() * 60);
  return {
    health: "healthy",
    gatewayStatus: "healthy",
    activeProviders: 3,
    activeModels: 8,
    requestsPerMin: rpm,
    totalRequests24h: 184_231,
    avgResponseMs: 560 + Math.round(Math.random() * 140),
    activeSessions: 1_284,
    dailyRequests: 184_231,
    monthlyRequests: 4_812_004,
    tokensToday: 12_401_882,
    estimatedCostUSD: 348.12,
    errorRatePct: +(Math.random() * 0.9).toFixed(2),
    alerts: [
      { id: "a1", severity: "warning", title: "OpenAI rate limit approaching", detail: "80% of RPM budget consumed for gpt-4o.", createdAt: hoursAgo(1) },
      { id: "a2", severity: "info", title: "New model rolled out", detail: "google/gemini-3-flash-preview reached 100% rollout.", createdAt: hoursAgo(6) },
    ],
    componentUsage: [
      { component: "Dipa", requests: 128_402 },
      { component: "Amineva Docs", requests: 24_112 },
      { component: "Amineva Sheets", requests: 12_004 },
      { component: "Amineva Slides", requests: 9_882 },
      { component: "AGCollect", requests: 9_831 },
    ],
    requestsTimeline: Array.from({ length: 24 }, (_, i) => ({
      t: `${23 - i}h`,
      requests: Math.round(5000 + Math.random() * 4000),
    })).reverse(),
    queueDepth: Math.round(rpm / 30),
    workers: 12,
    uptimeSeconds: 86_400 * 4,
    source: "simulated",
    fetchedAt: Date.now(),
  };
}

export const adminService = {
  /**
   * Executive Dashboard metrics.
   *
   * Live-wired: when the Python gateway is configured it merges
   * `/admin/health` + `/admin/usage?range=24h` into the dashboard shape and
   * reports `source: "gateway"`. When the gateway is unreachable it falls back
   * to simulated telemetry so the console never blanks out.
   */
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    if (!isGatewayConfigured()) throw new Error("Dipa is not connected to Lovable Cloud.");

    const [health, usage] = await Promise.all([gatewayApi.health(), gatewayApi.usage("24h")]);
    if (!health || !usage) throw new Error("Cloud operations metrics are unavailable. Please retry.");

    const status = normalizeHealth(health?.status);
    return {
      health: status,
      gatewayStatus: status,
      activeProviders: usage?.activeProviders ?? (usage.activeModels ? 1 : 0),
      activeModels: usage?.activeModels ?? 0,
      requestsPerMin: usage?.requestsPerMin ?? 0,
      totalRequests24h: usage?.totalRequests24h ?? usage?.requests ?? 0,
      avgResponseMs: usage?.avgResponseMs ?? 0,
      activeSessions: usage?.activeSessions ?? 0,
      dailyRequests: usage?.dailyRequests ?? usage?.totalRequests24h ?? 0,
      monthlyRequests: usage?.monthlyRequests ?? 0,
      tokensToday: usage?.tokensToday ?? usage?.totalTokens ?? 0,
      estimatedCostUSD: usage?.estimatedCostUSD ?? usage?.costUsd ?? 0,
      errorRatePct: usage?.errorRatePct ?? 0,
      alerts: usage?.alerts ?? [],
      componentUsage: usage?.componentUsage ?? [],
      requestsTimeline: usage?.requestsTimeline ?? [],
      queueDepth: health?.queueDepth ?? undefined,
      workers: health?.workers ?? undefined,
      uptimeSeconds: health?.uptimeSeconds ?? undefined,
      source: health.service === "Lovable Cloud" ? "cloud" : "gateway",
      fetchedAt: Date.now(),
    };
  },


  async getGatewayStatus(): Promise<GatewayStatus> {
    return {
      status: "healthy",
      version: "1.4.2",
      apiVersion: "2025-11",
      workers: 12,
      queueDepth: 4,
      processingRatePerMin: 142,
      rateLimitPerMin: 600,
      timeoutMs: 30_000,
      retryPolicy: { maxRetries: 3, backoffMs: 400 },
      uptimeSeconds: 812_402,
    };
  },

  async listProviders(): Promise<ProviderInfo[]> {
    return [
      { id: "openai", name: "OpenAI", status: "healthy", authenticated: true, models: ["gpt-5", "gpt-5-mini", "gpt-5-nano"], requestsToday: 48_112, estimatedCostUSD: 142.02, rateLimitPerMin: 400, failoverOrder: 2 },
      { id: "anthropic", name: "Anthropic", status: "degraded", authenticated: true, models: ["claude-3.5-sonnet", "claude-3.5-haiku"], requestsToday: 12_402, estimatedCostUSD: 68.20, rateLimitPerMin: 200, failoverOrder: 3 },
      { id: "google", name: "Google Gemini", status: "healthy", authenticated: true, models: ["gemini-2.5-pro", "gemini-3-flash-preview"], requestsToday: 123_717, estimatedCostUSD: 137.90, rateLimitPerMin: 800, failoverOrder: 1 },
    ];
  },

  async listModels(): Promise<ModelInfo[]> {
    return [
      { id: "di-v3.0-agent", displayName: "Di Pro (v3.0 Agent)", provider: "google", type: "internal", contextWindow: 1_048_576, tokenLimit: 8192, version: "3.0.0", status: "healthy", priority: 1, isDefault: true, assignedComponents: ["Dipa", "Amineva Docs"] },
      { id: "di-v2.0", displayName: "Di Turbo (v2.0)", provider: "google", type: "internal", contextWindow: 200_000, tokenLimit: 8192, version: "2.0.0", status: "healthy", priority: 2, isDefault: false, assignedComponents: ["Amineva Sheets"] },
      { id: "di-v1.2", displayName: "Di Swift (v1.2)", provider: "google", type: "internal", contextWindow: 128_000, tokenLimit: 4096, version: "1.2.0", status: "healthy", priority: 3, isDefault: false, assignedComponents: ["AGCollect"] },
      { id: "di-v1.1", displayName: "Di Lite (v1.1)", provider: "google", type: "internal", contextWindow: 64_000, tokenLimit: 2048, version: "1.1.0", status: "healthy", priority: 4, isDefault: false, assignedComponents: [] },
      { id: "gpt-5", displayName: "GPT-5", provider: "openai", type: "external", contextWindow: 200_000, tokenLimit: 8192, version: "2025-10", status: "healthy", priority: 5, isDefault: false, assignedComponents: [] },
    ];
  },

  async listComponents(): Promise<ComponentInfo[]> {
    return [
      { id: "dipa", name: "Dipa", description: "Consumer SI chat interface.", status: "healthy", assignedModel: "di-v3.0-agent", assignedPromptId: "p_dipa_system", assignedTools: ["web_search", "image_gen"], usage24h: 128_402 },
      { id: "docs", name: "Amineva Docs", description: "SI-powered document editor.", status: "healthy", assignedModel: "di-v3.0-agent", assignedPromptId: "p_docs_system", assignedTools: ["citations"], usage24h: 24_112 },
      { id: "sheets", name: "Amineva Sheets", description: "Spreadsheet copilot.", status: "healthy", assignedModel: "di-v2.0", assignedPromptId: "p_sheets_system", assignedTools: ["calc"], usage24h: 12_004 },
      { id: "slides", name: "Amineva Slides", description: "Presentation generator.", status: "degraded", assignedModel: "di-v2.0", assignedPromptId: "p_slides_system", assignedTools: ["image_gen"], usage24h: 9_882 },
      { id: "agcollect", name: "AGCollect", description: "Agricultural data collector.", status: "healthy", assignedModel: "di-v1.2", assignedPromptId: "p_agc_system", assignedTools: ["forms"], usage24h: 9_831 },
    ];
  },

  async listPrompts(): Promise<PromptEntry[]> {
    return [
      { id: "p_dipa_system", name: "Dipa System Prompt", category: "system", version: 12, status: "active", updatedAt: hoursAgo(4), preview: "You are Dipa, a helpful SI…" },
      { id: "p_docs_system", name: "Amineva Docs System", category: "component", version: 5, status: "active", updatedAt: hoursAgo(28), preview: "You assist with writing and editing…" },
      { id: "p_business_plan", name: "Business Plan Template", category: "template", version: 3, status: "active", updatedAt: hoursAgo(72), preview: "Generate a structured business plan…" },
      { id: "p_sheets_system", name: "Amineva Sheets System", category: "component", version: 4, status: "active", updatedAt: hoursAgo(50), preview: "Help with formulas and analysis…" },
      { id: "p_slides_system", name: "Amineva Slides System", category: "component", version: 2, status: "draft", updatedAt: hoursAgo(120), preview: "Create presentation outlines…" },
    ];
  },

  async listTools(): Promise<ToolEntry[]> {
    return [
      { id: "web_search", name: "Web Search", category: "internal", status: "healthy", invocations24h: 8_212, permissions: ["read"] },
      { id: "image_gen", name: "Image Generation", category: "internal", status: "healthy", invocations24h: 3_401, permissions: ["create"] },
      { id: "citations", name: "Citation Lookup", category: "internal", status: "healthy", invocations24h: 1_222, permissions: ["read"] },
      { id: "calc", name: "Calculator", category: "internal", status: "healthy", invocations24h: 5_004, permissions: ["execute"] },
      { id: "code_exec", name: "Code Execution", category: "external", status: "degraded", invocations24h: 402, permissions: ["execute"] },
    ];
  },

  async listApiEndpoints(): Promise<ApiEndpoint[]> {
    return [
      { path: "/v1/chat/completions", method: "POST", auth: "api_key", status: "healthy", requests24h: 128_402, avgLatencyMs: 612 },
      { path: "/v1/images/generations", method: "POST", auth: "api_key", status: "healthy", requests24h: 3_401, avgLatencyMs: 4_200 },
      { path: "/v1/models", method: "GET", auth: "api_key", status: "healthy", requests24h: 812, avgLatencyMs: 88 },
      { path: "/admin/gateway/status", method: "GET", auth: "admin", status: "healthy", requests24h: 402, avgLatencyMs: 42 },
    ];
  },

  async listAudit(): Promise<AuditEvent[]> {
    return [
      { id: "e1", timestamp: hoursAgo(0.2), actor: "admin@amineva.com", action: "provider.enable", target: "anthropic", severity: "info", category: "config" },
      { id: "e2", timestamp: hoursAgo(1), actor: "system", action: "gateway.retry", target: "openai/gpt-5", severity: "warning", category: "gateway" },
      { id: "e3", timestamp: hoursAgo(3), actor: "engineer@amineva.com", action: "model.default_set", target: "di-v3.0-agent", severity: "info", category: "config" },
      { id: "e4", timestamp: hoursAgo(9), actor: "admin@amineva.com", action: "flag.enable", target: "web_search", severity: "info", category: "config" },
      { id: "e5", timestamp: hoursAgo(20), actor: "system", action: "auth.failure", target: "api_key:masked", severity: "critical", category: "security" },
    ];
  },

  async listFlags(): Promise<FeatureFlag[]> {
    return [
      { key: "streaming_playground", label: "Streaming Playground", enabled: true, stage: "ga", rolloutPercent: 100 },
      { key: "model_comparison", label: "Model Comparison Mode", enabled: true, stage: "beta", rolloutPercent: 100 },
      { key: "web_search", label: "Web Search Tool", enabled: true, stage: "beta", rolloutPercent: 60 },
      { key: "voice_input", label: "Voice Input", enabled: false, stage: "experimental", rolloutPercent: 10 },
      { key: "agent_mode", label: "Agent Mode", enabled: false, stage: "internal", rolloutPercent: 5 },
    ];
  },
};

export type AdminService = typeof adminService;
