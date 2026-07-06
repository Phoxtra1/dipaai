const MODEL_KEY = "odeneho_model";

export interface OdenehoModel {
  id: string;
  label: string;
  description: string;
  tier: "flagship" | "reasoning" | "fast" | "lite";
  badge?: string;
}

export const AVAILABLE_MODELS: OdenehoModel[] = [
  {
    id: "ode-v3.0-agent",
    label: "Odeneho Pro (v3.0 Agent)",
    description: "Most capable — long-horizon reasoning, tools, agentic multi-step tasks.",
    tier: "flagship",
    badge: "NEW",
  },
  {
    id: "ode-v2.0",
    label: "Odeneho Turbo (v2.0)",
    description: "Advanced reasoning with extended context. Great for research and analysis.",
    tier: "reasoning",
  },
  {
    id: "ode v1.2",
    label: "Odeneho Swift (v1.2)",
    description: "Fast, well-rounded model. Best balance of speed and intelligence.",
    tier: "fast",
  },
  {
    id: "ode v1.1",
    label: "Odeneho Lite (v1.1)",
    description: "Lightweight and instant. Ideal for quick answers and everyday tasks.",
    tier: "lite",
  },
];

export function getSelectedModel(): string {
  return localStorage.getItem(MODEL_KEY) || "ode-v2.0";
}
export function setSelectedModel(modelId: string): void {
  localStorage.setItem(MODEL_KEY, modelId);
}

// ─── Extended preferences ─────────────────────────────
export type Theme = "system" | "light" | "dark";
export type Density = "comfortable" | "compact";
export type Language = "en" | "ak-GH";
export type Voice = "alloy" | "echo" | "onyx" | "sage" | "nova";

export interface Preferences {
  theme: Theme;
  density: Density;
  language: Language;
  voice: Voice;
  autoSpeak: boolean;
  memoryEnabled: boolean;
  streaming: boolean;
  sendOnEnter: boolean;
  showSuggestions: boolean;
  notifications: boolean;
  nickname: string;
  customInstructions: string;
}

const PREFS_KEY = "odeneho_preferences";
const DEFAULTS: Preferences = {
  theme: "system",
  density: "comfortable",
  language: "en",
  voice: "sage",
  autoSpeak: false,
  memoryEnabled: true,
  streaming: true,
  sendOnEnter: true,
  showSuggestions: true,
  notifications: false,
  nickname: "",
  customInstructions: "",
};

export function getPreferences(): Preferences {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}
export function updatePreferences(patch: Partial<Preferences>): Preferences {
  const next = { ...getPreferences(), ...patch };
  localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  return next;
}
