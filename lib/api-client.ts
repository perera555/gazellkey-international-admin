import toast from "react-hot-toast";

// Browser helper for calling the API from client components.
// /api/... is forwarded to the backend by the rewrite in next.config.ts.
// Returns { ok, status, data } and never throws on HTTP errors, so forms
// can show the API's "message" directly. A failed save or action (anything
// but GET) also pops up an error toast, on every page.
export async function apiRequest<T = { message?: string }>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; status: number; data: T & { message?: string } }> {
  let result: { ok: boolean; status: number; data: T & { message?: string } };
  try {
    const response = await fetch(path, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    result = { ok: response.ok, status: response.status, data };
  } catch {
    result = {
      ok: false,
      status: 0,
      data: { message: "Network error. Please check your connection." } as T & {
        message?: string;
      },
    };
  }
  if (!result.ok && method != "GET") {
    toast.error(result.data.message ?? "Something went wrong. Please try again.");
  }
  return result;
}
