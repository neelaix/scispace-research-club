/**
 * _store.ts — In-memory fallback store for Animate & Dominate 2026.
 *
 * Google Sheets is the source of truth (see _teams.ts / status fallback).
 * This store only keeps this serverless instance's view and powers the
 * admin list when Sheets is unreachable.
 *
 * Manual UPI flow: a team stays PENDING until an admin verifies the
 * screenshot, then approves → Team ID + Drive folder are generated.
 */

import type { MemberInput } from "./_validate.js";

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

const store = new Map<string, TeamApplication>();

// Random 6-digit IDs avoid collisions across serverless instances.
export function nextApplicationId(): string {
  for (let i = 0; i < 20; i++) {
    const n = 100000 + Math.floor(Math.random() * 800000);
    const id = `ANIM-2026-${n}`;
    if (!store.has(id)) return id;
  }
  return `ANIM-2026-${String(100000 + (Date.now() % 800000)).padStart(6, "0")}`;
}

export function createApplication(
  data: Omit<TeamApplication, "applicationId" | "createdAt">
): TeamApplication {
  const applicationId = nextApplicationId();
  const app: TeamApplication = { ...data, applicationId, createdAt: new Date().toISOString() };
  store.set(applicationId, app);
  return app;
}

export function getApplication(applicationId: string): TeamApplication | undefined {
  return store.get(applicationId);
}

export function updateApplication(
  applicationId: string,
  patch: Partial<TeamApplication>
): TeamApplication | null {
  const existing = store.get(applicationId);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  store.set(applicationId, updated);
  return updated;
}

export function listApplications(query = "", page = 1, limit = 25) {
  const q = query.toLowerCase();
  const all = [...store.values()].reverse();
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
  const capacity = 12;
  let confirmed = 0, pending = 0, rejected = 0;
  for (const a of store.values()) {
    if (a.teamStatus === "CONFIRMED") confirmed++;
    else if (a.teamStatus === "PENDING") pending++;
    else if (a.teamStatus === "REJECTED") rejected++;
  }
  return { confirmed, pending, rejected, capacity, teamsLeft: Math.max(0, capacity - confirmed - pending) };
}
