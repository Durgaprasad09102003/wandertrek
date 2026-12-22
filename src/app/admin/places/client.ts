export async function api(path: string, method = "GET", payload?: unknown) {
  const res = await fetch("/api/admin/places" + path, {
    method,
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
    headers: payload instanceof FormData ? {} : { "Content-Type": "application/json" },
  });
  const value = await res.json().catch(() => null);
  if (!res.ok || !value) throw Error(value?.error || "Request failed. Try again.");
  return value;
}
