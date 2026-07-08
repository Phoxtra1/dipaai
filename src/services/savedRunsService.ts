export interface SavedRunColumn {
  modelId: string;
  label: string;
  content: string;
  ms?: number;
  status: "done" | "error" | "streaming" | "idle";
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  requestPayload: unknown;
  responseMeta: unknown;
}

export interface SavedRun {
  id: string;
  prompt: string;
  createdAt: number;
  columns: SavedRunColumn[];
}

const KEY = "odeneho_saved_runs";

export function loadSavedRuns(): SavedRun[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveRun(run: SavedRun): void {
  const all = loadSavedRuns();
  all.unshift(run);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, 100)));
}

export function deleteRun(id: string): void {
  localStorage.setItem(KEY, JSON.stringify(loadSavedRuns().filter((r) => r.id !== id)));
}

export function getRun(id: string): SavedRun | undefined {
  return loadSavedRuns().find((r) => r.id === id);
}

/** Rough token estimator: ~4 chars per token. Good enough for UI display until backend usage lands. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}
