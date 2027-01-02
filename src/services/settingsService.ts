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
export type TwiDialect = "twi" | "atw";
export type TwiSpeaker = "female" | "male_low" | "male_high";
export type MediaWatermark = "visible" | "subtle" | "off";

export interface Preferences {
  theme: Theme;
  density: Density;
  language: Language;
  voice: Voice;
  twiDialect: TwiDialect;
  twiSpeaker: TwiSpeaker;
  khayaApiKey: string;
  twiApiUrl: string;
  autoSpeak: boolean;
  memoryEnabled: boolean;
  streaming: boolean;
  sendOnEnter: boolean;
  showSuggestions: boolean;
  notifications: boolean;
  nickname: string;
  customInstructions: string;
  avatarStyle: string;
  mediaWatermark: MediaWatermark;
  developerMode: boolean;
  browserAccess: boolean;
  safeSearch: boolean;
  taskAutoRun: boolean;
  defaultTaskRepo: string;
  importedMemories: string[];
}

const PREFS_KEY = "dipa_preferences";
const THEME_KEY = "dipa_theme";
const DEFAULTS: Preferences = {
  theme: "system",
  density: "comfortable",
  language: "en",
  voice: "sage",
  twiDialect: "twi",
  twiSpeaker: "female",
  khayaApiKey: "",
  twiApiUrl: "",
  autoSpeak: false,
  memoryEnabled: true,
  streaming: true,
  sendOnEnter: true,
  showSuggestions: true,
  notifications: false,
  nickname: "",
  customInstructions: "",
  avatarStyle: "primary",
  mediaWatermark: "visible",
  developerMode: false,
  browserAccess: true,
  safeSearch: true,
  taskAutoRun: false,
  defaultTaskRepo: "amineva/dipa-gateway",
  importedMemories: [],
};

export function applyTheme(theme: Theme): void {
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  if (theme === "system") {
    localStorage.removeItem(THEME_KEY);
  } else {
    localStorage.setItem(THEME_KEY, theme);
  }
}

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
  if (patch.theme) {
    applyTheme(patch.theme);
  }
  return next;
}
