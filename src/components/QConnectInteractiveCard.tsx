import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Atom,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  FlaskConical,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Play,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { QCONNECT } from "../config/qconnect";
import { QuantumGrid, QuantumParticles } from "./qconnect/QuantumBackdrop";

/* ------------------------------------------------------------
   Gallery — poster first, then event photos dropped into
   public/qconnect-highlights as 01.jpg … 06.jpg. Missing files
   are removed at runtime so the card never shows broken tiles.
------------------------------------------------------------ */
export type HighlightImage = { src: string; alt: string };

const HIGHLIGHT_FILES = ["01.jpg", "02.jpg", "03.jpg", "04.jpg", "05.jpg", "06.jpg"];

export const QCONNECT_GALLERY: HighlightImage[] = [
  { src: QCONNECT.POSTER_PATH, alt: "Q-Connect 2026 — official poster" },
  ...HIGHLIGHT_FILES.map((file, i) => ({
    src: `${QCONNECT.HIGHLIGHTS_PATH}/${file}`,
    alt: `Q-Connect 2026 highlight ${i + 1}`,
  })),
];

function useAvailableGallery(images: HighlightImage[]) {
  const [failed, setFailed] = useState<string[]>([]);
  const available = images.filter((img) => !failed.includes(img.src));
  const onImageError = useCallback((src: string) => {
    setFailed((prev) => (prev.includes(src) ? prev : [...prev, src]));
  }, []);
  return { available, onImageError };
}

/* ------------------------------------------------------------
   Lightbox
------------------------------------------------------------ */
function GalleryLightbox({
  images,
  startIndex,
  onClose,
}: {
  images: HighlightImage[];
  startIndex: number;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(startIndex);
  const next = useCallback(() => setIdx((i) => (i + 1) % images.length), [images.length]);
  const prev = useCallback(() => setIdx((i) => (i - 1 + images.length) % images.length), [images.length]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, next, prev]);

  // lock scroll
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-[8px]"
      onClick={onClose}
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
          src={images[idx].src}
          alt={images[idx].alt}
          className="max-h-[84vh] w-auto max-w-full rounded-2xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lightbox"
          className="absolute -top-2 right-0 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:-right-2 sm:-top-2"
        >
          <X className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={prev}
          aria-label="Previous image"
          className="absolute left-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:left-2"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Next image"
          className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-black sm:right-2"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
        <div className="absolute inset-x-0 -bottom-1 flex justify-center sm:bottom-0">
          <span className="rounded-full bg-black/60 px-4 py-1.5 text-xs font-medium tracking-wide text-white/80 ring-1 ring-white/10 backdrop-blur">
            {idx + 1} / {images.length}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------
   Detail Modal — cinematic full experience
------------------------------------------------------------ */
function QConnectDetailModal({
  gallery,
  onImageError,
  onClose,
}: {
  gallery: HighlightImage[];
  onImageError: (src: string) => void;
  onClose: () => void;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [galleryPage, setGalleryPage] = useState(0);
  const itemsPerPage = 6;
  const totalPages = Math.ceil(gallery.length / itemsPerPage);
  const visible = gallery.slice(galleryPage * itemsPerPage, (galleryPage + 1) * itemsPerPage);
  const hasPhotos = gallery.length > 1;
  const photoCount = Math.max(0, gallery.length - 1);

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && lightboxIndex === null && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, lightboxIndex]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const meta = [
    { icon: Calendar, label: "DATE", value: QCONNECT.EVENT_DATE },
    { icon: Clock, label: "TIME", value: QCONNECT.EVENT_TIME },
    { icon: MapPin, label: "VENUE", value: QCONNECT.EVENT_VENUE },
    { icon: Users, label: "CAPACITY", value: `${QCONNECT.MAX_PARTICIPANTS} seats` },
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="fixed inset-0 z-[70] bg-[#04060f]/85 backdrop-blur-[10px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", damping: 28, stiffness: 260, duration: 0.5 }}
        className="fixed inset-0 z-[71] overflow-y-auto p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Q-Connect 2026 — detailed event view"
      >
        <div className="mx-auto flex min-h-full max-w-[1120px] items-start justify-center py-6">
          <div className="relative w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#070b1d] shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_0_1px_rgba(34,211,238,0.14)]">
            {/* quantum header — particles + soft gradients */}
            <QuantumParticles density={60} />
            <QuantumGrid />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-60"
              style={{
                background:
                  "radial-gradient(780px 360px at 18% 0%, rgba(34,211,238,0.24), transparent 60%), radial-gradient(700px 320px at 88% 8%, rgba(212,175,55,0.18), transparent 60%), radial-gradient(900px 420px at 50% -10%, rgba(59,130,246,0.16), transparent 62%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)",
                backgroundSize: "56px 56px",
              }}
            />
            {/* close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white hover:text-[#070b1d] sm:right-5 sm:top-5"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative grid lg:grid-cols-[420px_1fr]">
              {/* Left — poster, sticky */}
              <div className="relative border-b border-white/10 bg-black/20 lg:border-b-0 lg:border-r">
                <div className="p-5 sm:p-6">
                  <div className="group/poster relative overflow-hidden rounded-2xl border border-white/10 bg-[#04060f] shadow-[0_16px_48px_rgba(0,0,0,0.5)]">
                    <img
                      src={QCONNECT.POSTER_PATH}
                      alt="Q-Connect 2026 — official poster by SciSpace Research Club, VIT-AP University"
                      className="h-auto w-full object-contain object-top"
                      loading="eager"
                      onError={() => onImageError(QCONNECT.POSTER_PATH)}
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10" />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/poster:opacity-100"
                      style={{
                        background:
                          "radial-gradient(520px 260px at 50% 0%, rgba(34,211,238,0.18), transparent 60%)",
                      }}
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white ring-1 ring-white/10">
                      <Atom className="h-3.5 w-3.5 text-cyan-300" /> SciSpace · VIT-AP
                    </span>
                    <span className="font-mono text-xs tracking-widest text-white/40">SRM-AP · QUANTUM</span>
                  </div>
                </div>
              </div>

              {/* Right — details */}
              <div className="relative p-6 sm:p-8 lg:p-9">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-300/14 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-cyan-200 ring-1 ring-cyan-300/20">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
                    EPISODE 02 · Q-CONNECT
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200 ring-1 ring-amber-300/20">
                    <FlaskConical className="h-3.5 w-3.5" /> Research-Focused
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 text-xs font-medium text-white/70 ring-1 ring-white/10">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Completed
                  </span>
                </div>

                <h2 className="mt-4 font-display text-[2rem] font-bold leading-[0.95] tracking-tight text-white sm:text-[2.45rem]">
                  Q-Connect
                  <br />
                  <span className="bg-gradient-to-r from-white via-white to-cyan-300 bg-clip-text text-transparent">
                    2026
                  </span>
                </h2>
                <p className="mt-2 text-sm font-medium tracking-[0.18em] text-amber-300">{QCONNECT.TAGLINE.toUpperCase()}</p>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/60">{QCONNECT.SUBTITLE}</p>

                {/* meta grid */}
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {meta.map((m) => (
                    <div
                      key={m.label}
                      className="group/meta relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur transition hover:border-white/15 hover:bg-white/[0.09]"
                    >
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/10 transition group-hover/meta:bg-cyan-300 group-hover/meta:text-[#04060f]">
                          <m.icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-white/45">{m.label}</p>
                          <p className="mt-1 text-sm font-semibold leading-tight text-white">{m.value}</p>
                        </div>
                      </div>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/meta:opacity-100"
                        style={{
                          background: "radial-gradient(380px 120px at 80% 0%, rgba(34,211,238,0.16), transparent 60%)",
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-white/55">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 ring-1 ring-white/10">
                    Organized by <span className="font-semibold text-white">{QCONNECT.ORGANIZER}, {QCONNECT.INSTITUTION}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 ring-1 ring-white/10">
                    <Cpu className="h-3.5 w-3.5 text-cyan-300" /> Reference Quantum Computer
                  </span>
                </div>

                {/* description */}
                <div className="mt-7 rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.03] p-5 backdrop-blur sm:p-6">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-300/15 text-amber-200 ring-1 ring-amber-300/20">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="font-display text-sm font-semibold tracking-wide text-white/90">ABOUT THE EVENT</h3>
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/75">{QCONNECT.DESCRIPTION}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {QCONNECT.THEMES.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/75 ring-1 ring-white/10"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Gallery */}
                <div className="mt-8">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-white/10">
                        <ImageIcon className="h-4 w-4 text-white/80" />
                      </span>
                      Event Gallery
                      <span className="hidden rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/60 ring-1 ring-white/10 sm:inline-flex">
                        {photoCount} highlight{photoCount === 1 ? "" : "s"}
                      </span>
                    </h3>
                    {totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setGalleryPage((p) => Math.max(0, p - 1))}
                          disabled={galleryPage === 0}
                          className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/10 transition hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-white/10 disabled:hover:text-white"
                          aria-label="Previous gallery page"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalleryPage((p) => Math.min(totalPages - 1, p + 1))}
                          disabled={galleryPage === totalPages - 1}
                          className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/10 transition hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-white/10 disabled:hover:text-white"
                          aria-label="Next gallery page"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {visible.map((img, i) => {
                      const globalIdx = galleryPage * itemsPerPage + i;
                      return (
                        <button
                          key={img.src + i}
                          type="button"
                          onClick={() => setLightboxIndex(globalIdx)}
                          className="group/img relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                          aria-label={`Open image ${globalIdx + 1}: ${img.alt}`}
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
                            #{globalIdx + 1}
                          </span>
                          <span className="pointer-events-none absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white opacity-0 ring-1 ring-white/15 backdrop-blur transition group-hover/img:opacity-100">
                            <Maximize2 className="h-4 w-4" />
                          </span>
                          <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/0 transition group-hover/img:ring-white/15" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs leading-relaxed text-white/45">
                      {hasPhotos
                        ? "Click any image to open full-screen lightbox. Use ← → to navigate."
                        : "Event photos are being added to this gallery — the poster is shown for now."}
                    </p>
                    {hasPhotos && (
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(0)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#070b1d] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition hover:bg-cyan-300 hover:text-[#04060f]"
                      >
                        View All Highlights <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* footer bar inside modal */}
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.04] px-6 py-4 backdrop-blur sm:px-8">
              <div>
                <p className="text-xs font-semibold tracking-wide text-emerald-300">
                  EVENT COMPLETED — thank you for being part of Q-Connect 2026.
                </p>
                <p className="mt-1 text-xs font-medium tracking-wide text-white/50">
                  SciSpace Research Club · VIT-AP University · Q-Connect 2026 — Episode 02
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#070b1d] transition hover:bg-white/90"
              >
                Close <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {lightboxIndex !== null && (
          <GalleryLightbox images={gallery} startIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------
   Main interactive poster card
   DEFAULT → poster full-width
   HOVER (desktop) → poster compresses to 50% + highlights panel
   CLICK → detail modal
   MOBILE → stacked with visible CTA
------------------------------------------------------------ */
export function QConnectInteractiveCard() {
  const [open, setOpen] = useState(false);
  const openDetail = useCallback(() => setOpen(true), []);
  const closeDetail = useCallback(() => setOpen(false), []);
  const { available, onImageError } = useAvailableGallery(QCONNECT_GALLERY);

  const photos = available.filter((img) => img.src !== QCONNECT.POSTER_PATH);
  const previewPhotos = photos.slice(0, 6);
  const photoCount = photos.length;

  return (
    <>
      <div
        className="group/card relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#04060f] shadow-[0_20px_80px_rgba(0,0,0,0.45),0_0_0_1px_rgba(255,255,255,0.06)] sm:aspect-[2/1]"
        tabIndex={0}
        role="region"
        aria-label="Q-Connect 2026 — interactive poster and highlights"
      >
        {/* ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-[380px] w-[380px] rounded-full opacity-[0.16] blur-3xl transition duration-700 group-hover/card:opacity-[0.26] group-focus-within/card:opacity-[0.26]"
          style={{ background: "radial-gradient(circle, rgba(34,211,238,0.9), transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 h-[420px] w-[420px] rounded-full opacity-[0.14] blur-3xl transition duration-700 group-hover/card:opacity-[0.22]"
          style={{ background: "radial-gradient(circle, rgba(212,175,55,0.95), transparent 70%)" }}
        />
        <QuantumParticles density={50} />
        <QuantumGrid />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        {/* inner: two squares inside the same fixed rectangle */}
        <div className="absolute inset-0 flex">
          {/* LEFT — poster */}
          <div className="relative flex h-full w-full shrink-0 items-center justify-center overflow-hidden bg-[#02040b] transition-all duration-[620ms] ease-[cubic-bezier(0.22,1,0,1)] group-hover/card:sm:w-1/2 group-focus-within/card:sm:w-1/2">
            <img
              src={QCONNECT.POSTER_PATH}
              alt="Q-Connect 2026 — official poster by SciSpace Research Club, VIT-AP University"
              className="h-full w-full object-contain object-center p-3 sm:p-4 lg:p-5"
              loading="eager"
              decoding="async"
              onError={() => onImageError(QCONNECT.POSTER_PATH)}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-transparent via-white/20 to-transparent opacity-0 transition-opacity duration-500 group-hover/card:opacity-100 sm:block"
            />
            <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold tracking-wide text-white ring-1 ring-white/15 backdrop-blur sm:hidden">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" /> Completed
            </span>
          </div>

          {/* RIGHT — highlights */}
          <div className="relative hidden h-full shrink-0 overflow-hidden bg-[#070b1d] opacity-0 transition-all duration-[620ms] ease-[cubic-bezier(0.22,1,0,1)] sm:flex sm:w-0 group-hover/card:sm:w-1/2 group-hover/card:opacity-100 group-focus-within/card:sm:w-1/2 group-focus-within/card:opacity-100">
            <button
              type="button"
              onClick={openDetail}
              className="group/panel relative flex h-full w-full flex-col overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300"
              aria-label="Open Q-Connect 2026 highlights — explore event"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(640px 320px at 28% 0%, rgba(34,211,238,0.20), transparent 62%), radial-gradient(520px 280px at 92% 88%, rgba(212,175,55,0.16), transparent 60%), linear-gradient(180deg, #070b1d 0%, #04060f 100%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent" />

              <div className="relative flex h-full flex-col p-5 lg:p-6">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/10">
                    <Play className="h-3.5 w-3.5 fill-white" />
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-white/50">
                    SCI-SPACE · 21 OCT 2026
                  </span>
                </div>

                <div className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-cyan-300/15 px-3 py-1 text-xs font-semibold tracking-wide text-cyan-200 ring-1 ring-cyan-300/20">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" /> {QCONNECT.EVENT_VENUE} · COMPLETED
                </div>

                <h3 className="mt-3 font-display text-[1.35rem] font-bold leading-none tracking-tight text-white lg:text-[1.45rem]">
                  WATCH <span className="bg-gradient-to-r from-cyan-300 to-amber-200 bg-clip-text text-transparent">HIGHLIGHTS</span>
                </h3>
                <p className="font-display text-xs font-semibold tracking-[0.14em] text-white/45">EXPLORE EVENT →</p>

                <div className="mt-4 grid flex-1 grid-cols-3 gap-1.5 overflow-hidden rounded-xl">
                  {previewPhotos.length === 0 ? (
                    <div className="col-span-3 grid place-items-center rounded-lg border border-dashed border-white/15 bg-white/[0.03] p-4 text-center">
                      <div>
                        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-cyan-300/10 text-cyan-300 ring-1 ring-cyan-300/20">
                          <Atom className="h-5 w-5" />
                        </span>
                        <p className="mt-2 text-xs font-semibold text-white/70">Highlights coming soon</p>
                        <p className="mt-0.5 text-[10px] tracking-wide text-white/35">Event photos will appear here</p>
                      </div>
                    </div>
                  ) : (
                    previewPhotos.map((p, i) => (
                      <div key={p.src + i} className="relative aspect-square overflow-hidden rounded-lg bg-black/30 ring-1 ring-white/10">
                        <img
                          src={p.src}
                          alt={p.alt}
                          loading="lazy"
                          onError={() => onImageError(p.src)}
                          className="h-full w-full object-cover transition duration-500 group-hover/panel:scale-[1.02]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4">
                  <span className="group/btn relative inline-flex w-full items-center justify-between gap-3 overflow-hidden rounded-full bg-white px-4 py-3 text-sm font-bold text-[#04060f] shadow-[0_12px_32px_rgba(0,0,0,0.35)] ring-1 ring-white/10 transition duration-300 group-hover/panel:bg-cyan-300 group-hover/panel:text-[#04060f]">
                    <span className="relative z-10 flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#04060f] text-white">
                        <Play className="h-3 w-3 fill-current" />
                      </span>
                      EXPLORE EVENT
                    </span>
                    <ArrowRight className="relative z-10 h-4 w-4" />
                  </span>
                  <p className="mt-2 text-center font-mono text-[10px] tracking-[0.14em] text-white/30">
                    {photoCount > 0
                      ? `${photoCount} REAL HIGHLIGHT${photoCount === 1 ? "" : "S"} · CLICK TO OPEN`
                      : "HIGHLIGHTS COMING SOON"}
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* MOBILE fallback */}
        <button
          type="button"
          onClick={openDetail}
          className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 text-left sm:hidden"
          aria-label="Open Q-Connect highlights"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#04060f]">
            WATCH HIGHLIGHTS <ArrowRight className="h-3.5 w-3.5" />
          </span>
          <span className="rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur">
            {photoCount > 0 ? `${photoCount} photos` : "soon"}
          </span>
        </button>

        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-white/10" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[2rem] opacity-0 shadow-[0_0_0_1px_rgba(34,211,238,0.18),0_0_48px_rgba(34,211,238,0.18)] transition-opacity duration-500 group-hover/card:opacity-100"
        />
      </div>

      <AnimatePresence>
        {open && <QConnectDetailModal gallery={available} onImageError={onImageError} onClose={closeDetail} />}
      </AnimatePresence>
    </>
  );
}
