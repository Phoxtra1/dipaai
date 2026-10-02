// ─────────────────────────────────────────────────────────────
// Authentication — Appwrite Cloud (Account API)
// ─────────────────────────────────────────────────────────────
// Sessions live in Appwrite; a lightweight copy of the signed-in user is
// cached in localStorage so guards can render synchronously on first paint
// while `refreshSession()` re-validates against Appwrite.

import { account, tables, COLLECTIONS, APPWRITE_DATABASE_ID, ID, Query } from "@/integrations/appwrite/client";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  user: User | null;
  token: string | null;
  error?: string;
}

const AUTH_USER_KEY = "dipa_user";

function cacheUser(user: User | null) {
  if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(AUTH_USER_KEY);
}

export function getCurrentUser(): User | null {
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function clearAuth() {
  cacheUser(null);
}

/** Optimistic, synchronous check used by route guards. */
export function isAuthenticated(): boolean {
  return !!getCurrentUser();
}

function toUser(a: { $id: string; email: string; name?: string }): User {
  return { id: a.$id, email: a.email, name: a.name || a.email.split("@")[0] };
}

/** Maps Appwrite / network failures to clear, user-facing messages. */
function message(e: unknown, fallback: string) {
  const err = e as { message?: string; type?: string; code?: number };
  const type = err?.type ?? "";
  const msg = err?.message ?? "";
  if (type === "project_paused" || /paused/i.test(msg)) {
    return "Dipa sign-in is temporarily offline (backend project paused). Please try again shortly.";
  }
  if (type === "general_unknown_origin" || /origin/i.test(msg)) {
    return "This site isn't registered with the Dipa backend yet. Please contact the administrator.";
  }
  if (type === "user_already_exists" || err?.code === 409) {
    return "An account with this email already exists. Please sign in instead.";
  }
  if (type === "user_invalid_credentials") return "Incorrect email or password.";
  if (type === "user_session_already_exists") return "You're already signed in.";
  if (type === "general_rate_limit_exceeded" || err?.code === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (type === "general_argument_invalid" && /password/i.test(msg)) {
    return "Password must be at least 8 characters.";
  }
  if (/failed to fetch|network/i.test(msg)) {
    return "Can't reach the Dipa backend. Check your connection and try again.";
  }
  return msg || fallback;
}

function isUnauthorized(e: unknown) {
  return (e as { code?: number })?.code === 401;
}

/** Validates the Appwrite session and refreshes the local cache. */
export async function refreshSession(): Promise<User | null> {
  try {
    const me = await account.get();
    const user = toUser(me);
    cacheUser(user);
    return user;
  } catch (e) {
    // Only sign out on a real "not logged in" answer; keep the cached user
    // through brief network hiccups so people aren't kicked out.
    if (isUnauthorized(e)) {
      cacheUser(null);
      return null;
    }
    return getCurrentUser();
  }
}

/** Ensures a `profiles` row exists for the signed-in user. */
async function ensureProfile(user: User) {
  try {
    const existing = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.profiles, [
      Query.equal("user_id", user.id),
      Query.limit(1),
    ]);
    if (existing.rows.length > 0) return;
    await tables.createRow(APPWRITE_DATABASE_ID, COLLECTIONS.profiles, ID.unique(), {
      user_id: user.id,
      display_name: user.name,
      plan: "free",
    });
  } catch {
    // Profile bootstrap is best-effort — never block sign-in on it.
  }
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  email = email.trim().toLowerCase();
  if (!email || !password) return { user: null, token: null, error: "Email and password are required" };
  try {
    let sessionId: string;
    try {
      const session = await account.createEmailPasswordSession(email, password);
      sessionId = session.$id;
    } catch (e) {
      // A stale session blocks new logins — clear it and retry once.
      if ((e as { type?: string })?.type !== "user_session_already_exists") throw e;
      await account.deleteSession("current").catch(() => undefined);
      const session = await account.createEmailPasswordSession(email, password);
      sessionId = session.$id;
    }
    const user = toUser(await account.get());
    cacheUser(user);
    await ensureProfile(user);
    return { user, token: sessionId };
  } catch (e) {
    return { user: null, token: null, error: message(e, "Invalid credentials") };
  }
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  name = name.trim();
  email = email.trim().toLowerCase();
  if (!name || !email || !password) {
    return { user: null, token: null, error: "Name, email and password are required" };
  }
  if (password.length < 8) {
    return { user: null, token: null, error: "Password must be at least 8 characters." };
  }
  try {
    await account.create(ID.unique(), email, password, name);
  } catch (e) {
    return { user: null, token: null, error: message(e, "Could not create your account") };
  }
  // Brand-new accounts can take a moment to become available for sign-in.
  let res = await login(email, password);
  for (let i = 0; i < 2 && res.error && /incorrect|invalid/i.test(res.error); i++) {
    await new Promise((r) => setTimeout(r, 600));
    res = await login(email, password);
  }
  return res;
}

export async function logout(): Promise<void> {
  try {
    await account.deleteSession("current");
  } catch {
    // Session may already be gone — clear locally regardless.
  }
  clearAuth();
}

/** Roles are read from the `user_roles` collection (never from prefs). */
export async function fetchRoles(userId: string): Promise<string[]> {
  try {
    const res = await tables.listRows(APPWRITE_DATABASE_ID, COLLECTIONS.userRoles, [
      Query.equal("user_id", userId),
      Query.limit(50),
    ]);
    return res.rows.map((r) => String((r as Record<string, unknown>).role));
  } catch {
    return [];
  }
}
