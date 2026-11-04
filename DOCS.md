# Odeneho SI Assistant — Developer Documentation

## Overview
Odeneho is a professional, general-purpose SI assistant built with React + TypeScript, powered by Lovable Cloud (Supabase Edge Functions) and the Lovable SI Gateway. It supports text/voice input, TTS in English and Twi, multi-session chat history, dark/light themes, and is PWA-installable.

---

## Architecture

```
┌──────────────┐     ┌────────────────────────┐     ┌──────────────────────┐
│   Frontend   │────▶│  Supabase Edge Function │────▶│  Lovable SI Gateway  │
│  (React App) │◀────│   /functions/v1/chat    │◀────│  (Gemini / GPT-5)    │
└──────────────┘     └────────────────────────┘     └──────────────────────┘
```

### Key Files
| Path | Purpose |
|------|---------|
| `src/pages/ChatPage.tsx` | Main page — chat UI, sidebar, theme toggle |
| `src/components/ChatSidebar.tsx` | Left navigation panel for chat sessions |
| `src/components/ChatWindow.tsx` | Scrollable message display area |
| `src/components/ChatInput.tsx` | Text input with voice support |
| `src/components/MessageBubble.tsx` | Individual message rendering (Markdown) |
| `src/services/aiService.ts` | Streaming API client for the edge function |
| `src/services/chatSessionService.ts` | Multi-session localStorage management |
| `src/services/speechService.ts` | Speech-to-text and text-to-speech |
| `supabase/functions/chat/index.ts` | Edge function — proxies to SI gateway |

---

## Backend Configuration

### Current Setup (Lovable Cloud)
The app uses a Supabase Edge Function (`chat`) that:
1. Receives `{ messages }` from the frontend
2. Adds a system prompt
3. Forwards to Lovable SI Gateway with streaming enabled
4. Streams SSE tokens back to the client

**No API key configuration needed** — `LOVABLE_API_KEY` is auto-provisioned.

### Manual Backend Setup (server.ts)
If you need to self-host or use your own OpenAI key, create a `server.ts`:

#### Step 1: Install Dependencies
```bash
npm install express cors dotenv openai
npm install -D @types/express @types/cors tsx
```

#### Step 2: Create `server.ts` in project root
```typescript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/ask", async (req, res) => {
  try {
    const { messages } = req.body;

    // Set SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are Odeneho, a world-class SI assistant created by Amineva...`,
        },
        ...messages,
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Odeneho server running on port ${PORT}`));
```

#### Step 3: Create `.env` file (for self-hosted only)
```env
OPENAI_API_KEY=sk-your-openai-key-here
PORT=3001
```

#### Step 4: Update `aiService.ts` to point to your server
```typescript
// Change this line:
const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
// To:
const CHAT_URL = "http://localhost:3001/api/ask";
```

#### Step 5: Run the server
```bash
npx tsx server.ts
```

---

## Frontend Configuration

### Environment Variables
| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL (auto-set) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Anon key for auth (auto-set) |
| `VITE_SUPABASE_PROJECT_ID` | Project ID (auto-set) |

### Theme System
- Light/Dark toggle in header
- CSS variables defined in `src/index.css`
- Brand primary: `#0b93f6` (HSL: `207 93% 50%`)
- Chat bubbles use `--chat-user` and `--chat-ai` tokens

### PWA
- Configured via `vite-plugin-pwa` in `vite.config.ts`
- Icon: `public/odeneho-192.png`
- Installable on desktop and mobile

---

## Future Update Guide

### Adding a New SI Model
1. Open `supabase/functions/chat/index.ts`
2. Change the `model` field in the request body
3. Available models: `google/gemini-3-flash-preview`, `google/gemini-2.5-pro`, `openai/gpt-5`, `openai/gpt-5-mini`

### Adding New Languages for TTS
1. Open `src/services/speechService.ts`
2. Add a new language code to the `speakText` function
3. Update the language toggle in `ChatPage.tsx`

### Customizing the System Prompt
Edit `supabase/functions/chat/index.ts` → the `system` message content.

### Adding Authentication
1. Enable auth in Lovable Cloud settings
2. Add login/signup pages
3. Store chat sessions per-user in database instead of localStorage

### Adding Database-Backed Chat History
1. Create a `chat_sessions` table with columns: `id`, `user_id`, `title`, `messages (jsonb)`, `created_at`, `updated_at`
2. Replace `chatSessionService.ts` localStorage calls with Supabase queries
3. Add RLS policies for per-user access

---

## Deployment

### Lovable (Recommended)
- Click **Publish** in the Lovable editor
- Edge functions deploy automatically
- Frontend requires clicking "Update" in publish dialog

### Self-Hosted
1. Build: `npm run build`
2. Serve `dist/` with any static hosting (Vercel, Netlify, etc.)
3. Run `server.ts` on your backend (see Manual Backend Setup above)
4. Update `CHAT_URL` in `aiService.ts` to your server's URL


## Operational Truth Infrastructure — Appwrite schema

Operational Truth uses the existing Appwrite TablesDB project and database configured by the application. It does not require a new Supabase project or a second backend.

### Tables created

| Table ID | Purpose |
| --- | --- |
| `ot_investigations` | Investigation question, category, scope and status |
| `ot_evidence` | Source register, dates, quality, summaries and optional future file references |
| `ot_findings` | Evidence-linked assessment and verification status |
| `ot_actions` | Corrective action owner, due date, completion and outcome record |
| `ot_reviews` | Dipa's advisory evidence-review output and source snapshot |
| `ot_audit_events` | Append-only event history for material case changes |

Each table includes `owner_id` and indexes for owner/case/status filtering. Row security is enabled. The table-level permission grants authenticated users the ability to create rows; individual rows must be created with row-level read/update/delete permissions for their owner. Audit-event rows should be created with read permission only, so ordinary users cannot edit or delete historical events.

### Run the migration

1. Confirm the Appwrite project and database used by the existing application are available.
2. Create a server API key in the same Appwrite project with `databases.read` and `databases.write` scopes. Do not put this key in a `VITE_*` variable or commit it.
3. Set `APPWRITE_API_KEY`. If the application's existing endpoint, project ID or database ID differ from the defaults, also set `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID` and `APPWRITE_DATABASE_ID`.
4. Run:

```bash
npm run migrate:operational-truth
```

The migration is idempotent: it creates missing OTI tables, columns and indexes, and does not delete existing application tables or rows. It stops if it detects an existing column with an incompatible type.

### Security and data handling

- Do not grant table-level read, update or delete access to all users.
- Keep row security enabled on all six tables.
- Every normal OTI row must carry the authenticated Appwrite user ID in `owner_id` and row permissions restricted to that user.
- Audit events are append-only from the application: users may read their own events but should not be granted row update/delete permissions.
- Never put an Appwrite server API key in browser code, frontend environment variables or repository history.
- The migration creates database structure only. It does not migrate browser-local investigation data, configure Storage buckets, or enable document ingestion.

### Current application boundary

The current OTI UI stores evidence metadata and user-entered summaries. It does not yet extract content from PDFs or office documents, connect to third-party operational systems, or provide organisation/team sharing. Those capabilities require separate workflow and access-control design.
