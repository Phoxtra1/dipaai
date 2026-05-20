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

const AUTH_TOKEN_KEY = "odeneho_auth_token";
const AUTH_USER_KEY = "odeneho_user";

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function getCurrentUser(): User | null {
  const userStr = localStorage.getItem(AUTH_USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

export function setAuth(token: string, user: User) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
}

// Temporary mock for login
export async function login(email: string, password: string): Promise<AuthResponse> {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (email && password) {
    const user = { id: crypto.randomUUID(), email, name: email.split("@")[0] };
    const token = "mock-jwt-token";
    setAuth(token, user);
    return { user, token };
  }
  return { user: null, token: null, error: "Invalid credentials" };
}

// Temporary mock for register
export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (name && email && password) {
    const user = { id: crypto.randomUUID(), email, name };
    const token = "mock-jwt-token";
    setAuth(token, user);
    return { user, token };
  }
  return { user: null, token: null, error: "Invalid registration details" };
}

export async function logout(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  clearAuth();
}
