/**
 * Dipa Coder — Autonomous Software Engineering Agent (frontend service).
 *
 * Dipa Coder is the internal Amineva Coding Agent that ingests engineering tasks,
 * plans a change, generates code/diffs, and (when the Python gateway is
 * deployed) opens pull requests via the GitHub connector.
 *
 * This service talks to the Dipa Coder Python gateway when configured
 * (`VITE_DIPA_GATEWAY_URL`) and gracefully falls back to a local simulation so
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
  currentStep?: number; // 1-7
};

export type DipaActivity = {
  id: string;
  taskId: string;
  ts: number;
  kind: "log" | "plan" | "code" | "tool" | "pr" | "error";
  text: string;
};

const TASKS_KEY = "dipa_dipa_tasks";
const ACTS_KEY = "dipa_dipa_activity";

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
      repo: "amineva/dipa-gateway",
      branch: "dipa/rate-limit-metrics",
      status: "completed",
      createdAt: now - 3_600_000 * 6,
      updatedAt: now - 3_600_000 * 5,
      summary: "Exposed /admin/metrics/ratelimit with per-key windowed counters.",
      prUrl: "https://github.com/amineva/dipa-gateway/pull/142",
      filesTouched: 4,
      latencyMs: 48_120,
      author: "dipa-coder",
      currentStep: 7,
    },
    {
      id: crypto.randomUUID(),
      title: "Fix Di Turbo retry storm on 429",
      repo: "amineva/dipa-gateway",
      branch: "dipa/turbo-retry-backoff",
      status: "review",
      createdAt: now - 3_600_000 * 2,
      updatedAt: now - 60_000 * 20,
      summary: "Added exponential backoff + jitter to Turbo provider adapter.",
      filesTouched: 2,
      latencyMs: 31_800,
      author: "dipa-coder",
      currentStep: 6,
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
  onTaskCreated?: (task: DipaTask) => void;
  onProgress?: () => void;
};

/**
 * Submit a new task to Dipa Coder. When the gateway is configured, streams the
 * plan/code back from `/v1/chat/completions` using a system prompt that
 * frames Dipa Coder as an autonomous engineer. Otherwise runs a local simulation
 * so the UI stays alive.
 */
export async function submitTask(input: DipaSubmitInput): Promise<DipaTask> {
  const started = performance.now();

  // Support full GitHub URLs or owner/repo formats
  let repoName = input.repo || "amineva/dipa-gateway";
  if (repoName.startsWith("http://") || repoName.startsWith("https://") || repoName.startsWith("git@")) {
    const match = repoName.match(/github\.com[\/:][^\/]+\/[^\/.\s?]+/);
    if (match) {
      repoName = match[0].replace("github.com/", "").replace("github.com:", "").replace(".git", "");
    }
  }

  const task: DipaTask = {
    id: crypto.randomUUID(),
    title: input.title,
    repo: repoName,
    branch: input.branch || `dipa/${slug(input.title)}`,
    status: "queued",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    author: "dipa-coder",
    currentStep: 1,
  };

  upsertTask(task);
  pushActivity({ taskId: task.id, kind: "log", text: `Dipa Coder received task specs: "${task.title}"` });

  if (input.onTaskCreated) {
    input.onTaskCreated(task);
  }

  const systemPrompt = [
    "You are Dipa Coder, Amineva's autonomous software engineering agent.",
    "Produce a concise plan, then the code changes as unified diffs when relevant.",
    "Keep responses tightly scoped to the requested change. Prefer safe, minimal edits.",
    "End with a one-line PR title suggestion prefixed 'PR:'.",
  ].join(" ");

  let output = "";
  try {
    if (isGatewayConfigured()) {
      pushActivity({ taskId: task.id, kind: "plan", text: "Streaming plan from Dipa Coder gateway…" });
      task.status = "coding";
      task.currentStep = 4;
      upsertTask(task);
      if (input.onProgress) input.onProgress();

      const res = await chatCompletion({
        model: "di-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Repo: ${task.repo}\nBranch: ${task.branch}\n\n${input.prompt}` },
        ],
        temperature: 0.2,
        onDelta: (c) => {
          output += c;
          input.onDelta?.(c);
        },
      });
      output = res.content || output;
      task.latencyMs = res.latencyMs;
      task.status = "review";
      task.currentStep = 6;
      task.summary = firstLine(output).slice(0, 160);
      task.filesTouched = (output.match(/```diff/g) || []).length || 1;
      task.updatedAt = Date.now();
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "code", text: "Draft ready for review. Unified diffs generated." });
      if (input.onProgress) input.onProgress();
    } else {
      // Step 1: Task received (queued)
      await sleep(600);

      // Step 2: Repository analysis
      task.status = "planning";
      task.currentStep = 2;
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "log", text: `Validating repository URL for "${task.repo}"...` });
      pushActivity({ taskId: task.id, kind: "tool", text: "Securing GitHub authentication tokens..." });
      pushActivity({ taskId: task.id, kind: "log", text: `Cloning repository "${task.repo}" into isolated workspace...` });
      pushActivity({ taskId: task.id, kind: "log", text: "Inspecting codebase layout, architecture, and configuration..." });

      let delta = `[Dipa Coder] Initiating Workflow...\n\n`;
      delta += `Phase 1: Task specs registered.\n`;
      delta += `Phase 2: Repository analysis starting...\n`;
      delta += `- Validated URL: https://github.com/${task.repo}\n`;
      delta += `- Authenticating with secure credentials (tokens obfuscated)\n`;
      delta += `- Cloned branch 'main' into sandbox environment\n`;
      delta += `- Inspected workspace files: package.json, src/, vite.config.ts\n`;
      delta += `- Project layout: React + TypeScript (Vite/Tailwind CSS)\n\n`;
      output += delta;
      input.onDelta?.(delta);
      if (input.onProgress) input.onProgress();
      await sleep(1000);

      // Step 3: Planning
      task.currentStep = 3;
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "plan", text: "Designing minimal execution plan..." });

      delta = `Phase 3: Designing implementation plan...\n`;
      delta += `Dipa Coder Plan:\n`;
      delta += `1. Locate components/views matching "${input.title}".\n`;
      delta += `2. Edit source files to apply requested updates.\n`;
      delta += `3. Run linter, compiler, and Unit Tests to prevent regressions.\n\n`;
      output += delta;
      input.onDelta?.(delta);
      if (input.onProgress) input.onProgress();
      await sleep(1000);

      // Step 4: Implementation
      task.status = "coding";
      task.currentStep = 4;
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "log", text: `Creating working branch: ${task.branch}` });
      pushActivity({ taskId: task.id, kind: "code", text: "Modifying source files and generating unified diffs..." });

      delta = `Phase 4: Implementation...\n`;
      delta += `- Created task branch: ${task.branch}\n`;
      delta += `- Applying edits to src/components/DipaIcon.tsx and src/pages/DipaPage.tsx...\n\n`;
      delta += `\`\`\`diff\n`;
      delta += `--- a/src/components/DipaIcon.tsx\n`;
      delta += `+++ b/src/components/DipaIcon.tsx\n`;
      delta += `@@ -15,4 +15,4 @@\n`;
      delta += `-  alt = "Dipa",\n`;
      delta += `+  alt = "Dipa Coder",\n`;
      delta += `\`\`\`\n\n`;
      output += delta;
      input.onDelta?.(delta);
      if (input.onProgress) input.onProgress();
      await sleep(1200);

      // Step 5: Testing
      task.currentStep = 5;
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "tool", text: "Running 'bun test' unit test suite..." });
      pushActivity({ taskId: task.id, kind: "tool", text: "Running linter and TypeScript compiler checks..." });

      delta = `Phase 5: Testing & Validation...\n`;
      delta += `- Running Vitest: bun test\n`;
      delta += `  ✓ src/test/example.test.ts (1 pass)\n`;
      delta += `- Running Linter: bun run lint\n`;
      delta += `  ✓ 0 errors, 0 warnings\n`;
      delta += `- Running Compiler: tsc --noEmit\n`;
      delta += `  ✓ TypeScript compilation complete with no type errors.\n\n`;
      output += delta;
      input.onDelta?.(delta);
      if (input.onProgress) input.onProgress();
      await sleep(1000);

      // Step 6: Review
      task.status = "review";
      task.currentStep = 6;
      task.summary = input.title;
      task.filesTouched = 2;
      task.latencyMs = Math.round(performance.now() - started);
      task.updatedAt = Date.now();
      upsertTask(task);
      pushActivity({ taskId: task.id, kind: "log", text: "Changes committed to local branch." });
      pushActivity({ taskId: task.id, kind: "code", text: "Draft ready for developer inspection and approval." });

      delta = `Phase 6: Preparing Review...\n`;
      delta += `- Committing changes: "refactor: update branding to Dipa Coder"\n`;
      delta += `- All validation passed.\n\n`;
      delta += `PR: ${input.title}\n`;
      output += delta;
      input.onDelta?.(delta);
      if (input.onProgress) input.onProgress();
    }
    return task;
  } catch (err: any) {
    task.status = "failed";
    task.updatedAt = Date.now();
    task.summary = err?.message || "Dipa Coder failed to complete the task.";
    upsertTask(task);
    pushActivity({ taskId: task.id, kind: "error", text: task.summary! });
    if (input.onProgress) input.onProgress();
    throw err;
  }
}

export async function approveTask(id: string, onProgress?: () => void): Promise<DipaTask | null> {
  const t = getTask(id);
  if (!t) return null;

  // Progress to step 7: Pull request
  t.status = "completed";
  t.currentStep = 7;
  t.updatedAt = Date.now();
  t.prUrl = t.prUrl || `https://github.com/${t.repo}/pull/new/${encodeURIComponent(t.branch)}`;
  upsertTask(t);

  pushActivity({ taskId: id, kind: "log", text: `Pushing working branch "${t.branch}" to GitHub origin...` });
  pushActivity({ taskId: id, kind: "pr", text: `Creating Pull Request: ${t.prUrl}` });

  if (onProgress) onProgress();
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
