const MODEL_KEY = "odeneho_model";

export interface OdenehoModel {
  id: string;
  label: string;
  description: string;
  tier: "standard" | "plus" | "lite";
}

export const AVAILABLE_MODELS: OdenehoModel[] = [
  {
    id: "gpt-4o",
    label: "Odeneho Pro",
    description: "Most capable — deep reasoning, nuanced answers, multimodal",
    tier: "plus",
  },
  {
    id: "gpt-4o-mini",
    label: "Odeneho Swift",
    description: "Fast & efficient — great balance of speed and intelligence",
    tier: "standard",
  },
  {
    id: "gpt-4-turbo",
    label: "Odeneho Turbo",
    description: "High performance with extended context window",
    tier: "plus",
  },
  {
    id: "gpt-3.5-turbo",
    label: "Odeneho Lite",
    description: "Lightweight — instant responses for simple tasks",
    tier: "lite",
  },
];

export function getSelectedModel(): string {
  return localStorage.getItem(MODEL_KEY) || "gpt-4o";
}

export function setSelectedModel(modelId: string): void {
  localStorage.setItem(MODEL_KEY, modelId);
}
