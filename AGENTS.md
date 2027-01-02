# Architecture rules
- Keep Operational Truth persistence in Appwrite TablesDB behind the `operational-truth-api` Appwrite Function; server credentials must never reach the browser.
- During account-free inspection, use a fixed server-selected shared workspace identity; never accept client-supplied owner IDs or grant public access to account tables.
- The welcome screen is presentation only, not authorization; administrator routes retain independent role verification.
- Keep the compact contextual conversation in AI Elements and persist completed UIMessage parts in Appwrite; use authenticated Lovable Cloud functions for model execution, with the Lovable AI SDK on the server only.
- Lovable Cloud owns customer sign-in, API keys and operations telemetry; Appwrite retains Operational Truth and compact conversation storage to preserve the chosen service split.
- Amineva command execution stays in a token- and origin-verified localhost bridge, never a public Cloud function, so browser users cannot execute commands on shared infrastructure.
