import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Brain, CalendarDays, Clapperboard,
  Clock, Film, FlaskConical, Globe2, IndianRupee, Sparkles, Trophy,
  Users, Wand2,
} from "lucide-react";
import { Layout } from "../components/Layout";
import { Reveal, Stagger, itemVariants } from "../components/Reveal";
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
    { icon: Users, label: `${ANIMATE.TEAM_SIZE_MIN}–${ANIMATE.TEAM_SIZE_MAX} students`, blur: false },
    { icon: CalendarDays, label: `${ANIMATE.CHALLENGE_DAYS}-day challenge`, blur: false },
    { icon: Clock, label: `≤ ${ANIMATE.MAX_VIDEO_MINUTES} min video`, blur: false },
    { icon: Users, label: `${ANIMATE.MAX_TEAMS} teams only`, blur: false },
    { icon: IndianRupee, label: `₹${ANIMATE.PRIZE_POOL.toLocaleString("en-IN")} prize pool`, blur: true },
  ];

  return (
    <Layout>
      <div className="animate">
        {/* PRIZE POOL — blurred until announced at the event */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#0a0518] via-[#0b061e] to-[#07040f] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(820px 420px at 50% -6%, rgba(245,158,11,0.28), transparent 60%), radial-gradient(680px 340px at 6% 100%, rgba(139,92,246,0.22), transparent 62%), radial-gradient(560px 300px at 96% 20%, rgba(253,128,44,0.16), transparent 60%)",
            }}
          />
          <div className="container-site relative z-10 py-10 md:py-14">
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => navigate("/events")} className="animate-btn-ghost !px-5 !py-2.5 text-xs">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Events
              </button>
              <span className="text-right text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">
                Animate &amp; Dominate 2026
              </span>
            </div>

            <Reveal className="mt-8 text-center">
              <div className="relative mx-auto flex w-fit items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute -inset-6 -z-10 rounded-full bg-amber-400/20 blur-3xl"
                />
                <motion.span
                  initial={{ scale: 0.9, opacity: 0.6 }}
                  animate={{ scale: [1, 1.06, 1], opacity: [0.6, 0.9, 0.6] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -inset-4 -z-10 rounded-full bg-gradient-to-r from-amber-400/25 via-fuchsia-400/20 to-violet-400/25 blur-2xl"
                  aria-hidden="true"
                />
                <p className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-5 py-2 text-[11px] font-bold tracking-[0.24em] text-amber-100 shadow-[0_0_30px_-8px_rgba(245,158,11,0.8)] backdrop-blur">
                  <Trophy className="h-4 w-4" /> PRIZE POOL
                </p>
              </div>

              <p className="mt-5 font-display text-5xl font-extrabold leading-none tracking-tight sm:text-6xl md:text-7xl">
                <span
                  className="select-none bg-gradient-to-r from-amber-200 via-fuchsia-200 to-violet-200 bg-clip-text text-transparent blur-[22px] drop-shadow-[0_0_28px_rgba(245,158,11,0.35)]"
                  title="Prize pool will be announced at the event"
                  aria-label="Prize pool will be announced at the event"
                >
                  ₹{ANIMATE.PRIZE_POOL.toLocaleString("en-IN")}
                </span>
              </p>
              <p className="mt-3 font-display text-lg font-semibold text-white/90 sm:text-xl">
                Up for grabs across seven winning teams
              </p>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/60">
                The top three take the spotlight on the podium — but every place (1st to 7th) wins cash.
              </p>
            </Reveal>

            {/* Top three podium */}
            <Stagger className="mx-auto mt-10 grid max-w-4xl items-stretch gap-4 sm:grid-cols-3">
              {ANIMATE.PRIZES.slice(0, 3).map((prize, i) => {
                const accents = [
                  { wrap: "from-amber-400/60 via-amber-200/30 to-amber-500/50", card: "border-amber-300/50 bg-amber-300/[0.10]", bar: "from-amber-200 to-amber-400", glow: "group-hover:shadow-[0_24px_70px_-18px_rgba(245,158,11,0.75)]", ring: "ring-amber-300/40" },
                  { wrap: "from-slate-300/60 via-slate-100/30 to-slate-400/50", card: "border-slate-200/40 bg-slate-200/[0.08]", bar: "from-slate-100 to-slate-300", glow: "group-hover:shadow-[0_24px_70px_-18px_rgba(226,232,240,0.55)]", ring: "ring-slate-200/40" },
                  { wrap: "from-orange-400/60 via-amber-300/30 to-orange-600/50", card: "border-orange-300/50 bg-orange-400/[0.10]", bar: "from-orange-200 to-orange-400", glow: "group-hover:shadow-[0_24px_70px_-18px_rgba(249,115,22,0.7)]", ring: "ring-orange-300/40" },
                ][i];
                return (
                  <motion.div key={prize.place} variants={itemVariants} className={`group ${i === 0 ? "sm:-translate-y-2" : ""}`}>
                    <div className={`rounded-3xl bg-gradient-to-b p-[1.5px] ${accents.wrap}`}>
                      <div
                        className={`relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[calc(1.5rem-1px)] border px-6 py-7 text-center backdrop-blur-xl transition-all duration-300 group-hover:-translate-y-1 ${accents.card} ${accents.glow}`}
                      >
                        <div
                          aria-hidden="true"
                          className={`absolute inset-x-6 top-0 h-px bg-gradient-to-r ${accents.bar} opacity-80`}
                        />
                        {i === 0 && (
                          <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-amber-100">
                            <Sparkles className="h-3 w-3" /> Champion
                          </span>
                        )}
                        <div className="text-4xl drop-shadow-[0_0_18px_rgba(255,255,255,0.25)]" aria-hidden="true">{prize.medal}</div>
                        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">
                          {prize.label}
                        </p>
                        <p className="mt-1 font-display text-4xl font-extrabold">
                          <span
                            className="select-none blur-[14px]"
                            title="Prize will be announced at the event"
                            aria-label="Prize will be announced at the event"
                          >
                            ₹{prize.amount.toLocaleString("en-IN")}
                          </span>
                        </p>
                        <span className={`mt-4 inline-block h-1 w-16 rounded-full bg-gradient-to-r ${accents.bar}`} />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </Stagger>

            {/* 4th–7th */}
            <Stagger className="mx-auto mt-5 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ANIMATE.PRIZES.slice(3).map((prize) => (
                <motion.div
                  key={prize.place}
                  variants={itemVariants}
                  className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur transition hover:border-amber-300/30 hover:bg-white/[0.07]"
                >
                  <span className="text-sm font-semibold text-white/70">{prize.label}</span>
                  <span className="font-display text-lg font-bold text-violet-100 transition group-hover:text-amber-200">
                    <span
                      className="select-none blur-[18px]"
                      title="Prize will be announced at the event"
                      aria-label="Prize will be announced at the event"
                    >
                      ₹{prize.amount.toLocaleString("en-IN")}
                    </span>
                  </span>
                </motion.div>
              ))}
            </Stagger>

            <Reveal delay={0.1}>
              <div className="mx-auto mt-8 flex w-fit items-center gap-2 rounded-full border border-amber-300/25 bg-amber-400/10 px-5 py-2 text-center text-xs text-white/70">
                <Trophy className="h-4 w-4 text-amber-300" />
                Total prize pool{" "}
                <span
                  className="select-none font-bold text-amber-200 blur-[18px]"
                  title="Prize pool will be announced at the event"
                  aria-label="Prize pool will be announced at the event"
                >
                  ₹{ANIMATE.PRIZE_POOL.toLocaleString("en-IN")}
                </span>{" "}
                · announced at the event · distributed across the top seven teams.
              </div>
            </Reveal>
          </div>
        </section>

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
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0518]">
                      {ANIMATE.POSTER_PATH ? (
                        <img
                          src={ANIMATE.POSTER_PATH}
                          alt="Animate & Dominate 2026 official poster by SciSpace Research Club, VIT-AP University"
                          className="block w-full object-contain"
                          loading="eager"
                        />
                      ) : (
                        <div className="p-6 sm:p-8">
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
                              A 1-day animation challenge for the storytellers of VIT-AP.
                            </p>
                            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold text-amber-200">
                              <Trophy className="h-4 w-4" />{" "}
                              <span
                                className="select-none blur-[18px]"
                                title="Prize pool will be announced at the event"
                                aria-label="Prize pool will be announced at the event"
                              >
                                ₹{ANIMATE.PRIZE_POOL.toLocaleString("en-IN")} prize pool
                              </span>
                            </span>
                          </motion.div>
                        </div>
                      )}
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
                      <c.icon className="h-4 w-4 text-violet-300" aria-hidden="true" />{" "}
                      {c.blur ? (
                        <span
                          className="select-none blur-[18px]"
                          title="Prize pool will be announced at the event"
                          aria-label="Prize pool will be announced at the event"
                        >
                          {c.label}
                        </span>
                      ) : (
                        c.label
                      )}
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
                      { icon: CalendarDays, t: "Date", v: ANIMATE.EVENT_DATE },
                      { icon: Clock, t: "Time", v: ANIMATE.EVENT_TIME },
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
                      onClick={() => window.open(ANIMATE.TEAM_FORM_URL, "_blank", "noopener,noreferrer")}
                      className="animate-btn-primary group w-full"
                    >
                      ANIMATOR REGISTRATION — {registrationLive ? "OPEN" : "SOON"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => window.open(ANIMATE.AUDIENCE_FORM_URL, "_blank", "noopener,noreferrer")}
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

        {/* EVENT CONCEPT — IMAGINING TOMORROW */}
        <section className="relative overflow-hidden bg-[#07040f] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(720px 360px at 8% 0%, rgba(139,92,246,0.22), transparent 62%), radial-gradient(680px 320px at 95% 30%, rgba(34,211,238,0.14), transparent 60%)",
            }}
          />
          <div className="container-site relative z-10 py-12 md:py-16">
            <Reveal>
              <p className="animate-step inline-flex items-center gap-2 rounded-full border border-violet-300/30 bg-violet-300/10 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-violet-200">
                <Sparkles className="h-4 w-4" /> EVENT CONCEPT · PREDICT THE FUTURE
              </p>
              <h2 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">
                <span className="bg-gradient-to-r from-violet-200 via-fuchsia-200 to-amber-200 bg-clip-text text-transparent">
                  {ANIMATE.CONCEPT.TITLE}
                </span>
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/70 md:text-base">
                {ANIMATE.CONCEPT.INTRO}
              </p>
            </Reveal>

            <Stagger className="mt-8 grid gap-4 sm:grid-cols-2">
              {ANIMATE.CONCEPT.PILLARS.map((pillar, i) => {
                const Icon = [Globe2, Users, Brain, FlaskConical][i % 4];
                return (
                  <motion.div key={pillar.title} variants={itemVariants} className="animate-glass p-5 md:p-6">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-400/25 to-fuchsia-400/10 ring-1 ring-violet-300/30">
                      <Icon className="h-6 w-6 text-violet-200" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold">{pillar.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/65">{pillar.body}</p>
                  </motion.div>
                );
              })}
            </Stagger>

            <Reveal delay={0.1}>
              <p className="mt-6 max-w-3xl text-sm leading-relaxed text-white/60">
                {ANIMATE.CONCEPT.OUTRO}
              </p>
            </Reveal>
          </div>
        </section>
      </div>
    </Layout>
  );
}
