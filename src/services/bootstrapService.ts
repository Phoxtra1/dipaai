// ─── System Bootstrap Service ───
// Fetches server-side configuration at app startup.
// The frontend NEVER decides model, features, or update rules.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const APP_VERSION = "2.0.0";

export interface BootstrapConfig {
  version: {
    latestVersion: string;
    minimumSupportedVersion: string;
    recommendedVersion: string;
    updateType: "none" | "recommended" | "required";
    blockAI: boolean;
  };
  model: {
    assigned: string;
    experiment: string | null;
    variant: string | null;
  };
  featureFlags: Record<string, boolean>;
  systemStatus: {
    operational: boolean;
    message: string;
    disabledFeatures: string[];
    estimatedRecovery?: string;
  };
}

const BOOTSTRAP_CACHE_KEY = "odeneho_bootstrap";
const BOOTSTRAP_TTL = 5 * 60 * 1000; // 5 minutes

let cachedConfig: BootstrapConfig | null = null;
let cacheTimestamp = 0;

function getPlatform(): string {
  if (window.matchMedia?.("(display-mode: standalone)")?.matches) return "pwa";
  return "web";
}

function getUserId(): string {
  let id = localStorage.getItem("odeneho_user_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("odeneho_user_id", id);
  }
  return id;
}

export async function fetchBootstrapConfig(userPlan = "free"): Promise<BootstrapConfig> {
  // Return cached if fresh
  if (cachedConfig && Date.now() - cacheTimestamp < BOOTSTRAP_TTL) {
    return cachedConfig;
  }

  try {
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/system-bootstrap`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        appVersion: APP_VERSION,
        userPlan,
        platform: getPlatform(),
        userId: getUserId(),
      }),
    });

    if (!resp.ok) {
      throw new Error(`Bootstrap failed (${resp.status})`);
    }

    const config: BootstrapConfig = await resp.json();
    cachedConfig = config;
    cacheTimestamp = Date.now();

    // Persist for offline/PWA fallback
    localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(config));

    return config;
  } catch (err) {
    // Fallback to cached version from localStorage
    const stored = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }

    // Ultimate fallback — permissive defaults so the app doesn't break
    return {
      version: {
        latestVersion: APP_VERSION,
        minimumSupportedVersion: "1.0.0",
        recommendedVersion: APP_VERSION,
        updateType: "none",
        blockAI: false,
      },
      model: { assigned: "ode v1.1", experiment: null, variant: null },
      featureFlags: { memory: false, fileUpload: false, webSearch: false, apiAccess: false, agentMode: false, imageGeneration: true },
      systemStatus: { operational: true, message: "All systems operational.", disabledFeatures: [] },
    };
  }
}

export function getCachedConfig(): BootstrapConfig | null {
  return cachedConfig;
}

export function isFeatureEnabled(feature: string): boolean {
  return cachedConfig?.featureFlags[feature] ?? false;
}
