/**
 * Dipa API key service (frontend).
 *
 * Creates / lists / revokes Dipa API keys. When the Python gateway is
 * configured (`VITE_DIPA_GATEWAY_URL`) it uses its REST endpoints:
 *
 *   GET    /admin/keys
 *   POST   /admin/keys           { name }
 *   DELETE /admin/keys/:id
 *
 * Otherwise it keeps a local key vault in localStorage so the UI is fully
 * functional before the gateway is deployed. Per-key budget caps, model
 * whitelists and rate limits live in `apiKeyConfigService`.
 */

import { getGatewayConfig } from "./gatewayClient";

export type KeyEnv = "development" | "staging" | "production";

export type DipaApiKey = {
  id: string;
  name: string;
  masked_key: string;
  created_at: string;
  last_used_at?: string | null;
  status: "active" | "revoked";
  /** Environment scope — the gateway rejects cross-environment use. */
  env?: KeyEnv;
  /** True once the plaintext secret has been revealed (one-time reveal). */
  revealed?: boolean;
  rotated_at?: string | null;
};

export const KEY_ENVS: KeyEnv[] = ["development", "staging", "production"];

const STORE = "dipa_api_keys";
const SECRET_STORE = "dipa_api_key_secrets";

function readLocal(): DipaApiKey[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}
function writeLocal(keys: DipaApiKey[]) {
  localStorage.setItem(STORE, JSON.stringify(keys));
}

function readSecrets(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SECRET_STORE) || "{}");
  } catch {
    return {};
  }
}

function envPrefix(env: KeyEnv) {
  return env === "production" ? "live" : env === "staging" ? "stg" : "dev";
}

function randomSecret(env: KeyEnv = "development") {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes)
    .map((b) => b.toString(36).padStart(2, "0"))
    .join("")
    .slice(0, 40);
  return `dipa_sk_${envPrefix(env)}_${body}`;
}

function mask(secret: string) {
  return `${secret.slice(0, 12)}…${secret.slice(-4)}`;
}

async function gw<T>(path: string, init?: RequestInit): Promise<T | null> {
  const cfg = getGatewayConfig();
  if (!cfg.url) return null;
  try {
    const resp = await fetch(`${cfg.url}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {}),
        ...(init?.headers as Record<string, string> | undefined),
      },
    });
    if (!resp.ok) return null;
    if (resp.status === 204) return {} as T;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

export type KeySource = "gateway" | "local";

export async function listKeys(): Promise<{ keys: DipaApiKey[]; source: KeySource }> {
  const remote = await gw<DipaApiKey[]>("/admin/keys");
  if (remote) return { keys: remote, source: "gateway" };
  return { keys: readLocal(), source: "local" };
}

export async function createKey(
  name: string,
  env: KeyEnv = "development",
): Promise<{ key: DipaApiKey; secret: string; source: KeySource }> {
  const trimmed = name.trim() || "Untitled key";

  const remote = await gw<{ key: DipaApiKey; full_key: string }>("/admin/keys", {
    method: "POST",
    body: JSON.stringify({ name: trimmed, env }),
  });
  if (remote?.key) {
    return { key: remote.key, secret: remote.full_key, source: "gateway" };
  }

  const secret = randomSecret(env);
  const key: DipaApiKey = {
    id: crypto.randomUUID(),
    name: trimmed,
    masked_key: mask(secret),
    created_at: new Date().toISOString(),
    last_used_at: null,
    status: "active",
    env,
    revealed: false,
    rotated_at: null,
  };
  const all = readLocal();
  all.unshift(key);
  writeLocal(all);
  const secrets = readSecrets();
  secrets[key.id] = secret;
  localStorage.setItem(SECRET_STORE, JSON.stringify(secrets));
  return { key, secret, source: "local" };
}

export async function revokeKey(id: string): Promise<void> {
  const remote = await gw(`/admin/keys/${id}`, { method: "DELETE" });
  if (remote) return;
  writeLocal(
    readLocal().map((k) => (k.id === id ? { ...k, status: "revoked" as const } : k)),
  );
}

export async function deleteKey(id: string): Promise<void> {
  const remote = await gw(`/admin/keys/${id}`, { method: "DELETE" });
  if (!remote) writeLocal(readLocal().filter((k) => k.id !== id));
  const secrets = readSecrets();
  delete secrets[id];
  localStorage.setItem(SECRET_STORE, JSON.stringify(secrets));
}

/**
 * One-time reveal. Returns the plaintext secret once, then wipes it from the
 * vault and marks the key as revealed so it can never be shown again.
 */
export function revealSecretOnce(id: string): string | null {
  const secrets = readSecrets();
  const secret = secrets[id];
  if (!secret) return null;
  delete secrets[id];
  localStorage.setItem(SECRET_STORE, JSON.stringify(secrets));
  writeLocal(readLocal().map((k) => (k.id === id ? { ...k, revealed: true } : k)));
  return secret;
}

/** True while the plaintext secret is still retrievable (never revealed yet). */
export function canReveal(id: string): boolean {
  return !!readSecrets()[id];
}

/**
 * Rotate a key: issues a new secret for the same key id and scope, invalidating
 * the previous one immediately. The new secret is shown once.
 */
export async function rotateKey(id: string): Promise<{ key: DipaApiKey; secret: string } | null> {
  const remote = await gw<{ key: DipaApiKey; full_key: string }>(`/admin/keys/${id}/rotate`, {
    method: "POST",
  });
  if (remote?.key) return { key: remote.key, secret: remote.full_key };

  const all = readLocal();
  const existing = all.find((k) => k.id === id);
  if (!existing) return null;
  const secret = randomSecret(existing.env ?? "development");
  const updated: DipaApiKey = {
    ...existing,
    masked_key: mask(secret),
    status: "active",
    revealed: false,
    rotated_at: new Date().toISOString(),
  };
  writeLocal(all.map((k) => (k.id === id ? updated : k)));
  const secrets = readSecrets();
  secrets[id] = secret;
  localStorage.setItem(SECRET_STORE, JSON.stringify(secrets));
  return { key: updated, secret };
}
