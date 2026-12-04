/**
 * POST /api/animate/audience-submit
 *
 * Single-step audience / viewer registration:
 *   1. Re-validate viewer details + tick confirmation
 *   2. Require a payment screenshot (JPG/PNG/WebP, ≤5MB)
 *   3. Capacity guard (600 seats; PENDING + CONFIRMED occupy seats)
 *   4. Upload the screenshot to the Animate Drive payment folder via GAS
 *   5. Create a PENDING audience row via GAS (dedupe + capacity enforced there)
 *
 * No confirmation email is sent here. An admin verifies the screenshot and
 * approves the viewer. Duplicate registrations are rejected by GAS.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createViewer } from "./_store.js";
import { gasCall } from "./_gas.js";
import { getLiveViewerCounts } from "./_viewers.js";
import {
  isAudienceRegistrationOpen, AUDIENCE_CLOSED_MESSAGE, AUDIENCE_SLOTS_FULL_MESSAGE, VIEWER_FEE,
} from "./_config.js";
import { parseViewer, parsePaymentReference } from "./_validate.js";
import { handleCors, setSecurityHeaders, rateLimit, safeError } from "../_security.js";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg"]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (!handleCors(req, res)) return safeError(res, 403, "Forbidden");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return safeError(res, 405, "Method not allowed");
  if (!rateLimit(req, "animate-audience-submit", 5, 60_000))
    return safeError(res, 429, "Too many requests. Please wait a moment.");
  if (!isAudienceRegistrationOpen())
    return safeError(res, 403, AUDIENCE_CLOSED_MESSAGE);

  try {
    const rawBody: unknown = typeof req.body === "string"
      ? (() => { try { return JSON.parse(req.body as string); } catch { return {}; } })()
      : (req.body ?? {});
    const body = rawBody as Record<string, unknown>;

    // ── 1. Viewer payload ───────────────────────────────────────────────────
    const parsed = parseViewer(body.viewer ?? body);
    if (!parsed.viewer) return safeError(res, 400, parsed.error || "Invalid audience details.");
    const viewer = parsed.viewer;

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
      const counts = await getLiveViewerCounts();
      if (!counts.fallback && counts.soldOut) return safeError(res, 400, AUDIENCE_SLOTS_FULL_MESSAGE);
    } catch { /* fail open */ }

    // ── 5. Create PENDING application ───────────────────────────────────────
    const app = createViewer({
      event: "Animate & Dominate 2026",
      fullName: viewer.fullName,
      registrationNumber: viewer.registrationNumber,
      branch: viewer.branch,
      year: viewer.year,
      email: viewer.email,
      phone: viewer.phone,
      amount: VIEWER_FEE,
      paymentStatus: "PENDING",
      audienceStatus: "PENDING",
      screenshotFileId: "",
      screenshotUrl: "",
    });

    // ── 6. Upload screenshot to Drive via GAS ───────────────────────────────
    const ext = mimeType.toLowerCase().includes("png") ? "png" : mimeType.toLowerCase().includes("webp") ? "webp" : "jpg";
    const safeReg = viewer.registrationNumber.replace(/[^A-Z0-9-]/g, "");
    const fileName = `${app.audienceId}_${safeReg}_${Date.now()}.${ext}`;

    let fileId = "";
    let fileUrl = "";
    try {
      const up = await gasCall<{ ok: boolean; fileId?: string; fileUrl?: string }>(
        "uploadScreenshot",
        { applicationId: app.audienceId, fileName, mimeType, dataBase64, originalName: origName }
      );
      fileId = (up as { fileId?: string }).fileId ?? "";
      fileUrl = (up as { fileUrl?: string }).fileUrl ?? "";
    } catch (e) {
      console.error("[animate-audience-submit] Drive upload failed:", (e as Error).message);
      return safeError(res, 500, "Could not save your screenshot. Please try again.");
    }
    if (!fileId) return safeError(res, 500, "Could not save your screenshot. Please try again.");

    // ── 7. Save PENDING audience row (dedupe + capacity enforced by GAS) ────
    try {
      await gasCall("saveAudiencePending", {
        audienceId: app.audienceId,
        fullName: viewer.fullName,
        registrationNumber: viewer.registrationNumber,
        branch: viewer.branch,
        year: viewer.year,
        email: viewer.email,
        phone: viewer.phone,
        amount: VIEWER_FEE,
        paymentStatus: "PENDING",
        audienceStatus: "PENDING",
        screenshotFileId: fileId,
        paymentReference: ref.value,
        screenshotUrl: fileUrl,
      });
    } catch (e) {
      const msg = (e as Error).message ?? "";
      if (/already registered/i.test(msg))
        return safeError(res, 409, "This registration number or email is already registered for the audience.");
      if (/seats are booked|sold out|slots are filled/i.test(msg))
        return safeError(res, 400, AUDIENCE_SLOTS_FULL_MESSAGE);
      if (/^Enter a valid|^Invalid|^Missing|^Select/i.test(msg))
        return safeError(res, 400, msg);
      console.error("[animate-audience-submit] GAS saveAudiencePending failed:", msg);
      return safeError(res, 500, "Screenshot saved but the audience entry failed. Please submit again.");
    }

    // ── 8. Fresh counts for immediate UI update (fail-open) ─────────────────
    let viewers: Record<string, unknown> | null = null;
    try {
      viewers = (await getLiveViewerCounts()) as unknown as Record<string, unknown>;
    } catch { viewers = null; }

    return res.status(200).json({
      ok: true,
      audienceId: app.audienceId,
      amount: VIEWER_FEE,
      viewers,
    });
  } catch (e) {
    console.error("[animate-audience-submit]", (e as Error).message);
    return safeError(res, 500, "Could not submit your registration. Please try again.");
  }
}
