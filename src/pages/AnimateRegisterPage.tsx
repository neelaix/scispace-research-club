import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, BadgeCheck, CheckCircle2, Clapperboard, Loader2, Lock,
  Pencil, Plus, QrCode, Ticket, Trash2, Upload, UserRound, Users, Zap,
} from "lucide-react";
import { Layout } from "../components/Layout";
import {
  ANIMATE, EXPERIENCE_LEVELS, isAnimatorRegistrationOpen, isAudienceRegistrationOpen,
} from "../config/animate";
import type { ExperienceLevel } from "../config/animate";
import { QuantumGrid, QuantumParticles } from "../components/qconnect/QuantumBackdrop";
import { UpiQr } from "../components/animate/UpiQr";
import { buildUpiUri } from "../lib/upi";

// ─── Types ───────────────────────────────────────────────────────────────────
interface MemberDraft {
  fullName: string;
  registrationNumber: string;
  email: string;
  phone: string;
  experience: ExperienceLevel | "";
}

type LeaderDraft = MemberDraft;

interface TeamDraft {
  teamName: string;
  leader: LeaderDraft;
  members: MemberDraft[];
  experienceNotes: string;
}

interface ViewerDraft {
  fullName: string;
  registrationNumber: string;
  branch: string;
  year: string;
  email: string;
  phone: string;
}

interface TeamCounts {
  teamsLeft: number;
  registered: number;
  capacity: number;
  soldOut: boolean;
}

interface ViewerCounts {
  seatsLeft: number;
  registered: number;
  capacity: number;
  soldOut: boolean;
}

const blankMember = (): MemberDraft => ({
  fullName: "",
  registrationNumber: "",
  email: "",
  phone: "",
  experience: "",
});

const blankTeam = (): TeamDraft => ({
  teamName: "",
  leader: blankMember(),
  members: [blankMember(), blankMember()],
  experienceNotes: "",
});

const blankViewer = (): ViewerDraft => ({
  fullName: "",
  registrationNumber: "",
  branch: "",
  year: "",
  email: "",
  phone: "",
});

// ─── Validation ──────────────────────────────────────────────────────────────
const NAME_RE = /^[a-zA-Z\s.'-]{2,80}$/;
const REG_RE = /^[A-Za-z0-9-]{5,20}$/;
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const PHONE_RE = /^[0-9]{10}$/;
const PAYMENT_REF_RE = /^[A-Z0-9._-]{6,40}$/i;

function memberErrors(m: MemberDraft, label: string, prefix: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (!NAME_RE.test(m.fullName.trim())) e[`${prefix}.fullName`] = `${label}: enter a valid full name.`;
  if (!REG_RE.test(m.registrationNumber.trim())) e[`${prefix}.registrationNumber`] = `${label}: enter a valid registration number.`;
  if (!EMAIL_RE.test(m.email.trim())) e[`${prefix}.email`] = `${label}: enter a valid email address.`;
  if (!PHONE_RE.test(m.phone.replace(/\D/g, ""))) e[`${prefix}.phone`] = `${label}: enter a valid 10-digit phone number.`;
  if (!EXPERIENCE_LEVELS.includes(m.experience as ExperienceLevel)) e[`${prefix}.experience`] = `${label}: select an experience level.`;
  return e;
}

function validateTeam(t: TeamDraft): Record<string, string> {
  const errs: Record<string, string> = {};
  if (!/^[a-zA-Z0-9\s.'&()-]{2,80}$/.test(t.teamName.trim())) errs.teamName = "Enter a valid team name.";

  Object.assign(errs, memberErrors(t.leader, "Leader", "leader"));

  if (t.members.length < ANIMATE.TEAM_SIZE_MIN - 1)
    errs.members = `A team must have at least ${ANIMATE.TEAM_SIZE_MIN} members (leader + ${ANIMATE.TEAM_SIZE_MIN - 1}).`;
  if (t.members.length > ANIMATE.TEAM_SIZE_MAX - 1)
    errs.members = `A team can have at most ${ANIMATE.TEAM_SIZE_MAX} members.`;

  t.members.forEach((m, i) => Object.assign(errs, memberErrors(m, `Member ${i + 2}`, `m${i}`)));

  const regs = [t.leader.registrationNumber, ...t.members.map((m) => m.registrationNumber)]
    .map((r) => r.trim().toUpperCase())
    .filter(Boolean);
  if (new Set(regs).size !== regs.length) errs.uniqueRegs = "Each member must have a different VIT registration number.";

  if (t.experienceNotes.length > 500) errs.experienceNotes = "Please keep notes under 500 characters.";
  return errs;
}

function validateViewer(v: ViewerDraft): Record<string, string> {
  const errs: Record<string, string> = {};
  if (!NAME_RE.test(v.fullName.trim())) errs.fullName = "Enter a valid full name.";
  if (!REG_RE.test(v.registrationNumber.trim())) errs.registrationNumber = "Enter a valid VIT registration number.";
  if (!/^[a-zA-Z0-9\s.'&()-]{2,80}$/.test(v.branch.trim())) errs.branch = "Enter a valid branch.";
  if (!/^[1-4]$/.test(v.year)) errs.year = "Select your year of study.";
  if (!EMAIL_RE.test(v.email.trim())) errs.email = "Enter a valid email address.";
  if (!PHONE_RE.test(v.phone.replace(/\D/g, ""))) errs.phone = "Enter a valid 10-digit phone number.";
  return errs;
}

// ─── File helpers ────────────────────────────────────────────────────────────
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result ?? "");
      const i = s.indexOf("base64,");
      resolve(i >= 0 ? s.slice(i + 7) : s);
    };
    r.onerror = () => reject(new Error("Could not read the screenshot file."));
    r.readAsDataURL(file);
  });
}

function teamPayload(t: TeamDraft) {
  return {
    teamName: t.teamName.trim(),
    leader: {
      fullName: t.leader.fullName.trim(),
      registrationNumber: t.leader.registrationNumber.trim().toUpperCase(),
      phone: t.leader.phone.replace(/\D/g, ""),
      email: t.leader.email.trim().toLowerCase(),
      experience: t.leader.experience,
    },
    members: t.members.map((m) => ({
      fullName: m.fullName.trim(),
      registrationNumber: m.registrationNumber.trim().toUpperCase(),
      phone: m.phone.replace(/\D/g, ""),
      email: m.email.trim().toLowerCase(),
      experience: m.experience,
    })),
    experienceNotes: t.experienceNotes.trim(),
  };
}

function viewerPayload(v: ViewerDraft) {
  return {
    fullName: v.fullName.trim(),
    registrationNumber: v.registrationNumber.trim().toUpperCase(),
    branch: v.branch.trim(),
    year: v.year,
    email: v.email.trim().toLowerCase(),
    phone: v.phone.replace(/\D/g, ""),
  };
}

async function postJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }
  let data: Record<string, unknown>;
  const text = await res.text();
  try { data = text ? (JSON.parse(text) as Record<string, unknown>) : {}; }
  catch {
    throw new Error(`Server error (${res.status}). The registration API did not return JSON — if testing locally, run the API with "vercel dev".`);
  }
  if (!res.ok) throw new Error((data.error as string) || "Could not submit your registration.");
  return data;
}

// ─── Small shared UI ─────────────────────────────────────────────────────────
function ScreenshotPicker({
  id, shot, disabled, onPick,
}: {
  id: string;
  shot: File | null;
  disabled: boolean;
  onPick: (f: File | undefined) => void;
}) {
  return (
    <>
      <label htmlFor={id} className="animate-label">Payment Screenshot (JPG / PNG / WebP, max 5MB)</label>
      <label
        htmlFor={id}
        className={`mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-sm transition-colors ${
          disabled
            ? "cursor-not-allowed border-white/10 text-white/30"
            : "border-violet-300/30 text-white/70 hover:border-violet-300/60 hover:text-white"
        }`}
      >
        <Upload className="h-4 w-4 shrink-0" />
        <span className="truncate">{shot ? `${shot.name} · ${(shot.size / 1024).toFixed(0)} KB` : "Choose screenshot file…"}</span>
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        disabled={disabled}
        onChange={(e) => onPick(e.target.files?.[0])}
        className="sr-only"
      />
    </>
  );
}

function SuccessBadge({ text }: { text: string }) {
  return (
    <div className="mt-4 rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-emerald-200">
        <CheckCircle2 className="h-4 w-4" /> {text}
      </p>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export function AnimateRegisterPage() {
  const nav = useNavigate();

  // Team registration state
  const [team, setTeam] = useState<TeamDraft>(blankTeam());
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [payFail, setPayFail] = useState("");
  const [saved, setSaved] = useState(false);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [shot, setShot] = useState<File | null>(null);
  const [ticked, setTicked] = useState(false);
  const [payRef, setPayRef] = useState("");
  const [teamCounts, setTeamCounts] = useState<TeamCounts | null>(null);

  // Audience registration state
  const [viewer, setViewer] = useState<ViewerDraft>(blankViewer());
  const [viewerErrs, setViewerErrs] = useState<Record<string, string>>({});
  const [viewerBusy, setViewerBusy] = useState(false);
  const [viewerFail, setViewerFail] = useState("");
  const [viewerShot, setViewerShot] = useState<File | null>(null);
  const [viewerTicked, setViewerTicked] = useState(false);
  const [viewerPayRef, setViewerPayRef] = useState("");
  const [viewerCounts, setViewerCounts] = useState<ViewerCounts | null>(null);

  const teamOpenStatic = isAnimatorRegistrationOpen();
  const viewerOpenStatic = isAudienceRegistrationOpen();

  useEffect(() => {
    let cancelled = false;
    const loadTeams = async () => {
      try {
        const r = await fetch("/api/animate/teams?fresh=1", { cache: "no-store" });
        const j = await r.json();
        if (!cancelled && r.ok && typeof j.teamsLeft === "number") {
          setTeamCounts({
            teamsLeft: j.teamsLeft,
            registered: j.registered ?? 0,
            capacity: j.capacity ?? ANIMATE.MAX_TEAMS,
            soldOut: Boolean(j.soldOut),
          });
        }
      } catch { /* badge stays hidden */ }
    };
    const loadViewers = async () => {
      try {
        const r = await fetch("/api/animate/viewers?fresh=1", { cache: "no-store" });
        const j = await r.json();
        if (!cancelled && r.ok && typeof j.seatsLeft === "number") {
          setViewerCounts({
            seatsLeft: j.seatsLeft,
            registered: j.registered ?? 0,
            capacity: j.capacity ?? ANIMATE.MAX_VIEWERS,
            soldOut: Boolean(j.soldOut),
          });
        }
      } catch { /* badge stays hidden */ }
    };
    loadTeams();
    loadViewers();
    const t = setInterval(() => { loadTeams(); loadViewers(); }, 12_000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  const teamOpen = teamOpenStatic && !(teamCounts?.soldOut ?? false);
  const viewerOpen = viewerOpenStatic && !(viewerCounts?.soldOut ?? false);

  const teamUri = buildUpiUri(ANIMATE.REGISTRATION_FEE, `${ANIMATE.UPI_NOTE} · Team`);
  const viewerUri = buildUpiUri(ANIMATE.VIEWER_FEE, `${ANIMATE.UPI_NOTE} · Audience`);

  // ── Team field setters ──
  const setTeamField = (k: "teamName" | "experienceNotes", v: string) => {
    setTeam((prev) => ({ ...prev, [k]: v }));
    if (errs[k]) setErrs((prev) => ({ ...prev, [k]: "" }));
  };
  const setLeader = (k: keyof LeaderDraft, v: string) => {
    setTeam((prev) => ({ ...prev, leader: { ...prev.leader, [k]: v } }));
    const key = `leader.${k}`;
    if (errs[key]) setErrs((prev) => ({ ...prev, [key]: "" }));
  };
  const setMember = (i: number, k: keyof MemberDraft, v: string) => {
    setTeam((prev) => ({
      ...prev,
      members: prev.members.map((m, idx) => (idx === i ? { ...m, [k]: v } : m)),
    }));
    const key = `m${i}.${k}`;
    if (errs[key]) setErrs((prev) => ({ ...prev, [key]: "" }));
  };
  const addMember = () => {
    setTeam((prev) =>
      prev.members.length >= ANIMATE.TEAM_SIZE_MAX - 1
        ? prev
        : { ...prev, members: [...prev.members, blankMember()] }
    );
  };
  const removeMember = (i: number) => {
    setTeam((prev) =>
      prev.members.length <= ANIMATE.TEAM_SIZE_MIN - 1
        ? prev
        : { ...prev, members: prev.members.filter((_, idx) => idx !== i) }
    );
  };

  // ── Viewer field setter ──
  const setViewerField = (k: keyof ViewerDraft, v: string) => {
    setViewer((prev) => ({ ...prev, [k]: v }));
    if (viewerErrs[k]) setViewerErrs((prev) => ({ ...prev, [k]: "" }));
  };

  // ── Team submit (step 1) ──
  const submitDetails = async () => {
    if (busy) return;
    setFail("");
    if (!teamOpen) {
      setFail(teamCounts?.soldOut ? `All ${ANIMATE.MAX_TEAMS} team slots are filled.` : ANIMATE.REGISTRATIONS_CLOSED_NOTE);
      return;
    }
    const fieldErrs = validateTeam(team);
    setErrs(fieldErrs);
    if (Object.keys(fieldErrs).length > 0) {
      document.getElementById("animate-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setBusy(true);
    try {
      const data = await postJson("/api/animate/collect", { team: teamPayload(team) });
      setLeadId((data.leadId as string) ?? null);
      setSaved(true);
      requestAnimationFrame(() => {
        document.getElementById("animate-payment")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (e) {
      setFail((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const editDetails = () => {
    setSaved(false);
    setFail("");
    setPayFail("");
    document.getElementById("animate-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pickTeamShot = (f: File | undefined) => {
    setPayFail("");
    if (!f) { setShot(null); return; }
    if (!ALLOWED_TYPES.includes(f.type.toLowerCase())) { setPayFail("Screenshot must be JPG, PNG or WebP."); return; }
    if (f.size > MAX_FILE_BYTES || f.size <= 0) { setPayFail("Screenshot must be 5MB or smaller."); return; }
    setShot(f);
  };

  // ── Team submit (step 2) ──
  const submitRegistration = async () => {
    if (payBusy) return;
    setPayFail("");
    if (!teamOpen) {
      setPayFail(teamCounts?.soldOut ? `All ${ANIMATE.MAX_TEAMS} team slots are filled.` : ANIMATE.REGISTRATIONS_CLOSED_NOTE);
      return;
    }
    if (!saved) { setPayFail("Save your team details first."); return; }
    if (!shot) { setPayFail("Please upload your payment screenshot."); return; }
    if (!ticked) { setPayFail("Please tick “I have uploaded my payment screenshot” to continue."); return; }
    const ref = payRef.trim().toUpperCase();
    if (!PAYMENT_REF_RE.test(ref)) { setPayFail("Enter a valid UPI payment reference / UTR (6–40 characters)."); return; }

    setPayBusy(true);
    try {
      const dataBase64 = await fileToBase64(shot);
      const data = await postJson("/api/animate/submit", {
        team: teamPayload(team),
        paymentReference: ref,
        uploadedConfirmed: true,
        screenshot: { fileName: shot.name, mimeType: shot.type, dataBase64 },
      });
      const id = data.applicationId as string;
      if (!id) throw new Error("Invalid response from server. Please try again.");
      nav(`${ANIMATE.EVENT_PATH}/success?id=${encodeURIComponent(id)}`, { state: { teams: data.teams ?? null } });
    } catch (e) {
      setPayFail((e as Error).message);
    } finally {
      setPayBusy(false);
    }
  };

  // ── Audience submit ──
  const pickViewerShot = (f: File | undefined) => {
    setViewerFail("");
    if (!f) { setViewerShot(null); return; }
    if (!ALLOWED_TYPES.includes(f.type.toLowerCase())) { setViewerFail("Screenshot must be JPG, PNG or WebP."); return; }
    if (f.size > MAX_FILE_BYTES || f.size <= 0) { setViewerFail("Screenshot must be 5MB or smaller."); return; }
    setViewerShot(f);
  };

  const submitViewer = async () => {
    if (viewerBusy) return;
    setViewerFail("");
    if (!viewerOpen) {
      setViewerFail(viewerCounts?.soldOut ? ANIMATE.AUDIENCE_FULL_NOTE : ANIMATE.AUDIENCE_CLOSED_NOTE);
      return;
    }
    const fieldErrs = validateViewer(viewer);
    setViewerErrs(fieldErrs);
    if (Object.keys(fieldErrs).length > 0) {
      document.getElementById("audience-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (!viewerShot) { setViewerFail("Please upload your payment screenshot."); return; }
    if (!viewerTicked) { setViewerFail("Please tick “I have uploaded my payment screenshot” to continue."); return; }
    const ref = viewerPayRef.trim().toUpperCase();
    if (!PAYMENT_REF_RE.test(ref)) { setViewerFail("Enter a valid UPI payment reference / UTR (6–40 characters)."); return; }

    setViewerBusy(true);
    try {
      const dataBase64 = await fileToBase64(viewerShot);
      const data = await postJson("/api/animate/audience-submit", {
        viewer: viewerPayload(viewer),
        paymentReference: ref,
        uploadedConfirmed: true,
        screenshot: { fileName: viewerShot.name, mimeType: viewerShot.type, dataBase64 },
      });
      const id = data.audienceId as string;
      if (!id) throw new Error("Invalid response from server. Please try again.");
      nav(`${ANIMATE.EVENT_PATH}/audience/success?id=${encodeURIComponent(id)}`, { state: { viewers: data.viewers ?? null } });
    } catch (e) {
      setViewerFail((e as Error).message);
    } finally {
      setViewerBusy(false);
    }
  };

  const err = (k: string) => (errs[k] ? <p role="alert" className="mt-1.5 text-xs text-red-300">{errs[k]}</p> : null);
  const verr = (k: string) => (viewerErrs[k] ? <p role="alert" className="mt-1.5 text-xs text-red-300">{viewerErrs[k]}</p> : null);

  return (
    <Layout>
      <div className="animate">
        <section className="relative overflow-hidden bg-[#07040f] py-12 text-white md:py-16">
          <QuantumGrid />
          <QuantumParticles density={50} />

          <div className="container-site relative z-10 max-w-3xl">
            <button type="button" onClick={() => nav(ANIMATE.EVENT_PATH)} className="animate-btn-ghost !px-5 !py-2.5 text-xs">
              <ArrowLeft className="h-4 w-4" /> Back to Event
            </button>

            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-violet-300/30 bg-violet-300/10 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-violet-200">
              <Clapperboard className="h-4 w-4" /> EPISODE 03 · REGISTRATION
            </p>
            <h1 className="animate-h mt-4 font-display font-extrabold tracking-tight">Register for Animate &amp; Dominate</h1>
            <p className="mt-1.5 text-sm text-white/60">
              Theme: <span className="font-semibold text-violet-200">HUMANITY MEETS AI</span> · Two ways to join: compete as an animator team or attend as an audience viewer.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => document.getElementById("team-registration")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="animate-btn-primary w-full"
              >
                <Users className="h-4 w-4" /> Register a Team — ₹{ANIMATE.REGISTRATION_FEE}
              </button>
              <button
                type="button"
                onClick={() => document.getElementById("audience-registration")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="animate-btn-ghost w-full !border-violet-300/30 !text-violet-100"
              >
                <Ticket className="h-4 w-4" /> Join as Viewer — ₹{ANIMATE.VIEWER_FEE}
              </button>
            </div>

            {/* ═══════════════ SECTION 1 · ANIMATOR / TEAM ═══════════════ */}
            <div id="team-registration" className="mt-12 scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-300/15 text-violet-200 ring-1 ring-violet-300/30">
                  <Users className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-200/80">Section 1</p>
                  <h2 className="font-display text-2xl font-extrabold">Animator · Team Registration</h2>
                </div>
              </div>
              <p className="mt-2 text-sm text-white/60">
                {ANIMATE.TEAM_SIZE_MIN}–{ANIMATE.TEAM_SIZE_MAX} VIT-AP students · ₹{ANIMATE.REGISTRATION_FEE} per team · {ANIMATE.CHALLENGE_DAYS}-day challenge · ≤{ANIMATE.MAX_VIDEO_MINUTES} min video
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/30 bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-100">
                  <Users className="h-3.5 w-3.5" />
                  {teamCounts
                    ? `${teamCounts.registered}/${teamCounts.capacity} teams registered · ${teamCounts.teamsLeft} slots left`
                    : `${ANIMATE.MAX_TEAMS} teams only · first come, first served`}
                </span>
                {!teamOpen && (
                  <span role="status" className="rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
                    {teamCounts?.soldOut ? `🔒 REGISTRATION FULL` : "⏸️ Registration closed"}
                  </span>
                )}
              </div>

              <div className="mt-6 grid gap-6">
                {/* Step 1: team details */}
                <div id="animate-form" className="animate-glass scroll-mt-24 p-5 md:p-6">
                  <p className="animate-step flex items-center gap-2">
                    <UserRound className="h-4 w-4" /> Step 1 · Team Details
                  </p>

                  <div className="mt-4">
                    <label htmlFor="teamName" className="animate-label">Team Name</label>
                    <input
                      id="teamName"
                      value={team.teamName}
                      onChange={(e) => setTeamField("teamName", e.target.value)}
                      disabled={saved}
                      className={`animate-input ${errs.teamName ? "border-red-400/60" : ""}`}
                      placeholder="Pixel Prophets"
                    />
                    {err("teamName")}
                  </div>

                  {/* Leader */}
                  <div className="mt-5 rounded-2xl border border-violet-300/20 bg-violet-300/[0.04] p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-200/80">Team Leader</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="leaderName" className="animate-label">Full Name</label>
                        <input id="leaderName" value={team.leader.fullName} onChange={(e) => setLeader("fullName", e.target.value)} disabled={saved} className={`animate-input ${errs["leader.fullName"] ? "border-red-400/60" : ""}`} placeholder="Aarav Sharma" />
                        {err("leader.fullName")}
                      </div>
                      <div>
                        <label htmlFor="leaderReg" className="animate-label">VIT Registration Number</label>
                        <input id="leaderReg" value={team.leader.registrationNumber} onChange={(e) => setLeader("registrationNumber", e.target.value.toUpperCase())} disabled={saved} className={`animate-input font-mono ${errs["leader.registrationNumber"] ? "border-red-400/60" : ""}`} placeholder="24BCE1234" />
                        {err("leader.registrationNumber")}
                      </div>
                      <div>
                        <label htmlFor="leaderPhone" className="animate-label">Phone Number</label>
                        <input id="leaderPhone" inputMode="numeric" value={team.leader.phone} onChange={(e) => setLeader("phone", e.target.value)} disabled={saved} className={`animate-input ${errs["leader.phone"] ? "border-red-400/60" : ""}`} placeholder="98765 43210" />
                        {err("leader.phone")}
                      </div>
                      <div>
                        <label htmlFor="leaderEmail" className="animate-label">Email Address</label>
                        <input id="leaderEmail" type="email" value={team.leader.email} onChange={(e) => setLeader("email", e.target.value)} disabled={saved} className={`animate-input ${errs["leader.email"] ? "border-red-400/60" : ""}`} placeholder="name@vitap.ac.in" />
                        {err("leader.email")}
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="leaderExp" className="animate-label">Animation Experience</label>
                        <select id="leaderExp" value={team.leader.experience} onChange={(e) => setLeader("experience", e.target.value)} disabled={saved} className={`animate-input ${errs["leader.experience"] ? "border-red-400/60" : ""}`}>
                          <option value="">Select experience</option>
                          {EXPERIENCE_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                        </select>
                        {err("leader.experience")}
                      </div>
                    </div>
                  </div>

                  {/* Members */}
                  {team.members.map((m, i) => (
                    <div key={i} className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">Member {i + 2}</p>
                        {team.members.length > ANIMATE.TEAM_SIZE_MIN - 1 && !saved && (
                          <button type="button" onClick={() => removeMember(i)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 hover:underline">
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        )}
                      </div>
                      <div className="mt-3 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`m${i}Name`} className="animate-label">Full Name</label>
                          <input id={`m${i}Name`} value={m.fullName} onChange={(e) => setMember(i, "fullName", e.target.value)} disabled={saved} className={`animate-input ${errs[`m${i}.fullName`] ? "border-red-400/60" : ""}`} placeholder="Member full name" />
                          {err(`m${i}.fullName`)}
                        </div>
                        <div>
                          <label htmlFor={`m${i}Reg`} className="animate-label">VIT Registration Number</label>
                          <input id={`m${i}Reg`} value={m.registrationNumber} onChange={(e) => setMember(i, "registrationNumber", e.target.value.toUpperCase())} disabled={saved} className={`animate-input font-mono ${errs[`m${i}.registrationNumber`] ? "border-red-400/60" : ""}`} placeholder="24BCE1235" />
                          {err(`m${i}.registrationNumber`)}
                        </div>
                        <div>
                          <label htmlFor={`m${i}Phone`} className="animate-label">Phone Number</label>
                          <input id={`m${i}Phone`} inputMode="numeric" value={m.phone} onChange={(e) => setMember(i, "phone", e.target.value)} disabled={saved} className={`animate-input ${errs[`m${i}.phone`] ? "border-red-400/60" : ""}`} placeholder="98765 43211" />
                          {err(`m${i}.phone`)}
                        </div>
                        <div>
                          <label htmlFor={`m${i}Email`} className="animate-label">Email Address</label>
                          <input id={`m${i}Email`} type="email" value={m.email} onChange={(e) => setMember(i, "email", e.target.value)} disabled={saved} className={`animate-input ${errs[`m${i}.email`] ? "border-red-400/60" : ""}`} placeholder="name@vitap.ac.in" />
                          {err(`m${i}.email`)}
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor={`m${i}Exp`} className="animate-label">Animation Experience</label>
                          <select id={`m${i}Exp`} value={m.experience} onChange={(e) => setMember(i, "experience", e.target.value)} disabled={saved} className={`animate-input ${errs[`m${i}.experience`] ? "border-red-400/60" : ""}`}>
                            <option value="">Select experience</option>
                            {EXPERIENCE_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                          </select>
                          {err(`m${i}.experience`)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {team.members.length < ANIMATE.TEAM_SIZE_MAX - 1 && !saved && (
                    <button type="button" onClick={addMember} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-200 hover:underline">
                      <Plus className="h-4 w-4" /> Add a 4th member (optional)
                    </button>
                  )}
                  {err("members")}
                  {err("uniqueRegs")}

                  <div className="mt-4">
                    <label htmlFor="expNotes" className="animate-label">Team Animation Experience &amp; Tools (optional)</label>
                    <textarea id="expNotes" rows={3} value={team.experienceNotes} onChange={(e) => setTeamField("experienceNotes", e.target.value)} disabled={saved} className={`animate-input ${errs.experienceNotes ? "border-red-400/60" : ""}`} placeholder="Software you use (Blender, After Effects, Procreate…), past projects, AI tools planned…" />
                    {err("experienceNotes")}
                  </div>

                  {fail && <p role="alert" className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{fail}</p>}

                  {!saved ? (
                    <button type="button" onClick={submitDetails} disabled={busy || !teamOpen} className="animate-btn-primary group mt-5 w-full disabled:opacity-60">
                      {busy ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /><span>Saving Details…</span></>
                      ) : (
                        <><Zap className="h-4 w-4 transition-transform group-hover:scale-110" /><span>SAVE TEAM DETAILS &amp; CONTINUE</span></>
                      )}
                    </button>
                  ) : (
                    <div className="mt-4 rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-sm">
                      <p className="flex items-center gap-1.5 font-semibold text-emerald-200">
                        <CheckCircle2 className="h-4 w-4" /> Team details saved successfully
                        {leadId && <span className="font-mono text-xs text-emerald-200/70">· {leadId}</span>}
                      </p>
                      <button type="button" onClick={editDetails} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200 underline-offset-4 hover:underline">
                        <Pencil className="h-3.5 w-3.5" /> Edit details
                      </button>
                    </div>
                  )}
                </div>

                {/* Step 2: payment + screenshot */}
                <div id="animate-payment" className="animate-glass scroll-mt-24 p-6" aria-live="polite">
                  <p className="animate-step flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4" /> Step 2 · Team Fee &amp; Payment
                  </p>

                  <div className="mt-4 rounded-2xl border border-violet-300/20 bg-black/30 p-5">
                    <div className="flex items-center justify-between text-sm text-white/60">
                      <span>Animate &amp; Dominate 2026 · 1 Team</span>
                      <span className="font-mono">₹{ANIMATE.REGISTRATION_FEE}</span>
                    </div>
                    <div className="my-3 h-px bg-white/10" />
                    <div className="flex items-end justify-between">
                      <span className="text-sm font-semibold text-white/80">Total</span>
                      <motion.span initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="font-display text-4xl font-extrabold bg-gradient-to-r from-violet-200 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
                        ₹{ANIMATE.REGISTRATION_FEE}
                      </motion.span>
                    </div>
                    <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-[#140b2a] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="w-full text-xs leading-relaxed text-white/60">
                        <p className="flex items-center gap-1.5 font-semibold text-white/80"><QrCode className="h-3.5 w-3.5" /> Scan to pay via any UPI app</p>
                        <p className="mt-2">UPI ID: <span className="font-mono text-violet-200 select-all">{ANIMATE.UPI_ID}</span></p>
                        <p>Payee: <span className="font-semibold text-white/80">{ANIMATE.UPI_PAYEE}</span></p>
                        <p>Note: <span className="text-white/80">{ANIMATE.UPI_NOTE} · Team</span></p>
                      </div>
                      <UpiQr uri={teamUri} alt="UPI QR code to pay the ₹200 team registration fee" size={150} />
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-white/80">
                      <BadgeCheck className="h-4 w-4 text-violet-300" /> What happens next
                    </p>
                    <p className="mt-1 leading-relaxed text-white/55">
                      {saved
                        ? "Upload your payment screenshot below, tick the confirmation and submit. Your team status stays PENDING until we verify the payment. After approval, your Team ID and a dedicated Google Drive submission folder are generated — the organisers email them to the team leader."
                        : "Save your team details above first. After successful submission, the payment step opens here."}
                    </p>
                  </div>

                  <div className="mt-4">
                    <ScreenshotPicker id="screenshot" shot={shot} disabled={!teamOpen || payBusy} onPick={pickTeamShot} />
                  </div>

                  <div className="mt-4">
                    <label htmlFor="payRef" className="animate-label">UPI Payment Reference / UTR</label>
                    <input
                      id="payRef"
                      value={payRef}
                      onChange={(e) => { setPayRef(e.target.value.toUpperCase()); if (payFail) setPayFail(""); }}
                      disabled={!teamOpen || payBusy}
                      className="animate-input font-mono"
                      placeholder="e.g. 4312XXXXXXXX or UPI transaction ID"
                      autoComplete="off"
                    />
                    <p className="mt-1 text-xs text-white/45">Found in your UPI app under the payment details.</p>
                  </div>

                  <label className={`mt-3 flex cursor-pointer items-start gap-2.5 text-sm ${!teamOpen ? "cursor-not-allowed opacity-50" : "text-white/75"}`}>
                    <input type="checkbox" checked={ticked} disabled={!teamOpen || payBusy} onChange={(e) => setTicked(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-violet-300" />
                    <span>I have uploaded my payment screenshot and confirm the team details are correct</span>
                  </label>

                  {payFail && <p role="alert" className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{payFail}</p>}

                  <button
                    type="button"
                    onClick={submitRegistration}
                    disabled={!teamOpen || !saved || !shot || !ticked || payBusy}
                    title={!teamOpen ? ANIMATE.REGISTRATIONS_CLOSED_NOTE : !saved ? "Save team details first" : !shot || !ticked ? "Upload screenshot + tick confirmation" : "Submit registration"}
                    className="animate-btn-primary group mt-5 w-full disabled:opacity-60"
                  >
                    {payBusy ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /><span>Submitting…</span></>
                    ) : (
                      <><Zap className="h-4 w-4 transition-transform group-hover:scale-110" /><span>SUBMIT TEAM REGISTRATION — ₹{ANIMATE.REGISTRATION_FEE}</span></>
                    )}
                  </button>

                  <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-white/45">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                    Manual UPI verification · Limited to {ANIMATE.MAX_TEAMS} teams · Confirmed only after we verify your screenshot.
                  </p>
                </div>
              </div>
            </div>

            {/* ═══════════════ SECTION 2 · AUDIENCE / VIEWER ═══════════════ */}
            <div id="audience-registration" className="mt-14 scroll-mt-24 border-t border-white/10 pt-10">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-300/15 text-amber-200 ring-1 ring-amber-300/30">
                  <Ticket className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-200/80">Section 2</p>
                  <h2 className="font-display text-2xl font-extrabold">Audience · Viewer Registration</h2>
                </div>
              </div>
              <p className="mt-2 text-sm text-white/60">{ANIMATE.AUDIENCE_DESCRIPTION}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-100">
                  <Ticket className="h-3.5 w-3.5" />
                  {viewerCounts
                    ? `${viewerCounts.registered}/${viewerCounts.capacity} seats booked · ${viewerCounts.seatsLeft} left`
                    : `${ANIMATE.MAX_VIEWERS} seats only · first come, first served`}
                </span>
                {!viewerOpen && (
                  <span role="status" className="rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
                    {viewerCounts?.soldOut ? "🔒 REGISTRATION FULL" : "⏸️ Registration closed"}
                  </span>
                )}
              </div>

              <div id="audience-form" className="animate-glass mt-6 scroll-mt-24 p-5 md:p-6">
                <p className="animate-step flex items-center gap-2">
                  <UserRound className="h-4 w-4" /> Viewer Details
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="vName" className="animate-label">Full Name</label>
                    <input id="vName" value={viewer.fullName} onChange={(e) => setViewerField("fullName", e.target.value)} className={`animate-input ${viewerErrs.fullName ? "border-red-400/60" : ""}`} placeholder="Aarav Sharma" />
                    {verr("fullName")}
                  </div>
                  <div>
                    <label htmlFor="vReg" className="animate-label">VIT Registration Number</label>
                    <input id="vReg" value={viewer.registrationNumber} onChange={(e) => setViewerField("registrationNumber", e.target.value.toUpperCase())} className={`animate-input font-mono ${viewerErrs.registrationNumber ? "border-red-400/60" : ""}`} placeholder="24BCE1234" />
                    {verr("registrationNumber")}
                  </div>
                  <div>
                    <label htmlFor="vBranch" className="animate-label">Branch</label>
                    <input id="vBranch" value={viewer.branch} onChange={(e) => setViewerField("branch", e.target.value)} className={`animate-input ${viewerErrs.branch ? "border-red-400/60" : ""}`} placeholder="CSE / ECE / Mechanical…" />
                    {verr("branch")}
                  </div>
                  <div>
                    <label htmlFor="vYear" className="animate-label">Year of Study</label>
                    <select id="vYear" value={viewer.year} onChange={(e) => setViewerField("year", e.target.value)} className={`animate-input ${viewerErrs.year ? "border-red-400/60" : ""}`}>
                      <option value="">Select year</option>
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                    {verr("year")}
                  </div>
                  <div>
                    <label htmlFor="vEmail" className="animate-label">Email Address</label>
                    <input id="vEmail" type="email" value={viewer.email} onChange={(e) => setViewerField("email", e.target.value)} className={`animate-input ${viewerErrs.email ? "border-red-400/60" : ""}`} placeholder="name@vitap.ac.in" />
                    {verr("email")}
                  </div>
                  <div>
                    <label htmlFor="vPhone" className="animate-label">Phone Number</label>
                    <input id="vPhone" inputMode="numeric" value={viewer.phone} onChange={(e) => setViewerField("phone", e.target.value)} className={`animate-input ${viewerErrs.phone ? "border-red-400/60" : ""}`} placeholder="98765 43210" />
                    {verr("phone")}
                  </div>
                </div>

                {/* Audience payment */}
                <div className="mt-5 rounded-2xl border border-amber-300/20 bg-black/30 p-5">
                  <div className="flex items-center justify-between text-sm text-white/60">
                    <span>Animate &amp; Dominate 2026 · Audience Pass</span>
                    <span className="font-mono">₹{ANIMATE.VIEWER_FEE}</span>
                  </div>
                  <div className="my-3 h-px bg-white/10" />
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-semibold text-white/80">Total</span>
                    <motion.span initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="font-display text-4xl font-extrabold bg-gradient-to-r from-amber-200 via-fuchsia-200 to-violet-200 bg-clip-text text-transparent">
                      ₹{ANIMATE.VIEWER_FEE}
                    </motion.span>
                  </div>
                  <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-[#140b2a] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full text-xs leading-relaxed text-white/60">
                      <p className="flex items-center gap-1.5 font-semibold text-white/80"><QrCode className="h-3.5 w-3.5" /> Scan to pay via any UPI app</p>
                      <p className="mt-2">UPI ID: <span className="font-mono text-amber-200 select-all">{ANIMATE.UPI_ID}</span></p>
                      <p>Payee: <span className="font-semibold text-white/80">{ANIMATE.UPI_PAYEE}</span></p>
                      <p>Note: <span className="text-white/80">{ANIMATE.UPI_NOTE} · Audience</span></p>
                    </div>
                    <UpiQr uri={viewerUri} alt="UPI QR code to pay the ₹50 audience pass fee" size={150} />
                  </div>
                </div>

                <div className="mt-4">
                  <ScreenshotPicker id="vScreenshot" shot={viewerShot} disabled={!viewerOpen || viewerBusy} onPick={pickViewerShot} />
                </div>

                <div className="mt-4">
                  <label htmlFor="vPayRef" className="animate-label">UPI Payment Reference / UTR</label>
                  <input
                    id="vPayRef"
                    value={viewerPayRef}
                    onChange={(e) => { setViewerPayRef(e.target.value.toUpperCase()); if (viewerFail) setViewerFail(""); }}
                    disabled={!viewerOpen || viewerBusy}
                    className="animate-input font-mono"
                    placeholder="e.g. 4312XXXXXXXX or UPI transaction ID"
                    autoComplete="off"
                  />
                  <p className="mt-1 text-xs text-white/45">Found in your UPI app under the payment details.</p>
                </div>

                <label className={`mt-3 flex cursor-pointer items-start gap-2.5 text-sm ${!viewerOpen ? "cursor-not-allowed opacity-50" : "text-white/75"}`}>
                  <input type="checkbox" checked={viewerTicked} disabled={!viewerOpen || viewerBusy} onChange={(e) => setViewerTicked(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber-300" />
                  <span>I have uploaded my payment screenshot and confirm my details are correct</span>
                </label>

                {viewerFail && <p role="alert" className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{viewerFail}</p>}

                <button
                  type="button"
                  onClick={submitViewer}
                  disabled={!viewerOpen || !viewerShot || !viewerTicked || viewerBusy}
                  title={!viewerOpen ? ANIMATE.AUDIENCE_CLOSED_NOTE : !viewerShot || !viewerTicked ? "Upload screenshot + tick confirmation" : "Register as viewer"}
                  className="animate-btn-primary group mt-5 w-full disabled:opacity-60"
                >
                  {viewerBusy ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /><span>Submitting…</span></>
                  ) : (
                    <><Ticket className="h-4 w-4 transition-transform group-hover:scale-110" /><span>REGISTER AS VIEWER — ₹{ANIMATE.VIEWER_FEE}</span></>
                  )}
                </button>

                <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-white/45">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  Manual UPI verification · Limited to {ANIMATE.MAX_VIEWERS} viewers · You receive a unique Audience ID · Confirmed only after we verify your screenshot.
                </p>
              </div>
            </div>

            <div className="mt-10">
              <SuccessBadge text="Need help? Contact the SciSpace student coordinators listed on the event page." />
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
