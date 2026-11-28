import { ArrowRight, CalendarX2, Hourglass, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageHero } from "../components/PageHero";
import { EventCard } from "../components/EventCard";
import { QConnectInteractiveCard } from "../components/QConnectInteractiveCard";
import { JoinSection } from "../components/JoinSection";
import { SectionHeading } from "../components/SectionHeading";
import { Reveal, Stagger, itemVariants } from "../components/Reveal";
import { upcomingEvents, ongoingInitiatives, pastEvents } from "../data/events";
import type { ClubEvent } from "../data/events";

function InitiativeCard({ event }: { event: ClubEvent }) {
  return (
    <motion.div
      variants={itemVariants}
      className="card-surface group flex flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="chip bg-brand-orange/12 text-brand-orange-dark">
          <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
          {event.badge ?? "In progress"}
        </span>
        <span className="font-mono text-xs uppercase tracking-widest text-brand-dark/35">
          {event.series}
        </span>
      </div>
      <h3 className="mt-4 font-display text-xl font-semibold text-brand-dark">
        {event.title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-dark/65">
        {event.description}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {event.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-brand-blue/10 px-3 py-1 text-xs font-medium text-brand-blue-dark"
          >
            {tag}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export function EventsPage() {
  const qconnect = pastEvents.find((e) => e.id === "qconnect-2026");
  const archiveEvents = pastEvents.filter((e) => e.id !== "qconnect-2026");

  return (
    <Layout>
      <PageHero
        eyebrow="Events · Research Reels & beyond"
        title={
          <>
            Where research meets{" "}
            <span className="text-gradient-brand">real experience</span>
          </>
        }
        subtitle="Screenings, talks, workshops and discussions — every SciSpace event is designed to move you from watching to thinking, and from thinking to doing."
      />

      {/* Upcoming — next event announcement */}
      <section className="bg-white py-16 md:py-24">
        <div className="container-site">
          <SectionHeading
            eyebrow="Upcoming · 3rd event"
            title={
              upcomingEvents.length > 0
                ? "Animator registration is open"
                : "Next event — to be announced"
            }
            subtitle={
              upcomingEvents.length > 0
                ? "ANIMATE & DOMINATE 2026 — a 7-day animation challenge themed HUMANITY MEETS AI. Teams of 3–4 VIT-AP students, only 12 team slots and a ₹10,000 prize pool. Audience registration opens soon."
                : "No event is currently open for registration. Q-Connect 2026 is complete and now lives in the archive with its highlights."
            }
            align="left"
          />
          {upcomingEvents.length > 0 ? (
            <div className="mt-8 grid gap-6">
              {upcomingEvents.map((ev) => (
                <Reveal key={ev.id}>
                  <EventCard event={ev} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal delay={0.08}>
              <div className="mt-10 grid place-items-center rounded-3xl border border-dashed border-brand-dark/15 bg-brand-canvas px-6 py-14 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand-blue-dark shadow-card">
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-5 font-display text-xl font-semibold text-brand-dark">Next event to be announced</p>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-dark/60">
                  Q-Connect 2026 is complete and now lives in the archive below with its highlights. Join the club to hear about the next session first.
                </p>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* Ongoing */}
      <section className="bg-brand-mist py-24">
        <div className="container-site">
          <SectionHeading
            eyebrow="Ongoing"
            title="Initiatives in motion"
            subtitle="The work that keeps the community moving between events."
            align="left"
          />
          {ongoingInitiatives.length === 0 ? (
            <Reveal delay={0.08}>
              <div className="mt-10 rounded-3xl border border-brand-dark/10 bg-white p-8 text-center shadow-card">
                <p className="font-display text-lg font-semibold text-brand-dark">Onboarding completed</p>
                <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-brand-dark/60">
                  Member Recruitment, Team Selection and Community Building are now <span className="font-semibold text-brand-dark">completed</span>. You can still join SciSpace — email us at{" "}
                  <a href="mailto:spaceresearch.club@vitap.ac.in" className="font-semibold text-brand-blue-dark underline decoration-brand-blue/30 underline-offset-4 hover:text-brand-orange-dark">
                    spaceresearch.club@vitap.ac.in
                  </a>{" "}
                  or head to <Link to="/join" className="font-semibold text-brand-blue-dark underline decoration-brand-blue/30 underline-offset-4 hover:text-brand-orange-dark">/join</Link>.
                </p>
              </div>
            </Reveal>
          ) : (
            <Stagger className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {ongoingInitiatives.map((ev) => (
                <InitiativeCard key={ev.id} event={ev} />
              ))}
            </Stagger>
          )}
        </div>
      </section>

      {/* Past */}
      <section className="bg-white py-24">
        <div className="container-site">
          <SectionHeading
            eyebrow="Past events"
            title="The archive"
            subtitle="We only record what actually happened. Interstellar opened the journey and Q-Connect 2026 took it quantum — explore the Q-Connect highlights below."
            align="left"
          />
          {pastEvents.length === 0 ? (
            <Reveal delay={0.08}>
              <div className="mt-10 grid place-items-center rounded-3xl border border-dashed border-brand-dark/15 bg-brand-canvas px-6 py-16 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand-dark/40 shadow-card">
                  <CalendarX2 className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-5 font-display text-xl font-semibold text-brand-dark">
                  No past events yet
                </p>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-dark/60">
                  The archive fills up as we run screenings, talks and workshops.
                </p>
              </div>
            </Reveal>
          ) : (
            <>
              {qconnect && (
                <Reveal delay={0.08} className="mt-10">
                  <QConnectInteractiveCard />
                </Reveal>
              )}
              <Stagger className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {archiveEvents.map((ev) => (
                  <InitiativeCard key={ev.id} event={ev} />
                ))}
              </Stagger>
            </>
          )}
        </div>
      </section>

      {/* Organizer CTA */}
      <section className="bg-brand-canvas py-16">
        <div className="container-site">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-brand-dark/8 bg-white p-8 text-center shadow-card md:flex-row md:text-left">
            <div>
              <h2 className="font-display text-2xl font-semibold text-brand-dark">
                Want to shape what we run next?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-dark/60">
                Events &amp; Workshops, Design, Content, Marketing and Outreach
                teams all help design every SciSpace event. Join the team that
                makes it happen.
              </p>
            </div>
            <Link
              to="/join"
              className="btn-accent shrink-0 inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white"
            >
              Join the team <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <JoinSection />
    </Layout>
  );
}