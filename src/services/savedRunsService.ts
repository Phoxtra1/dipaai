/**
 * Saved comparison runs.
 *
 * Source of truth is Appwrite (`saved_runs`), with a localStorage mirror so
 * the UI stays instant and keeps working offline / before sign-in.
 */

import {
  tables,
  COLLECTIONS,
  APPWRITE_DATABASE_ID,
  Query,
  createRowTolerant,
} from "@/integrations/appwrite/client";
import { getCurrentUser } from "./authFrontendService";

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

const KEY = "dipa_saved_runs";

function writeLocal(runs: SavedRun[]) {
  localStorage.setItem(KEY, JSON.stringify(runs.slice(0, 100)));
}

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
  writeLocal(all);
  void pushRemote(run);
}

export function deleteRun(id: string): void {
  writeLocal(loadSavedRuns().filter((r) => r.id !== id));
  void deleteRemote(id);
}

export function getRun(id: string): SavedRun | undefined {
  return loadSavedRuns().find((s) => s.id === id);
}

/* ── Appwrite mirror (best effort) ─────────────────────────── */

async function pushRemote(run: SavedRun) {
  const user = getCurrentUser();
  if (!user) return;
  try {
    await createRowTolerant(COLLECTIONS.savedRuns, {
      user_id: user.id,
      prompt: run.prompt,
      created_at: new Date(run.createdAt).toISOString(),
      results: JSON.stringify(run.columns),
    });
  } catch {
    // stays local-only
  }
}

async function deleteRemote(id: string) {
  try {
    await tables.deleteRow(APPWRITE_DATABASE_ID, COLLECTIONS.savedRuns, id);
  } catch {
    // row may only exist locally
  }
}

/** Pulls saved runs from Appwrite and merges them into the local mirror. */
export async function syncSavedRuns(): Promise<SavedRun[]> {
  const user = getCurrentUser();
  if (!user) return loadSavedRuns();
  try {
    const res = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.savedRuns, [
      Query.equal("user_id", user.id),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);

    const remote: SavedRun[] = res.rows.map((r) => {
      const row = r as Record<string, unknown> & { $id: string; $createdAt: string };
      let columns: SavedRunColumn[] = [];
      try {
        columns = row.results ? (JSON.parse(String(row.results)) as SavedRunColumn[]) : [];
      } catch {
        columns = [];
      }
      return {
        id: row.$id,
        prompt: String(row.prompt ?? ""),
        createdAt: new Date(String(row.created_at ?? row.$createdAt)).getTime(),
        columns,
      };
    });

    const local = loadSavedRuns();
    const byPrompt = new Set(remote.map((r) => `${r.prompt}|${r.createdAt}`));
    const merged = [...remote, ...local.filter((l) => !byPrompt.has(`${l.prompt}|${l.createdAt}`))]
      .sort((a, b) => b.createdAt - a.createdAt);

    writeLocal(merged);
    return merged;
  } catch {
    return loadSavedRuns();
  }
}

/** Rough token estimator: ~4 chars per token. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}
