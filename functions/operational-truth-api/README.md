# Operational Truth Appwrite Function

This function persists investigations, evidence, findings, actions, reviews and the compact Dipa SI conversation in Appwrite TablesDB.

## Function configuration

Create the function in the existing Dipa Appwrite project:

- **Function ID:** `operational-truth-api`
- **Name:** Operational Truth API
- **Runtime:** Node.js 22 (or the newest supported Node.js runtime in the project)
- **Entrypoint:** `index.js`
- **Build command:** `npm install`
- **Execute access:** `any` only during public inspection mode; `users` in account mode.
- **Runtime scopes:** `rows.read`, `rows.write` for the Appwrite-generated dynamic function key in inspection mode.
- **Timeout:** 30 seconds
- **Logging:** enabled

Deploy the contents of this directory as the function code. The frontend invokes the function through the Appwrite Client SDK with the signed-in session. Appwrite injects `x-appwrite-user-id` and `x-appwrite-user-jwt` into the function request.

## Function environment variables

Set:

- `APPWRITE_DATABASE_ID=dipa-ai` (or the exact existing database ID configured for Dipa)

Appwrite supplies `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID`. Set `OPERATIONAL_TRUTH_MODE=inspection` for account-free inspection. This mode uses Appwrite's runtime-generated `x-appwrite-key`, always selects owner `inspection-workspace` server-side, and creates rows with no client permissions. Only this function may read or write the shared inspection records. The welcome screen is not authentication; anyone allowed to execute the function can inspect these nonconfidential shared records. Administrator routes remain separately protected.

To restore private account storage, remove `OPERATIONAL_TRUTH_MODE`, restrict function execution to `users`, and reactivate the frontend authentication switch. Account mode uses only the invoking user's JWT and owner-filtered rows. Never expose a management API key in the frontend.

## Routes

- `GET /workspace` — loads the signed-in user's investigations, evidence, findings, actions and review history.
- `POST /workspace` — validates and upserts a complete workspace snapshot.
- `GET /health` — function-level health response.
- `GET /conversation` — loads the shared inspection conversation (or account conversation in account mode).
- `POST /conversation` — append-only, deduplicated saving of completed text message parts; never overwrites other devices' messages.

The function enforces the authenticated user ID on every query and row. New rows receive user-specific read/update/delete permissions. Audit-event rows receive read permission only and are appended when records are created or changed.

## Deployment prerequisite

The Appwrite Functions executor must be operational. The Phoxtra Cloud deployment documentation currently describes an external OpenRuntimes executor requirement; verify that executor is configured before expecting executions to run.

## Data behavior and boundaries

- No record is deleted by a workspace save.
- Newer investigation/action updates cannot be replaced by older snapshots; evidence and findings added independently are retained.
- A retry is safe for record upserts; audit events are appended only when a record changes.
- Existing browser-local records are merged into the remote workspace by the frontend and then uploaded.
- This release persists source metadata and user-entered evidence summaries. It does not upload or extract source files or connect to external business systems.
- AI review output remains advisory and does not automatically verify findings or outcomes.
