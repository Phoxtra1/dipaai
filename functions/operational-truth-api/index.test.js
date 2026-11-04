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
