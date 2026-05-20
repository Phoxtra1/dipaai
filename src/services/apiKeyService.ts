export interface ApiKey {
  id: string;
  name: string;
  masked_key: string;
  created_at: string;
  status: "active" | "revoked";
}

export interface ApiKeyCreateResponse {
  key: ApiKey;
  full_key: string;
}

const BASE_URL = "http://127.0.0.1:8000/api/keys";

export async function fetchApiKeys(): Promise<ApiKey[]> {
  // In a real app, you would pass the Auth Token in the headers here
  const res = await fetch(`${BASE_URL}/`);
  if (!res.ok) {
    throw new Error("Failed to fetch API keys");
  }
  return res.json();
}

export async function generateApiKey(name: string): Promise<ApiKeyCreateResponse> {
  const res = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    throw new Error("Failed to generate API key");
  }
  return res.json();
}

export async function revokeApiKey(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Failed to revoke API key");
  }
}
