/**
 * _store.ts — In-memory fallback store for Animate & Dominate 2026.
 *
 * Google Sheets is the source of truth (see _teams.ts / _viewers.ts / status
 * fallback). This store only keeps this serverless instance's view and powers
 * the admin list when Sheets is unreachable.
 *
 * Manual UPI flow: an application stays PENDING until an admin verifies the
 * screenshot, then approves → Team ID / Audience ID is confirmed.
 */

import type { MemberInput } from "./_validate.js";
import { MAX_TEAMS, MAX_VIEWERS } from "./_config.js";

export interface TeamApplication {
  applicationId:        string;
  event:                string;
  createdAt:            string;
  teamName:             string;
  leaderName:           string;
  leaderRegistrationNumber: string;
  leaderPhone:          string;
  leaderEmail:          string;
  members:              MemberInput[];
  teamSize:             number;
  experienceSummary:    string;
  experienceNotes:      string;
  amount:               number;
  paymentStatus:        "PENDING" | "PAYMENT_SUCCESS" | "PAYMENT_FAILED";
  teamStatus:           "PENDING" | "CONFIRMED" | "REJECTED";
  teamId:               string;
  driveFolderUrl:       string;
  screenshotFileId:     string;
  screenshotUrl:        string;
}

export interface ViewerApplication {
  audienceId:           string;
  event:                string;
  createdAt:            string;
  fullName:             string;
  registrationNumber:   string;
  branch:               string;
  year:                 string;
  email:                string;
  phone:                string;
  amount:               number;
  paymentStatus:        "PENDING" | "PAYMENT_SUCCESS" | "PAYMENT_FAILED";
  audienceStatus:       "PENDING" | "CONFIRMED" | "REJECTED";
  screenshotFileId:     string;
  screenshotUrl:        string;
}

const teamStore = new Map<string, TeamApplication>();
const viewerStore = new Map<string, ViewerApplication>();

// Random 6-digit IDs avoid collisions across serverless instances.
function randomSixDigits(): number {
  return 100000 + Math.floor(Math.random() * 900000);
}

export function nextApplicationId(): string {
  for (let i = 0; i < 20; i++) {
    const id = `ANIM-2026-${randomSixDigits()}`;
    if (!teamStore.has(id)) return id;
  }
  return `ANIM-2026-${String(100000 + (Date.now() % 900000)).padStart(6, "0")}`;
}

export function nextAudienceId(): string {
  for (let i = 0; i < 20; i++) {
    const id = `AUD-2026-${randomSixDigits()}`;
    if (!viewerStore.has(id)) return id;
  }
  return `AUD-2026-${String(100000 + (Date.now() % 900000)).padStart(6, "0")}`;
}

export function createApplication(
  data: Omit<TeamApplication, "applicationId" | "createdAt">
): TeamApplication {
  const applicationId = nextApplicationId();
  const app: TeamApplication = { ...data, applicationId, createdAt: new Date().toISOString() };
  teamStore.set(applicationId, app);
  return app;
}

export function getApplication(applicationId: string): TeamApplication | undefined {
  return teamStore.get(applicationId);
}

export function updateApplication(
  applicationId: string,
  patch: Partial<TeamApplication>
): TeamApplication | null {
  const existing = teamStore.get(applicationId);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  teamStore.set(applicationId, updated);
  return updated;
}

export function listApplications(query = "", page = 1, limit = 25) {
  const q = query.toLowerCase();
  const all = [...teamStore.values()].reverse();
  const filtered = q
    ? all.filter((a) =>
        [a.applicationId, a.teamName, a.leaderName, a.leaderRegistrationNumber, a.teamStatus, a.paymentStatus, a.teamId]
          .join(" ").toLowerCase().includes(q)
      )
    : all;
  const total = filtered.length;
  return { rows: filtered.slice((page - 1) * limit, page * limit), total, page };
}

export function getStats() {
  let confirmed = 0, pending = 0, rejected = 0;
  for (const a of teamStore.values()) {
    if (a.teamStatus === "CONFIRMED") confirmed++;
    else if (a.teamStatus === "PENDING") pending++;
    else if (a.teamStatus === "REJECTED") rejected++;
  }
  return { confirmed, pending, rejected, capacity: MAX_TEAMS, teamsLeft: Math.max(0, MAX_TEAMS - confirmed - pending) };
}

// ─── Audience / viewers ──────────────────────────────────────────────────────

export function createViewer(
  data: Omit<ViewerApplication, "audienceId" | "createdAt">
): ViewerApplication {
  const audienceId = nextAudienceId();
  const app: ViewerApplication = { ...data, audienceId, createdAt: new Date().toISOString() };
  viewerStore.set(audienceId, app);
  return app;
}

export function getViewer(audienceId: string): ViewerApplication | undefined {
  return viewerStore.get(audienceId);
}

export function updateViewer(
  audienceId: string,
  patch: Partial<ViewerApplication>
): ViewerApplication | null {
  const existing = viewerStore.get(audienceId);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  viewerStore.set(audienceId, updated);
  return updated;
}

export function getViewerStats() {
  let confirmed = 0, pending = 0, rejected = 0;
  for (const a of viewerStore.values()) {
    if (a.audienceStatus === "CONFIRMED") confirmed++;
    else if (a.audienceStatus === "PENDING") pending++;
    else if (a.audienceStatus === "REJECTED") rejected++;
  }
  return {
    confirmed,
    pending,
    rejected,
    capacity: MAX_VIEWERS,
    seatsLeft: Math.max(0, MAX_VIEWERS - confirmed - pending),
  };
}
