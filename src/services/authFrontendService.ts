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

function message(e: unknown, fallback: string) {
  return (e as { message?: string })?.message || fallback;
}

/** Validates the Appwrite session and refreshes the local cache. */
export async function refreshSession(): Promise<User | null> {
  try {
    const me = await account.get();
    const user = toUser(me);
    cacheUser(user);
    return user;
  } catch {
    cacheUser(null);
    return null;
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
  if (!email || !password) return { user: null, token: null, error: "Email and password are required" };
  try {
    const session = await account.createEmailPasswordSession(email, password);
    const user = toUser(await account.get());
    cacheUser(user);
    void ensureProfile(user);
    return { user, token: session.$id };
  } catch (e) {
    return { user: null, token: null, error: message(e, "Invalid credentials") };
  }
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  if (!name || !email || !password) {
    return { user: null, token: null, error: "Name, email and password are required" };
  }
  try {
    await account.create(ID.unique(), email, password, name);
    return await login(email, password);
  } catch (e) {
    return { user: null, token: null, error: message(e, "Could not create your account") };
  }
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
