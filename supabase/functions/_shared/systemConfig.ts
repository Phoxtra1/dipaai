// ─── Odeneho System Configuration ───
// All control settings are centralized here. The frontend NEVER decides model, features, or update rules.

export const APP_VERSION = "2.0.0";

export const VERSION_CONFIG: Record<string, { latestVersion: string; minimumSupportedVersion: string; recommendedVersion: string }> = {
  web: {
    latestVersion: "2.0.0",
    minimumSupportedVersion: "1.1.0",
    recommendedVersion: "2.0.0",
  },
  android: {
    latestVersion: "2.0.0",
    minimumSupportedVersion: "1.3.0",
    recommendedVersion: "2.0.0",
  },
  ios: {
    latestVersion: "2.0.0",
    minimumSupportedVersion: "1.3.0",
    recommendedVersion: "2.0.0",
  },
  pwa: {
    latestVersion: "2.0.0",
    minimumSupportedVersion: "1.1.0",
    recommendedVersion: "2.0.0",
  },
};

// Maps user subscription tier → internal model alias
export const MODEL_ROUTING: Record<string, string> = {
  free: "odeneho-v1",
  basic: "odeneho-v1.5",
  pro: "odeneho-v2",
  enterprise: "odeneho-v3-agent",
};

// Maps internal model alias → actual provider model identifier
export const MODEL_PROVIDER_MAP: Record<string, { provider: "lovable" | "openai"; model: string }> = {
  "odeneho-v1": { provider: "lovable", model: "google/gemini-2.5-flash-lite" },
  "odeneho-v1.5": { provider: "lovable", model: "google/gemini-2.5-flash" },
  "odeneho-v2": { provider: "lovable", model: "google/gemini-3-flash-preview" },
  "odeneho-v3-agent": { provider: "lovable", model: "google/gemini-2.5-pro" },
};

export const FEATURE_FLAGS: Record<string, Record<string, boolean>> = {
  free: {
    memory: false,
    fileUpload: false,
    webSearch: false,
    imageGeneration: true,
  },
  basic: {
    memory: true,
    fileUpload: false,
    webSearch: false,
    imageGeneration: true,
  },
  pro: {
    memory: true,
    fileUpload: true,
    webSearch: true,
    imageGeneration: true,
  },
  enterprise: {
    memory: true,
    fileUpload: true,
    webSearch: true,
    imageGeneration: true,
    apiAccess: true,
    agentMode: true,
  },
};

export const KILL_SWITCH = {
  aiSystemDisabled: false,
  disabledModels: [] as string[],
  disabledFeatures: [] as string[],
  estimatedRecovery: null as string | null, // ISO 8601 timestamp e.g. "2026-04-11T18:00:00Z"
};

export const MODEL_ROLLOUT: Record<string, { rolloutPercentage: number; fallback: string }> = {
  // Example: gradually roll out v2.1 to 20% of users, fall back to v2
  // "odeneho-v2.1": { rolloutPercentage: 20, fallback: "odeneho-v2" },
};

export const AB_TESTING: {
  experiment: string | null;
  variants: Record<string, { model: string; weight: number }>;
} = {
  experiment: null,
  variants: {},
};
