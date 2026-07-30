const MODEL_KEY = "dipa_model";

export interface DipaModel {
  id: string;
  label: string;
  description: string;
  tier: "flagship" | "reasoning" | "fast" | "lite";
  badge?: string;
}

export const AVAILABLE_MODELS: DipaModel[] = [
  {
    id: "di-v3.0-agent",
    label: "Di Pro (v3.0 Agent)",
    description: "Most capable — long-horizon reasoning, tools, agentic multi-step tasks.",
    tier: "flagship",
    badge: "NEW",
  },
  {
    id: "di-v2.0",
    label: "Di Turbo (v2.0)",
    description: "Advanced reasoning with extended context. Great for research and analysis.",
    tier: "reasoning",
  },
  {
    id: "di-v1.2",
    label: "Di Swift (v1.2)",
    description: "Fast, well-rounded model. Best balance of speed and intelligence.",
    tier: "fast",
  },
  {
    id: "di-v1.1",
    label: "Di Lite (v1.1)",
    description: "Lightweight and instant. Ideal for quick answers and everyday tasks.",
    tier: "lite",
  },
];

export function getSelectedModel(): string {
  return localStorage.getItem(MODEL_KEY) || "di-v2.0";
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

const PREFS_KEY = "dipa_preferences";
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
