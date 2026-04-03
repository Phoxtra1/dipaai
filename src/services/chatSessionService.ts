/**
 * Chat Session Service
 * Manages multiple chat sessions stored in localStorage.
 * Each session has a unique ID, title, timestamp, and message array.
 */

import type { ChatMessage } from "@/services/aiService";

export interface ChatSession {
  id: string;
  title: string;
  customTitle?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

const SESSIONS_KEY = "odeneho_sessions";
const ACTIVE_KEY = "odeneho_active_session";

/** Load all sessions from localStorage */
export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Save all sessions to localStorage */
export function saveSessions(sessions: ChatSession[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

/** Get active session ID */
export function getActiveSessionId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

/** Set active session ID */
export function setActiveSessionId(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

/** Create a new session and return it */
export function createSession(): ChatSession {
  const session: ChatSession = {
    id: crypto.randomUUID(),
    title: "New Chat",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
  const sessions = loadSessions();
  sessions.unshift(session);
  saveSessions(sessions);
  setActiveSessionId(session.id);
  return session;
}

/** Update a session's messages and title */
export function updateSession(id: string, messages: ChatMessage[]): void {
  const sessions = loadSessions();
  const idx = sessions.findIndex((s) => s.id === id);
  if (idx === -1) return;

  sessions[idx].messages = messages;
  sessions[idx].updatedAt = Date.now();

  // Auto-title from first user message (only if title hasn't been manually edited)
  if (!sessions[idx].customTitle) {
    const firstUser = messages.find((m) => m.role === "user");
    if (firstUser) {
      sessions[idx].title = firstUser.content.slice(0, 40) + (firstUser.content.length > 40 ? "…" : "");
    }
  }

  saveSessions(sessions);
}

/** Rename a session title (marks as custom) */
export function renameSession(id: string, newTitle: string): void {
  const sessions = loadSessions();
  const idx = sessions.findIndex((s) => s.id === id);
  if (idx === -1) return;
  sessions[idx].title = newTitle;
  (sessions[idx] as any).customTitle = true;
  saveSessions(sessions);
}

/** Delete a session */
export function deleteSession(id: string): void {
  const sessions = loadSessions().filter((s) => s.id !== id);
  saveSessions(sessions);
}

/** Delete all sessions */
export function deleteAllSessions(): void {
  localStorage.removeItem(SESSIONS_KEY);
  localStorage.removeItem(ACTIVE_KEY);
}

/** Get a single session by ID */
export function getSession(id: string): ChatSession | undefined {
  return loadSessions().find((s) => s.id === id);
}
