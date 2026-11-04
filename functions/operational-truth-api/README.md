# Operational Truth Appwrite Function

This function is the authenticated persistence API for the Operational Truth workbench in the Dipa AI application.

## Function configuration

Create the function in the existing Dipa Appwrite project:

- **Function ID:** `operational-truth-api`
- **Name:** Operational Truth API
- **Runtime:** Node.js 22 (or the newest supported Node.js runtime in the project)
- **Entrypoint:** `index.js`
- **Build command:** `npm install`
- **Execute access:** authenticated users only (`users`); do not grant `any`
- **Timeout:** 30 seconds
- **Logging:** enabled

Deploy the contents of this directory as the function code. The frontend invokes the function through the Appwrite Client SDK with the signed-in session. Appwrite injects `x-appwrite-user-id` and `x-appwrite-user-jwt` into the function request.

## Function environment variables

Set:

- `APPWRITE_DATABASE_ID=dipa-ai` (or the exact existing database ID configured for Dipa)

Appwrite supplies `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` to the runtime. The function uses the invoking user's JWT for all TablesDB calls. **Do not add a server API key to this function.**

## Routes

- `GET /workspace` — loads the signed-in user's investigations, evidence, findings, actions and review history.
- `POST /workspace` — validates and upserts a complete workspace snapshot.
- `GET /health` — function-level health response.

The function enforces the authenticated user ID on every query and row. New rows receive user-specific read/update/delete permissions. Audit-event rows receive read permission only and are appended when records are created or changed.

## Deployment prerequisite

The Appwrite Functions executor must be operational. The Phoxtra Cloud deployment documentation currently describes an external OpenRuntimes executor requirement; verify that executor is configured before expecting executions to run.

## Data behavior and boundaries

- No record is deleted by a workspace save.
- A retry is safe for record upserts; audit events are appended only when a record changes.
- Existing browser-local records are merged into the remote workspace by the frontend and then uploaded.
- This release persists source metadata and user-entered evidence summaries. It does not upload or extract source files or connect to external business systems.
- AI review output remains advisory and does not automatically verify findings or outcomes.
