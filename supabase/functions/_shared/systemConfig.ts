// ─── Odeneho System Configuration ───
// All control settings are centralized here. The frontend NEVER decides model, features, or update rules.

export const APP_VERSION = "2.0.0";

export const VERSION_CONFIG: Record<
  string,
  { latestVersion: string; minimumSupportedVersion: string; recommendedVersion: string }
> = {
  web:     { latestVersion: "2.0.0", minimumSupportedVersion: "1.1.0", recommendedVersion: "2.0.0" },
  android: { latestVersion: "2.0.0", minimumSupportedVersion: "1.3.0", recommendedVersion: "2.0.0" },
  ios:     { latestVersion: "2.0.0", minimumSupportedVersion: "1.3.0", recommendedVersion: "2.0.0" },
  pwa:     { latestVersion: "2.0.0", minimumSupportedVersion: "1.1.0", recommendedVersion: "2.0.0" },
};

// Maps user subscription tier → public model name (Odeneho branding)
export const MODEL_ROUTING: Record<string, string> = {
  free: "ode v1.1",
  basic: "ode v1.2",
  pro: "ode-v2.0",
  enterprise: "ode-v3.0-agent",
};

// Maps public model name → actual provider model identifier (server-only)
export const MODEL_PROVIDER_MAP: Record<
  string,
  { provider: "lovable" | "openai"; model: string }
> = {
  "ode v1.1":       { provider: "lovable", model: "google/gemini-2.5-flash-lite" },
  "ode v1.2":       { provider: "lovable", model: "google/gemini-2.5-flash" },
  "ode-v2.0":       { provider: "lovable", model: "google/gemini-3-flash-preview" },
  "ode-v3.0-agent": { provider: "lovable", model: "google/gemini-2.5-pro" },
};

// Tiered feature flags. Frontend MUST respect these.
export const FEATURE_FLAGS: Record<string, Record<string, boolean>> = {
  free: {
    memory: false,
    fileUpload: false,
    webSearch: false,
    apiAccess: false,
    agentMode: false,
    imageGeneration: true,
  },
  basic: {
    memory: true,
    fileUpload: false,
    webSearch: false,
    apiAccess: false,
    agentMode: false,
    imageGeneration: true,
  },
  pro: {
    memory: true,
    fileUpload: true,
    webSearch: true,
    apiAccess: false,
    agentMode: false,
    imageGeneration: true,
  },
  enterprise: {
    memory: true,
    fileUpload: true,
    webSearch: true,
    apiAccess: true,
    agentMode: true,
    imageGeneration: true,
  },
};

export const KILL_SWITCH = {
  aiSystemDisabled: false,
  disabledModels: [] as string[],
  disabledFeatures: [] as string[],
  estimatedRecovery: null as string | null,
};

export const MODEL_ROLLOUT: Record<string, { rolloutPercentage: number; fallback: string }> = {};

export const AB_TESTING: {
  experiment: string | null;
  variants: Record<string, { model: string; weight: number }>;
} = {
  experiment: null,
  variants: {},
};
