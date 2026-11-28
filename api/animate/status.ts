/**
 * GET /api/animate/status?id=ANIM-2026-XXXXXX
 *
 * Safe public status for a team application. Exposes no personal data —
 * only the team name, amount and status fields. The Team ID and Drive
 * folder URL are revealed ONLY after the application is CONFIRMED.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getApplication } from "./_store.js";
import { gasCall } from "./_gas.js";
import { APPLICATION_ID_RE, REGISTRATION_FEE } from "./_config.js";
import { handleCors, setSecurityHeaders, rateLimit, safeError } from "../_security.js";

interface SheetRow {
  applicationId?: string;
  teamName?: string;
  amount?: number;
  paymentStatus?: string;
  teamStatus?: string;
  teamId?: string;
  driveFolderUrl?: string;
}

function toStatus(row: {
  applicationId: string;
  teamName: string;
  amount: number;
  paymentStatus: string;
  teamStatus: string;
  teamId: string;
  driveFolderUrl: string;
}) {
  const confirmed = row.teamStatus === "CONFIRMED";
  return {
    applicationId: row.applicationId,
    teamName: row.teamName,
    totalAmount: row.amount,
    paymentStatus: row.paymentStatus,
    teamStatus: row.teamStatus,
    teamId: confirmed ? row.teamId : "",
    driveFolderUrl: confirmed ? row.driveFolderUrl : "",
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")    return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-status", 60, 60_000))
    return safeError(res, 429, "Too many requests.");

  const id = String(req.query.id ?? "");
  if (!APPLICATION_ID_RE.test(id)) return safeError(res, 400, "Invalid application ID.");

  const app = getApplication(id);
  if (app) {
    return res.status(200).json(toStatus({
      applicationId: app.applicationId,
      teamName: app.teamName,
      amount: app.amount,
      paymentStatus: app.paymentStatus,
      teamStatus: app.teamStatus,
      teamId: app.teamId,
      driveFolderUrl: app.driveFolderUrl,
    }));
  }

  // Fallback to Google Sheets (source of truth) on cold start / other instance.
  try {
    const sheet = await gasCall<SheetRow>("get", { applicationId: id });
    const teamStatus = String(sheet.teamStatus ?? "PENDING").toUpperCase();
    return res.status(200).json(toStatus({
      applicationId: String(sheet.applicationId ?? id),
      teamName: String(sheet.teamName ?? ""),
      amount: Number(sheet.amount ?? REGISTRATION_FEE),
      paymentStatus: String(sheet.paymentStatus ?? "PENDING").toUpperCase(),
      teamStatus,
      teamId: String(sheet.teamId ?? ""),
      driveFolderUrl: String(sheet.driveFolderUrl ?? ""),
    }));
  } catch {
    return safeError(res, 404, "Application not found.");
  }
}
