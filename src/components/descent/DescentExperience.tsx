"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  Compass,
  Crosshair,
  Flame,
  Layers,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { GiantSquidOverlay } from "@/components/descent/GiantSquidOverlay";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { RevealText } from "@/components/ui/RevealText";

const TWILIGHT_DOSSIERS = [
  {
    code: "BIO-208 // CEPHALOPODA",
    species: "Architeuthis dux",
    common: "GIANT SQUID",
    depth: "450 M",
    pressure: "46.0 ATM",
    fillPct: 42,
    notes:
      "Largest eyes in the animal kingdom (27 cm diameter) engineered to detect faint bioluminescent disturbance trails against residual mesopelagic blue.",
  },
  {
    code: "BIO-780 // MYCTOPHIDAE",
    species: "Lampanyctus crocodilus",
    common: "JEWEL LANTERNFISH",
    depth: "780 M",
    pressure: "79.0 ATM",
    fillPct: 68,
    notes:
      "Executes the planet's largest daily biomass migration, ascending 600 meters at dusk while tuning ventral photophores to match downwelling twilight.",
  },
  {
    code: "PHY-920 // THERMOCLINE",
    species: "Stratification Boundary",
    common: "SOLAR EXTINCTION FLOOR",
    depth: "950 M",
    pressure: "96.0 ATM",
    fillPct: 88,
    notes:
      "Photosynthetically active radiation drops below 10^-9 of surface irradiance. Ambient water temperature stabilizes near 4.0 °C.",
  },
];

const BIOLUMINESCENT_CARDS = [
  {
    id: "luciferin",
    depth: "1,240 M",
    wavelength: "472 nm",
    title: "LUCIFERIN OXIDATION",
    taxa: "Coelenterazine Reaction",
    description:
      "Enzyme-catalyzed photon release operating at nearly 98% quantum efficiency—cold blue light engineered for maximum travel through abyssal seawater.",
  },
  {
    id: "counter",
    depth: "1,850 M",
    wavelength: "465 nm",
    title: "COUNTER-ILLUMINATION",
    taxa: "Argyropelecus aculeatus",
    description:
      "Silver hatchetfish fire arrays of calibrated ventral photophores to erase their silhouette from upward-looking predators in the fading photon veil.",
  },
  {
    id: "malacosteus",
    depth: "2,620 M",
    wavelength: "705 nm",
    title: "PRIVATE RED-BEAM",
    taxa: "Malacosteus niger",
    description:
      "Stoplight loosejaws emit far-red bioluminescence invisible to 99% of deep-sea fauna, illuminating prey in total stealth.",
  },
  {
    id: "siphonophore",
    depth: "3,480 M",
    wavelength: "480 nm",
    title: "COLONIAL LURE ARRAYS",
    taxa: "Marrus orthocanna",
    description:
      "Synchronized pulsing chains of zooids weave glowing crimson-and-cyan curtains up to 40 meters long across the bathypelagic current.",
  },
];

const ABYSSAL_VENTS = [
  {
    code: "VENT-A1 // 4,420 M",
    title: "BLACK SMOKER PLUMES",
    temp: "382.4 °C",
    summary:
      "Superheated mineral-rich fluids erupting through basaltic fissures precipitate iron sulfides into towering chimneys against 1.8 °C seawater.",
  },
  {
    code: "VENT-B4 // 5,180 M",
    title: "CHEMOSYNTHETIC MATS",
    temp: "19.6 °C",
    summary:
      "Hydrogen-sulfide oxidizing bacteria sustain dense colonies of Rimicaris shrimp and tube worms completely decoupled from solar energy.",
  },
  {
    code: "VENT-C9 // 5,890 M",
    title: "SERPENTINITE SEEPS",
    temp: "4.2 °C",
    summary:
      "Tectonic hydration of mantle peridotite releases methane and alkaline plumes along the Mariana forearc subduction fault.",
  },
];

const HISTORICAL_DIVES = [
  {
    vessel: "BATHYSCAPHE TRIESTE",
    date: "23 JAN 1960",
    crew: "JACQUES PICCARD & DON WALSH",
    depth: "10,916 M",
    duration: "20 MIN ON BOTTOM",
    note: "First human descent to Challenger Deep. Observed flatfish and shrimp surviving under 1,080 atmospheres despite outer plexiglass window fracture.",
  },
  {
    vessel: "DEEPSEA CHALLENGER",
    date: "26 MAR 2012",
    crew: "JAMES CAMERON",
    depth: "10,908 M",
    duration: "2H 36M ON BOTTOM",
    note: "Solo vertical-torpedo submersible descent capturing high-definition 3D imagery, amphipod gigantism samples, and microbial mat cores.",
  },
];

export function DescentExperience() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const horizontalPinRef = useRef<HTMLDivElement | null>(null);
  const horizontalTrackRef = useRef<HTMLDivElement | null>(null);
  const finalePinRef = useRef<HTMLDivElement | null>(null);
  const sonarHintRef = useRef<HTMLDivElement | null>(null);

  const { scrollToZone, scrollToProgress } = useSmoothScroll();

  useEffect(() => {
    const dismissHint = () => {
      if (!sonarHintRef.current) return;
      gsap.to(sonarHintRef.current, {
        opacity: 0,
        y: 8,
        duration: 0.45,
        ease: "power2.out",
        onComplete: () => {
          if (sonarHintRef.current) {
            sonarHintRef.current.style.display = "none";
          }
        },
      });
    };
    window.addEventListener("hadal:sonar-ping", dismissHint, { once: true });
    return () => window.removeEventListener("hadal:sonar-ping", dismissHint);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // 1. Hero Reticle Entrance + Continuous Spin
      const heroPaths = root.querySelectorAll<SVGGeometryElement>(".hero-draw-path");
      heroPaths.forEach((path) => {
        const len = path.getTotalLength ? path.getTotalLength() : 400;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.8,
          delay: 0.2,
          ease: "power3.out",
        });
      });

      gsap.to(".hero-ring-cw", {
        rotation: 360,
        duration: 42,
        repeat: -1,
        ease: "none",
        transformOrigin: "50% 50%",
      });

      gsap.to(".hero-ring-ccw", {
        rotation: -360,
        duration: 28,
        repeat: -1,
        ease: "none",
        transformOrigin: "50% 50%",
      });

      gsap.fromTo(
        ".hero-stagger",
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          delay: 0.25,
          ease: "power3.out",
        },
      );

      // 2. Scrubbed Parallax Depth Watermarks
      gsap.utils.toArray<HTMLElement>(".depth-watermark").forEach((mark) => {
        gsap.fromTo(
          mark,
          { yPercent: 18 },
          {
            yPercent: -22,
            ease: "none",
            scrollTrigger: {
              trigger: mark.closest("section") || mark,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      });

      // 3. Twilight Zone Light Shafts + Dossier Cards + Gauge Bars
      gsap.fromTo(
        ".twilight-shafts",
        { opacity: 0.72, y: -40 },
        {
          opacity: 0.04,
          y: 90,
          ease: "none",
          scrollTrigger: {
            trigger: "#zone-mesopelagic",
            start: "top 80%",
            end: "bottom 20%",
            scrub: true,
          },
        },
      );

      gsap.fromTo(
        ".twilight-card",
        { y: 64, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.16,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".twilight-cards-grid",
            start: "top 78%",
            once: true,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>(".gauge-fill").forEach((bar) => {
        const target = bar.dataset.fill || "50";
        gsap.fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: Number(target) / 100,
            duration: 1.2,
            ease: "power3.out",
            transformOrigin: "left center",
            scrollTrigger: {
              trigger: bar,
              start: "top 86%",
              once: true,
            },
          },
        );
      });

      // 4. Bathypelagic Pinned Horizontal Bioluminescence Showcase
      const pinEl = horizontalPinRef.current;
      const trackEl = horizontalTrackRef.current;
      if (pinEl && trackEl) {
        gsap.to(trackEl, {
          x: () => -(trackEl.scrollWidth - pinEl.clientWidth + 48),
          ease: "none",
          scrollTrigger: {
            trigger: pinEl,
            start: "top top",
            end: () => `+=${Math.max(900, trackEl.scrollWidth - pinEl.clientWidth)}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
      }

      // 5. Abyssopelagic Typographic Scaling & Trench SVG Stroke Drawing
      gsap.fromTo(
        ".abyssal-scale-title",
        { scale: 0.86, opacity: 0.4 },
        {
          scale: 1.05,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#zone-abyssopelagic",
            start: "top 75%",
            end: "center center",
            scrub: true,
          },
        },
      );

      const trenchPaths = root.querySelectorAll<SVGGeometryElement>(".trench-draw-path");
      trenchPaths.forEach((path) => {
        const len = path.getTotalLength ? path.getTotalLength() : 900;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".trench-schematic",
            start: "top 82%",
            end: "bottom 42%",
            scrub: 0.6,
          },
        });
      });

      gsap.fromTo(
        ".abyss-vent-card",
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".abyss-vents-grid",
            start: "top 80%",
            once: true,
          },
        },
      );

      // 6. Hadalpelagic Pinned Arrival & Sonar Ping Rings
      if (finalePinRef.current) {
        ScrollTrigger.create({
          trigger: finalePinRef.current,
          start: "top top",
          end: "+=95%",
          pin: true,
          pinSpacing: true,
        });
      }

      gsap.to(".challenger-ping", {
        scale: 1.9,
        opacity: 0,
        duration: 2.6,
        stagger: 0.85,
        repeat: -1,
        ease: "power2.out",
        transformOrigin: "50% 50%",
      });

      gsap.fromTo(
        ".hadal-log-card",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.16,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".hadal-logs-grid",
            start: "top 84%",
            once: true,
          },
        },
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative w-full">
      <GiantSquidOverlay triggerSelector="#bio-208-giant-squid" />

      {/* =====================================================================
          CHAPTER 1: EPIPELAGIC / SUNLIGHT ZONE (0m - 200m)
      ===================================================================== */}
      <section
        id="zone-epipelagic"
        data-cinema-fade
        className="relative z-10 px-6 sm:px-12 lg:px-16 border-b border-white/10"
      >
        <div
          aria-hidden="true"
          className="depth-watermark pointer-events-none select-none absolute right-6 lg:right-16 top-24 font-display font-extrabold text-[18vw] lg:text-[13vw] leading-none text-white/[0.035] tracking-tighter"
        >
          00000M
        </div>

        <div className="min-h-screen flex flex-col justify-between pt-24 pb-20">
          <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
            <div className="lg:col-span-8 space-y-6">
              <div className="hero-stagger inline-flex flex-wrap items-center gap-3 border border-white/15 bg-black/30 backdrop-blur-xl px-4 py-2 font-mono text-[11px] tracking-[0.22em] text-cyan-200">
                <Crosshair className="h-3.5 w-3.5 text-[#00F0FF]" />
                <span>11°22&apos;24&quot;N 142°35&apos;30&quot;E</span>
                <span className="text-white/30">|</span>
                <span className="text-white/75">SECTOR // CHALLENGER AXIS</span>
              </div>

              <RevealText
                as="h1"
                mode="lines"
                immediate
                delay={0.1}
                stagger={0.1}
                text={"DESCEND\nINTO THE\nABYSS"}
                className="chromatic-title font-display font-extrabold text-5xl sm:text-6xl lg:text-[5.5rem] xl:text-[6.6rem] leading-[0.92] tracking-[-0.03em] text-white"
              />

              <p className="hero-stagger max-w-xl font-mono text-xs sm:text-sm leading-relaxed text-cyan-100/80 tracking-wide">
                BATHYMETRIC EXPEDITION ARCHIVE // MARIANA SUBDUCTION TRENCH. DESCENDING
                THROUGH FIVE OCEANIC STRATA FROM SOLAR SURFACE CAUSTICS TO 1,086
                ATMOSPHERES OF CRUSHING HADAL PRESSURE.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-4 pt-1">
                <MagneticButton onClick={() => scrollToZone("mesopelagic")}>
                  <span>INITIATE DESCENT</span>
                  <ArrowDown className="h-4 w-4" />
                </MagneticButton>
                <MagneticButton href="/sonar" variant="ghost">
                  <span>OPEN SONAR ATLAS</span>
                  <ArrowUpRight className="h-4 w-4" />
                </MagneticButton>
              </div>
            </div>

            {/* Rotating SVG Compass / Sonar Reticle */}
            <div className="lg:col-span-4 flex justify-center lg:justify-end hero-stagger">
              <div className="relative h-60 w-60 sm:h-72 sm:w-72 flex items-center justify-center">
              <svg
                viewBox="0 0 320 320"
                className="w-full h-full overflow-visible"
                fill="none"
              >
                <g className="hero-ring-cw">
                  <circle
                    cx="160"
                    cy="160"
                    r="146"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="1"
                    strokeDasharray="4 8"
                    className="hero-draw-path"
                  />
                  <path
                    d="M160 6 L160 22 M160 298 L160 314 M6 160 L22 160 M298 160 L314 160"
                    stroke="#00F0FF"
                    strokeWidth="1.5"
                    className="hero-draw-path"
                  />
                </g>
                <g className="hero-ring-ccw">
                  <circle
                    cx="160"
                    cy="160"
                    r="112"
                    stroke="rgba(0,240,255,0.45)"
                    strokeWidth="1"
                    strokeDasharray="24 12 6 12"
                    className="hero-draw-path"
                  />
                </g>
                <circle
                  cx="160"
                  cy="160"
                  r="64"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1"
                  className="hero-draw-path"
                />
                <line
                  x1="160"
                  y1="72"
                  x2="160"
                  y2="248"
                  stroke="rgba(0,240,255,0.3)"
                  strokeWidth="1"
                  className="hero-draw-path"
                />
                <line
                  x1="72"
                  y1="160"
                  x2="248"
                  y2="160"
                  stroke="rgba(0,240,255,0.3)"
                  strokeWidth="1"
                  className="hero-draw-path"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center font-mono">
                <Compass className="h-5 w-5 text-[#00F0FF] mb-1.5" />
                <span className="text-[10px] tracking-[0.26em] text-white/55">
                  ZONE 01
                </span>
                <span className="text-xs font-bold tracking-[0.2em] text-white">
                  000 — 200 M
                </span>
                <span className="text-[9px] tracking-[0.2em] text-[#00F0FF] mt-1">
                  EPIPELAGIC
                </span>
              </div>
            </div>
          </div>
        </div>

          {/* Animated Scroll Cue */}
          <div className="max-w-[1440px] w-full mx-auto flex items-end justify-between border-t border-white/10 pt-5">
            <div className="flex items-center gap-4 font-mono text-[10px] tracking-[0.25em] text-white/60">
              <span className="relative flex h-7 w-px bg-white/20 overflow-hidden">
                <span className="absolute top-0 left-0 w-full h-4 bg-[#00F0FF] animate-bounce" />
              </span>
              <span>SCROLL TO SUBMERGE // VECTOR 180° DOWN</span>
            </div>
            <div className="hidden sm:block font-mono text-[10px] tracking-[0.22em] text-white/45">
              SURFACE TEMP 24.2 °C // 1.0 ATM
            </div>
          </div>
        </div>

        {/* Epipelagic Surface-to-Thermocline Corridor */}
        <div className="min-h-[45vh] max-w-[1440px] w-full mx-auto flex items-center py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full font-mono">
            <div className="glass-panel p-6 space-y-2">
              <div className="text-[10px] tracking-[0.22em] text-[#00F0FF]">
                000M — 050M // MIXED LAYER
              </div>
              <div className="text-sm font-bold text-white">SOLAR CAUSTIC REFRACTION</div>
              <p className="text-xs text-white/60 leading-relaxed">
                Surface wave lensing concentrates downwelling cyan radiation across the
                wind-stirred epipelagic canopy.
              </p>
            </div>
            <div className="glass-panel p-6 space-y-2">
              <div className="text-[10px] tracking-[0.22em] text-[#00F0FF]">
                050M — 140M // EUPHOTIC FLOOR
              </div>
              <div className="text-sm font-bold text-white">CHLOROPHYLL MAXIMUM</div>
              <p className="text-xs text-white/60 leading-relaxed">
                Phytoplankton scattering peaks just above the seasonal thermocline before
                light decays exponentially.
              </p>
            </div>
            <div className="glass-panel p-6 space-y-2">
              <div className="text-[10px] tracking-[0.22em] text-[#00F0FF]">
                140M — 200M // UPPER THERMOCLINE
              </div>
              <div className="text-sm font-bold text-white">21.0 ATM COMPRESSION</div>
              <p className="text-xs text-white/60 leading-relaxed">
                Acoustic impedance shifts sharply as ambient temperature drops toward the
                mesopelagic twilight gateway.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 2: MESOPELAGIC / TWILIGHT ZONE (200m - 1,000m)
      ===================================================================== */}
      <section
        id="zone-mesopelagic"
        data-cinema-fade
        className="relative z-10 min-h-[165vh] px-6 sm:px-12 lg:px-20 py-28 border-b border-white/10 overflow-hidden"
      >
        {/* Fading Underwater Light Shafts */}
        <div
          aria-hidden="true"
          className="twilight-shafts pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute -top-24 left-[12%] w-44 h-[130%] rotate-[16deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(124,238,255,0.22) 0%, rgba(29,78,216,0.06) 55%, transparent 100%)",
              filter: "blur(24px)",
            }}
          />
          <div
            className="absolute -top-32 left-[46%] w-64 h-[135%] rotate-[12deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(124,238,255,0.16) 0%, rgba(29,78,216,0.04) 50%, transparent 100%)",
              filter: "blur(32px)",
            }}
          />
          <div
            className="absolute -top-20 right-[14%] w-36 h-[125%] rotate-[19deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(0,240,255,0.14) 0%, transparent 72%)",
              filter: "blur(20px)",
            }}
          />
        </div>

        <div
          aria-hidden="true"
          className="depth-watermark pointer-events-none select-none absolute left-6 lg:left-16 top-20 font-display font-extrabold text-[18vw] lg:text-[13vw] leading-none text-white/[0.03] tracking-tighter"
        >
          00200M
        </div>

        <div className="relative max-w-[1440px] mx-auto space-y-16">
          <div className="max-w-3xl space-y-5">
            <div className="font-mono text-[11px] tracking-[0.26em] text-[#00F0FF]">
              STRATUM 02 // 200M — 1,000M // MESOPELAGIC TWILIGHT
            </div>
            <RevealText
              as="h2"
              mode="words"
              text="THE PHOTIC BOUNDARY COLLAPSES INTO AZURE SHADOW."
              className="chromatic-title font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl leading-[1.02] tracking-tight text-white"
            />
            <p className="font-mono text-xs sm:text-sm text-white/70 leading-relaxed max-w-2xl">
              Red and yellow wavelengths vanish first. Below 200 meters, only narrow-band
              blue photons survive, triggering the largest daily vertical migration of
              biomass on Earth.
            </p>
          </div>

          <div className="twilight-cards-grid grid grid-cols-1 lg:grid-cols-3 gap-6">
            {TWILIGHT_DOSSIERS.map((dossier) => (
              <article
                key={dossier.code}
                id={dossier.species === "Architeuthis dux" ? "bio-208-giant-squid" : undefined}
                data-cursor="inspect"
                className="twilight-card glass-panel border-trace p-7 flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-[#00F0FF]">
                    <span>{dossier.code}</span>
                    <span className="border border-[#00F0FF]/35 px-2 py-0.5">
                      {dossier.depth}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-2xl text-white">
                      {dossier.common}
                    </h3>
                    <div className="font-mono text-xs italic text-cyan-200/70 mt-0.5">
                      {dossier.species}
                    </div>
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-white/70">
                    {dossier.notes}
                  </p>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-4 font-mono">
                  <div className="flex justify-between text-[10px] tracking-[0.18em] text-white/60">
                    <span>HYDROSTATIC LOAD</span>
                    <span className="text-white">{dossier.pressure}</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                    <div
                      className="gauge-fill h-full bg-gradient-to-r from-[#00F0FF] to-[#1D4ED8]"
                      data-fill={dossier.fillPct}
                      style={{ transform: "scaleX(0)" }}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 3: BATHYPELAGIC / MIDNIGHT ZONE (1,000m - 4,000m)
          Pinned Horizontal Showcase + Cursor Floodlight Engagement
      ===================================================================== */}
      <section
        id="zone-bathypelagic"
        data-cinema-fade
        className="relative z-10 border-b border-white/10"
      >
        <div
          ref={horizontalPinRef}
          className="relative min-h-screen flex flex-col justify-center overflow-hidden px-6 sm:px-12 lg:px-20 py-24"
        >
          <div
            aria-hidden="true"
            className="depth-watermark pointer-events-none select-none absolute right-8 top-16 font-display font-extrabold text-[18vw] lg:text-[13vw] leading-none text-white/[0.03] tracking-tighter"
          >
            01000M
          </div>

          <div className="max-w-[1440px] w-full mx-auto mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.22em] text-[#00F0FF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>SOLAR FLUX: 0.000% // SUBMERSIBLE FLOODLIGHT ENGAGED</span>
              </div>
              <RevealText
                as="h2"
                mode="words"
                text="MIDNIGHT BIOLUMINESCENCE"
                className="chromatic-title font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight text-white"
              />
            </div>
            <p className="max-w-md font-mono text-xs text-white/65 leading-relaxed">
              Sweep the floodlight cursor across the darkness to uncover hidden sonar
              coordinates. Scroll vertically to scrub the bioluminescent dossier array.
            </p>
          </div>

          {/* Horizontal Scrubbed Track */}
          <div
            ref={horizontalTrackRef}
            className="flex items-stretch gap-6 w-max pr-16 will-change-transform"
          >
            {BIOLUMINESCENT_CARDS.map((card, idx) => (
              <article
                key={card.id}
                data-cursor="interactive"
                className="glass-panel-deep border-trace w-[82vw] sm:w-[440px] lg:w-[480px] shrink-0 p-8 flex flex-col justify-between gap-8 group hover:border-[#00F0FF]/55 transition-colors duration-300"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em]">
                    <span className="text-[#00F0FF]">
                      0{idx + 1} {"//"} {card.depth}
                    </span>
                    <span className="px-2.5 py-1 border border-white/15 bg-black/40 text-cyan-200">
                      PEAK {card.wavelength}
                    </span>
                  </div>

                  <div className="h-24 border border-white/10 bg-black/40 relative overflow-hidden flex items-center justify-center">
                    <div
                      className="h-14 w-14 rounded-full blur-md opacity-60 group-hover:opacity-100 group-hover:scale-125 transition-all duration-500"
                      style={{
                        background:
                          card.id === "malacosteus"
                            ? "radial-gradient(circle, #FF5500 0%, transparent 70%)"
                            : "radial-gradient(circle, #00F0FF 0%, transparent 70%)",
                      }}
                    />
                    <span className="relative font-mono text-[10px] tracking-[0.28em] text-white/75">
                      PHOTOPHORE SIGNATURE
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-2xl text-white group-hover:text-[#00F0FF] transition-colors">
                      {card.title}
                    </h3>
                    <div className="font-mono text-xs text-white/50 mt-1">{card.taxa}</div>
                  </div>

                  <p className="font-mono text-xs leading-relaxed text-white/70">
                    {card.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-5">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                    BATHYPELAGIC ARCHIVE
                  </span>
                  <MagneticButton href="/archive" variant="ghost" className="px-4 py-2 text-[10px]">
                    <span>INSPECT</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 4: ABYSSOPELAGIC / ABYSSAL ZONE (4,000m - 6,000m)
          Hydrothermal Vents + Scrubbed Trench Cross-Section SVG
      ===================================================================== */}
      <section
        id="zone-abyssopelagic"
        data-cinema-fade
        className="relative z-10 min-h-[175vh] px-6 sm:px-12 lg:px-20 py-28 border-b border-white/10 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="depth-watermark pointer-events-none select-none absolute left-6 lg:left-20 top-24 font-display font-extrabold text-[18vw] lg:text-[13vw] leading-none text-white/[0.03] tracking-tighter"
        >
          04000M
        </div>

        <div className="relative max-w-[1440px] mx-auto space-y-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-4">
              <div className="font-mono text-[11px] tracking-[0.26em] text-[#00F0FF]">
                STRATUM 04 // 4,000M — 6,000M // ABYSSAL PLAIN & SUBDUCTION RIM
              </div>
              <h2 className="abyssal-scale-title chromatic-title font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight text-white origin-left">
                CRUSHING
                <br />
                EQUILIBRIUM
              </h2>
            </div>
            <p className="max-w-md font-mono text-xs sm:text-sm text-white/65 leading-relaxed">
              Where the Pacific tectonic plate bends and plunges beneath the Mariana
              arc, carving the deepest geological scar on Earth.
            </p>
          </div>

          {/* Self-Drawing Mariana Trench Cross-Section SVG Schematic */}
          <div className="trench-schematic glass-panel-deep p-6 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] tracking-[0.22em]">
              <span className="flex items-center gap-2 text-[#00F0FF]">
                <Layers className="h-3.5 w-3.5" />
                <span>MARIANA SUBDUCTION CROSS-SECTION // PROFILE WNW—ESE</span>
              </span>
              <span className="text-white/50">VERTICAL EXAGGERATION 4.2x</span>
            </div>

            <div className="relative w-full overflow-hidden">
              <svg
                viewBox="0 0 1200 420"
                className="w-full h-auto"
                fill="none"
              >
                {/* Depth Reference Grid */}
                <line
                  x1="40"
                  y1="70"
                  x2="1160"
                  y2="70"
                  stroke="rgba(255,255,255,0.12)"
                  strokeDasharray="4 6"
                  className="trench-draw-path"
                />
                <line
                  x1="40"
                  y1="170"
                  x2="1160"
                  y2="170"
                  stroke="rgba(255,255,255,0.12)"
                  strokeDasharray="4 6"
                  className="trench-draw-path"
                />
                <line
                  x1="40"
                  y1="270"
                  x2="1160"
                  y2="270"
                  stroke="rgba(255,255,255,0.12)"
                  strokeDasharray="4 6"
                  className="trench-draw-path"
                />
                <line
                  x1="40"
                  y1="370"
                  x2="1160"
                  y2="370"
                  stroke="rgba(255,85,0,0.38)"
                  strokeDasharray="6 6"
                  className="trench-draw-path"
                />

                {/* Bathymetric Trench Profile */}
                <path
                  d="M40 95 L180 105 L290 135 L410 190 L520 285 L595 362 L645 372 L705 348 L800 245 L915 170 L1040 138 L1160 128"
                  stroke="#00F0FF"
                  strokeWidth="2.5"
                  className="trench-draw-path"
                />

                {/* Subducting Pacific Plate Slab */}
                <path
                  d="M1160 165 L950 185 L770 280 L615 405"
                  stroke="rgba(255, 85, 0, 0.75)"
                  strokeWidth="1.8"
                  strokeDasharray="8 6"
                  className="trench-draw-path"
                />

                {/* Challenger Deep Vertical Axis */}
                <line
                  x1="620"
                  y1="40"
                  x2="620"
                  y2="372"
                  stroke="#FF5500"
                  strokeWidth="1.2"
                  strokeDasharray="3 5"
                  className="trench-draw-path"
                />
                <circle
                  cx="620"
                  cy="372"
                  r="8"
                  stroke="#FF5500"
                  strokeWidth="2"
                  className="trench-draw-path"
                />
                <circle cx="620" cy="372" r="3" fill="#FF5500" />

                {/* Labels */}
                <text
                  x="50"
                  y="62"
                  fill="rgba(255,255,255,0.5)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  2,000 M // MARIANA FOREARC
                </text>
                <text
                  x="50"
                  y="162"
                  fill="rgba(255,255,255,0.5)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  4,500 M // ABYSSAL PLAIN
                </text>
                <text
                  x="50"
                  y="262"
                  fill="rgba(255,255,255,0.5)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  7,500 M // SIRENA BENCH
                </text>
                <text
                  x="638"
                  y="394"
                  fill="#FF5500"
                  fontSize="12"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  10,984 M // CHALLENGER DEEP AXIS
                </text>
                <text
                  x="930"
                  y="114"
                  fill="rgba(0,240,255,0.75)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  PACIFIC PLATE SUBDUCTION →
                </text>
              </svg>
            </div>
          </div>

          {/* Hydrothermal Vent Telemetry Cards */}
          <div className="abyss-vents-grid grid grid-cols-1 md:grid-cols-3 gap-6">
            {ABYSSAL_VENTS.map((vent) => (
              <article
                key={vent.code}
                data-cursor="interactive"
                className="abyss-vent-card glass-panel border-trace p-6 space-y-4"
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em]">
                  <span className="text-[#00F0FF]">{vent.code}</span>
                  <span className="flex items-center gap-1.5 text-[#FF5500]">
                    <Flame className="h-3.5 w-3.5" />
                    {vent.temp}
                  </span>
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  {vent.title}
                </h3>
                <p className="font-mono text-xs leading-relaxed text-white/65">
                  {vent.summary}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHAPTER 5: HADALPELAGIC / CHALLENGER DEEP (6,000m - 10,984m)
          Critical Pressure + Pinned Arrival Screen
      ===================================================================== */}
      <section id="zone-hadalpelagic" data-cinema-fade className="relative z-10">
        {/* Approach Ramp (6,000m -> 9,800m) */}
        <div className="min-h-[85vh] px-6 sm:px-12 lg:px-20 py-28 flex flex-col justify-center border-b border-white/10">
          <div className="max-w-[1440px] w-full mx-auto space-y-8">
            <div className="inline-flex items-center gap-3 border border-[#FF5500]/55 bg-[#FF5500]/10 px-4 py-2 font-mono text-[11px] tracking-[0.22em] text-[#FF5500]">
              <ShieldAlert className="h-4 w-4 animate-pulse" />
              <span>DEPTH &gt; 8,000M // TITANIUM HULL COMPRESSION WARNING</span>
            </div>

            <RevealText
              as="h2"
              mode="lines"
              text={"ENTERING THE\nHADAL TRENCH\nFINAL APPROACH"}
              className="chromatic-title font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl leading-[0.94] tracking-tight text-white"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl pt-4 font-mono">
              <div className="glass-panel p-5 border-l-2 border-l-[#FF5500]">
                <div className="text-[10px] tracking-[0.2em] text-white/50">
                  COMPRESSIVE LOAD
                </div>
                <div className="text-2xl font-bold text-[#FF5500] mt-1">1,086 ATM</div>
                <div className="text-[11px] text-white/60 mt-1">
                  15,960 PSI ON PRESSURE SPHERE
                </div>
              </div>
              <div className="glass-panel p-5 border-l-2 border-l-[#00F0FF]">
                <div className="text-[10px] tracking-[0.2em] text-white/50">
                  ACOUSTIC LATENCY
                </div>
                <div className="text-2xl font-bold text-[#00F0FF] mt-1">14.64 SEC</div>
                <div className="text-[11px] text-white/60 mt-1">
                  ROUND-TRIP SURFACE TELEMETRY
                </div>
              </div>
              <div className="glass-panel p-5 border-l-2 border-l-white/40">
                <div className="text-[10px] tracking-[0.2em] text-white/50">
                  TRENCH FLOOR
                </div>
                <div className="text-2xl font-bold text-white mt-1">10,984 M</div>
                <div className="text-[11px] text-white/60 mt-1">
                  CHALLENGER DEEP EASTERN BASIN
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Arrival Finale */}
        <div
          ref={finalePinRef}
          className="relative min-h-screen px-6 sm:px-12 lg:px-20 py-24 flex flex-col justify-center overflow-hidden"
        >
          {/* Hydrothermal Deep Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 85%, rgba(59, 19, 8, 0.72) 0%, rgba(255, 85, 0, 0.14) 28%, transparent 65%)",
            }}
          />

          <div
            aria-hidden="true"
            className="depth-watermark pointer-events-none select-none absolute right-6 lg:right-20 top-20 font-display font-extrabold text-[18vw] lg:text-[13vw] leading-none text-[#FF5500]/[0.06] tracking-tighter"
          >
            10984M
          </div>

          <div className="relative max-w-[1440px] w-full mx-auto space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.25em] text-[#FF5500]">
                  <Radio className="h-4 w-4 animate-pulse" />
                  <span>TOUCHDOWN CONFIRMED // CHALLENGER DEEP SEDIMENT BED</span>
                </div>
                <h2 className="chromatic-title font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl leading-[0.94] tracking-tight text-white">
                  10,984 METERS
                  <span className="block text-[#00F0FF]">BOTTOM REACHED</span>
                </h2>
              </div>

              {/* Expanding Acoustic Ping SVG */}
              <div className="hidden sm:flex items-center justify-center relative h-32 w-32 shrink-0">
                <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                  <circle
                    cx="60"
                    cy="60"
                    r="24"
                    fill="none"
                    stroke="#FF5500"
                    strokeWidth="1.5"
                    className="challenger-ping"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="24"
                    fill="none"
                    stroke="#00F0FF"
                    strokeWidth="1.5"
                    className="challenger-ping"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="24"
                    fill="none"
                    stroke="#FF5500"
                    strokeWidth="1"
                    className="challenger-ping"
                  />
                  <circle cx="60" cy="60" r="5" fill="#FF5500" />
                </svg>
              </div>
            </div>

            {/* Historical Dive Logs */}
            <div className="hadal-logs-grid grid grid-cols-1 lg:grid-cols-2 gap-6">
              {HISTORICAL_DIVES.map((dive) => (
                <article
                  key={dive.vessel}
                  data-cursor="interactive"
                  className="hadal-log-card glass-panel-deep border-trace p-7 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.2em]">
                    <span className="text-[#FF5500]">HISTORICAL LOG // {dive.date}</span>
                    <span className="border border-white/15 px-2.5 py-0.5 text-white">
                      {dive.depth}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-2xl text-white">
                      {dive.vessel}
                    </h3>
                    <div className="font-mono text-xs text-[#00F0FF] mt-1">
                      {dive.crew} — {dive.duration}
                    </div>
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-white/70">
                    {dive.note}
                  </p>
                </article>
              ))}
            </div>

            {/* Final Navigation CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2 pb-10">
              <MagneticButton href="/sonar" variant="cyan">
                <Activity className="h-4 w-4" />
                <span>EXPLORE SONAR ATLAS</span>
              </MagneticButton>
              <MagneticButton href="/archive" variant="amber">
                <Sparkles className="h-4 w-4" />
                <span>SPECIMEN ARCHIVE</span>
              </MagneticButton>
              <MagneticButton onClick={() => scrollToProgress(0, 2.0)} variant="ghost">
                <RotateCcw className="h-4 w-4" />
                <span>SURFACE ASCENT</span>
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom-left subtle Click-to-Sonar Hint (fades out after first sonar click) */}
      <div
        ref={sonarHintRef}
        data-cinema-fade
        className="fixed bottom-14 left-4 sm:left-8 z-30 pointer-events-none hidden sm:flex items-center gap-2.5 border border-[#00F0FF]/25 bg-black/45 backdrop-blur-xl px-3.5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-cyan-200/80"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-pulse" />
        <span>CLICK ANYWHERE TO FIRE SONAR PULSE</span>
      </div>
    </div>
  );
}
