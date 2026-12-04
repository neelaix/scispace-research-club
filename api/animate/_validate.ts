/**
 * _validate.ts — shared validation for animator team + audience payloads.
 * Every API route re-validates — never trust the browser.
 */

import { sanitizeString, isValidEmail, isValidPhone } from "../_security.js";
import { EXPERIENCE_LEVELS, PAYMENT_REFERENCE_RE, TEAM_SIZE_MAX, TEAM_SIZE_MIN } from "./_config.js";
import type { ExperienceLevel } from "./_config.js";

export interface MemberInput {
  fullName: string;
  registrationNumber: string;
  email: string;
  phone: string;
  experience: ExperienceLevel;
}

export type LeaderInput = MemberInput;

export interface TeamInput {
  teamName: string;
  leader: LeaderInput;
  members: MemberInput[];
  experienceNotes: string;
}

export interface ViewerInput {
  fullName: string;
  registrationNumber: string;
  branch: string;
  year: string;
  email: string;
  phone: string;
}

const NAME_RE = /^[a-zA-Z\s.'-]{2,80}$/;
const REG_RE = /^[A-Z0-9-]{5,20}$/;
const TEAM_NAME_RE = /^[a-zA-Z0-9\s.'&()-]{2,80}$/;
const BRANCH_RE = /^[a-zA-Z0-9\s.'&()-]{2,80}$/;
const YEAR_RE = /^[1-4]$/;

function parseMember(raw: Record<string, unknown>): { value?: MemberInput; error?: string } {
  const fullName = sanitizeString(raw.fullName, 80);
  const registrationNumber = sanitizeString(raw.registrationNumber, 20).toUpperCase();
  const email = sanitizeString(raw.email, 254).toLowerCase();
  const experience = sanitizeString(raw.experience, 20);
  const phone = sanitizeString(raw.phone, 15).replace(/\D/g, "");

  if (!NAME_RE.test(fullName)) return { error: "Enter a valid full name for every member." };
  if (!REG_RE.test(registrationNumber)) return { error: "Enter a valid VIT registration number for every member." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address for every member." };
  if (!isValidPhone(phone)) return { error: "Enter a valid 10-digit phone number for every member." };
  if (!EXPERIENCE_LEVELS.includes(experience as ExperienceLevel))
    return { error: "Select an animation experience level for every member." };

  return { value: { fullName, registrationNumber, email, phone, experience: experience as ExperienceLevel } };
}

export function parseTeam(raw: unknown): { team?: TeamInput; error?: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing team details." };
  const body = raw as Record<string, unknown>;

  const teamName = sanitizeString(body.teamName, 80);
  if (!TEAM_NAME_RE.test(teamName)) return { error: "Enter a valid team name." };

  const rawLeader = (body.leader ?? {}) as Record<string, unknown>;
  const leader = parseMember(rawLeader);
  if (!leader.value) return { error: leader.error };

  const rawMembers = body.members;
  if (!Array.isArray(rawMembers)) return { error: "Add at least 2 team members." };
  if (rawMembers.length < TEAM_SIZE_MIN - 1)
    return { error: `A team must have at least ${TEAM_SIZE_MIN} members (leader + ${TEAM_SIZE_MIN - 1}).` };
  if (rawMembers.length > TEAM_SIZE_MAX - 1)
    return { error: `A team can have at most ${TEAM_SIZE_MAX} members.` };

  const members: MemberInput[] = [];
  for (const rawMember of rawMembers) {
    const parsed = parseMember((rawMember ?? {}) as Record<string, unknown>);
    if (!parsed.value) return { error: parsed.error };
    members.push(parsed.value);
  }

  // Unique registration numbers across the team.
  const regs = [leader.value.registrationNumber, ...members.map((m) => m.registrationNumber)];
  if (new Set(regs).size !== regs.length)
    return { error: "Each member must have a different VIT registration number." };

  const experienceNotes = sanitizeString(body.experienceNotes, 500);

  return {
    team: {
      teamName,
      leader: leader.value,
      members,
      experienceNotes,
    },
  };
}

/**
 * Normalizes and validates the UPI payment reference / UTR. Required on every
 * submission so the organisers can match a payment to a registrant.
 */
export function parsePaymentReference(raw: unknown): { value?: string; error?: string } {
  const ref = sanitizeString(raw, 40).toUpperCase();
  if (!PAYMENT_REFERENCE_RE.test(ref))
    return { error: "Enter a valid UPI payment reference / UTR (6–40 characters)." };
  return { value: ref };
}

/** Human-readable experience summary for the Sheet. */
export function experienceSummary(team: TeamInput): string {
  const parts = [`Leader:${team.leader.experience}`];
  team.members.forEach((m, i) => parts.push(`M${i + 2}:${m.experience}`));
  return parts.join(" | ");
}

export function parseViewer(raw: unknown): { viewer?: ViewerInput; error?: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing audience details." };
  const body = raw as Record<string, unknown>;

  const fullName = sanitizeString(body.fullName, 80);
  const registrationNumber = sanitizeString(body.registrationNumber, 20).toUpperCase();
  const branch = sanitizeString(body.branch, 80);
  const year = sanitizeString(body.year, 4);
  const email = sanitizeString(body.email, 254).toLowerCase();
  const phone = sanitizeString(body.phone, 15).replace(/\D/g, "");

  if (!NAME_RE.test(fullName)) return { error: "Enter a valid full name." };
  if (!REG_RE.test(registrationNumber)) return { error: "Enter a valid VIT registration number." };
  if (!BRANCH_RE.test(branch)) return { error: "Enter a valid branch." };
  if (!YEAR_RE.test(year)) return { error: "Select your year of study." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };
  if (!isValidPhone(phone)) return { error: "Enter a valid 10-digit phone number." };

  return { viewer: { fullName, registrationNumber, branch, year, email, phone } };
}
