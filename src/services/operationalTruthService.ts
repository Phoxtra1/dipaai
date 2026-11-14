import type { UIMessage } from "ai";

export type InvestigationCategory =
  | "Record reconciliation"
  | "Process and approval review"
  | "Project or delivery verification"
  | "Operational incident"
  | "Other";

export type InvestigationStatus = "open" | "under_review" | "resolved" | "closed";
export type EvidenceSourceType =
  | "System record"
  | "Document summary"
  | "Communication"
  | "Interview note"
  | "Direct observation"
  | "External source";
export type EvidenceQuality = "primary" | "secondary" | "unverified";
export type FindingStatus =
  | "supported"
  | "conflicting"
  | "unverified"
  | "insufficient"
  | "stale";
export type ActionStatus = "not_started" | "in_progress" | "completed" | "verified";

export interface EvidenceItem {
  id: string;
  title: string;
  sourceType: EvidenceSourceType;
  reference: string;
  recordedAt: string;
  quality: EvidenceQuality;
  summary: string;
  createdAt: number;
}

export interface OperationalFinding {
  id: string;
  statement: string;
  status: FindingStatus;
  explanation: string;
  evidenceIds: string[];
  createdAt: number;
}

export interface OperationalAction {
  id: string;
  title: string;
  owner: string;
  dueDate: string;
  status: ActionStatus;
  findingId?: string;
  outcomeNote?: string;
  createdAt: number;
  updatedAt: number;
}

export interface EvidenceReview {
  id: string;
  content: string;
  createdAt: number;
  model: string;
}

export interface Investigation {
  id: string;
  title: string;
  question: string;
  category: InvestigationCategory;
  scope: string;
  status: InvestigationStatus;
  evidence: EvidenceItem[];
  findings: OperationalFinding[];
  actions: OperationalAction[];
  reviews: EvidenceReview[];
  createdAt: number;
  updatedAt: number;
}

export interface OperationalTruthWorkspace {
  investigations: Investigation[];
  updatedAt: number;
}

const STORAGE_PREFIX = "dipa_operational_truth_v1";

function storageKey(): string {
  return `${STORAGE_PREFIX}:local`;
}

export function loadOperationalTruthWorkspace(): OperationalTruthWorkspace {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return { investigations: [], updatedAt: Date.now() };
    const parsed = JSON.parse(raw) as OperationalTruthWorkspace;
    if (!parsed || !Array.isArray(parsed.investigations)) {
      return { investigations: [], updatedAt: Date.now() };
    }
    return parsed;
  } catch {
    return { investigations: [], updatedAt: Date.now() };
  }
}

export function saveOperationalTruthWorkspace(
  workspace: OperationalTruthWorkspace,
): boolean {
  try {
    const next = { ...workspace, updatedAt: Date.now() };
    localStorage.setItem(storageKey(), JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function createInvestigation(
  input: Pick<Investigation, "title" | "question" | "category" | "scope">,
): Investigation {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    ...input,
    status: "open",
    evidence: [],
    findings: [],
    actions: [],
    reviews: [],
    createdAt: now,
    updatedAt: now,
  };
}


/* -------------------------------------------------------------------------- */
/* Appwrite Function persistence                                              */
/* -------------------------------------------------------------------------- */

import { ExecutionMethod } from "appwrite";
import { functions } from "@/integrations/appwrite/client";

const OPERATIONAL_TRUTH_FUNCTION_ID = "operational-truth-api";
let remoteSaveQueue: Promise<void> = Promise.resolve();
let conversationSaveQueue: Promise<void> = Promise.resolve();

type FunctionEnvelope<T> = {
  success: boolean;
  data?: T;
  counts?: { created: number; updated: number; unchanged: number };
  message?: string;
};

async function executeOperationalTruth<T>(
  path: string,
  method: ExecutionMethod,
  body?: unknown,
): Promise<FunctionEnvelope<T>> {
  const execution = await functions.createExecution({
    functionId: OPERATIONAL_TRUTH_FUNCTION_ID,
    body: body ? JSON.stringify(body) : "",
    async: false,
    xpath: path,
    method,
  });

  const statusCode = execution.responseStatusCode ?? 0;
  let payload: FunctionEnvelope<T>;
  try {
    payload = JSON.parse(execution.responseBody || "{}") as FunctionEnvelope<T>;
  } catch {
    throw new Error("Operational Truth function returned an unreadable response.");
  }

  if (execution.status !== "completed" || statusCode < 200 || statusCode >= 300 || payload.success !== true) {
    throw new Error(payload.message || `Operational Truth function failed (HTTP ${statusCode || "unknown"}).`);
  }
  return payload;
}

/** Returns null only when no remote function response is available. Errors are surfaced to the caller. */
export async function loadRemoteOperationalTruthWorkspace(): Promise<OperationalTruthWorkspace> {
  const result = await executeOperationalTruth<OperationalTruthWorkspace>(
    "/workspace",
    ExecutionMethod.GET,
  );
  if (!result.data || !Array.isArray(result.data.investigations)) {
    throw new Error("Operational Truth function returned an invalid workspace.");
  }
  return result.data;
}

/** Persists the full workspace snapshot. The function only creates/updates records; it never deletes records. */
export function saveRemoteOperationalTruthWorkspace(
  workspace: OperationalTruthWorkspace,
): Promise<void> {
  // Serialize writes; the function merges individual records across devices.
  remoteSaveQueue = remoteSaveQueue
    .catch(() => undefined)
    .then(async () => {
      await executeOperationalTruth<OperationalTruthWorkspace>(
        "/workspace",
        ExecutionMethod.POST,
        workspace,
      );
    });
  return remoteSaveQueue;
}

export async function loadOperationalConversation(): Promise<UIMessage[]> {
  const result = await executeOperationalTruth<UIMessage[]>("/conversation", ExecutionMethod.GET);
  if (!Array.isArray(result.data)) throw new Error("Dipa conversation storage returned invalid messages.");
  return result.data;
}

export function saveOperationalConversation(messages: UIMessage[]): Promise<void> {
  conversationSaveQueue = conversationSaveQueue.catch(() => undefined).then(async () => {
    await executeOperationalTruth("/conversation", ExecutionMethod.POST, { messages });
  });
  return conversationSaveQueue;
}
