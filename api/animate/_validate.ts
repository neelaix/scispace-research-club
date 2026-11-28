/**
 * _validate.ts — shared validation for animator team payloads.
 * Every API route re-validates — never trust the browser.
 */

import { sanitizeString, isValidEmail, isValidPhone } from "../_security.js";
import { EXPERIENCE_LEVELS, TEAM_SIZE_MAX, TEAM_SIZE_MIN } from "./_config.js";
import type { ExperienceLevel } from "./_config.js";

export interface MemberInput {
  fullName: string;
  registrationNumber: string;
  email: string;
  experience: ExperienceLevel;
}

export interface LeaderInput extends MemberInput {
  phone: string;
}

export interface TeamInput {
  teamName: string;
  leader: LeaderInput;
  members: MemberInput[];
  experienceNotes: string;
}

const NAME_RE = /^[a-zA-Z\s.'-]{2,80}$/;
const REG_RE = /^[A-Z0-9-]{5,20}$/;
const TEAM_NAME_RE = /^[a-zA-Z0-9\s.'&()-]{2,80}$/;

function parseMember(raw: Record<string, unknown>): { value?: MemberInput; error?: string } {
  const fullName = sanitizeString(raw.fullName, 80);
  const registrationNumber = sanitizeString(raw.registrationNumber, 20).toUpperCase();
  const email = sanitizeString(raw.email, 254).toLowerCase();
  const experience = sanitizeString(raw.experience, 20);

  if (!NAME_RE.test(fullName)) return { error: "Enter a valid full name for every member." };
  if (!REG_RE.test(registrationNumber)) return { error: "Enter a valid VIT registration number for every member." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address for every member." };
  if (!EXPERIENCE_LEVELS.includes(experience as ExperienceLevel))
    return { error: "Select an animation experience level for every member." };

  return { value: { fullName, registrationNumber, email, experience: experience as ExperienceLevel } };
}

export function parseTeam(raw: unknown): { team?: TeamInput; error?: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing team details." };
  const body = raw as Record<string, unknown>;

  const teamName = sanitizeString(body.teamName, 80);
  if (!TEAM_NAME_RE.test(teamName)) return { error: "Enter a valid team name." };

  const rawLeader = (body.leader ?? {}) as Record<string, unknown>;
  const leader = parseMember(rawLeader);
  if (!leader.value) return { error: leader.error };
  const phone = sanitizeString(rawLeader.phone, 15).replace(/\D/g, "");
  if (!isValidPhone(phone)) return { error: "Enter a valid 10-digit phone number." };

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
      leader: { ...leader.value, phone },
      members,
      experienceNotes,
    },
  };
}

/** Human-readable experience summary for the Sheet. */
export function experienceSummary(team: TeamInput): string {
  const parts = [`Leader:${team.leader.experience}`];
  team.members.forEach((m, i) => parts.push(`M${i + 2}:${m.experience}`));
  return parts.join(" | ");
}
