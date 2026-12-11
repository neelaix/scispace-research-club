import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clapperboard, ExternalLink, Ticket, Users } from "lucide-react";
import { Layout } from "../components/Layout";
import { ANIMATE } from "../config/animate";
import { QuantumGrid, QuantumParticles } from "../components/qconnect/QuantumBackdrop";

function FormCard({
  id,
  accent,
  icon,
  label,
  title,
  description,
  href,
  cta,
}: {
  id: string;
  accent: "violet" | "amber";
  icon: React.ReactNode;
  label: string;
  title: string;
  description: string;
  href: string;
  cta: string;
}) {
  const accentClasses =
    accent === "violet"
      ? {
          iconWrap: "bg-violet-300/15 text-violet-200 ring-violet-300/30",
          label: "text-violet-200/80",
          card: "border-violet-300/20",
        }
      : {
          iconWrap: "bg-amber-300/15 text-amber-200 ring-amber-300/30",
          label: "text-amber-200/80",
          card: "border-amber-300/20",
        };

  return (
    <div id={id} className="scroll-mt-24">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`grid h-10 w-10 place-items-center rounded-2xl ring-1 ${accentClasses.iconWrap}`}>
          {icon}
        </span>
        <div>
          <p className={`text-[11px] font-semibold uppercase tracking-[0.24em] ${accentClasses.label}`}>{label}</p>
          <h2 className="font-display text-2xl font-extrabold">{title}</h2>
        </div>
      </div>
      <p className="mt-2 text-sm text-white/60">{description}</p>

      <div className={`animate-glass mt-6 border p-6 md:p-8 ${accentClasses.card}`}>
        <p className="text-sm leading-relaxed text-white/70">
          Registration is handled through our Google Form. Click the button below to open the form in a new tab and fill in your details.
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${accent === "violet" ? "animate-btn-primary" : "animate-btn-warm"} group mt-5 w-full`}
        >
          {cta}
          <ExternalLink className="h-4 w-4 transition-transform group-hover:scale-110" />
        </a>
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-white/45">
          The form opens in a new tab. If it does not open automatically, use the button above.
        </p>
      </div>
    </div>
  );
}

export function AnimateRegisterPage() {
  const nav = useNavigate();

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
              <a href={ANIMATE.TEAM_FORM_URL} target="_blank" rel="noopener noreferrer" className="animate-btn-primary w-full">
                <Users className="h-4 w-4" /> Register a Team
              </a>
              <a href={ANIMATE.AUDIENCE_FORM_URL} target="_blank" rel="noopener noreferrer" className="animate-btn-warm w-full">
                <Ticket className="h-4 w-4" /> Join as Viewer
              </a>
            </div>

            <div className="mt-12 space-y-12">
              <FormCard
                id="team-registration"
                accent="violet"
                icon={<Users className="h-5 w-5" />}
                label="Section 1"
                title="Animator · Team Registration"
                description={`${ANIMATE.TEAM_SIZE_MIN}–${ANIMATE.TEAM_SIZE_MAX} VIT-AP students · ${ANIMATE.CHALLENGE_DAYS}-day challenge · ≤${ANIMATE.MAX_VIDEO_MINUTES} min video · limited to ${ANIMATE.MAX_TEAMS} teams`}
                href={ANIMATE.TEAM_FORM_URL}
                cta="OPEN TEAM REGISTRATION FORM"
              />

              <div className="border-t border-white/10 pt-10">
                <FormCard
                  id="audience-registration"
                  accent="amber"
                  icon={<Ticket className="h-5 w-5" />}
                  label="Section 2"
                  title="Audience · Viewer Registration"
                  description={ANIMATE.AUDIENCE_DESCRIPTION}
                  href={ANIMATE.AUDIENCE_FORM_URL}
                  cta="OPEN VIEWER REGISTRATION FORM"
                />
              </div>
            </div>

            <div className="mt-10 rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-sm">
              <p className="font-semibold text-emerald-200">Need help? Contact the SciSpace student coordinators listed on the event page.</p>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
