import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { PageHero } from "../components/PageHero";
import { EventCard } from "../components/EventCard";
import { JoinSection } from "../components/JoinSection";
import { SectionHeading } from "../components/SectionHeading";
import { Reveal } from "../components/Reveal";
import { upcomingEvents } from "../data/events";

export function EventsPage() {
  return (
    <Layout>
      <PageHero
        eyebrow="Events · Planned & upcoming"
        title={
          <>
            What we&apos;re planning{" "}
            <span className="text-gradient-brand">next</span>
          </>
        }
        subtitle="This page is for planned, upcoming and active events. Screenings, talks, workshops and challenges designed to move you from watching to thinking, and from thinking to doing."
      />

      {/* Upcoming / planned events */}
      <section className="bg-white py-16 md:py-24">
        <div className="container-site">
          <SectionHeading
            eyebrow="Upcoming · planned events"
            title={
              upcomingEvents.length > 0
                ? "Registration is open"
                : "Next event — to be announced"
            }
            subtitle={
              upcomingEvents.length > 0
                ? "ANIMATE & DOMINATE 2026 — a 1-day animation challenge themed HUMANITY MEETS AI. Teams of 3–4 VIT-AP students, only 15 team slots and a prize pool announced at the event."
                : "No event is currently open for registration. Check back soon for what's next."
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
                  Join the club to hear about the next session first.
                </p>
              </div>
            </Reveal>
          )}

          <Reveal delay={0.12}>
            <p className="mt-8 text-sm leading-relaxed text-brand-dark/55">
              Looking for events we&apos;ve already run? Explore our completed events on the{" "}
              <Link to="/" className="font-semibold text-brand-blue-dark underline decoration-brand-blue/30 underline-offset-4 hover:text-brand-orange-dark">
                Home page
              </Link>
              .
            </p>
          </Reveal>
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
