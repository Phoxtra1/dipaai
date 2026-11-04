/**
 * Admin role resolution.
 *
 * Administrative access is derived from the signed-in Appwrite account's
 * persisted user_roles rows. It is never granted by localStorage, query
 * parameters, UI role selectors or client-side defaults.
 */

export type AdminRole =
  | "super_admin"
  | "administrator"
  | "ai_engineer"
  | "operations"
  | "security_auditor"
  | "readonly_auditor";

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  administrator: "Administrator",
  ai_engineer: "AI Engineer",
  operations: "Operations",
  security_auditor: "Security Auditor",
  readonly_auditor: "Read-only Auditor",
};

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

const ROLE_ALIASES: Record<string, AdminRole> = {
  admin: "super_admin",
  super_admin: "super_admin",
  administrator: "administrator",
  ai_engineer: "ai_engineer",
  operations: "operations",
  security_auditor: "security_auditor",
  readonly_auditor: "readonly_auditor",
};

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

export function resolveAdminRole(userRoles: string[]): AdminRole | null {
  const normalized = userRoles
    .map((role) => role.trim().toLowerCase().replace(/[ -]+/g, "_"))
    .map((role) => ROLE_ALIASES[role])
    .filter((role): role is AdminRole => Boolean(role));

  const priority: AdminRole[] = [
    "super_admin",
    "administrator",
    "ai_engineer",
    "operations",
    "security_auditor",
    "readonly_auditor",
  ];

  return priority.find((role) => normalized.includes(role)) ?? null;
}

export function canAccess(section: AdminSection, role: AdminRole | null = null): boolean {
  if (!role) return false;
  const permissions = PERMISSIONS[role];
  return permissions === "*" || permissions.includes(section);
}

export function canMutate(role: AdminRole | null = null): boolean {
  return role !== null && role !== "readonly_auditor" && role !== "security_auditor";
}
