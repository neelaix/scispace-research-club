/**
 * ANIMATE & DOMINATE 2026 — central event configuration.
 *
 * Phase 1: Animator Registration only.
 * Single source of truth for event details, capacity and pricing.
 * The backend MUST re-validate amount/capacity — never trust client values.
 */

export const EXPERIENCE_LEVELS = [
  "None",
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const ANIMATE = {
  EVENT_ID: "animate-dominate-2026",
  EVENT_NAME: "ANIMATE & DOMINATE 2026",
  EVENT_NUMBER: 3,
  EPISODE: "Episode 03",
  TAGLINE: "HUMANITY MEETS AI",
  SUBTITLE: "A 7-Day Animation Challenge by SciSpace Research Club",
  ORGANIZER: "SciSpace Research Club",
  INSTITUTION: "VIT-AP University",
  COORDINATORS: ["Manda Neelaksh", "Mithinti Ramani"] as const,

  // Schedule — update these placeholders when the challenge dates are fixed.
  EVENT_DATE: "7-Day Challenge · Dates to be announced",
  EVENT_TIME: "Submission window opens after team approval",
  EVENT_VENUE: "VIT-AP University · Online submission",

  TEAM_SIZE_MIN: 3,
  TEAM_SIZE_MAX: 4,
  CHALLENGE_DAYS: 7,
  MAX_VIDEO_MINUTES: 10,
  MAX_TEAMS: 12,
  PRIZE_POOL: 10000,

  // Registration fee (per team). Backend re-validates this exact amount.
  REGISTRATION_FEE: 200,
  CURRENCY: "INR",

  // Manual UPI collection — configurable.
  UPI_ID: "mandaneelaksh7m@okicici",
  UPI_PAYEE: "Manda Neelaksh",
  UPI_NOTE: "Animate & Dominate 2026",

  // Registration window flags.
  ANIMATOR_REGISTRATION_OPEN: true,
  // Audience / participant registration stays hidden in Phase 1 and opens later.
  AUDIENCE_REGISTRATION_OPEN: false,
  AUDIENCE_OPENS_AT: "2026-11-20T10:00:00+05:30",
  REGISTRATIONS_CLOSED_NOTE:
    "Animator registrations are currently closed. Please check back soon.",

  APPLICATION_PREFIX: "ANIM-2026-",
  TEAM_PREFIX: "TEAM-ANIM-2026-",

  EVENT_PATH: "/animate",
  LOGO_PATH: "/scispace-logo.jpg",
  // Optional poster; the hero falls back to CSS artwork when empty/missing.
  POSTER_PATH: "",

  DESCRIPTION:
    "Animate & Dominate 2026 is SciSpace Research Club's 3rd event — a 7-day animation challenge built around the theme HUMANITY MEETS AI. Teams of 3–4 VIT-AP students create an original animated film (maximum 10 minutes) exploring how humanity and artificial intelligence meet: creativity, ethics, coexistence, dependence and hope. Only 12 teams can compete for a ₹10,000 prize pool.",
  THEMES: [
    "HUMANITY MEETS AI",
    "Animation",
    "Storytelling",
    "Emerging Technology",
    "Ethics & Coexistence",
    "Scientific Imagination",
  ],

  RULES: [
    "Teams must have 3–4 currently enrolled VIT-AP students.",
    "The challenge runs for 7 days from the official start date.",
    "The final animation video must be 10 minutes or shorter.",
    "Submit the final MP4, a synopsis and credits to your team's Google Drive folder.",
    "All animation styles are welcome — 2D, 3D, stop-motion, motion graphics or a mix.",
    "Work must be original; AI tools may be used but must be credited.",
    "Only 12 teams will be registered on a first-come, first-served basis.",
  ],

  SUBMISSION_FILES: [
    "Final animation — MP4, maximum 10 minutes, named TEAM-ID_final.mp4",
    "Synopsis — PDF, named TEAM-ID_synopsis.pdf",
    "Credits — PDF, named TEAM-ID_credits.pdf (list every member and any AI/tools used)",
  ],
} as const;

/** Master gate for the animator registration form. */
export function isAnimatorRegistrationOpen(): boolean {
  return ANIMATE.ANIMATOR_REGISTRATION_OPEN;
}

/** Phase-2 gate — audience registration stays hidden until it launches. */
export function isAudienceRegistrationOpen(now: number = Date.now()): boolean {
  if (!ANIMATE.AUDIENCE_REGISTRATION_OPEN) return false;
  const at = Date.parse(ANIMATE.AUDIENCE_OPENS_AT);
  return Number.isNaN(at) ? true : now >= at;
}
