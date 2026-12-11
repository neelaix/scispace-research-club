/**
 * Events system — add a new object in `upcoming`, `ongoing` or `past`
 * and it will automatically appear on the Events page and home section.
 */

export type EventStatus = "upcoming" | "ongoing" | "past";

export interface ClubEvent {
  id: string;
  series: string;
  episode?: string;
  title: string;
  tags: string[];
  description: string;
  status: EventStatus;
  /** Optional short label shown on cards, e.g. "Planned" */
  badge?: string;
  /** Event-specific registration form — falls back to the club's global form. */
  registerUrl?: string;
  /** Optional discussion themes shown on the event's detail card */
  themes?: string[];
  /** Internal detail route — open event page. */
  detailPath?: string;
}

export const upcomingEvents: ClubEvent[] = [
  {
    id: "animate-dominate-2026",
    series: "Animator Challenge",
    episode: "Episode 03",
    title: "ANIMATE & DOMINATE 2026",
    tags: ["Animation", "AI", "Storytelling", "Humanity Meets AI"],
    description:
      "Animate & Dominate 2026 — our 3rd event and a 1-day animation challenge themed HUMANITY MEETS AI. Teams of 3–4 VIT-AP students create an original animation film of up to 10 minutes. Only 15 teams compete for a prize pool to be announced at the event. Animator registration is open now — audience registration is open now.",
    status: "upcoming",
    badge: "Animator Registration Open",
    registerUrl: "https://forms.gle/9XorGcYzvQoGWZ6T9",
    themes: [
      "HUMANITY MEETS AI",
      "Animation",
      "Storytelling",
      "Emerging Technology",
      "Ethics & Coexistence",
      "Scientific Imagination",
    ],
    detailPath: "/animate",
  },
];

export const ongoingInitiatives: ClubEvent[] = [];

export const pastEvents: ClubEvent[] = [
  {
    id: "qconnect-2026",
    series: "Q-Connect",
    episode: "Episode 02",
    title: "Q-Connect 2026",
    tags: ["Quantum Computing", "Research", "Emerging Technology"],
    description:
      "Q-Connect 2026 — our 2nd event and a research-focused session giving students exposure to quantum computing concepts and the Reference Quantum Computer at SRM - AP University. A concise, exciting deep-dive into Quantum Computing, Research, Emerging Technology and real student learning pathways.",
    status: "past",
    badge: "Completed — Past Event",
    themes: [
      "Quantum Computing",
      "Research",
      "Emerging Technology",
      "Reference Quantum Computer",
      "Student Learning",
      "Research Opportunities",
    ],
    detailPath: "/qconnect",
  },
  {
    id: "research-reels-ep01",
    series: "Research Reels",
    episode: "Episode 01",
    title: "Interstellar",
    tags: ["Space", "Astrophysics", "Relativity", "Exploration"],
    description:
      "Interstellar — A SciSpace Research Club Movie Experience at VIT-AP University. A space exploration screening exploring astrophysics, relativity, black holes, wormholes, time dilation, scientific research and human curiosity — encouraging students to explore scientific concepts and research through cinema. Presented by SciSpace Research Club, VIT-AP University. Theme: Space • Science • Research • Exploration.",
    status: "past",
    badge: "Completed — Past Event",
    themes: [
      "Space Exploration",
      "Astrophysics",
      "Relativity",
      "Black Holes",
      "Wormholes",
      "Time Dilation",
      "Scientific Research",
      "Human Curiosity",
      "Exploration & Discovery",
    ],
  },
  {
    id: "recruitment-2026",
    series: "Community",
    title: "Member Recruitment",
    tags: ["Research", "AI", "Technology", "Leadership"],
    description:
      "Recruitment completed — we opened applications for students passionate about research, AI, technology, creativity, events, outreach and management. Selected members have been onboarded. Missed it? You can still join — email us at spaceresearch.club@vitap.ac.in or visit /join.",
    status: "past",
    badge: "Completed",
  },
  {
    id: "team-selection-2026",
    series: "Community",
    title: "Team Selection",
    tags: ["Interviews", "Teams"],
    description:
      "We interviewed applicants to understand their interests, strengths and capabilities and assigned responsibilities across our nine domains. Teams are now active.",
    status: "past",
    badge: "Completed",
  },
  {
    id: "community-building",
    series: "Community",
    title: "Community Building",
    tags: ["Network", "Collaboration"],
    description:
      "Community building completed — new members have been welcomed into SciSpace and communication channels are live. Want to join? Reach out at spaceresearch.club@vitap.ac.in.",
    status: "past",
    badge: "Completed",
  },
];

export const allEvents: ClubEvent[] = [
  ...upcomingEvents,
  ...ongoingInitiatives,
  ...pastEvents,
];