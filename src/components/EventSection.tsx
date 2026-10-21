import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { pastEvents } from "../data/events";
import { SectionHeading } from "./SectionHeading";
import { Reveal } from "./Reveal";
import { InterstellarInteractiveCard } from "./InterstellarInteractiveCard";
import { QConnectInteractiveCard } from "./QConnectInteractiveCard";

export function EventSection() {
  const pastInterstellar = pastEvents.find((e) => e.id === "research-reels-ep01");
  const qconnect = pastEvents.find((e) => e.id === "qconnect-2026");
  if (!pastInterstellar && !qconnect) return null;

  return (
    <section id="events" className="relative bg-brand-canvas py-16 md:py-24">
      <div className="container-site">
        <SectionHeading
          eyebrow="Events"
          title={
            <>
              Completed <span className="text-gradient-brand">event highlights</span>
            </>
          }
          subtitle="Interstellar and Q-Connect 2026 — both completed. Hover a poster to preview the highlights, then open the full gallery."
        />

        <div className="mt-10 flex flex-col gap-6 md:gap-8">
          {pastInterstellar && (
            <Reveal delay={0.08} className="w-full">
              <InterstellarInteractiveCard />
            </Reveal>
          )}

          {qconnect && (
            <Reveal delay={0.14} className="w-full">
              <QConnectInteractiveCard />
            </Reveal>
          )}
        </div>

        <Reveal delay={0.18} className="mt-8 text-center">
          <Link
            to="/events"
            className="group inline-flex items-center gap-2 font-semibold text-brand-blue-dark transition-colors hover:text-brand-orange-dark"
          >
            See all events &amp; initiatives
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
