import { authFetch } from "@/utils/authFetch";
import { assertOk } from "@/utils/httpError";

/**
 * GET a JSON endpoint with auth. A non-ok response throws an Error carrying the URL, status
 * and response body, so react-query surfaces it instead of a silent empty/default value.
 */
export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await authFetch(url, init);
  await assertOk(res, `Loading ${url}`);
  return (await res.json()) as T;
}
