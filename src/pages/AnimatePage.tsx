import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, Clapperboard,
  Clock, Film, IndianRupee, Sparkles, Trophy, Users, Wand2,
} from "lucide-react";
import { Layout } from "../components/Layout";
import { Reveal } from "../components/Reveal";
import { ANIMATE, isAnimatorRegistrationOpen, isAudienceRegistrationOpen } from "../config/animate";
import { QuantumGrid, QuantumParticles } from "../components/qconnect/QuantumBackdrop";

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

export function AnimatePage() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<TeamCounts | null>(null);
  const [viewerCounts, setViewerCounts] = useState<ViewerCounts | null>(null);
  const open = isAnimatorRegistrationOpen();
  const audienceOpen = isAudienceRegistrationOpen();

  useEffect(() => {
    let cancelled = false;
    const loadTeams = async () => {
      try {
        const r = await fetch("/api/animate/teams?fresh=1", { cache: "no-store" });
        const j = await r.json();
        if (!cancelled && r.ok && typeof j.teamsLeft === "number") {
          setCounts({
            teamsLeft: j.teamsLeft,
            registered: j.registered ?? 0,
            capacity: j.capacity ?? ANIMATE.MAX_TEAMS,
            soldOut: Boolean(j.soldOut),
          });
        }
      } catch { /* keep static copy */ }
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
      } catch { /* keep static copy */ }
    };
    const load = () => { loadTeams(); loadViewers(); };
    load();
    const t = setInterval(load, 15_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { cancelled = true; clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, []);

  const isFull = counts?.soldOut ?? false;
  const registrationLive = open && !isFull;
  const viewerFull = viewerCounts?.soldOut ?? false;
  const viewerLive = audienceOpen && !viewerFull;

  const chips = [
    { icon: Users, label: `${ANIMATE.TEAM_SIZE_MIN}–${ANIMATE.TEAM_SIZE_MAX} students` },
    { icon: CalendarDays, label: `${ANIMATE.CHALLENGE_DAYS}-day challenge` },
    { icon: Clock, label: `≤ ${ANIMATE.MAX_VIDEO_MINUTES} min video` },
    { icon: Users, label: `${ANIMATE.MAX_TEAMS} teams only` },
    { icon: IndianRupee, label: `₹${ANIMATE.PRIZE_POOL.toLocaleString("en-IN")} prize pool` },
  ];

  return (
    <Layout>
      <div className="animate">
        <section className="relative overflow-hidden bg-[#07040f] text-white">
          <QuantumGrid />
          <QuantumParticles density={70} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(760px 380px at 12% -5%, rgba(139,92,246,0.28), transparent 60%), radial-gradient(680px 320px at 92% 8%, rgba(253,128,44,0.18), transparent 60%), radial-gradient(900px 420px at 50% 120%, rgba(34,211,238,0.14), transparent 62%)",
            }}
          />
          <div className="container-site relative z-10 py-12 md:py-20">
            <button type="button" onClick={() => navigate("/events")} className="animate-btn-ghost !px-5 !py-2.5 text-xs">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Events
            </button>

            <div className="mt-6 grid items-start gap-6 md:gap-8 lg:grid-cols-2">
              {/* LEFT — CSS poster art + registration status */}
              <div className="grid content-start gap-5 lg:sticky lg:top-24">
                <Reveal delay={0.1}>
                  <figure className="animate-glass overflow-hidden p-4">
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0518] p-6 sm:p-8">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-[0.07]"
                        style={{
                          backgroundImage:
                            "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
                          backgroundSize: "44px 44px",
                        }}
                      />
                      <motion.div
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="relative aspect-[4/5] flex flex-col items-center justify-center gap-4 text-center"
                      >
                        <span className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-violet-400/30 to-fuchsia-400/10 ring-1 ring-violet-300/30">
                          <Film className="h-10 w-10 text-violet-200" aria-hidden="true" />
                        </span>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-violet-200/80">
                          SciSpace Research Club · Episode 03
                        </p>
                        <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                          HUMANITY
                          <br />
                          <span className="bg-gradient-to-r from-violet-200 via-fuchsia-200 to-amber-200 bg-clip-text text-transparent">
                            MEETS AI
                          </span>
                        </h2>
                        <p className="max-w-[15rem] text-sm leading-relaxed text-white/60">
                          A 7-day animation challenge for the storytellers of VIT-AP.
                        </p>
                        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold text-amber-200">
                          <Trophy className="h-4 w-4" /> ₹{ANIMATE.PRIZE_POOL.toLocaleString("en-IN")} prize pool
                        </span>
                      </motion.div>
                    </div>
                    <figcaption className="flex items-center justify-center gap-2 px-2 pb-2 pt-3 text-xs tracking-wide text-white/55">
                      <BadgeCheck className="h-4 w-4 text-violet-300" /> Official Animate &amp; Dominate 2026 artwork
                    </figcaption>
                  </figure>
                </Reveal>

                <p
                  role="status"
                  className={`rounded-xl border px-4 py-3 text-center text-sm font-semibold ${
                    registrationLive
                      ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-200"
                      : "border-amber-300/30 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  {registrationLive
                    ? "🎬 Animator Registration Open"
                    : isFull
                      ? `🔒 All ${ANIMATE.MAX_TEAMS} team slots are filled`
                      : `⏸️ ${ANIMATE.REGISTRATIONS_CLOSED_NOTE}`}
                </p>

                <p
                  role="status"
                  className={`mt-3 rounded-xl border px-4 py-3 text-center text-sm font-semibold ${
                    viewerLive
                      ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-200"
                      : "border-amber-300/30 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  {viewerLive
                    ? "🎟️ Audience Registration Open"
                    : viewerFull
                      ? `🔒 All ${ANIMATE.MAX_VIEWERS} audience seats are filled`
                      : `⏸️ ${ANIMATE.AUDIENCE_CLOSED_NOTE}`}
                </p>

                <p className="text-center text-xs text-white/45">
                  {counts ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-300 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-violet-300" />
                      </span>
                      <motion.span key={counts.registered} initial={{ scale: 1.2, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}>
                        {counts.registered}/{counts.capacity} teams registered · {counts.teamsLeft} slots left
                      </motion.span>
                    </span>
                  ) : (
                    `${ANIMATE.MAX_TEAMS} team slots · first come, first served`
                  )}
                </p>

                <p className="mt-2 text-center text-xs text-white/45">
                  {viewerCounts ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-300" />
                      </span>
                      <motion.span key={viewerCounts.registered} initial={{ scale: 1.2, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}>
                        {viewerCounts.registered}/{viewerCounts.capacity} audience seats booked · {viewerCounts.seatsLeft} left
                      </motion.span>
                    </span>
                  ) : (
                    `${ANIMATE.MAX_VIEWERS} audience seats · first come, first served`
                  )}
                </p>
              </div>

              {/* RIGHT — about */}
              <div>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-full border border-violet-300/30 bg-violet-300/10 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-violet-200"
                >
                  <Clapperboard className="h-4 w-4" /> SCISPACE RESEARCH CLUB · VIT-AP · EPISODE 03 · 3RD EVENT
                </motion.p>

                <div className="mt-4 flex items-center gap-3">
                  <motion.img
                    src={ANIMATE.LOGO_PATH}
                    alt="SciSpace Research Club logo"
                    width={64}
                    height={64}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6 }}
                    className="h-12 w-12 rounded-2xl object-cover ring-1 ring-violet-300/30 md:h-16 md:w-16"
                  />
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200/90">
                    Animation Challenge · Registration Open
                  </p>
                </div>

                <div className="mt-3">
                  <h1 className="animate-h-display font-display font-extrabold tracking-tight text-white">
                    ANIMATE &amp; DOMINATE 2026
                  </h1>
                </div>

                <p className="mt-2 font-display text-lg text-violet-100/90">{ANIMATE.TAGLINE}</p>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/65">{ANIMATE.SUBTITLE}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <span key={c.label} className="animate-chip">
                      <c.icon className="h-4 w-4 text-violet-300" aria-hidden="true" /> {c.label}
                    </span>
                  ))}
                </div>

                <div className="animate-glass mt-5 p-5 md:p-6">
                  <h2 className="font-display text-xl font-bold md:text-2xl">About the challenge</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/70">{ANIMATE.DESCRIPTION}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {ANIMATE.THEMES.map((t) => (
                      <span key={t} className="rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1 text-xs font-medium text-violet-100">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {ANIMATE.COORDINATORS.map((name) => (
                      <div key={name} className="flex items-center gap-3 rounded-xl border border-amber-200/20 bg-amber-200/5 px-4 py-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-200/15 text-sm font-bold text-amber-200">
                          {name.split(" ").map((w) => w[0]).join("")}
                        </span>
                        <span>
                          <span className="block text-[11px] uppercase tracking-widest text-amber-200/70">Student Coordinator</span>
                          <span className="block text-sm font-semibold">{name}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <dl className="mt-4 grid gap-2.5 text-sm">
                    {[
                      { icon: Wand2, t: "Theme", v: "HUMANITY MEETS AI" },
                      { icon: Users, t: "Team size", v: `${ANIMATE.TEAM_SIZE_MIN}–${ANIMATE.TEAM_SIZE_MAX} VIT-AP students` },
                      { icon: Clock, t: "Video length", v: `Maximum ${ANIMATE.MAX_VIDEO_MINUTES} minutes` },
                      { icon: Sparkles, t: "Participation", v: "Team registration · limited to 15 teams" },
                    ].map((c) => (
                      <div key={c.t} className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5">
                        <c.icon className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                        <p><span className="text-white/50">{c.t}: </span><span className="font-semibold">{c.v}</span></p>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => navigate(`${ANIMATE.EVENT_PATH}/register`)}
                      className="animate-btn-primary group w-full"
                    >
                      ANIMATOR REGISTRATION — {registrationLive ? "OPEN" : "SOON"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`${ANIMATE.EVENT_PATH}/register`)}
                      className="animate-btn-warm group mt-5 w-full"
                    >
                      AUDIENCE REGISTRATION — {viewerLive ? "OPEN" : "SOON"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>

                {/* Rules */}
                <div className="animate-glass mt-5 p-5 md:p-6">
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                    <Sparkles className="h-5 w-5 text-violet-300" /> Rules &amp; guidelines
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-white/70">
                    {ANIMATE.RULES.map((rule) => (
                      <li key={rule} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
                        {rule}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/5 px-4 py-3 text-xs leading-relaxed text-white/55">
                    <span className="font-semibold text-violet-200">Audience registration:</span> now open for Animate and Dominate 2026.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
