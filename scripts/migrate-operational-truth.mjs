#!/usr/bin/env node
/**
 * Idempotent Appwrite TablesDB schema migration for Operational Truth.
 *
 * Required environment:
 *   APPWRITE_API_KEY       Server API key with databases.read + databases.write
 * Optional environment:
 *   APPWRITE_ENDPOINT      Defaults to VITE_APPWRITE_ENDPOINT or https://cloud.appwrite.io/v1
 *   APPWRITE_PROJECT_ID    Defaults to VITE_APPWRITE_PROJECT_ID or dipa-ai
 *   APPWRITE_DATABASE_ID   Defaults to VITE_APPWRITE_DATABASE_ID or dipa-ai
 *
 * This script only creates/repairs the Operational Truth tables and indexes.
 * It does not delete or rewrite existing application tables or records.
 */

const endpoint = (process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1").replace(/\/+$/, "");
const projectId = process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || "dipa-ai";
const databaseId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || "dipa-ai";
const apiKey = process.env.APPWRITE_API_KEY;

if (!apiKey) {
  console.error("Missing APPWRITE_API_KEY. Use a server API key with databases.read and databases.write scopes.");
  process.exit(1);
}

const headers = {
  "Content-Type": "application/json",
  "X-Appwrite-Project": projectId,
  "X-Appwrite-Key": apiKey,
  "X-Appwrite-Response-Format": "1.9.5",
};

const tables = [
  {
    id: "ot_conversation_messages",
    name: "OT Dipa Conversation",
    columns: [string("owner_id", 36, true), string("role", 20, true), mediumtext("parts_json", true), datetime("created_at", true)],
    indexes: [{ key: "idx_owner_created", columns: ["owner_id", "created_at"], orders: ["ASC", "ASC"] }],
  },
  {
    id: "ot_investigations",
    name: "OT Investigations",
    columns: [
      string("owner_id", 36, true),
      string("title", 255, true),
      text("question", true),
      string("category", 80, true),
      text("scope"),
      string("status", 40, true),
      datetime("created_at", true),
      datetime("updated_at", true),
    ],
    indexes: [
      { key: "idx_owner_updated", columns: ["owner_id", "updated_at"], orders: ["ASC", "DESC"] },
      { key: "idx_owner_status", columns: ["owner_id", "status"], orders: ["ASC", "ASC"] },
    ],
  },
  {
    id: "ot_evidence",
    name: "OT Evidence",
    columns: [
      string("owner_id", 36, true),
      string("investigation_id", 36, true),
      string("title", 255, true),
      string("source_type", 80, true),
      string("reference", 2048),
      string("recorded_at", 40),
      string("quality", 32, true),
      text("summary", true),
      string("file_id", 36),
      string("original_filename", 255),
      string("mime_type", 128),
      integer("size_bytes"),
      datetime("created_at", true),
    ],
    indexes: [
      { key: "idx_owner_case", columns: ["owner_id", "investigation_id"], orders: ["ASC", "ASC"] },
    ],
  },
  {
    id: "ot_findings",
    name: "OT Findings",
    columns: [
      string("owner_id", 36, true),
      string("investigation_id", 36, true),
      text("statement", true),
      string("status", 40, true),
      text("explanation"),
      mediumtext("evidence_ids_json"),
      datetime("created_at", true),
      datetime("updated_at", true),
    ],
    indexes: [
      { key: "idx_owner_case", columns: ["owner_id", "investigation_id"], orders: ["ASC", "ASC"] },
      { key: "idx_owner_status", columns: ["owner_id", "status"], orders: ["ASC", "ASC"] },
    ],
  },
  {
    id: "ot_actions",
    name: "OT Corrective Actions",
    columns: [
      string("owner_id", 36, true),
      string("investigation_id", 36, true),
      text("title", true),
      string("owner_label", 255),
      string("due_date", 40),
      string("status", 40, true),
      string("finding_id", 36),
      mediumtext("outcome_note"),
      datetime("created_at", true),
      datetime("updated_at", true),
      datetime("verified_at"),
    ],
    indexes: [
      { key: "idx_owner_case", columns: ["owner_id", "investigation_id"], orders: ["ASC", "ASC"] },
      { key: "idx_owner_status", columns: ["owner_id", "status"], orders: ["ASC", "ASC"] },
    ],
  },
  {
    id: "ot_reviews",
    name: "OT Evidence Reviews",
    columns: [
      string("owner_id", 36, true),
      string("investigation_id", 36, true),
      mediumtext("content", true),
      string("model", 128),
      mediumtext("source_snapshot_json"),
      datetime("created_at", true),
    ],
    indexes: [
      { key: "idx_owner_case", columns: ["owner_id", "investigation_id"], orders: ["ASC", "ASC"] },
    ],
  },
  {
    id: "ot_audit_events",
    name: "OT Audit Events",
    columns: [
      string("owner_id", 36, true),
      string("investigation_id", 36, true),
      string("entity_type", 60, true),
      string("entity_id", 36, true),
      string("event_type", 80, true),
      text("summary", true),
      mediumtext("metadata_json"),
      string("actor_id", 36, true),
      datetime("created_at", true),
    ],
    indexes: [
      { key: "idx_owner_case_created", columns: ["owner_id", "investigation_id", "created_at"], orders: ["ASC", "ASC", "DESC"] },
      { key: "idx_owner_entity", columns: ["owner_id", "entity_type", "entity_id"], orders: ["ASC", "ASC", "ASC"] },
    ],
  },
];

function string(key, size, required = false, defaultValue) {
  return { key, type: "varchar", size, required, ...(defaultValue !== undefined ? { default: defaultValue } : {}) };
}
function text(key, required = false, defaultValue) {
  return { key, type: "text", required, ...(defaultValue !== undefined ? { default: defaultValue } : {}) };
}
function mediumtext(key, required = false, defaultValue) {
  return { key, type: "mediumtext", required, ...(defaultValue !== undefined ? { default: defaultValue } : {}) };
}
function integer(key, required = false, defaultValue) {
  return { key, type: "integer", required, ...(defaultValue !== undefined ? { default: defaultValue } : {}) };
}
function datetime(key, required = false, defaultValue) {
  return { key, type: "datetime", required, ...(defaultValue !== undefined ? { default: defaultValue } : {}) };
}

function path(...parts) {
  return parts.map((part) => encodeURIComponent(part)).join("/");
}

async function request(method, resourcePath, body) {
  const response = await fetch(`${endpoint}/${resourcePath}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await response.text();
  let payload = {};
  try { payload = raw ? JSON.parse(raw) : {}; } catch { payload = { message: raw }; }
  if (!response.ok) {
    const error = new Error(payload.message || payload.error || `Appwrite request failed (${response.status})`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function getOrNull(resourcePath) {
  try { return await request("GET", resourcePath); }
  catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

async function ensureTable(table) {
  const tablePath = path("tablesdb", databaseId, "tables", table.id);
  let existing = await getOrNull(tablePath);

  if (!existing) {
    try {
      existing = await request("POST", path("tablesdb", databaseId, "tables"), {
        tableId: table.id,
        name: table.name,
        permissions: ['create("users")'],
        rowSecurity: true,
        enabled: true,
        columns: [],
        indexes: [],
      });
      console.log(`  Created table ${table.id}`);
    } catch (error) {
      if (error.status !== 409) throw error;
      existing = await request("GET", tablePath);
    }
  }

  if (existing.rowSecurity !== true || !(existing.permissions || []).includes('create("users")')) {
    await request("PUT", tablePath, {
      name: table.name,
      permissions: ['create("users")'],
      rowSecurity: true,
      enabled: true,
      purge: true,
    });
    console.log(`  Enforced authenticated-create + row-level security on ${table.id}`);
  }

  for (const column of table.columns) {
    await ensureColumn(table.id, column);
  }

  for (const index of table.indexes) {
    await ensureIndex(table.id, index);
  }
}

async function ensureColumn(tableId, column) {
  const base = path("tablesdb", databaseId, "tables", tableId, "columns");
  const current = await getOrNull(`${base}/${encodeURIComponent(column.key)}`);
  if (current) {
    if (current.type && current.type !== column.type) {
      throw new Error(`Schema conflict: ${tableId}.${column.key} is ${current.type}, expected ${column.type}. No existing data was changed.`);
    }
    if (current.status && current.status !== "available") {
      for (let attempt = 0; attempt < 60; attempt++) {
        const ready = await getOrNull(`${base}/${encodeURIComponent(column.key)}`);
        if (ready?.status === "available") return;
        if (ready?.status === "failed") throw new Error(`Appwrite failed to create ${tableId}.${column.key}`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      throw new Error(`Timed out waiting for ${tableId}.${column.key} to become available.`);
    }
    return;
  }

  const payload = { key: column.key, required: column.required, ...(column.default !== undefined ? { default: column.default } : {}) };
  if (column.type === "varchar") payload.size = column.size;
  await request("POST", `${base}/${column.type}`, payload);
  console.log(`    Added ${tableId}.${column.key}`);

  // Appwrite creates columns asynchronously. Wait for the column to become available.
  for (let attempt = 0; attempt < 60; attempt++) {
    const ready = await getOrNull(`${base}/${encodeURIComponent(column.key)}`);
    if (ready?.status === "available" || !ready?.status) return;
    if (ready.status === "failed") throw new Error(`Appwrite failed to create ${tableId}.${column.key}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${tableId}.${column.key} to become available.`);
}

async function ensureIndex(tableId, index) {
  const base = path("tablesdb", databaseId, "tables", tableId, "indexes");
  const current = await getOrNull(`${base}/${encodeURIComponent(index.key)}`);
  if (current) return;
  try {
    await request("POST", base, {
      key: index.key,
      type: "key",
      columns: index.columns,
      orders: index.orders,
    });
    console.log(`    Added index ${tableId}.${index.key}`);
  } catch (error) {
    if (error.status !== 409) throw error;
  }
}

console.log("Operational Truth · Appwrite TablesDB migration");
console.log(`Endpoint: ${endpoint}`);
console.log(`Project:  ${projectId}`);
console.log(`Database: ${databaseId}`);
console.log("Access model: authenticated users may create rows; row-level permissions restrict each record to its owner.");
console.log("");

try {
  await request("GET", path("tablesdb", databaseId));
  for (const table of tables) {
    console.log(`\nChecking ${table.id}…`);
    await ensureTable(table);
  }
  console.log("\nOperational Truth schema is ready.");
} catch (error) {
  console.error("\nMigration failed:", error.message);
  if (error.status === 401 || error.status === 403) {
    console.error("Check that the API key belongs to this project and has databases.read and databases.write scopes.");
  }
  if (error.status === 404) {
    console.error("Check that the Appwrite project and database already exist, and that the endpoint/database ID are correct.");
  }
  process.exitCode = 1;
}
