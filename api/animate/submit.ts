/**
 * POST /api/animate/submit
 *
 * Step 2 of animator registration:
 *   1. Re-validate the team (3–4 members) + tick confirmation
 *   2. Require a payment screenshot (JPG/PNG/WebP, ≤5MB)
 *   3. Capacity guard (15 teams; PENDING + CONFIRMED occupy slots)
 *   4. Upload the screenshot to the Animate Drive payment folder via GAS
 *   5. Create a PENDING team row in the Animate TEAMS tab via GAS
 *
 * No confirmation email is sent here. An admin verifies the screenshot,
 * approves the team, and the Team ID + Drive folder are generated.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createApplication } from "./_store.js";
import { gasCall } from "./_gas.js";
import { getLiveTeamCounts } from "./_teams.js";
import {
  isRegistrationOpen, REGISTRATIONS_CLOSED_MESSAGE, TEAM_SLOTS_FULL_MESSAGE, REGISTRATION_FEE,
} from "./_config.js";
import { parseTeam, experienceSummary, parsePaymentReference } from "./_validate.js";
import {
  handleCors, setSecurityHeaders, rateLimit, safeError,
} from "../_security.js";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg"]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")   return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-submit", 5, 60_000))
    return safeError(res, 429, "Too many requests. Please wait a moment.");
  if (!isRegistrationOpen())
    return safeError(res, 403, REGISTRATIONS_CLOSED_MESSAGE);

  try {
    const rawBody: unknown = typeof req.body === "string"
      ? (() => { try { return JSON.parse(req.body as string); } catch { return {}; } })()
      : (req.body ?? {});
    const body = rawBody as Record<string, unknown>;

    // ── 1. Team payload ─────────────────────────────────────────────────────
    const parsed = parseTeam(body.team ?? body);
    if (!parsed.team) return safeError(res, 400, parsed.error || "Invalid team details.");
    const team = parsed.team;

    // ── 2. Tick confirmation ────────────────────────────────────────────────
    if (body.uploadedConfirmed !== true && body.confirmed !== true)
      return safeError(res, 400, "Please tick “I have uploaded my payment screenshot” to continue.");

    // ── 2b. Payment reference / UTR ─────────────────────────────────────────
    const ref = parsePaymentReference(body.paymentReference);
    if (!ref.value) return safeError(res, 400, ref.error || "Enter a valid UPI payment reference / UTR.");

    // ── 3. Screenshot ───────────────────────────────────────────────────────
    const shot = (body.screenshot as Record<string, unknown> | undefined) ?? {};
    const mimeType = String(shot.mimeType ?? shot.type ?? "");
    const dataBase64 = String(shot.dataBase64 ?? shot.data ?? "");
    const origName = String(shot.fileName ?? shot.name ?? "payment-screenshot");

    if (!dataBase64) return safeError(res, 400, "Please upload your payment screenshot.");
    if (!ALLOWED_TYPES.has(mimeType.toLowerCase()))
      return safeError(res, 400, "Screenshot must be JPG, PNG or WebP.");
    const approxBytes = Math.floor((dataBase64.length * 3) / 4);
    if (approxBytes > MAX_BYTES || approxBytes <= 0)
      return safeError(res, 400, "Screenshot must be 5MB or smaller.");
    if (dataBase64.length > 8 * 1024 * 1024)
      return safeError(res, 400, "Screenshot must be 5MB or smaller.");

    // ── 4. Capacity guard (fail open on counting errors) ────────────────────
    try {
      const counts = await getLiveTeamCounts();
      if (!counts.fallback && counts.soldOut) return safeError(res, 400, TEAM_SLOTS_FULL_MESSAGE);
    } catch { /* fail open */ }

    // ── 5. Create PENDING application ───────────────────────────────────────
    const app = createApplication({
      event: "Animate & Dominate 2026",
      teamName: team.teamName,
      leaderName: team.leader.fullName,
      leaderRegistrationNumber: team.leader.registrationNumber,
      leaderPhone: team.leader.phone,
      leaderEmail: team.leader.email,
      members: team.members,
      teamSize: team.members.length + 1,
      experienceSummary: experienceSummary(team),
      experienceNotes: team.experienceNotes,
      amount: REGISTRATION_FEE,
      paymentStatus: "PENDING",
      teamStatus: "PENDING",
      teamId: "",
      driveFolderUrl: "",
      screenshotFileId: "",
      screenshotUrl: "",
    });

    // ── 6. Upload screenshot to Drive via GAS ───────────────────────────────
    const ext = mimeType.toLowerCase().includes("png") ? "png" : mimeType.toLowerCase().includes("webp") ? "webp" : "jpg";
    const safeReg = team.leader.registrationNumber.replace(/[^A-Z0-9-]/g, "");
    const fileName = `${app.applicationId}_${safeReg}_${Date.now()}.${ext}`;

    let fileId = "";
    let fileUrl = "";
    try {
      const up = await gasCall<{ ok: boolean; fileId?: string; fileUrl?: string }>(
        "uploadScreenshot",
        { applicationId: app.applicationId, fileName, mimeType, dataBase64, originalName: origName }
      );
      fileId = (up as { fileId?: string }).fileId ?? "";
      fileUrl = (up as { fileUrl?: string }).fileUrl ?? "";
    } catch (e) {
      console.error("[animate-submit] Drive upload failed:", (e as Error).message);
      return safeError(res, 500, "Could not save your screenshot. Please try again.");
    }
    if (!fileId) return safeError(res, 500, "Could not save your screenshot. Please try again.");

    // ── 7. Save PENDING team row to Sheets (idempotent by applicationId) ────
    try {
      await gasCall("savePending", {
        applicationId: app.applicationId,
        teamName: team.teamName,
        leaderName: team.leader.fullName,
        leaderRegNo: team.leader.registrationNumber,
        leaderPhone: team.leader.phone,
        leaderEmail: team.leader.email,
        members: team.members,
        experienceSummary: experienceSummary(team),
        experienceNotes: team.experienceNotes,
        amount: REGISTRATION_FEE,
        paymentStatus: "PENDING",
        teamStatus: "PENDING",
        screenshotFileId: fileId,
        paymentReference: ref.value,
        screenshotUrl: fileUrl,
      });
    } catch (e) {
      console.error("[animate-submit] GAS savePending failed:", (e as Error).message);
      return safeError(res, 500, "Screenshot saved but the team entry failed. Please submit again.");
    }

    // ── 8. Fresh counts for immediate UI update (fail-open) ─────────────────
    let teams: Record<string, unknown> | null = null;
    try {
      teams = (await getLiveTeamCounts()) as unknown as Record<string, unknown>;
    } catch { teams = null; }

    return res.status(200).json({
      ok: true,
      applicationId: app.applicationId,
      amount: REGISTRATION_FEE,
      teams,
    });
  } catch (e) {
    console.error("[animate-submit]", (e as Error).message);
    return safeError(res, 500, "Could not submit your registration. Please try again.");
  }
}
