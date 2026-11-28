import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, Atom, BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, Clock,
  Cpu, FlaskConical, Image as ImageIcon, MapPin, Maximize2, Sparkles, Users, X,
} from "lucide-react";
import { Layout } from "../components/Layout";
import { Reveal } from "../components/Reveal";
import { QCONNECT } from "../config/qconnect";
import { QCONNECT_GALLERY } from "../components/QConnectInteractiveCard";
import { QuantumBackdrop, QuantumGrid, QuantumParticles } from "../components/qconnect/QuantumBackdrop";

const chips = [
  { icon: CalendarDays, label: QCONNECT.EVENT_DATE },
  { icon: Clock, label: QCONNECT.EVENT_TIME },
  { icon: MapPin, label: QCONNECT.EVENT_VENUE },
  { icon: BadgeCheck, label: "Completed" },
  { icon: Users, label: `${QCONNECT.MAX_PARTICIPANTS} seats` },
];

export function QConnectPage() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const gallery = QCONNECT_GALLERY.filter((img) => !failed.includes(img.src));
  const onImageError = (src: string) => setFailed((prev) => (prev.includes(src) ? prev : [...prev, src]));

  return (
    <Layout>
      <div className="qconnect">
        {/* HERO — poster beside about */}
        <section className="relative overflow-hidden bg-[#04060f] text-white">
          <QuantumBackdrop />
          <QuantumGrid />
          <QuantumParticles density={70} />
          <div className="container-site relative z-10 py-12 md:py-20">
            <button type="button" onClick={() => navigate("/events")} className="qconnect-btn-ghost !px-5 !py-2.5 text-xs">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Events
            </button>
            <div className="mt-6 grid items-start gap-6 md:gap-8 lg:grid-cols-2">
              {/* LEFT — poster */}
              <div className="grid content-start gap-5 lg:sticky lg:top-24">
                <Reveal delay={0.1}>
                  <figure className="qconnect-glass overflow-hidden p-4">
                    <img
                      src={QCONNECT.POSTER_PATH}
                      alt="Q-Connect 2026 event poster"
                      width={640}
                      height={800}
                      loading="eager"
                      className="aspect-[4/5] w-full rounded-xl object-contain bg-black/40"
                    />
                    <figcaption className="flex items-center justify-center gap-2 px-2 pb-2 pt-3 text-xs tracking-wide text-white/55">
                      <BadgeCheck className="h-4 w-4 text-cyan-300" /> Official Q-Connect 2026 artwork
                    </figcaption>
                  </figure>
                </Reveal>
                <p className="text-center text-xs text-white/45">
                  {QCONNECT.EVENT_DATE} · {QCONNECT.EVENT_VENUE} · event completed
                </p>
              </div>
              {/* RIGHT — about beside poster */}
              <div>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-cyan-200"
                >
                  <Atom className="h-4 w-4" /> SCISPACE RESEARCH CLUB · VIT-AP · EPISODE 02 · COMPLETED
                </motion.p>
                <div className="mt-4 flex items-center gap-3">
                  <motion.img
                    src={QCONNECT.LOGO_PATH}
                    alt="Q-Connect logo"
                    width={64}
                    height={64}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6 }}
                    className="h-12 w-12 rounded-2xl object-contain ring-1 ring-cyan-300/30 md:h-16 md:w-16"
                  />
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200/90">
                    Research-Focused Event · Completed
                  </p>
                </div>
                <div className="mt-3">
                  <h1
                    className="qconnect-h-display font-display font-extrabold tracking-tight text-white"
                    aria-label="Q-Connect 2026"
                  >
                    Q-CONNECT 2026
                  </h1>
                </div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6 }}
                >
                  <p className="mt-2 font-display text-lg text-cyan-100/90">{QCONNECT.TAGLINE}</p>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/65">{QCONNECT.SUBTITLE}</p>
                </motion.div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <span key={c.label} className="qconnect-chip">
                      <c.icon className="h-4 w-4 text-cyan-300" aria-hidden="true" /> {c.label}
                    </span>
                  ))}
                </div>
                <div className="qconnect-glass mt-5 border-emerald-300/25 p-5 md:p-6">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold tracking-[0.18em] text-emerald-200 ring-1 ring-emerald-300/30">
                        <BadgeCheck className="h-4 w-4" aria-hidden="true" /> EVENT COMPLETED
                      </p>
                      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-white/75">
                        Thank you to everyone who joined, presented and made Q-Connect 2026 a
                        success. Registrations, payments and submissions are now closed — all
                        existing records, responses and attendance data have been preserved.
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/70 ring-1 ring-white/10">
                      No new registrations
                    </span>
                  </div>
                </div>
                <div className="qconnect-glass mt-5 p-5 md:p-6">
                  <h2 className="font-display text-xl font-bold md:text-2xl">About the event</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/70">{QCONNECT.DESCRIPTION}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {QCONNECT.THEMES.map((t) => (
                      <span key={t} className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100">{t}</span>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {QCONNECT.COORDINATORS.map((name) => (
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
                      { icon: FlaskConical, t: "Organized by", v: `${QCONNECT.ORGANIZER}, ${QCONNECT.INSTITUTION}` },
                      { icon: MapPin, t: "Venue", v: QCONNECT.EVENT_VENUE },
                      { icon: Cpu, t: "Focus", v: "Reference Quantum Computer" },
                      { icon: Sparkles, t: "Participation", v: "Completed event · highlights available" },
                    ].map((c) => (
                      <div key={c.t} className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5">
                        <c.icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                        <p><span className="text-white/50">{c.t}: </span><span className="font-semibold">{c.v}</span></p>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HIGHLIGHTS */}
        <section className="relative overflow-hidden bg-[#04060f] py-14">
          <QuantumGrid />
          <div className="container-site relative z-10">
            <div className="flex items-center justify-between gap-4">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <ImageIcon className="h-4 w-4 text-white/80" />
                </span>
                Event Highlights
              </h2>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/60 ring-1 ring-white/10">
                {Math.max(0, gallery.length - 1)} photos
              </span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((img, i) => (
                <button
                  key={img.src + i}
                  type="button"
                  onClick={() => setLightbox(i)}
                  className="group/img relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  aria-label={`Open image ${i + 1}: ${img.alt}`}
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    loading="lazy"
                    onError={() => onImageError(img.src)}
                    className="h-full w-full object-cover transition duration-700 group-hover/img:scale-[1.06] group-hover/img:brightness-[1.08]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80" />
                  <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white/90 ring-1 ring-white/15 backdrop-blur">
                    #{i + 1}
                  </span>
                  <span className="pointer-events-none absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white opacity-0 ring-1 ring-white/15 backdrop-blur transition group-hover/img:opacity-100">
                    <Maximize2 className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-white/45">
              Click any image to open the full-screen lightbox. Use ← → to navigate.
            </p>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {lightbox !== null && gallery[lightbox] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-[8px]"
            onClick={() => setLightbox(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Image lightbox — Q-Connect 2026 event highlights"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ type: "spring", damping: 24, stiffness: 260 }}
              className="relative flex max-h-[92vh] w-full max-w-[1060px] items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={gallery[lightbox].src}
                alt={gallery[lightbox].alt}
                className="max-h-[84vh] w-auto max-w-full rounded-2xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
              />
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close lightbox"
                className="absolute -top-2 right-0 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:-right-2 sm:-top-2"
              >
                <X className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightbox((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length))}
                aria-label="Previous image"
                className="absolute left-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:left-2"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setLightbox((i) => (i === null ? null : (i + 1) % gallery.length))}
                aria-label="Next image"
                className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:right-2"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
              <div className="absolute inset-x-0 -bottom-1 flex justify-center sm:bottom-0">
                <span className="rounded-full bg-black/60 px-4 py-1.5 text-xs font-medium tracking-wide text-white/80 ring-1 ring-white/10 backdrop-blur">
                  {lightbox + 1} / {gallery.length}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
