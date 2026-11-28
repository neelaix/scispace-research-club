/**
 * _viewers.ts — shared live audience counting for Animate & Dominate 2026.
 *
 * Google Sheets (via GAS `listAudience`) is the source of truth; the in-memory
 * store is only a fallback. Test rows (AUD-2026-999xxx) never count.
 */

import { gasCall } from "./_gas.js";
import { getViewerStats } from "./_store.js";
import { MAX_VIEWERS } from "./_config.js";

const TEST_ID = /^AUD-2026-999\d{3}$/;

export interface ViewerCounts {
  capacity: number;
  confirmed: number;
  pending: number;
  registered: number;
  seatsLeft: number;
  soldOut: boolean;
  fallback?: boolean;
}

function buildCounts(confirmed: number, pending: number, fallback = false): ViewerCounts {
  const registered = Math.min(MAX_VIEWERS, confirmed + pending);
  const seatsLeft = Math.max(0, MAX_VIEWERS - registered);
  return {
    capacity: MAX_VIEWERS,
    confirmed,
    pending,
    registered,
    seatsLeft,
    soldOut: seatsLeft <= 0,
    ...(fallback ? { fallback: true as const } : {}),
  };
}

let lastGood: ViewerCounts | null = null;

export async function getLiveViewerCounts(): Promise<ViewerCounts> {
  try {
    const { confirmed, pending } = await withRetry(readSheetCounts, 2);
    const counts = buildCounts(confirmed, pending);
    lastGood = counts;
    return counts;
  } catch {
    if (lastGood) return { ...lastGood };
    const s = getViewerStats();
    return buildCounts(Number(s.confirmed ?? 0), Number(s.pending ?? 0), true);
  }
}

async function readSheetCounts(): Promise<{ confirmed: number; pending: number }> {
  let confirmed = 0;
  let pending = 0;
  let page = 1;
  for (;;) {
    const sheet = await gasCall<{
      ok: boolean;
      rows?: Array<{ audienceId?: string; audienceStatus?: string }>;
      total?: number;
    }>("listAudience", { query: "", page, limit: 50 }, 20_000);
    for (const r of sheet.rows ?? []) {
      const id = String(r.audienceId ?? "");
      if (TEST_ID.test(id)) continue;
      const status = String(r.audienceStatus ?? "").toUpperCase();
      if (status === "CONFIRMED") confirmed++;
      else if (status === "PENDING") pending++;
    }
    const total = Number(sheet.total ?? 0);
    if (page * 50 >= total || (sheet.rows ?? []).length === 0 || page >= 13) break;
    page++;
  }
  return { confirmed, pending };
}

async function withRetry<T>(fn: () => Promise<T>, attempts: number): Promise<T> {
  let lastErr: unknown = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}
