/**
 * _config.ts — server-side config for Animate & Dominate 2026.
 * Never trust client-supplied amount/capacity — these values are authoritative.
 */

export const ANIMATE_EVENT = "Animate & Dominate 2026";
export const MAX_TEAMS = 15;
export const REGISTRATION_FEE = 200;
export const TEAM_SIZE_MIN = 3;
export const TEAM_SIZE_MAX = 4;

export const MAX_VIEWERS = 600;
export const VIEWER_FEE = 50;

/** Master switch for animator registration. */
export const REGISTRATIONS_OPEN = true;
export const REGISTRATIONS_CLOSED_MESSAGE =
  "Animator registrations are currently closed. Please check back soon.";
export const TEAM_SLOTS_FULL_MESSAGE =
  "All 15 team slots for Animate & Dominate 2026 are filled.";

/** Master switch for audience / viewer registration. */
export const AUDIENCE_REGISTRATIONS_OPEN = true;
export const AUDIENCE_CLOSED_MESSAGE =
  "Audience registrations are currently closed. Please check back soon.";
export const AUDIENCE_SLOTS_FULL_MESSAGE =
  "All 600 audience seats for Animate & Dominate 2026 are booked.";

export const APPLICATION_ID_RE = /^ANIM-2026-\d{6}$/;
export const TEAM_ID_RE = /^TEAM-ANIM-2026-\d{3}$/;
export const AUDIENCE_ID_RE = /^AUD-2026-\d{6}$/;

/** UPI transaction / UTR reference supplied by the registrant. */
export const PAYMENT_REFERENCE_RE = /^[A-Z0-9._-]{6,40}$/;

export const EXPERIENCE_LEVELS = ["None", "Beginner", "Intermediate", "Advanced"] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export function isRegistrationOpen(): boolean {
  return REGISTRATIONS_OPEN;
}

export function isAudienceRegistrationOpen(): boolean {
  return AUDIENCE_REGISTRATIONS_OPEN;
}
