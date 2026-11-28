/**
 * GET /api/animate/audience-status?id=AUD-2026-XXXXXX
 *
 * Safe public status for an audience registration. Exposes no sensitive data —
 * only the viewer's name, amount and status fields. The Audience ID is the
 * identifier the viewer already holds.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getViewer } from "./_store.js";
import { gasCall } from "./_gas.js";
import { AUDIENCE_ID_RE, VIEWER_FEE } from "./_config.js";
import { handleCors, setSecurityHeaders, rateLimit, safeError } from "../_security.js";

interface SheetRow {
  audienceId?: string;
  fullName?: string;
  amount?: number;
  paymentStatus?: string;
  audienceStatus?: string;
}

function toStatus(row: {
  audienceId: string;
  fullName: string;
  amount: number;
  paymentStatus: string;
  audienceStatus: string;
}) {
  return {
    audienceId: row.audienceId,
    fullName: row.fullName,
    totalAmount: row.amount,
    paymentStatus: row.paymentStatus,
    audienceStatus: row.audienceStatus,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-audience-status", 60, 60_000))
    return safeError(res, 429, "Too many requests.");

  const id = String(req.query.id ?? "");
  if (!AUDIENCE_ID_RE.test(id)) return safeError(res, 400, "Invalid audience ID.");

  const app = getViewer(id);
  if (app) {
    return res.status(200).json(toStatus({
      audienceId: app.audienceId,
      fullName: app.fullName,
      amount: app.amount,
      paymentStatus: app.paymentStatus,
      audienceStatus: app.audienceStatus,
    }));
  }

  // Fallback to Google Sheets (source of truth) on cold start / other instance.
  try {
    const sheet = await gasCall<SheetRow>("getAudience", { audienceId: id });
    return res.status(200).json(toStatus({
      audienceId: String(sheet.audienceId ?? id),
      fullName: String(sheet.fullName ?? ""),
      amount: Number(sheet.amount ?? VIEWER_FEE),
      paymentStatus: String(sheet.paymentStatus ?? "PENDING").toUpperCase(),
      audienceStatus: String(sheet.audienceStatus ?? "PENDING").toUpperCase(),
    }));
  } catch {
    return safeError(res, 404, "Audience registration not found.");
  }
}
