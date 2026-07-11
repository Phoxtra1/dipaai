/**
 * Dipa — Autonomous Software Engineering Agent (frontend service).
 *
 * Dipa is the internal Amineva coding agent that ingests engineering tasks,
 * plans a change, generates code/diffs, and (when the Python gateway is
 * deployed) opens pull requests via the GitHub connector.
 *
 * This service talks to the OdeAI Python gateway when configured
 * (`VITE_ODEAI_GATEWAY_URL`) and gracefully falls back to a local mock so
 * every screen stays interactive during development.
 */

import { chatCompletion, gatewayApi, getGatewayConfig, isGatewayConfigured } from "./gatewayClient";

export type DipaTaskStatus = "queued" | "planning" | "coding" | "review" | "completed" | "failed";

export type DipaTask = {
  id: string;
  title: string;
  repo: string;
  branch: string;
  status: DipaTaskStatus;
  createdAt: number;
  updatedAt: number;
  summary?: string;
  prUrl?: string;
  filesTouched?: number;
  latencyMs?: number;
  author?: string;
};

export type DipaActivity = {
  id: string;
  taskId: string;
  ts: number;
  kind: "log" | "plan" | "code" | "tool" | "pr" | "error";
  text: string;
};

const TASKS_KEY = "odeneho_dipa_tasks";
const ACTS_KEY = "odeneho_dipa_activity";

function readTasks(): DipaTask[] {
  try { return JSON.parse(localStorage.getItem(TASKS_KEY) || "[]"); } catch { return []; }
}
function writeTasks(tasks: DipaTask[]) {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}
function readActs(): DipaActivity[] {
  try { return JSON.parse(localStorage.getItem(ACTS_KEY) || "[]"); } catch { return []; }
}
function writeActs(acts: DipaActivity[]) {
  localStorage.setItem(ACTS_KEY, JSON.stringify(acts.slice(-500)));
}

function seedIfEmpty() {
  const existing = readTasks();
  if (existing.length > 0) return;
  const now = Date.now();
  const seed: DipaTask[] = [
    {
      id: crypto.randomUUID(),
      title: "Add rate-limit metrics endpoint to gateway",
      repo: "amineva/odeai-gateway",
      branch: "dipa/rate-limit-metrics",
      status: "completed",
      createdAt: now - 3_600_000 * 6,
      updatedAt: now - 3_600_000 * 5,
      summary: "Exposed /admin/metrics/ratelimit with per-key windowed counters.",
      prUrl: "https://github.com/amineva/odeai-gateway/pull/142",
      filesTouched: 4,
      latencyMs: 48_120,
      author: "dipa",
    },
    {
      id: crypto.randomUUID(),
      title: "Fix Ode Turbo retry storm on 429",
      repo: "amineva/odeai-gateway",
      branch: "dipa/turbo-retry-backoff",
      status: "review",
      createdAt: now - 3_600_000 * 2,
      updatedAt: now - 60_000 * 20,
      summary: "Added exponential backoff + jitter to Turbo provider adapter.",
      filesTouched: 2,
      latencyMs: 31_800,
      author: "dipa",
    },
  ];
  writeTasks(seed);
}

export function listTasks(): DipaTask[] {
  seedIfEmpty();
  return readTasks().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getTask(id: string): DipaTask | null {
  return readTasks().find((t) => t.id === id) ?? null;
}

export function listActivity(taskId?: string): DipaActivity[] {
  const acts = readActs();
  return (taskId ? acts.filter((a) => a.taskId === taskId) : acts).sort((a, b) => b.ts - a.ts);
}

function pushActivity(a: Omit<DipaActivity, "id" | "ts">) {
  const acts = readActs();
  acts.push({ ...a, id: crypto.randomUUID(), ts: Date.now() });
  writeActs(acts);
}

function upsertTask(task: DipaTask) {
  const tasks = readTasks();
  const idx = tasks.findIndex((t) => t.id === task.id);
  if (idx >= 0) tasks[idx] = task; else tasks.push(task);
  writeTasks(tasks);
}

export type DipaSubmitInput = {
  title: string;
  repo?: string;
  branch?: string;
  prompt: string;
  onDelta?: (chunk: string) => void;
};

/**
 * Submit a new task to Dipa. When the gateway is configured, streams the
 * plan/code back from `/v1/chat/completions` using a system prompt that
 * frames Dipa as an autonomous engineer. Otherwise runs a local simulation
 * so the UI stays alive.
 */
export async function submitTask(input: DipaSubmitInput): Promise<DipaTask> {
  const started = performance.now();
  const task: DipaTask = {
    id: crypto.randomUUID(),
    title: input.title,
    repo: input.repo || "amineva/odeai-gateway",
    branch: input.branch || `dipa/${slug(input.title)}`,
    status: "planning",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    author: "dipa",
  };
  upsertTask(task);
  pushActivity({ taskId: task.id, kind: "log", text: `Task queued: ${task.title}` });

  const systemPrompt = [
    "You are Dipa, Amineva's autonomous software engineering agent.",
    "Produce a concise plan, then the code changes as unified diffs when relevant.",
    "Keep responses tightly scoped to the requested change. Prefer safe, minimal edits.",
    "End with a one-line PR title suggestion prefixed 'PR:'.",
  ].join(" ");

  let output = "";
  try {
    if (isGatewayConfigured()) {
      pushActivity({ taskId: task.id, kind: "plan", text: "Streaming plan from OdeAI gateway…" });
      task.status = "coding";
      upsertTask(task);
      const res = await chatCompletion({
        model: "ode-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Repo: ${task.repo}\nBranch: ${task.branch}\n\n${input.prompt}` },
        ],
        temperature: 0.2,
        onDelta: (c) => { output += c; input.onDelta?.(c); },
      });
      output = res.content || output;
      task.latencyMs = res.latencyMs;
    } else {
      // Mock stream — keeps the UX identical until backend is deployed.
      const stages = [
        "Plan:\n1. Inspect affected modules.\n2. Draft change.\n3. Run tests.\n\n",
        "Applying changes to 2 files…\n",
        "```diff\n- old\n+ new\n```\n",
        "\nPR: " + input.title,
      ];
      for (const s of stages) {
        await sleep(320);
        output += s;
        input.onDelta?.(s);
      }
      task.latencyMs = Math.round(performance.now() - started);
    }
    task.status = "review";
    task.summary = firstLine(output).slice(0, 160);
    task.filesTouched = (output.match(/```diff/g) || []).length || 1;
    task.updatedAt = Date.now();
    upsertTask(task);
    pushActivity({ taskId: task.id, kind: "code", text: "Draft ready for review." });
    return task;
  } catch (err: any) {
    task.status = "failed";
    task.updatedAt = Date.now();
    task.summary = err?.message || "Dipa failed to complete the task.";
    upsertTask(task);
    pushActivity({ taskId: task.id, kind: "error", text: task.summary! });
    throw err;
  }
}

export async function approveTask(id: string): Promise<DipaTask | null> {
  const t = getTask(id);
  if (!t) return null;
  t.status = "completed";
  t.updatedAt = Date.now();
  t.prUrl = t.prUrl || `https://github.com/${t.repo}/pull/new/${encodeURIComponent(t.branch)}`;
  upsertTask(t);
  pushActivity({ taskId: id, kind: "pr", text: `PR opened: ${t.prUrl}` });
  return t;
}

export function deleteTask(id: string) {
  writeTasks(readTasks().filter((t) => t.id !== id));
  writeActs(readActs().filter((a) => a.taskId !== id));
}

export async function gatewayStatus() {
  const cfg = getGatewayConfig();
  const health = await gatewayApi.health();
  return { configured: cfg.configured, url: cfg.url, health };
}

/* helpers */
function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "task";
}
function firstLine(s: string) {
  return (s.split("\n").find((l) => l.trim()) || "").trim();
}
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
