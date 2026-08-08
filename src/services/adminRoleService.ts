// Frontend-only RBAC scaffold. When real Supabase auth is wired,
// swap `getCurrentAdminRole` to read from `public.user_roles` via has_role().
// The `admin` value already exists in the `app_role` enum in the database.

export type AdminRole =
  | "super_admin"
  | "administrator"
  | "ai_engineer"
  | "operations"
  | "security_auditor"
  | "readonly_auditor";

export const ADMIN_ROLES: { id: AdminRole; label: string; description: string }[] = [
  { id: "super_admin", label: "Super Admin", description: "Full unrestricted control across every module." },
  { id: "administrator", label: "Administrator", description: "Manage providers, models, prompts, tools, components." },
  { id: "ai_engineer", label: "AI Engineer", description: "Model orchestration, prompts, tools, playground." },
  { id: "operations", label: "Operations", description: "Monitoring, gateway ops, feature flags." },
  { id: "security_auditor", label: "Security Auditor", description: "Security center, audit logs, RBAC review." },
  { id: "readonly_auditor", label: "Read-only Auditor", description: "View-only access to every module." },
];

const ROLE_KEY = "dipa_admin_role";
const ENABLED_KEY = "dipa_admin_enabled";

export function getCurrentAdminRole(): AdminRole | null {
  if (localStorage.getItem(ENABLED_KEY) === "0") return null;
  const stored = localStorage.getItem(ROLE_KEY) as AdminRole | null;
  return stored ?? "super_admin";
}

export function setCurrentAdminRole(role: AdminRole) {
  localStorage.setItem(ENABLED_KEY, "1");
  localStorage.setItem(ROLE_KEY, role);
}

export function grantAdminAccess() {
  localStorage.setItem(ENABLED_KEY, "1");
  if (!localStorage.getItem(ROLE_KEY)) localStorage.setItem(ROLE_KEY, "super_admin");
}

export function revokeAdminAccess() {
  localStorage.setItem(ENABLED_KEY, "0");
}

export function hasAdminAccess(): boolean {
  return getCurrentAdminRole() !== null;
}

// Permission matrix: which sections a role may READ.
export type AdminSection =
  | "dashboard"
  | "di_ai"
  | "gateway"
  | "providers"
  | "models"
  | "orchestration"
  | "prompts"
  | "tools"
  | "api"
  | "components"
  | "dipa_chat"
  | "dipa"
  | "memory"
  | "analytics"
  | "monitoring"
  | "security"
  | "flags"
  | "audit"
  | "settings";

const PERMISSIONS: Record<AdminRole, AdminSection[] | "*"> = {
  super_admin: "*",
  administrator: "*",
  ai_engineer: [
    "dashboard", "di_ai", "models", "orchestration", "prompts", "tools",
    "components", "dipa_chat", "dipa", "memory", "analytics", "monitoring",
  ],
  operations: [
    "dashboard", "gateway", "providers", "api", "monitoring", "flags",
    "components", "dipa_chat", "dipa", "analytics",
  ],
  security_auditor: ["dashboard", "security", "audit", "api", "monitoring"],
  readonly_auditor: [
    "dashboard", "di_ai", "gateway", "providers", "models", "orchestration",
    "prompts", "tools", "api", "components", "dipa_chat", "dipa", "memory",
    "analytics", "monitoring", "security", "flags", "audit", "settings",
  ],
};

export function canAccess(section: AdminSection): boolean {
  const role = getCurrentAdminRole();
  if (!role) return false;
  const perms = PERMISSIONS[role];
  return perms === "*" || perms.includes(section);
}

export function canMutate(): boolean {
  const role = getCurrentAdminRole();
  return role !== null && role !== "readonly_auditor" && role !== "security_auditor";
}
