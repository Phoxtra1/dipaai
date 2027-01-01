/**
 * Local workspace storage for Notebooks, Gems (custom assistants),
 * Scheduled Tasks, Public Links, and Feedback.
 */

export interface Notebook {
  id: string;
  title: string;
  description: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface DipaGem {
  id: string;
  name: string;
  role: string;
  instructions: string;
  createdAt: number;
}

export interface ScheduledTask {
  id: string;
  title: string;
  prompt: string;
  cadence: "daily" | "weekly" | "monthly" | "once";
  time: string;
  enabled: boolean;
  createdAt: number;
}

export interface PublicLinkItem {
  id: string;
  title: string;
  url: string;
  createdAt: number;
  views: number;
}

export interface FeedbackEntry {
  id: string;
  category: "bug" | "idea" | "general";
  message: string;
  createdAt: number;
}

const NOTEBOOKS_KEY = "dipa_notebooks";
const GEMS_KEY = "dipa_gems";
const SCHEDULED_KEY = "dipa_scheduled_tasks";
const LINKS_KEY = "dipa_public_links";
const FEEDBACK_KEY = "dipa_feedback";

function readList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeList<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// ─── Notebooks ────────────────────────────────────────────
export function listNotebooks(): Notebook[] {
  return readList<Notebook>(NOTEBOOKS_KEY);
}

export function createNotebook(title: string, description = ""): Notebook {
  const nb: Notebook = {
    id: crypto.randomUUID(),
    title: title.trim() || "Untitled notebook",
    description: description.trim(),
    notes: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  writeList(NOTEBOOKS_KEY, [nb, ...listNotebooks()]);
  return nb;
}

export function updateNotebook(id: string, patch: Partial<Pick<Notebook, "title" | "description" | "notes">>): Notebook | undefined {
  const items = listNotebooks();
  const idx = items.findIndex((n) => n.id === id);
  if (idx === -1) return undefined;
  items[idx] = { ...items[idx], ...patch, updatedAt: Date.now() };
  writeList(NOTEBOOKS_KEY, items);
  return items[idx];
}

export function deleteNotebook(id: string): void {
  writeList(NOTEBOOKS_KEY, listNotebooks().filter((n) => n.id !== id));
}

// ─── Gems (Custom Assistants) ─────────────────────────────
const DEFAULT_GEMS: DipaGem[] = [
  {
    id: "gem-strategy",
    name: "Strategy Advisor",
    role: "Business & product planning",
    instructions: "Act as a pragmatic startup advisor. Break down problems into clear options, risks, and next actions.",
    createdAt: Date.now(),
  },
  {
    id: "gem-code",
    name: "Code Reviewer",
    role: "Engineering & debugging",
    instructions: "Review code concisely for bugs, edge cases, readability, and performance improvements.",
    createdAt: Date.now(),
  },
  {
    id: "gem-writer",
    name: "Editorial Writer",
    role: "Polished prose & comms",
    instructions: "Rewrite and draft clear, crisp, human-sounding copy without fluff.",
    createdAt: Date.now(),
  },
];

export function listGems(): DipaGem[] {
  const stored = readList<DipaGem>(GEMS_KEY);
  return stored.length > 0 ? stored : DEFAULT_GEMS;
}

export function saveGem(gem: Omit<DipaGem, "id" | "createdAt"> & { id?: string }): DipaGem[] {
  const items = [...listGems()];
  if (gem.id) {
    const idx = items.findIndex((g) => g.id === gem.id);
    if (idx !== -1) {
      items[idx] = { ...items[idx], name: gem.name, role: gem.role, instructions: gem.instructions };
    }
  } else {
    items.unshift({
      id: crypto.randomUUID(),
      name: gem.name.trim(),
      role: gem.role.trim(),
      instructions: gem.instructions.trim(),
      createdAt: Date.now(),
    });
  }
  writeList(GEMS_KEY, items);
  return items;
}

export function deleteGem(id: string): DipaGem[] {
  const items = listGems().filter((g) => g.id !== id);
  writeList(GEMS_KEY, items);
  return items;
}

// ─── Scheduled Tasks ──────────────────────────────────────
export function listScheduledTasks(): ScheduledTask[] {
  return readList<ScheduledTask>(SCHEDULED_KEY);
}

export function createScheduledTask(task: Omit<ScheduledTask, "id" | "createdAt" | "enabled">): ScheduledTask[] {
  const next: ScheduledTask = {
    ...task,
    id: crypto.randomUUID(),
    enabled: true,
    createdAt: Date.now(),
  };
  const items = [next, ...listScheduledTasks()];
  writeList(SCHEDULED_KEY, items);
  return items;
}

export function toggleScheduledTask(id: string): ScheduledTask[] {
  const items = listScheduledTasks().map((t) =>
    t.id === id ? { ...t, enabled: !t.enabled } : t
  );
  writeList(SCHEDULED_KEY, items);
  return items;
}

export function deleteScheduledTask(id: string): ScheduledTask[] {
  const items = listScheduledTasks().filter((t) => t.id !== id);
  writeList(SCHEDULED_KEY, items);
  return items;
}

// ─── Public Links ─────────────────────────────────────────
export function listPublicLinks(): PublicLinkItem[] {
  return readList<PublicLinkItem>(LINKS_KEY);
}

export function revokePublicLink(id: string): PublicLinkItem[] {
  const items = listPublicLinks().filter((l) => l.id !== id);
  writeList(LINKS_KEY, items);
  return items;
}

// ─── Feedback ─────────────────────────────────────────────
export function saveFeedback(category: FeedbackEntry["category"], message: string): void {
  const entry: FeedbackEntry = {
    id: crypto.randomUUID(),
    category,
    message: message.trim(),
    createdAt: Date.now(),
  };
  writeList(FEEDBACK_KEY, [entry, ...readList<FeedbackEntry>(FEEDBACK_KEY)]);
}

// ─── Avatar Color Presets (using theme-friendly tokens) ──
export const AVATAR_PRESETS = [
  { id: "primary", label: "Dipa Blue", className: "bg-primary text-primary-foreground" },
  { id: "secondary", label: "Slate", className: "bg-secondary text-secondary-foreground" },
  { id: "accent", label: "Ice Blue", className: "bg-accent text-accent-foreground border border-primary/30" },
  { id: "foreground", label: "Mono", className: "bg-foreground text-background" },
] as const;

export function getAvatarClass(styleId?: string): string {
  return AVATAR_PRESETS.find((p) => p.id === styleId)?.className ?? AVATAR_PRESETS[0].className;
}
