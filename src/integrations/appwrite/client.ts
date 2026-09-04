// ─────────────────────────────────────────────────────────────
// Appwrite Cloud — single client for the Dipa AI control plane
// ─────────────────────────────────────────────────────────────
// Endpoint / project / database IDs are public values (safe in the
// client bundle). Override them with VITE_APPWRITE_* env vars if you
// point the app at another Appwrite project.

import { Client, Account, TablesDB, Storage, Functions, ID, Query, Permission, Role } from "appwrite";

export const APPWRITE_ENDPOINT =
  import.meta.env.VITE_APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1";
export const APPWRITE_PROJECT_ID =
  import.meta.env.VITE_APPWRITE_PROJECT_ID || "dipa-ai";
export const APPWRITE_DATABASE_ID =
  import.meta.env.VITE_APPWRITE_DATABASE_ID || "dipa-ai";

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account = new Account(client);
export const tables = new TablesDB(client);
export const storage = new Storage(client);
export const functions = new Functions(client);

/** Collection / table IDs inside the `dipa-ai` database. */
export const COLLECTIONS = {
  profiles: "profiles",
  userRoles: "user_roles",
  apiKeys: "api_keys",
  usageEvents: "usage_events",
  requestLogs: "request_logs",
} as const;

export { ID, Query, Permission, Role };

/** Rows always carry Appwrite's system fields. */
export type Row = { $id: string; $createdAt: string; $updatedAt: string };

export function isAppwriteMissing(e: unknown): boolean {
  const code = (e as { code?: number })?.code;
  return code === 404;
}
