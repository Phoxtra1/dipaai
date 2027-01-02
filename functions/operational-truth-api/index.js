const TABLES = {
  investigations: "ot_investigations",
  evidence: "ot_evidence",
  findings: "ot_findings",
  actions: "ot_actions",
  reviews: "ot_reviews",
  audit: "ot_audit_events",
  conversation: "ot_conversation_messages",
};

const MAX_ITEMS = {
  investigations: 200,
  evidence: 2000,
  findings: 2000,
  actions: 2000,
  reviews: 1000,
};

const ALLOWED_CASE_CATEGORIES = new Set([
  "Record reconciliation",
  "Process and approval review",
  "Project or delivery verification",
  "Operational incident",
  "Other",
]);
const ALLOWED_INVESTIGATION_STATUSES = new Set(["open", "under_review", "resolved", "closed"]);
const ALLOWED_EVIDENCE_TYPES = new Set([
  "System record",
  "Document summary",
  "Communication",
  "Interview note",
  "Direct observation",
  "External source",
]);
const ALLOWED_EVIDENCE_QUALITY = new Set(["primary", "secondary", "unverified"]);
const ALLOWED_FINDING_STATUSES = new Set(["supported", "conflicting", "unverified", "insufficient", "stale"]);
const ALLOWED_ACTION_STATUSES = new Set(["not_started", "in_progress", "completed", "verified"]);
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;

function iso(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function timestamp(value, fallback) {
  const parsed = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

function requiredText(value, label, max = 16000) {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, `${label} is required.`);
  }
  if (value.length > max) throw new HttpError(400, `${label} is too long.`);
  return value.trim();
}

function optionalText(value, max = 16000) {
  if (value == null || value === "") return "";
  if (typeof value !== "string" || value.length > max) {
    throw new HttpError(400, "A text field exceeded its allowed length.");
  }
  return value.trim();
}

function enumValue(value, allowed, fallback, label) {
  const candidate = value || fallback;
  if (!allowed.has(candidate)) throw new HttpError(400, `Invalid ${label}.`);
  return candidate;
}

function safeId(value, label = "Record ID") {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new HttpError(400, `${label} is invalid.`);
  }
  return value;
}

function parseJson(value, fallback) {
  try {
    return typeof value === "string" ? JSON.parse(value) : (value ?? fallback);
  } catch {
    return fallback;
  }
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function changed(existing, data) {
  if (!existing) return true;
  return Object.entries(data).some(([key, value]) => canonical(existing[key] ?? null) !== canonical(value ?? null));
}

function query(method, attribute, values) {
  return JSON.stringify({
    method,
    ...(attribute ? { attribute } : {}),
    values,
  });
}

function rowPermissions(userId, audit = false) {
  const user = `user:${userId}`;
  const permissions = [`read("${user}")`];
  if (!audit) {
    permissions.push(`update("${user}")`);
    permissions.push(`delete("${user}")`);
  }
  return permissions;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function appwriteContext(req) {
  const endpoint = (process.env.APPWRITE_FUNCTION_API_ENDPOINT || "").replace(/\/+$/, "");
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID || "";
  const databaseId = process.env.APPWRITE_DATABASE_ID || "";
  const jwt = req.headers?.["x-appwrite-user-jwt"];
  const userId = req.headers?.["x-appwrite-user-id"];
  const inspection = process.env.OPERATIONAL_TRUTH_MODE === "inspection";
  const runtimeKey = req.headers?.["x-appwrite-key"];

  if (!endpoint || !projectId || !databaseId) {
    throw new HttpError(503, "Operational Truth storage is not configured on this function.");
  }
  if (inspection) {
    if (!runtimeKey) throw new HttpError(503, "Shared inspection storage is not configured on this function.");
    return { endpoint, projectId, databaseId, key: runtimeKey, userId: "inspection-workspace", inspection: true };
  }
  if (!jwt || !userId) {
    throw new HttpError(401, "Sign in to access Operational Truth.");
  }

  return { endpoint, projectId, databaseId, jwt, userId };
}

function accessHeaders(context) {
  return { "X-Appwrite-Project": context.projectId, ...(context.key ? { "X-Appwrite-Key": context.key } : { "X-Appwrite-JWT": context.jwt }) };
}

async function appwriteRequest(context, method, path, body) {
  const response = await fetch(`${context.endpoint}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...accessHeaders(context),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const raw = await response.text();
  let payload = {};
  try { payload = raw ? JSON.parse(raw) : {}; }
  catch { payload = { message: raw }; }

  if (!response.ok) {
    const message = response.status === 401 || response.status === 403
      ? "Your account does not have permission to access this operational record."
      : response.status === 404
        ? "Operational Truth tables are not available. Apply the Appwrite schema migration first."
        : "The Operational Truth database request failed.";
    throw new HttpError(response.status, message);
  }
  return payload;
}

function tablePath(context, tableId) {
  return `/tablesdb/${encodeURIComponent(context.databaseId)}/tables/${encodeURIComponent(tableId)}/rows`;
}

async function listOwnedRows(context, tableId) {
  const rows = [];
  let offset = 0;
  while (true) {
    const url = new URL(`${context.endpoint}${tablePath(context, tableId)}`);
    url.searchParams.append("queries[]", query("equal", "owner_id", [context.userId]));
    url.searchParams.append("queries[]", query("limit", null, [100]));
    url.searchParams.append("queries[]", query("offset", null, [offset]));
    const response = await fetch(url, {
      method: "GET",
      headers: accessHeaders(context),
    });
    const raw = await response.text();
    let payload = {};
    try { payload = raw ? JSON.parse(raw) : {}; }
    catch { payload = {}; }
    if (!response.ok) {
      if (response.status === 404) throw new HttpError(503, "Operational Truth tables are not available. Apply the Appwrite schema migration first.");
      if (response.status === 401 || response.status === 403) throw new HttpError(response.status, "Your account cannot read these operational records.");
      throw new HttpError(502, "Could not read operational records from Appwrite.");
    }
    const page = Array.isArray(payload.rows) ? payload.rows : [];
    rows.push(...page);
    if (page.length < 100) break;
    offset += page.length;
    if (offset >= 10000) throw new HttpError(413, "This workspace contains more records than one request can safely load.");
  }
  return rows;
}

async function writeRow(context, tableId, recordId, data, existing, audit = false) {
  // Full snapshots must not roll back a newer edit from another device.
  if (existing && data.updated_at && existing.updated_at && new Date(data.updated_at) < new Date(existing.updated_at)) return false;
  if (!changed(existing, data)) return false;
  const path = `${tablePath(context, tableId)}/${encodeURIComponent(recordId)}`;
  if (existing) {
    await appwriteRequest(context, "PATCH", path, { data });
  } else {
    await appwriteRequest(context, "POST", tablePath(context, tableId), {
      rowId: recordId,
      data,
      permissions: context.inspection ? [] : rowPermissions(context.userId, audit),
    });
  }
  return true;
}

async function appendAudit(context, event) {
  const eventId = crypto.randomUUID();
  const data = {
    owner_id: context.userId,
    investigation_id: event.investigationId,
    entity_type: event.entityType,
    entity_id: event.entityId,
    event_type: event.eventType,
    summary: event.summary,
    metadata_json: JSON.stringify(event.metadata ?? {}),
    actor_id: context.userId,
    created_at: new Date().toISOString(),
  };
  await appwriteRequest(context, "POST", tablePath(context, TABLES.audit), {
    rowId: eventId,
    data,
    permissions: context.inspection ? [] : rowPermissions(context.userId, true),
  });
}

async function readWorkspace(context) {
  const [caseRows, evidenceRows, findingRows, actionRows, reviewRows] = await Promise.all([
    listOwnedRows(context, TABLES.investigations),
    listOwnedRows(context, TABLES.evidence),
    listOwnedRows(context, TABLES.findings),
    listOwnedRows(context, TABLES.actions),
    listOwnedRows(context, TABLES.reviews),
  ]);

  const investigations = new Map();
  for (const row of caseRows) {
    investigations.set(row.$id, {
      id: row.$id,
      title: row.title || "",
      question: row.question || "",
      category: row.category || "Other",
      scope: row.scope || "",
      status: row.status || "open",
      evidence: [],
      findings: [],
      actions: [],
      reviews: [],
      createdAt: timestamp(row.created_at, timestamp(row.$createdAt, Date.now())),
      updatedAt: timestamp(row.updated_at, timestamp(row.$updatedAt, Date.now())),
    });
  }

  for (const row of evidenceRows) {
    const target = investigations.get(row.investigation_id);
    if (!target) continue;
    target.evidence.push({
      id: row.$id,
      title: row.title || "",
      sourceType: row.source_type || "System record",
      reference: row.reference || "",
      recordedAt: row.recorded_at || "",
      quality: row.quality || "unverified",
      summary: row.summary || "",
      createdAt: timestamp(row.created_at, timestamp(row.$createdAt, Date.now())),
    });
  }

  for (const row of findingRows) {
    const target = investigations.get(row.investigation_id);
    if (!target) continue;
    target.findings.push({
      id: row.$id,
      statement: row.statement || "",
      status: row.status || "unverified",
      explanation: row.explanation || "",
      evidenceIds: parseJson(row.evidence_ids_json, []),
      createdAt: timestamp(row.created_at, timestamp(row.$createdAt, Date.now())),
    });
  }

  for (const row of actionRows) {
    const target = investigations.get(row.investigation_id);
    if (!target) continue;
    target.actions.push({
      id: row.$id,
      title: row.title || "",
      owner: row.owner_label || "",
      dueDate: row.due_date || "",
      status: row.status || "not_started",
      findingId: row.finding_id || undefined,
      outcomeNote: row.outcome_note || undefined,
      createdAt: timestamp(row.created_at, timestamp(row.$createdAt, Date.now())),
      updatedAt: timestamp(row.updated_at, timestamp(row.$updatedAt, Date.now())),
    });
  }

  for (const row of reviewRows) {
    const target = investigations.get(row.investigation_id);
    if (!target) continue;
    target.reviews.push({
      id: row.$id,
      content: row.content || "",
      model: row.model || "unknown",
      createdAt: timestamp(row.created_at, timestamp(row.$createdAt, Date.now())),
    });
  }

  const result = [...investigations.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  result.forEach((item) => {
    item.evidence.sort((a, b) => b.createdAt - a.createdAt);
    item.findings.sort((a, b) => b.createdAt - a.createdAt);
    item.actions.sort((a, b) => b.updatedAt - a.updatedAt);
    item.reviews.sort((a, b) => b.createdAt - a.createdAt);
  });
  return { investigations: result, updatedAt: Date.now() };
}

async function saveWorkspace(context, workspace) {
  if (!workspace || !Array.isArray(workspace.investigations)) {
    throw new HttpError(400, "A valid investigation workspace is required.");
  }
  if (workspace.investigations.length > MAX_ITEMS.investigations) {
    throw new HttpError(413, "This workspace contains too many investigations for one save.");
  }

  const all = {
    investigations: [],
    evidence: [],
    findings: [],
    actions: [],
    reviews: [],
  };
  const caseIds = new Set();

  for (const item of workspace.investigations) {
    const id = safeId(item.id, "Investigation ID");
    caseIds.add(id);
    all.investigations.push({
      id,
      title: requiredText(item.title, "Investigation title", 255),
      question: requiredText(item.question, "Investigation question"),
      category: enumValue(item.category, ALLOWED_CASE_CATEGORIES, "Other", "investigation category"),
      scope: optionalText(item.scope, 16000),
      status: enumValue(item.status, ALLOWED_INVESTIGATION_STATUSES, "open", "investigation status"),
      createdAt: iso(item.createdAt),
      updatedAt: iso(item.updatedAt),
    });

    if (Array.isArray(item.evidence)) {
      for (const record of item.evidence) {
        all.evidence.push({
          id: safeId(record.id, "Evidence ID"),
          investigationId: id,
          title: requiredText(record.title, "Evidence title", 255),
          sourceType: enumValue(record.sourceType, ALLOWED_EVIDENCE_TYPES, "System record", "evidence source type"),
          reference: optionalText(record.reference, 2048),
          recordedAt: optionalText(record.recordedAt, 40),
          quality: enumValue(record.quality, ALLOWED_EVIDENCE_QUALITY, "unverified", "evidence quality"),
          summary: requiredText(record.summary, "Evidence summary", 16000),
          createdAt: iso(record.createdAt),
        });
      }
    }

    if (Array.isArray(item.findings)) {
      for (const record of item.findings) {
        const evidenceIds = Array.isArray(record.evidenceIds)
          ? record.evidenceIds.map((value) => safeId(value, "Linked evidence ID"))
          : [];
        all.findings.push({
          id: safeId(record.id, "Finding ID"),
          investigationId: id,
          statement: requiredText(record.statement, "Finding statement", 16000),
          status: enumValue(record.status, ALLOWED_FINDING_STATUSES, "unverified", "finding status"),
          explanation: optionalText(record.explanation, 16000),
          evidenceIds,
          createdAt: iso(record.createdAt),
        });
      }
    }

    if (Array.isArray(item.actions)) {
      for (const record of item.actions) {
        all.actions.push({
          id: safeId(record.id, "Action ID"),
          investigationId: id,
          title: requiredText(record.title, "Action title", 16000),
          owner: optionalText(record.owner, 255),
          dueDate: optionalText(record.dueDate, 40),
          status: enumValue(record.status, ALLOWED_ACTION_STATUSES, "not_started", "action status"),
          findingId: record.findingId ? safeId(record.findingId, "Finding ID") : "",
          outcomeNote: optionalText(record.outcomeNote, 16000),
          createdAt: iso(record.createdAt),
          updatedAt: iso(record.updatedAt),
        });
      }
    }

    if (Array.isArray(item.reviews)) {
      for (const record of item.reviews) {
        all.reviews.push({
          id: safeId(record.id, "Review ID"),
          investigationId: id,
          content: requiredText(record.content, "Evidence review", 100000),
          model: optionalText(record.model, 128),
          createdAt: iso(record.createdAt),
        });
      }
    }
  }

  for (const [key, items] of Object.entries(all)) {
    if (items.length > MAX_ITEMS[key]) throw new HttpError(413, `Too many ${key} records in one workspace save.`);
  }
  const evidenceOwners = new Map(all.evidence.map((record) => [record.id, record.investigationId]));
  for (const finding of all.findings) {
    if (finding.evidenceIds.some((id) => evidenceOwners.get(id) !== finding.investigationId)) {
      throw new HttpError(400, "Linked evidence must belong to the same investigation as its finding.");
    }
  }
  for (const key of ["evidence", "findings", "actions", "reviews"]) {
    for (const record of all[key]) {
      if (!caseIds.has(record.investigationId)) {
        throw new HttpError(400, "Every evidence record, finding, action and review must belong to an investigation in this workspace.");
      }
    }
  }

  const [oldCases, oldEvidence, oldFindings, oldActions, oldReviews] = await Promise.all([
    listOwnedRows(context, TABLES.investigations),
    listOwnedRows(context, TABLES.evidence),
    listOwnedRows(context, TABLES.findings),
    listOwnedRows(context, TABLES.actions),
    listOwnedRows(context, TABLES.reviews),
  ]);
  const existing = {
    investigations: new Map(oldCases.map((row) => [row.$id, row])),
    evidence: new Map(oldEvidence.map((row) => [row.$id, row])),
    findings: new Map(oldFindings.map((row) => [row.$id, row])),
    actions: new Map(oldActions.map((row) => [row.$id, row])),
    reviews: new Map(oldReviews.map((row) => [row.$id, row])),
  };

  const counts = { created: 0, updated: 0, unchanged: 0 };
  const auditEvents = [];
  const saveTableItems = async (items, tableId, type, mapper) => {
    for (const item of items) {
      const data = { owner_id: context.userId, ...mapper(item) };
      const previous = existing[type].get(item.id);
      const didChange = await writeRow(context, tableId, item.id, data, previous);
      if (!didChange) {
        counts.unchanged += 1;
        continue;
      }
      if (previous) counts.updated += 1;
      else counts.created += 1;
      auditEvents.push({
        investigationId: type === "investigations" ? item.id : item.investigationId,
        entityType: type === "investigations" ? "investigation" : type === "evidence" ? "evidence" : type === "findings" ? "finding" : type === "actions" ? "action" : "evidence_review",
        entityId: item.id,
        eventType: previous ? "updated" : "created",
        summary: `${type === "investigations" ? "Investigation" : type === "evidence" ? "Evidence record" : type === "findings" ? "Finding" : type === "actions" ? "Corrective action" : "Evidence review"} ${previous ? "updated" : "created"}`,
        metadata: {},
      });
    }
  };

  await saveTableItems(all.investigations, TABLES.investigations, "investigations", (item) => ({
    title: item.title,
    question: item.question,
    category: item.category,
    scope: item.scope,
    status: item.status,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  }));
  await saveTableItems(all.evidence, TABLES.evidence, "evidence", (item) => ({
    investigation_id: item.investigationId,
    title: item.title,
    source_type: item.sourceType,
    reference: item.reference,
    recorded_at: item.recordedAt,
    quality: item.quality,
    summary: item.summary,
    created_at: item.createdAt,
  }));
  await saveTableItems(all.findings, TABLES.findings, "findings", (item) => ({
    investigation_id: item.investigationId,
    statement: item.statement,
    status: item.status,
    explanation: item.explanation,
    evidence_ids_json: JSON.stringify(item.evidenceIds),
    created_at: item.createdAt,
    updated_at: item.createdAt,
  }));
  await saveTableItems(all.actions, TABLES.actions, "actions", (item) => ({
    investigation_id: item.investigationId,
    title: item.title,
    owner_label: item.owner,
    due_date: item.dueDate,
    status: item.status,
    finding_id: item.findingId,
    outcome_note: item.outcomeNote,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
    verified_at: item.status === "verified" ? item.updatedAt : null,
  }));
  await saveTableItems(all.reviews, TABLES.reviews, "reviews", (item) => ({
    investigation_id: item.investigationId,
    content: item.content,
    model: item.model,
    source_snapshot_json: "{}",
    created_at: item.createdAt,
  }));

  for (const event of auditEvents) {
    try {
      await appendAudit(context, event);
    } catch (auditError) {
      // Do not hide an audit persistence failure: operational writes without
      // their audit record are reported as incomplete so the client can retry.
      throw new HttpError(503, "An operational record was saved, but its audit event could not be recorded. Retry the save.");
    }
  }

  return { success: true, data: { ...workspace, updatedAt: Date.now() }, counts };
}

function parseBody(req) {
  if (req.bodyJson && typeof req.bodyJson === "object") return req.bodyJson;
  if (typeof req.body === "string" && req.body) {
    try { return JSON.parse(req.body); }
    catch { throw new HttpError(400, "Request body must be valid JSON."); }
  }
  return {};
}

async function readConversation(context) {
  const rows = await listOwnedRows(context, TABLES.conversation);
  return rows.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).map((row) => ({ id: row.$id, role: row.role, parts: parseJson(row.parts_json, []) }));
}

async function saveConversation(context, body) {
  if (!Array.isArray(body.messages) || body.messages.length > 500) throw new HttpError(400, "A conversation must contain no more than 500 messages.");
  const validated = body.messages.map((message) => {
    const id = safeId(message.id, "Message ID");
    if (!["user", "assistant"].includes(message.role)) throw new HttpError(400, "Invalid conversation role.");
    if (!Array.isArray(message.parts) || !message.parts.length || message.parts.some((part) => part.type !== "text" || typeof part.text !== "string")) throw new HttpError(400, "Conversation messages require text parts.");
    const parts = message.parts.map((part) => ({ type: "text", text: requiredText(part.text, "Message text", 100000) }));
    return { id, role: message.role, parts };
  });
  const existing = new Set((await listOwnedRows(context, TABLES.conversation)).map((row) => row.$id));
  for (const message of validated) {
    if (existing.has(message.id)) continue;
    await writeRow(context, TABLES.conversation, message.id, { owner_id: context.userId, role: message.role, parts_json: JSON.stringify(message.parts), created_at: new Date().toISOString() }, null);
  }
  return readConversation(context);
}

export default async ({ req, res, log, error }) => {
  try {
    const context = appwriteContext(req);
    if (req.path === "/conversation" && req.method === "GET") return res.json({ success: true, data: await readConversation(context) });
    if (req.path === "/conversation" && req.method === "POST") return res.json({ success: true, data: await saveConversation(context, parseBody(req)) });
    if (req.method === "GET" && (req.path === "/workspace" || req.path === "/workspace/")) {
      return res.json({ success: true, data: await readWorkspace(context) });
    }
    if (req.method === "POST" && (req.path === "/workspace" || req.path === "/workspace/")) {
      const body = parseBody(req);
      const result = await saveWorkspace(context, body);
      return res.json(result);
    }
    if (req.method === "GET" && (req.path === "/health" || req.path === "/health/")) {
      return res.json({ success: true, status: "ready", storage: "appwrite-tablesdb" });
    }
    return res.json({ success: false, error: "not_found", message: "Operational Truth function route not found." }, 404);
  } catch (caught) {
    const status = caught instanceof HttpError ? caught.status : 500;
    if (status >= 500) {
      error(`Operational Truth function failed: ${caught?.message || "unknown error"}`);
    } else {
      log(`Operational Truth request rejected: ${caught.message}`);
    }
    return res.json({
      success: false,
      error: status === 401 || status === 403 ? "unauthorized" : status >= 500 ? "storage_error" : "invalid_request",
      message: caught instanceof HttpError ? caught.message : "Operational Truth could not complete this request.",
    }, status);
  }
};
