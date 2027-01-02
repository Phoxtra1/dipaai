import test from "node:test";
import assert from "node:assert/strict";
import handler from "./index.js";

process.env.APPWRITE_FUNCTION_API_ENDPOINT = "https://appwrite.example/v1";
process.env.APPWRITE_FUNCTION_PROJECT_ID = "dipa-project";
process.env.APPWRITE_DATABASE_ID = "dipa-ai";

function mockResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function makeResponse() {
  return {
    statusCode: 200,
    body: null,
    json(body, statusCode = 200) {
      this.body = body;
      this.statusCode = statusCode;
      return body;
    },
  };
}

function makeRequest({ method = "GET", path = "/workspace", bodyJson, authenticated = true } = {}) {
  return {
    method,
    path,
    bodyJson,
    headers: authenticated
      ? { "x-appwrite-user-jwt": "test-user-jwt", "x-appwrite-user-id": "user-123" }
      : {},
  };
}

test("rejects unauthenticated workspace access", async () => {
  const res = makeResponse();
  await handler({
    req: makeRequest({ authenticated: false }),
    res,
    log() {},
    error() {},
  });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, "unauthorized");
});

test("loads an empty workspace through owner-filtered Appwrite table queries", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), init });
    return mockResponse({ rows: [], total: 0 });
  };

  try {
    const res = makeResponse();
    await handler({
      req: makeRequest(),
      res,
      log() {},
      error() {},
    });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.investigations, []);
    assert.equal(requests.length, 5);
    assert.ok(requests.every((request) => request.url.includes("owner_id")));
    assert.ok(requests.every((request) => request.init.headers["X-Appwrite-JWT"] === "test-user-jwt"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("creates an investigation with user-scoped row permissions and an audit event", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init = {}) => {
    const requestUrl = String(url);
    requests.push({ url: requestUrl, init });
    if (init.method === "POST") return mockResponse({ $id: "created" }, 201);
    return mockResponse({ rows: [], total: 0 });
  };

  try {
    const investigationId = "12345678-1234-4123-8123-123456789abc";
    const res = makeResponse();
    await handler({
      req: makeRequest({
        method: "POST",
        bodyJson: {
          investigations: [{
            id: investigationId,
            title: "Stock reconciliation",
            question: "Why does the stock record differ from the physical count?",
            category: "Record reconciliation",
            scope: "October warehouse count",
            status: "open",
            evidence: [],
            findings: [],
            actions: [],
            reviews: [],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          }],
        },
      }),
      res,
      log() {},
      error() {},
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.counts.created, 1);

    const rowCreate = requests.find((request) => request.url.includes("/ot_investigations/rows") && request.init.method === "POST");
    assert.ok(rowCreate);
    const rowBody = JSON.parse(rowCreate.init.body);
    assert.equal(rowBody.data.owner_id, "user-123");
    assert.ok(rowBody.permissions.includes('read("user:user-123")'));
    assert.ok(rowBody.permissions.includes('update("user:user-123")'));
    assert.ok(rowBody.permissions.includes('delete("user:user-123")'));

    const auditCreate = requests.find((request) => request.url.includes("/ot_audit_events/rows") && request.init.method === "POST");
    assert.ok(auditCreate);
    const auditBody = JSON.parse(auditCreate.init.body);
    assert.ok(auditBody.permissions.includes('read("user:user-123")'));
    assert.ok(!auditBody.permissions.some((permission) => permission.startsWith("update(")));
    assert.ok(!auditBody.permissions.some((permission) => permission.startsWith("delete(")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("inspection access selects a fixed shared workspace, never a browser-supplied owner", async () => {
  const originalFetch = globalThis.fetch;
  process.env.OPERATIONAL_TRUTH_MODE = "inspection";
  const requests = [];
  globalThis.fetch = async (url, init) => { requests.push({ url: String(url), init }); return mockResponse({ rows: [] }); };
  try {
    const req = makeRequest({ authenticated: false });
    req.headers = { "x-appwrite-key": "runtime-test-key", "x-appwrite-user-id": "attacker-chosen-owner" };
    const res = makeResponse();
    await handler({ req, res, log() {}, error() {} });
    assert.equal(res.statusCode, 200);
    assert.ok(requests.every((r) => r.url.includes("inspection-workspace")));
    assert.ok(requests.every((r) => !r.url.includes("attacker-chosen-owner")));
  } finally { globalThis.fetch = originalFetch; delete process.env.OPERATIONAL_TRUTH_MODE; }
});

test("inspection mode fails closed without a runtime server key", async () => {
  process.env.OPERATIONAL_TRUTH_MODE = "inspection";
  try {
    const res = makeResponse();
    await handler({ req: makeRequest({ authenticated: false }), res, log() {}, error() {} });
    assert.equal(res.statusCode, 503);
  } finally { delete process.env.OPERATIONAL_TRUTH_MODE; }
});

test("rejects linking a finding to evidence outside its investigation", async () => {
  const res = makeResponse();
  await handler({ req: makeRequest({ method: "POST", bodyJson: { investigations: [{ id: "case-1", title: "Review", question: "What happened?", createdAt: 1, updatedAt: 1, findings: [{ id: "finding-1", statement: "Not verified", evidenceIds: ["missing-evidence"], createdAt: 1 }] }] } }), res, log() {}, error() {} });
  assert.equal(res.statusCode, 400);
});

test("saves completed conversation parts as owner-scoped rows", async () => {
  const originalFetch = globalThis.fetch;
  const writes = [];
  globalThis.fetch = async (url, init = {}) => {
    if (init.method === "POST") { writes.push(JSON.parse(init.body)); return mockResponse({ $id: "message-1" }, 201); }
    return mockResponse({ rows: [] });
  };
  try {
    const res = makeResponse();
    await handler({ req: makeRequest({ method: "POST", path: "/conversation", bodyJson: { messages: [{ id: "message-1", role: "user", parts: [{ type: "text", text: "What is unverified?" }] }] } }), res, log() {}, error() {} });
    assert.equal(res.statusCode, 200);
    assert.equal(writes[0].data.owner_id, "user-123");
    assert.deepEqual(JSON.parse(writes[0].data.parts_json), [{ type: "text", text: "What is unverified?" }]);
    assert.ok(writes[0].permissions.includes('read("user:user-123")'));
  } finally { globalThis.fetch = originalFetch; }
});

test("readback restores an investigation with its evidence and linked finding", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    const rows = path.includes("ot_investigations") ? [{ $id: "case-1", title: "Delivery check", question: "Do records agree?", status: "under_review", created_at: "2026-11-14T09:00:00Z", updated_at: "2026-11-14T10:00:00Z" }]
      : path.includes("ot_evidence") ? [{ $id: "evidence-1", investigation_id: "case-1", title: "Delivery note", summary: "12 recorded, 10 received", created_at: "2026-11-14T09:01:00Z" }]
      : path.includes("ot_findings") ? [{ $id: "finding-1", investigation_id: "case-1", statement: "Two units unreconciled", status: "unverified", evidence_ids_json: '["evidence-1"]', created_at: "2026-11-14T09:02:00Z" }] : [];
    return mockResponse({ rows });
  };
  try {
    const res = makeResponse();
    await handler({ req: makeRequest(), res, log() {}, error() {} });
    assert.equal(res.body.data.investigations[0].title, "Delivery check");
    assert.equal(res.body.data.investigations[0].evidence[0].summary, "12 recorded, 10 received");
    assert.deepEqual(res.body.data.investigations[0].findings[0].evidenceIds, ["evidence-1"]);
    assert.equal(res.body.data.investigations[0].findings[0].status, "unverified");
  } finally { globalThis.fetch = originalFetch; }
});

test("retrying a completed conversation save does not duplicate existing messages", async () => {
  const originalFetch = globalThis.fetch;
  let writes = 0;
  globalThis.fetch = async (url, init = {}) => {
    if (init.method === "POST") writes += 1;
    return mockResponse({ rows: [{ $id: "message-1", role: "user", parts_json: '[{"type":"text","text":"What is missing?"}]', created_at: "2026-11-14T09:00:00Z" }] });
  };
  try {
    const res = makeResponse();
    await handler({ req: makeRequest({ method: "POST", path: "/conversation", bodyJson: { messages: [{ id: "message-1", role: "user", parts: [{ type: "text", text: "What is missing?" }] }] } }), res, log() {}, error() {} });
    assert.equal(res.statusCode, 200);
    assert.equal(writes, 0);
    assert.equal(res.body.data.length, 1);
  } finally { globalThis.fetch = originalFetch; }
});
