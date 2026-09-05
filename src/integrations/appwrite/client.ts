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

/**
 * Collection / table IDs inside the `dipa-ai` database.
 * These match the tables that exist in Appwrite Cloud today.
 */
export const COLLECTIONS = {
  profiles: "profiles",
  userRoles: "user_roles",
  apiKeys: "api_keys",
  apiUsage: "api_usage",
  chatSessions: "chat_sessions",
  dipaTasks: "dipa_tasks",
  savedRuns: "saved_runs",
} as const;

export { ID, Query, Permission, Role };

/** Rows always carry Appwrite's system fields. */
export type Row = { $id: string; $createdAt: string; $updatedAt: string };

export function isAppwriteMissing(e: unknown): boolean {
  const code = (e as { code?: number })?.code;
  return code === 404;
}

/** True when the row payload contained a field the table does not declare. */
function unknownAttribute(e: unknown): string | null {
  const msg = String((e as { message?: string })?.message ?? "");
  const m = msg.match(/Unknown attribute: "([^"]+)"/);
  return m ? m[1] : null;
}

type Data = Record<string, unknown>;

/**
 * Creates a row, dropping any attribute the Appwrite table does not declare.
 * Keeps the app working while the schema is still being extended, instead of
 * failing the whole write because of one missing column.
 */
export async function createRowTolerant(tableId: string, data: Data, rowId = ID.unique()) {
  let payload: Data = { ...data };
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      return await tables.createRow(APPWRITE_DATABASE_ID, tableId, rowId, payload);
    } catch (e) {
      const attr = unknownAttribute(e);
      if (!attr) throw e;
      const { [attr]: _drop, ...rest } = payload;
      payload = rest;
    }
  }
  throw new Error(`Could not write to ${tableId}: schema mismatch.`);
}

/** Same tolerance for updates. */
export async function updateRowTolerant(tableId: string, rowId: string, data: Data) {
  let payload: Data = { ...data };
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      return await tables.updateRow(APPWRITE_DATABASE_ID, tableId, rowId, payload);
    } catch (e) {
      const attr = unknownAttribute(e);
      if (!attr) throw e;
      const { [attr]: _drop, ...rest } = payload;
      payload = rest;
    }
  }
  throw new Error(`Could not update ${tableId}: schema mismatch.`);
}
