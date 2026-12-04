/**
 * _gas.ts — Thin proxy to the Animate & Dominate Google Apps Script backend.
 *
 * This is a SEPARATE Apps Script deployment and spreadsheet from Q-Connect,
 * so existing Q-Connect integrations are never touched.
 * The browser never talks to GAS directly — the secret stays server-side.
 */

export async function gasCall<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  timeoutMs = 45_000,
): Promise<T> {
  const url    = process.env.ANIMATE_GAS_URL?.trim();
  const secret = process.env.ANIMATE_GAS_SECRET?.trim();

  if (!url) throw new Error("ANIMATE_GAS_URL is not configured (server-side env).");
  if (!secret) throw new Error("ANIMATE_GAS_SECRET is not configured (server-side env).");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ action, secret, ...payload }),
      signal:  ctrl.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new Error(`GAS timed out after ${timeoutMs}ms.`);
    throw new Error(`GAS unreachable: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: T & { ok?: boolean; error?: string };
  try {
    data = JSON.parse(text) as T & { ok?: boolean; error?: string };
  } catch {
    throw new Error(`GAS returned non-JSON (status ${res.status}). Check the ANIMATE_GAS_URL deployment.`);
  }

  if (!res.ok || data.ok === false) {
    throw new Error(data.error || "GAS returned an error.");
  }

  return data;
}
