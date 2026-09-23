# Connecting your own Dipa SI model to the app

This is the clean path from the Python model in `backend/` to a live Dipa SI Gateway
that the app (chat, Playground, Compare, Dipa agent, Admin Console) talks to.

## 1. Expose the model behind an OpenAI-compatible gateway

The frontend (`src/services/gatewayClient.ts`) speaks the OpenAI wire format, so your
Python service should expose:

| Endpoint | Purpose |
| --- | --- |
| `POST /v1/chat/completions` | chat + SSE streaming (`"stream": true`) |
| `GET /v1/models` | model catalogue (`di-pro`, `di-turbo`, `di-swift`, `di-lite`) |
| `GET /admin/health` | `{ status, workers, queueDepth, uptimeSeconds }` |
| `GET /admin/usage?range=24h` | dashboard counters (requests, tokens, cost, timeline) |
| `WS /admin/metrics` | live ticks `{ ts, gatewayHealth, queueDepth, activeRequests, rps }` |
| `GET/POST/DELETE /admin/keys`, `POST /admin/keys/:id/rotate` | API key vault |

Auth: accept `Authorization: Bearer <DIPA_API_KEY>`. Keep the tier names as model ids so
no frontend change is needed.

## 2. Deploy it

Run the FastAPI/Uvicorn service on a host with a public HTTPS URL (Fly.io, Render, Railway,
a VM behind Nginx/Caddy). Enable CORS for the app's preview and published origins, and
enable WebSocket upgrade for `/admin/metrics`.

## 3. Point the app at the gateway

Set these frontend variables (browser-safe, no secrets):

```
VITE_DIPA_GATEWAY_URL=https://gateway.yourdomain.com
VITE_DIPA_METRICS_WS=wss://gateway.yourdomain.com/admin/metrics
```

The privileged gateway key must **not** be a `VITE_` variable. Store it as a backend secret
(`DIPA_GATEWAY_KEY`) and let the edge functions attach it server-side.

## 4. Route server-side calls through it

In `supabase/functions/chat/index.ts`, call `${DIPA_GATEWAY_URL}/v1/chat/completions` with
`Authorization: Bearer ${DIPA_GATEWAY_KEY}` first, and keep the existing Lovable SI Gateway
call as the failover branch. That keeps chat working while the model is still rolling out.

## 5. Verify in order

1. `curl $DIPA_GATEWAY_URL/admin/health` → `healthy`.
2. Admin → Executive Dashboard shows the **live gateway** pill (not "simulated telemetry"),
   and Live Metrics shows **gateway ws**.
3. Admin → SI Models lists your tiers; enable/disable and default flags apply.
4. `/api-keys` → create a production-scoped key, copy the one-time secret, call
   `/v1/chat/completions` with it.
5. `/developer` Playground streams token-by-token; `/compare` runs all tiers.
6. `/dipa` produces a plan + diff (uses the `di-pro` model id).

## 6. Hand control to the admin console

Once live, replace the mock bodies in `src/services/adminService.ts`
(`listProviders`, `listModels`, `listComponents`, ...) with gateway fetches, and persist the
admin overrides in `src/services/providerModelService.ts` and alert rules in
`src/services/alertRulesService.ts` to `/admin/*` endpoints instead of localStorage.

> Do not modify the Python project in `backend/` from this app — it is the model source of
> truth and is wired in only through the gateway contract above.
