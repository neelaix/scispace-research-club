/**
 * POST /api/animate/collect
 *
 * Step 1 of animator registration: validate the full team payload and save
 * it to the Animate LEADS tab via its own Google Apps Script backend.
 * Step 2 (payment screenshot) is POST /api/animate/submit.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { gasCall } from "./_gas.js";
import { isRegistrationOpen, REGISTRATIONS_CLOSED_MESSAGE } from "./_config.js";
import { parseTeam, experienceSummary } from "./_validate.js";
import { handleCors, setSecurityHeaders, rateLimit, safeError } from "../_security.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")   return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-collect", 10, 60_000))
    return safeError(res, 429, "Too many requests. Please wait a moment.");
  if (!isRegistrationOpen())
    return safeError(res, 403, REGISTRATIONS_CLOSED_MESSAGE);

  try {
    const rawBody: unknown = typeof req.body === "string"
      ? (() => { try { return JSON.parse(req.body as string); } catch { return {}; } })()
      : (req.body ?? {});
    const body = rawBody as Record<string, unknown>;

    // Accept either { team: {...} } or a flat team object.
    const parsed = parseTeam(body.team ?? body);
    if (!parsed.team) return safeError(res, 400, parsed.error || "Invalid team details.");
    const team = parsed.team;

    const result = await gasCall<{ ok: boolean; leadId?: string; alreadySaved?: boolean }>(
      "saveLead",
      {
        teamName: team.teamName,
        leaderName: team.leader.fullName,
        leaderRegNo: team.leader.registrationNumber,
        leaderPhone: team.leader.phone,
        leaderEmail: team.leader.email,
        members: team.members,
        experienceSummary: experienceSummary(team),
        experienceNotes: team.experienceNotes,
      }
    );

    return res.status(200).json({
      ok: true,
      leadId: (result as { leadId?: string }).leadId ?? null,
      alreadySaved: (result as { alreadySaved?: boolean }).alreadySaved ?? false,
    });
  } catch (e) {
    const msg = (e as Error).message ?? "";
    if (/not configured/i.test(msg))
      return safeError(res, 500, "Animator registration is not configured yet. Please try again later.");
    if (/unauthorized/i.test(msg))
      return safeError(res, 500, "Registration backend rejected the request. Please try again later.");
    if (/non-JSON|unreachable/i.test(msg)) {
      console.error("[animate-collect] upstream:", msg);
      return safeError(res, 500, "Could not reach the data store. Please try again.");
    }
    if (/^Enter a valid|^Invalid|^Missing|^A team|^Each member|^Select an/i.test(msg))
      return safeError(res, 400, msg);
    console.error("[animate-collect]", msg);
    return safeError(res, 500, `Could not save your team details. (${msg.slice(0, 120)})`);
  }
}
