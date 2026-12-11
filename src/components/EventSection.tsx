import {
  ArrowUpRight,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  IndianRupee,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { upcomingEvents, pastEvents } from "../data/events";
import { ANIMATE } from "../config/animate";
import { SectionHeading } from "./SectionHeading";
import { Reveal } from "./Reveal";
import { InterstellarInteractiveCard } from "./InterstellarInteractiveCard";
import { QConnectInteractiveCard } from "./QConnectInteractiveCard";

type CompletedEventMeta = {
  number: string;
  title: string;
  subtitle: string;
};

const completedMeta: Record<string, CompletedEventMeta> = {
  "research-reels-ep01": {
    number: "Event 01",
    title: "Interstellar — A Journey Beyond Limits",
    subtitle: "Space · Relativity · Exploration",
  },
  "qconnect-2026": {
    number: "Event 02",
    title: "Q-Connect 2026",
    subtitle: "VIT-AP × SRM-AP · Reference Quantum Computer Research Visit",
  },
};

function CompletedLabel({ meta }: { meta: CompletedEventMeta }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="chip bg-brand-dark/8 text-brand-dark/70">{meta.number}</span>
      <span className="chip bg-emerald-500/12 text-emerald-700">
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
        COMPLETED
      </span>
      <div className="min-w-0">
        <p className="font-display text-base font-semibold leading-tight text-brand-dark sm:text-lg">
          {meta.title}
        </p>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-brand-dark/45">
          {meta.subtitle}
        </p>
      </div>
    </div>
  );
}

export function EventSection() {
  const animate = upcomingEvents.find((e) => e.id === "animate-dominate-2026");
  const pastInterstellar = pastEvents.find((e) => e.id === "research-reels-ep01");
  const qconnect = pastEvents.find((e) => e.id === "qconnect-2026");
  if (!pastInterstellar && !qconnect && !animate) return null;

  return (
    <section id="events" className="relative bg-brand-canvas py-16 md:py-24">
      <div className="container-site">
        <SectionHeading
          eyebrow="Events"
          title={
            <>
              Our Journey &amp;{" "}
              <span className="text-gradient-brand">Completed Events</span>
            </>
          }
          subtitle="Two events that shaped SciSpace — Interstellar opened the journey and Q-Connect 2026 took it quantum. Explore both, along with what's coming next."
        />

        {animate && (
          <Reveal delay={0.06} className="mt-10">
            <p className="mb-3 flex flex-wrap items-center gap-3">
              <span className="chip bg-brand-orange/12 text-brand-orange-dark">Upcoming</span>
              <span className="font-display text-base font-semibold text-brand-dark sm:text-lg">
                Next up — {animate.title}
              </span>
            </p>
            <article className="relative overflow-hidden rounded-3xl border border-brand-dark/8 bg-brand-dark text-white shadow-card-hover">
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(720px 340px at 8% -5%, rgba(139,92,246,0.34), transparent 60%), radial-gradient(620px 300px at 96% 110%, rgba(253,128,44,0.26), transparent 60%), linear-gradient(160deg, #241a3a, #1c1c24)",
                }}
              />
              <div className="relative z-10 flex flex-col gap-6 p-7 sm:p-9 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip bg-white/10 text-brand-blue ring-1 ring-white/10">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      Animator Registration Open
                    </span>
                    <span className="chip bg-white/5 text-white/60">{animate.episode}</span>
                  </div>
                  <h3 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                    {animate.title}
                  </h3>
                  <p className="mt-1 font-display text-sm font-semibold uppercase tracking-[0.22em] text-brand-orange">
                    {ANIMATE.TAGLINE}
                  </p>
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-white/65">
                    <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-brand-blue" /> {ANIMATE.TEAM_SIZE_MIN}–{ANIMATE.TEAM_SIZE_MAX} students</span>
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-brand-blue" /> {ANIMATE.CHALLENGE_DAYS}-day challenge</span>
                    <span className="inline-flex items-center gap-1.5" title="Prize pool will be announced at the event"><IndianRupee className="h-4 w-4 text-brand-blue" /> <span className="select-none blur-[4px]" aria-label="Prize pool will be announced at the event">₹{ANIMATE.PRIZE_POOL.toLocaleString("en-IN")}</span> prize pool</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
                  <a href={animate.registerUrl ?? ANIMATE.TEAM_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-accent px-6 py-3 text-sm justify-center">
                    Register a Team <ArrowRight className="h-4 w-4" />
                  </a>
                  <Link to={animate.detailPath ?? "/animate"} className="btn border border-white/15 bg-white/5 px-6 py-3 text-sm text-white backdrop-blur transition-colors hover:border-brand-blue/60 hover:text-brand-blue justify-center">
                    View Event
                  </Link>
                </div>
              </div>
            </article>
          </Reveal>
        )}

        <div className="mt-14">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span className="chip bg-emerald-500/12 text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Completed
            </span>
            <h3 className="font-display text-xl font-semibold text-brand-dark sm:text-2xl">
              Successfully conducted events
            </h3>
          </div>

          <div className="flex flex-col gap-6 md:gap-8">
            {pastInterstellar && (
              <Reveal delay={0.08} className="w-full">
                <CompletedLabel meta={completedMeta["research-reels-ep01"]} />
                <InterstellarInteractiveCard />
              </Reveal>
            )}

            {qconnect && (
              <Reveal delay={0.14} className="w-full">
                <CompletedLabel meta={completedMeta["qconnect-2026"]} />
                <QConnectInteractiveCard />
              </Reveal>
            )}
          </div>
        </div>

        <Reveal delay={0.18} className="mt-8 text-center">
          <Link
            to="/events"
            className="group inline-flex items-center gap-2 font-semibold text-brand-blue-dark transition-colors hover:text-brand-orange-dark"
          >
            Explore upcoming &amp; planned events
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
