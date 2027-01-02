/**
 * Provider & model administration overrides.
 *
 * The base catalogue comes from `adminService`. Admin toggles (enable/disable)
 * and model configuration (priority, token limit, default flag, routing) are
 * stored as overrides so they survive reloads and can later be pushed to the
 * Python gateway (`PATCH /admin/providers/:id`, `PATCH /admin/models/:id`).
 */

import type { ProviderInfo, ModelInfo } from "./adminService";

export interface ProviderOverride {
  enabled?: boolean;
  rateLimitPerMin?: number;
  failoverOrder?: number;
}

export interface ModelOverride {
  enabled?: boolean;
  priority?: number;
  tokenLimit?: number;
  isDefault?: boolean;
  temperature?: number;
  notes?: string;
}

const P_STORE = "dipa_admin_provider_overrides";
const M_STORE = "dipa_admin_model_overrides";

function read<T>(key: string): Record<string, T> {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}
function write<T>(key: string, value: Record<string, T>) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getProviderOverrides() {
  return read<ProviderOverride>(P_STORE);
}
export function setProviderOverride(id: string, patch: ProviderOverride) {
  const all = getProviderOverrides();
  all[id] = { ...all[id], ...patch };
  write(P_STORE, all);
}

export function getModelOverrides() {
  return read<ModelOverride>(M_STORE);
}
export function setModelOverride(id: string, patch: ModelOverride) {
  const all = getModelOverrides();
  all[id] = { ...all[id], ...patch };
  write(M_STORE, all);
}

/** Clear the default flag from every other model, then set it on `id`. */
export function setDefaultModel(id: string, allIds: string[]) {
  const all = getModelOverrides();
  for (const mid of allIds) all[mid] = { ...all[mid], isDefault: mid === id };
  write(M_STORE, all);
}

export type AdminProvider = ProviderInfo & { enabled: boolean };
export type AdminModel = ModelInfo & { enabled: boolean; temperature: number; notes: string };

export function applyProviderOverrides(providers: ProviderInfo[]): AdminProvider[] {
  const ov = getProviderOverrides();
  return providers.map((p) => ({
    ...p,
    rateLimitPerMin: ov[p.id]?.rateLimitPerMin ?? p.rateLimitPerMin,
    failoverOrder: ov[p.id]?.failoverOrder ?? p.failoverOrder,
    enabled: ov[p.id]?.enabled ?? p.status !== "down",
  }));
}

export function applyModelOverrides(models: ModelInfo[]): AdminModel[] {
  const ov = getModelOverrides();
  return models.map((m) => ({
    ...m,
    priority: ov[m.id]?.priority ?? m.priority,
    tokenLimit: ov[m.id]?.tokenLimit ?? m.tokenLimit,
    isDefault: ov[m.id]?.isDefault ?? m.isDefault,
    enabled: ov[m.id]?.enabled ?? m.status !== "down",
    temperature: ov[m.id]?.temperature ?? 0.7,
    notes: ov[m.id]?.notes ?? "",
  }));
}
