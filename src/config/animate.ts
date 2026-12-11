/**
 * ANIMATE & DOMINATE 2026 — central event configuration.
 *
 * Phase 2: Animator team registration + audience/viewer registration.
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
  MAX_TEAMS: 15,
  MAX_VIEWERS: 600,
  PRIZE_POOL: 10000,

  // Registration fee (per team). Backend re-validates this exact amount.
  REGISTRATION_FEE: 200,
  // Audience / viewer pass fee (per person). Backend re-validates this too.
  VIEWER_FEE: 50,
  CURRENCY: "INR",

  // External Google Forms used for registration.
  TEAM_FORM_URL: "https://forms.gle/9XorGcYzvQoGWZ6T9",
  AUDIENCE_FORM_URL: "https://forms.gle/vDEe1HhuSKJDqJsJA",

  // Manual UPI collection — configurable.
  UPI_ID: "mandaneelaksh7m@okicici",
  UPI_PAYEE: "Manda Neelaksh",
  UPI_NOTE: "Animate & Dominate 2026",

  // Registration window flags.
  ANIMATOR_REGISTRATION_OPEN: true,
  // Audience / viewer registration.
  AUDIENCE_REGISTRATION_OPEN: true,
  AUDIENCE_OPENS_AT: "2026-01-01T00:00:00+05:30",
  REGISTRATIONS_CLOSED_NOTE:
    "Animator registrations are currently closed. Please check back soon.",
  AUDIENCE_CLOSED_NOTE:
    "Audience registrations are currently closed. Please check back soon.",
  AUDIENCE_FULL_NOTE:
    "All 600 audience seats for Animate & Dominate 2026 are booked.",

  APPLICATION_PREFIX: "ANIM-2026-",
  TEAM_PREFIX: "TEAM-ANIM-2026-",
  AUDIENCE_PREFIX: "AUD-2026-",

  EVENT_PATH: "/animate",
  LOGO_PATH: "/scispace-logo.jpg",
  // Optional poster; the hero falls back to CSS artwork when empty/missing.
  POSTER_PATH: "",

  DESCRIPTION:
    "Animate & Dominate 2026 is SciSpace Research Club's 3rd event — a 7-day animation challenge built around the theme HUMANITY MEETS AI. Teams of 3–4 VIT-AP students create an original animated film (maximum 10 minutes) exploring how humanity and artificial intelligence meet: creativity, ethics, coexistence, dependence and hope. Only 15 teams can compete for a ₹10,000 prize pool.",
  AUDIENCE_DESCRIPTION:
    "Join the Animate & Dominate 2026 audience to watch the final films, vote for your favourites and attend the showcase. Audience passes are limited to 600 viewers and confirmed after payment verification.",
  THEMES: [
    "HUMANITY MEETS AI",
    "Animation",
    "Storytelling",
    "Emerging Technology",
    "Ethics & Coexistence",
    "Scientific Imagination",
  ],

  // Event concept — "Imagining Tomorrow".
  CONCEPT: {
    TITLE: "IMAGINING TOMORROW: THE FUTURE THROUGH TECHNOLOGY",
    INTRO:
      "Animate & Dominate 2026 invites you to look beyond the present and imagine what comes next. Participants must create original animated short stories that explore how future worlds, humanity and society could transform through technology, AI, science and innovation.",
    OUTRO:
      "We encourage research-based storytelling, boundless creativity and futuristic thinking — reflecting SciSpace Research Club's vision of research-driven imagination.",
    PILLARS: [
      {
        title: "Future Worlds",
        body: "Design vivid, original visions of the worlds humanity may inhabit — from smart cities and space frontiers to digital realities.",
      },
      {
        title: "Humanity & Society",
        body: "Explore how people, communities and cultures could evolve as technology reshapes the way we live, work and connect.",
      },
      {
        title: "AI, Science & Innovation",
        body: "Ground your story in emerging technology — artificial intelligence, robotics, biotech and scientific breakthroughs.",
      },
      {
        title: "Research-Based Storytelling",
        body: "Back your imagination with research and reasoning, turning credible ideas into compelling animated narratives.",
      },
    ] as const,
  },

  // Prize distribution — total equals PRIZE_POOL (₹10,000).
  PRIZES: [
    { place: 1, medal: "🥇", label: "1st Place", amount: 3500 },
    { place: 2, medal: "🥈", label: "2nd Place", amount: 2500 },
    { place: 3, medal: "🥉", label: "3rd Place", amount: 1800 },
    { place: 4, medal: "", label: "4th Place", amount: 1000 },
    { place: 5, medal: "", label: "5th Place", amount: 600 },
    { place: 6, medal: "", label: "6th Place", amount: 350 },
    { place: 7, medal: "", label: "7th Place", amount: 250 },
  ] as const,

  RULES: [
    "Teams must have 3–4 currently enrolled VIT-AP students.",
    "The challenge runs for 7 days from the official start date.",
    "The final animation video must be 10 minutes or shorter.",
    "Submit the final MP4, a synopsis and credits to your team's Google Drive folder.",
    "All animation styles are welcome — 2D, 3D, stop-motion, motion graphics or a mix.",
    "Work must be original; AI tools may be used but must be credited.",
    "Only 15 teams will be registered on a first-come, first-served basis.",
  ],
  AUDIENCE_RULES: [
    "Open to all currently enrolled VIT-AP students.",
    "An audience pass is ₹50 per person and limited to 600 viewers.",
    "Each viewer is issued a unique Audience ID after successful registration.",
    "Registrations stay PENDING until the organisers verify your payment screenshot.",
    "One registration per person — duplicate registrations are not allowed.",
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

/** Gate for audience registration. */
export function isAudienceRegistrationOpen(now: number = Date.now()): boolean {
  if (!ANIMATE.AUDIENCE_REGISTRATION_OPEN) return false;
  const at = Date.parse(ANIMATE.AUDIENCE_OPENS_AT);
  return Number.isNaN(at) ? true : now >= at;
}
