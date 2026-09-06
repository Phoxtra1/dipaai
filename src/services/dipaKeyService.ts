/**
 * Dipa API key service — Appwrite Cloud backed.
 *
 * Keys live in the `api_keys` collection of the `dipa-ai` database. Only a
 * SHA-256 hash of the secret is stored; the plaintext is held in a local
 * one-time vault so it can be revealed exactly once after creation/rotation,
 * then wiped. Budget caps, model whitelists and rate limits live on the same
 * row (see `apiKeyConfigService`).
 */

import {
  tables,
  createRowTolerant,
  updateRowTolerant,
  COLLECTIONS,
  APPWRITE_DATABASE_ID,
  ID,
  Query,
} from "@/integrations/appwrite/client";
import { getCurrentUser } from "./authFrontendService";

export type KeyEnv = "development" | "staging" | "production";

export type DipaApiKey = {
  id: string;
  name: string;
  masked_key: string;
  created_at: string;
  last_used_at?: string | null;
  status: "active" | "revoked";
  env?: KeyEnv;
  revealed?: boolean;
  rotated_at?: string | null;
};

export const KEY_ENVS: KeyEnv[] = ["development", "staging", "production"];

const SECRET_STORE = "dipa_api_key_secrets";

// ─── one-time secret vault (browser only) ──────────────────
function readSecrets(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SECRET_STORE) || "{}");
  } catch {
    return {};
  }
}
function writeSecrets(all: Record<string, string>) {
  localStorage.setItem(SECRET_STORE, JSON.stringify(all));
}

// ─── secret helpers ────────────────────────────────────────
function envPrefix(env: KeyEnv) {
  return env === "production" ? "live" : env === "staging" ? "stg" : "dev";
}

function randomSecret(env: KeyEnv = "development") {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const body = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 40);
  return `dipa_sk_${envPrefix(env)}_${body}`;
}

async function hashSecret(secret: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function mask(secret: string) {
  return `${secret.slice(0, 12)}…${secret.slice(-4)}`;
}

// ─── row mapping ───────────────────────────────────────────
type KeyRow = Record<string, unknown> & { $id: string; $createdAt: string };

function toKey(row: KeyRow): DipaApiKey {
  const id = row.$id;
  return {
    id,
    name: String(row.name ?? "Untitled key"),
    masked_key: String(row.masked_key ?? ""),
    created_at: String(row.created_at ?? row.$createdAt),
    last_used_at: (row.last_used_at as string | null) ?? null,
    status: row.status === "revoked" ? "revoked" : "active",
    env: (row.env as KeyEnv) ?? "development",
    revealed: !readSecrets()[id],
    rotated_at: (row.rotated_at as string | null) ?? null,
  };
}

export type KeySource = "appwrite";

function requireUserId(): string {
  const user = getCurrentUser();
  if (!user) throw new Error("Sign in to manage Dipa API keys.");
  return user.id;
}

// ─── CRUD ──────────────────────────────────────────────────
export async function listKeys(): Promise<{ keys: DipaApiKey[]; source: KeySource }> {
  const userId = requireUserId();
  const res = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.apiKeys, [
    Query.equal("user_id", userId),
    Query.orderDesc("$createdAt"),
    Query.limit(100),
  ]);
  return { keys: (res.rows as KeyRow[]).map(toKey), source: "appwrite" };
}

export async function createKey(
  name: string,
  env: KeyEnv = "development",
): Promise<{ key: DipaApiKey; secret: string; source: KeySource }> {
  const userId = requireUserId();
  const trimmed = name.trim() || "Untitled key";
  const secret = randomSecret(env);

  const row = (await createRowTolerant(COLLECTIONS.apiKeys, {
    user_id: userId,
    name: trimmed,
    env,
    key_prefix: secret.slice(0, 16),
    key_hash: await hashSecret(secret),
    masked_key: mask(secret),
    status: "active",
    monthly_budget_credits: 0,
    model_whitelist: [],
    rate_limit_per_min: 0,
    created_at: new Date().toISOString(),
  }, ID.unique())) as unknown as KeyRow;

  const secrets = readSecrets();
  secrets[row.$id] = secret;
  writeSecrets(secrets);

  return { key: toKey(row), secret, source: "appwrite" };
}

export async function revokeKey(id: string): Promise<void> {
  await updateRowTolerant(COLLECTIONS.apiKeys, id, {
    status: "revoked",
    revoked_at: new Date().toISOString(),
  });
}

export async function deleteKey(id: string): Promise<void> {
  await tables.deleteRow(APPWRITE_DATABASE_ID, COLLECTIONS.apiKeys, id);
  const secrets = readSecrets();
  delete secrets[id];
  writeSecrets(secrets);
}

/**
 * One-time reveal. Returns the plaintext secret once, then wipes it from the
 * local vault so it can never be shown again (the server only holds a hash).
 */
export function revealSecretOnce(id: string): string | null {
  const secrets = readSecrets();
  const secret = secrets[id];
  if (!secret) return null;
  delete secrets[id];
  writeSecrets(secrets);
  return secret;
}

/** True while the plaintext secret is still retrievable (never revealed yet). */
export function canReveal(id: string): boolean {
  return !!readSecrets()[id];
}

/** Rotate a key: new secret for the same row, invalidating the previous one. */
export async function rotateKey(id: string): Promise<{ key: DipaApiKey; secret: string } | null> {
  try {
    const current = (await tables.getRow(APPWRITE_DATABASE_ID, COLLECTIONS.apiKeys, id)) as KeyRow;
    const env = ((current.env as KeyEnv) ?? "development") as KeyEnv;
    const secret = randomSecret(env);
    const row = (await updateRowTolerant(COLLECTIONS.apiKeys, id, {
      key_prefix: secret.slice(0, 16),
      key_hash: await hashSecret(secret),
      masked_key: mask(secret),
      status: "active",
      revoked_at: null,
      rotated_at: new Date().toISOString(),
    })) as unknown as KeyRow;

    const secrets = readSecrets();
    secrets[id] = secret;
    writeSecrets(secrets);

    return { key: toKey(row), secret };
  } catch {
    return null;
  }
}
