/**
 * GET /api/animate/viewers
 *
 * Public live audience counter for Animate & Dominate 2026 (no auth, no PII).
 * Source of truth is Google Sheets; cached briefly to avoid hammering GAS.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getLiveViewerCounts } from "./_viewers.js";
import { isAudienceRegistrationOpen } from "./_config.js";
import { handleCors, setSecurityHeaders, rateLimit, safeError } from "../_security.js";

let cache: { at: number; body: Record<string, unknown> } | null = null;
const CACHE_MS = 8_000;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-viewers", 60, 60_000))
    return safeError(res, 429, "Too many requests.");

  if (cache && Date.now() - cache.at < CACHE_MS && String(req.query.fresh ?? "") !== "1") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ...cache.body, cached: true });
  }

  try {
    const counts = await getLiveViewerCounts();
    const body: Record<string, unknown> = {
      ok: true,
      ...counts,
      registrationsOpen: isAudienceRegistrationOpen() && !counts.soldOut,
    };
    if (!counts.fallback) cache = { at: Date.now(), body };
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(body);
  } catch (e) {
    console.error("[animate-viewers]", (e as Error).message);
    return safeError(res, 500, "Could not load audience availability.");
  }
}
