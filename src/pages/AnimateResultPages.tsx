import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CheckCircle2, ExternalLink, FolderOpen, Loader2, Printer,
  RefreshCw, Ticket, Users, XCircle,
} from "lucide-react";
import { Layout } from "../components/Layout";
import { ANIMATE } from "../config/animate";
import { QuantumGrid, QuantumParticles } from "../components/qconnect/QuantumBackdrop";

const base = ANIMATE.EVENT_PATH;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Layout>
      <div className="animate">
        <section className="relative overflow-hidden bg-[#07040f] py-14 text-white md:py-20">
          <QuantumGrid />
          <QuantumParticles density={45} />
          <div className="container-site relative z-10 max-w-2xl text-center">{children}</div>
        </section>
      </div>
    </Layout>
  );
}

interface TeamStatus {
  applicationId: string;
  teamName: string;
  totalAmount: number;
  paymentStatus: string;
  teamStatus: string;
  teamId: string;
  driveFolderUrl: string;
}

export function AnimateSuccessPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const id = params.get("id") ?? "";

  const navTeams = (location.state as { teams?: { teamsLeft?: number; registered?: number; capacity?: number } } | null)?.teams;
  const [teams, setTeams] = useState<{ teamsLeft: number; registered: number; capacity: number } | null>(
    typeof navTeams?.teamsLeft === "number"
      ? { teamsLeft: navTeams.teamsLeft, registered: navTeams.registered ?? 0, capacity: navTeams.capacity ?? ANIMATE.MAX_TEAMS }
      : null
  );
  const [data, setData] = useState<TeamStatus | null>(null);
  const [err, setErr] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollCount = useRef(0);
  const MAX_POLLS = 10;

  const fetchStatus = async () => {
    if (!id) { setErr("Missing application ID."); return; }
    try {
      const r = await fetch(`/api/animate/status?id=${encodeURIComponent(id)}`);
      const j: TeamStatus & { error?: string } = await r.json();
      if (!r.ok) throw new Error(j.error || "Application not found.");
      setData(j);
      if (["CONFIRMED", "REJECTED"].includes(j.teamStatus) && pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    } catch (e) {
      setErr((e as Error).message);
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    }
  };

  const fetchTeams = async () => {
    try {
      const r = await fetch("/api/animate/teams?fresh=1", { cache: "no-store" });
      const j = await r.json();
      if (r.ok && typeof j.teamsLeft === "number") {
        setTeams({ teamsLeft: j.teamsLeft, registered: j.registered ?? 0, capacity: j.capacity ?? ANIMATE.MAX_TEAMS });
      }
    } catch { /* keep last known */ }
  };

  useEffect(() => {
    fetchStatus();
    if (!navTeams || typeof navTeams.teamsLeft !== "number") fetchTeams();
    const teamsTimer = setInterval(fetchTeams, 12_000);
    pollRef.current = setInterval(() => {
      pollCount.current += 1;
      if (pollCount.current >= MAX_POLLS) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        return;
      }
      fetchStatus();
    }, 4000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); clearInterval(teamsTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (err) {
    return (
      <Shell>
        <div className="animate-glass p-8">
          <XCircle className="mx-auto h-10 w-10 text-red-300" />
          <h1 className="mt-3 font-display text-2xl font-bold">Application not found</h1>
          <p className="mt-2 text-sm text-white/60">{err}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={`${base}/register`} className="animate-btn-primary">Register a Team</Link>
            <Link to={base} className="animate-btn-ghost">Back to Event</Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <div className="animate-glass p-10">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="mx-auto mb-5 h-12 w-12">
            <Loader2 className="h-12 w-12 text-violet-300" />
          </motion.div>
          <h1 className="font-display text-2xl font-bold">Loading registration status…</h1>
          <p className="mt-2 text-sm text-white/60">Please wait while we fetch your team application.</p>
          {id && <p className="mt-3 font-mono text-xs text-violet-200/70">Application ID: {id}</p>}
          <button type="button" onClick={() => { pollCount.current = 0; fetchStatus(); }} className="animate-btn-ghost mt-5">
            <RefreshCw className="h-4 w-4" /> Refresh Status
          </button>
        </div>
      </Shell>
    );
  }

  if (data.teamStatus === "REJECTED") {
    return (
      <Shell>
        <div className="animate-glass p-8">
          <XCircle className="mx-auto h-12 w-12 text-red-300" />
          <h1 className="mt-3 font-display text-2xl font-bold">Application Not Approved</h1>
          <p className="mt-2 text-sm text-white/60">
            Your team application was not approved. If you believe this is a mistake or need help with your payment, contact the SciSpace organising team.
          </p>
          <p className="mt-2 font-mono text-xs text-white/40">Application ID: {data.applicationId}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={base} className="animate-btn-ghost">Back to Event</Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (data.teamStatus === "CONFIRMED") {
    const folder = data.driveFolderUrl;
    return (
      <Shell>
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55 }}
          className="animate-glass p-7 md:p-10"
        >
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-300 drop-shadow-[0_0_20px_rgba(52,211,153,0.6)]" />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-200/90">
            Approved · Team ID Generated
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold md:text-4xl">🎉 {data.teamName} is in!</h1>
          <p className="mt-1.5 text-sm text-white/60">
            Your team is confirmed for Animate &amp; Dominate 2026. Use the Team ID and Drive folder below to submit your final film.
          </p>

          <dl className="mx-auto mt-7 w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left text-sm">
            {[
              ["Event", "Animate & Dominate 2026"],
              ["Team", data.teamName],
              ["Application ID", data.applicationId],
              ["Team ID", data.teamId],
              ["Amount Paid", `₹${data.totalAmount}`],
              ["Payment Status", "PAID ✅"],
              ["Registration Status", "CONFIRMED ✅"],
            ].map(([label, value], i) => (
              <div key={label} className={`flex justify-between gap-4 px-5 py-3 ${i % 2 === 0 ? "bg-white/[0.03]" : ""}`}>
                <dt className="shrink-0 text-white/50">{label}</dt>
                <dd className={`text-right font-semibold ${label === "Team ID" || label === "Application ID" ? "font-mono text-violet-100" : "text-white"}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mx-auto mt-5 w-full max-w-md rounded-2xl border border-violet-300/25 bg-violet-300/10 p-5 text-left">
            <p className="flex items-center gap-2 text-sm font-semibold text-violet-100">
              <FolderOpen className="h-4 w-4" /> Your dedicated Drive submission folder
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              Upload your final MP4, synopsis and credits here. The folder is named with your Team ID and is accessible to the SciSpace organising team.
            </p>
            {folder ? (
              <a href={folder} target="_blank" rel="noopener noreferrer" className="animate-btn-primary mt-3 w-full">
                Open Drive Folder <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <p className="mt-3 rounded-lg border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                Your folder link will appear here shortly. The organisers will also email it to the team leader.
              </p>
            )}
            <p className="mt-3 break-all font-mono text-[11px] text-violet-200/70">Team ID: {data.teamId}</p>
          </div>

          <div className="mx-auto mt-4 w-full max-w-md rounded-2xl border border-white/10 bg-black/30 p-5 text-left">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Submission checklist</p>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-white/65">
              {ANIMATE.SUBMISSION_FILES.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
                  {f}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-white/45">
              Maximum video length: {ANIMATE.MAX_VIDEO_MINUTES} minutes. Theme: {ANIMATE.TAGLINE}. Only the team leader needs to upload.
            </p>
          </div>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={() => window.print()} className="animate-btn-primary">
              <Printer className="h-4 w-4" /> Save / Print Reference
            </button>
            <Link to={base} className="animate-btn-ghost">Back to Event</Link>
          </div>
        </motion.div>
      </Shell>
    );
  }

  // PENDING — awaiting manual verification
  return (
    <Shell>
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55 }}
        className="animate-glass p-7 md:p-10"
      >
        <CheckCircle2 className="mx-auto h-14 w-14 text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.5)]" />
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-200/90">
          Submitted — Pending Verification
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold md:text-4xl">🎬 Team Registration Received!</h1>
        <p className="mt-1.5 text-sm text-white/60">
          Your team details and payment screenshot are in. Status: PENDING.
          {teams !== null && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-violet-300/30 bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-100">
              <Users className="h-3.5 w-3.5" /> {teams.registered}/{teams.capacity} teams registered · {teams.teamsLeft} slots left
            </span>
          )}
        </p>

        <dl className="mx-auto mt-7 w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left text-sm">
          {[
            ["Event", "Animate & Dominate 2026"],
            ["Team", data.teamName],
            ["Application ID", data.applicationId],
            ["Amount", `₹${data.totalAmount}`],
            ["Payment Status", "PENDING"],
            ["Team Status", "PENDING"],
            ["Team ID", "Generated after approval"],
          ].map(([label, value], i) => (
            <div key={label} className={`flex justify-between gap-4 px-5 py-3 ${i % 2 === 0 ? "bg-white/[0.03]" : ""}`}>
              <dt className="shrink-0 text-white/50">{label}</dt>
              <dd className={`text-right font-semibold ${label === "Application ID" ? "font-mono text-violet-100" : "text-white"}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-5 text-sm text-white/60">
          We manually verify every payment screenshot. Once approved, we generate a unique Team ID and a dedicated Google Drive folder, then email the submission link and instructions to the team leader. You can also refresh this page later to see them.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => window.print()} className="animate-btn-primary">
            <Printer className="h-4 w-4" /> Save / Print Reference
          </button>
          <Link to={base} className="animate-btn-ghost">Back to Event</Link>
        </div>
      </motion.div>
    </Shell>
  );
}

export function AnimateFailurePage() {
  return (
    <Shell>
      <div className="animate-glass p-8">
        <XCircle className="mx-auto h-12 w-12 text-red-300" />
        <h1 className="mt-3 font-display text-2xl font-bold">Submission Not Found</h1>
        <p className="mt-2 text-sm text-white/60">
          Your team application could not be found. Your status is <strong className="text-white">not</strong> confirmed.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to={`${base}/register`} className="animate-btn-primary">Try Again</Link>
          <Link to={base} className="animate-btn-ghost">Back to Event</Link>
        </div>
      </div>
    </Shell>
  );
}

interface AudienceStatus {
  audienceId: string;
  fullName: string;
  totalAmount: number;
  paymentStatus: string;
  audienceStatus: string;
}

export function AnimateAudienceSuccessPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const id = params.get("id") ?? "";

  const navViewers = (location.state as { viewers?: { seatsLeft?: number; registered?: number; capacity?: number } } | null)?.viewers;
  const [viewers, setViewers] = useState<{ seatsLeft: number; registered: number; capacity: number } | null>(
    typeof navViewers?.seatsLeft === "number"
      ? { seatsLeft: navViewers.seatsLeft, registered: navViewers.registered ?? 0, capacity: navViewers.capacity ?? ANIMATE.MAX_VIEWERS }
      : null
  );
  const [data, setData] = useState<AudienceStatus | null>(null);
  const [err, setErr] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollCount = useRef(0);
  const MAX_POLLS = 10;

  const fetchStatus = async () => {
    if (!id) { setErr("Missing audience ID."); return; }
    try {
      const r = await fetch(`/api/animate/audience-status?id=${encodeURIComponent(id)}`);
      const j: AudienceStatus & { error?: string } = await r.json();
      if (!r.ok) throw new Error(j.error || "Audience registration not found.");
      setData(j);
      if (["CONFIRMED", "REJECTED"].includes(j.audienceStatus) && pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    } catch (e) {
      setErr((e as Error).message);
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    }
  };

  const fetchViewers = async () => {
    try {
      const r = await fetch("/api/animate/viewers?fresh=1", { cache: "no-store" });
      const j = await r.json();
      if (r.ok && typeof j.seatsLeft === "number") {
        setViewers({ seatsLeft: j.seatsLeft, registered: j.registered ?? 0, capacity: j.capacity ?? ANIMATE.MAX_VIEWERS });
      }
    } catch { /* keep last known */ }
  };

  useEffect(() => {
    fetchStatus();
    if (!navViewers || typeof navViewers.seatsLeft !== "number") fetchViewers();
    const viewersTimer = setInterval(fetchViewers, 12_000);
    pollRef.current = setInterval(() => {
      pollCount.current += 1;
      if (pollCount.current >= MAX_POLLS) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        return;
      }
      fetchStatus();
    }, 4000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); clearInterval(viewersTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (err) {
    return (
      <Shell>
        <div className="animate-glass p-8">
          <XCircle className="mx-auto h-10 w-10 text-red-300" />
          <h1 className="mt-3 font-display text-2xl font-bold">Audience Registration Not Found</h1>
          <p className="mt-2 text-sm text-white/60">{err}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={`${base}/register`} className="animate-btn-primary">Register as Viewer</Link>
            <Link to={base} className="animate-btn-ghost">Back to Event</Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <div className="animate-glass p-10">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="mx-auto mb-5 h-12 w-12">
            <Loader2 className="h-12 w-12 text-amber-300" />
          </motion.div>
          <h1 className="font-display text-2xl font-bold">Loading your audience pass…</h1>
          <p className="mt-2 text-sm text-white/60">Please wait while we fetch your viewer registration.</p>
          {id && <p className="mt-3 font-mono text-xs text-amber-200/70">Audience ID: {id}</p>}
          <button type="button" onClick={() => { pollCount.current = 0; fetchStatus(); }} className="animate-btn-ghost mt-5">
            <RefreshCw className="h-4 w-4" /> Refresh Status
          </button>
        </div>
      </Shell>
    );
  }

  if (data.audienceStatus === "REJECTED") {
    return (
      <Shell>
        <div className="animate-glass p-8">
          <XCircle className="mx-auto h-12 w-12 text-red-300" />
          <h1 className="mt-3 font-display text-2xl font-bold">Audience Pass Not Approved</h1>
          <p className="mt-2 text-sm text-white/60">
            Your audience registration was not approved. If you believe this is a mistake or need help with your payment, contact the SciSpace organising team.
          </p>
          <p className="mt-2 font-mono text-xs text-white/40">Audience ID: {data.audienceId}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={base} className="animate-btn-ghost">Back to Event</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const confirmed = data.audienceStatus === "CONFIRMED";

  return (
    <Shell>
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55 }}
        className="animate-glass p-7 md:p-10"
      >
        <CheckCircle2 className={`mx-auto h-14 w-14 ${confirmed ? "text-emerald-300 drop-shadow-[0_0_20px_rgba(52,211,153,0.6)]" : "text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.5)]"}`} />
        <p className={`mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] ${confirmed ? "text-emerald-200/90" : "text-amber-200/90"}`}>
          {confirmed ? "Approved · Audience Pass Confirmed" : "Submitted · Pending Verification"}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold md:text-4xl">
          {confirmed ? "🎟️ Your audience pass is confirmed!" : "🎟️ Audience Registration Received!"}
        </h1>
        <p className="mt-1.5 text-sm text-white/60">
          {confirmed
            ? "Your payment is verified. Keep your Audience ID handy for entry to the Animate & Dominate 2026 showcase."
            : "Your details and payment screenshot are in. Status: PENDING. We manually verify every payment."}
          {viewers !== null && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-100">
              <Ticket className="h-3.5 w-3.5" /> {viewers.registered}/{viewers.capacity} seats booked · {viewers.seatsLeft} left
            </span>
          )}
        </p>

        <dl className="mx-auto mt-7 w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left text-sm">
          {[
            ["Event", "Animate & Dominate 2026"],
            ["Name", data.fullName || "—"],
            ["Audience ID", data.audienceId],
            ["Amount", `₹${data.totalAmount}`],
            ["Payment Status", confirmed ? "PAID ✅" : "PENDING"],
            ["Registration Status", confirmed ? "CONFIRMED ✅" : "PENDING"],
          ].map(([label, value], i) => (
            <div key={label} className={`flex justify-between gap-4 px-5 py-3 ${i % 2 === 0 ? "bg-white/[0.03]" : ""}`}>
              <dt className="shrink-0 text-white/50">{label}</dt>
              <dd className={`text-right font-semibold ${label === "Audience ID" ? "font-mono text-amber-100" : "text-white"}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mx-auto mt-5 w-full max-w-md rounded-2xl border border-amber-300/25 bg-amber-300/10 p-5 text-left">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-100">
            <Ticket className="h-4 w-4" /> Your unique Audience ID
          </p>
          <p className="mt-2 break-all font-mono text-lg font-bold text-amber-100">{data.audienceId}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            {confirmed
              ? "Show this Audience ID at the venue for entry. Please carry a valid VIT-AP student ID as well."
              : "Once your payment is verified, this pass becomes CONFIRMED. Refresh this page later to see the updated status."}
          </p>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => window.print()} className="animate-btn-primary">
            <Printer className="h-4 w-4" /> Save / Print Audience Pass
          </button>
          <Link to={base} className="animate-btn-ghost">Back to Event</Link>
        </div>
      </motion.div>
    </Shell>
  );
}
