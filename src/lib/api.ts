import { supabase } from "./supabase";

// POST to one of our own /api routes, signed in as the current user. Always resolves to JSON.
export async function callApi<T = Record<string, unknown>>(path: string, body?: unknown | FormData): Promise<T & { error?: string }> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined;
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (!isForm) headers["Content-Type"] = "application/json";
  try {
    const res = await fetch(path, { method: "POST", headers, body: isForm ? body : JSON.stringify(body ?? {}) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok && !json.error) json.error = `Something went wrong (${res.status}). Try again.`;
    return json;
  } catch {
    return { error: "Couldn't reach the server. Check your internet and try again." } as T & { error: string };
  }
}
