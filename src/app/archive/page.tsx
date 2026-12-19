"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import {
  ArrowDownRight,
  ArrowLeft,
  ChevronRight,
  FileText,
  Gauge,
  Sparkles,
  Thermometer,
  X,
} from "lucide-react";
import { SpecimenIllustration } from "@/components/archive/SpecimenIllustration";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { RevealText } from "@/components/ui/RevealText";
import {
  ARCHIVE_ENTRIES,
  ARCHIVE_FILTERS,
  type ArchiveEntry,
  type ArchiveFilterId,
} from "@/lib/archiveSpecimens";

export default function SpecimenArchivePage() {
  const { requestDepthJump } = useSmoothScroll();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);

  const [filter, setFilter] = useState<ArchiveFilterId>("ALL");
  const [selectedEntry, setSelectedEntry] = useState<ArchiveEntry | null>(null);

  const visibleEntries = useMemo(
    () => ARCHIVE_ENTRIES.filter((entry) => entry.filters.includes(filter)),
    [filter],
  );

  const handleFilterChange = (nextFilter: ArchiveFilterId) => {
    if (nextFilter === filter) return;
    gsap.registerPlugin(Flip);
    if (gridRef.current) {
      const cards = gridRef.current.querySelectorAll<HTMLElement>(".archive-card");
      if (cards.length > 0) {
        flipStateRef.current = Flip.getState(cards);
      }
    }
    setFilter(nextFilter);
  };

  // GSAP Flip + stagger transition whenever visible cards change
  useLayoutEffect(() => {
    gsap.registerPlugin(Flip);
    const grid = gridRef.current;
    if (!grid) return;

    const cards = grid.querySelectorAll<HTMLElement>(".archive-card");
    if (flipStateRef.current) {
      Flip.from(flipStateRef.current, {
        targets: cards,
        duration: 0.52,
        ease: "power3.out",
        stagger: 0.045,
        onEnter: (elements) =>
          gsap.fromTo(
            elements,
            { opacity: 0, y: 22, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.05, ease: "power3.out" },
          ),
      });
      flipStateRef.current = null;
    } else {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.06, ease: "power3.out" },
      );
    }
  }, [visibleEntries]);

  // Slide-over drawer entrance & telemetry bar animation
  useEffect(() => {
    if (!selectedEntry || !drawerRef.current) return;

    const ctx = gsap.context(() => {
      if (backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.28, ease: "power2.out" },
        );
      }
      gsap.fromTo(
        drawerRef.current,
        { x: "100%", opacity: 0.4 },
        { x: "0%", opacity: 1, duration: 0.42, ease: "power3.out" },
      );
      gsap.fromTo(
        ".dossier-bar-fill",
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.75,
          delay: 0.16,
          stagger: 0.07,
          ease: "power3.out",
          transformOrigin: "left center",
        },
      );
    }, drawerRef);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedEntry(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      ctx.revert();
    };
  }, [selectedEntry]);

  const closeDrawer = () => {
    if (!drawerRef.current) {
      setSelectedEntry(null);
      return;
    }
    gsap.to(drawerRef.current, {
      x: "100%",
      opacity: 0,
      duration: 0.26,
      ease: "power2.in",
      onComplete: () => setSelectedEntry(null),
    });
    if (backdropRef.current) {
      gsap.to(backdropRef.current, { opacity: 0, duration: 0.24 });
    }
  };

  return (
    <div data-cinema-fade className="min-h-screen px-6 sm:px-12 lg:px-20 pt-28 pb-28">
      <div className="max-w-[1440px] mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.25em] text-[#00F0FF]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SCIENTIFIC SPECIMEN VAULT // BATHYMETRIC REGISTRY</span>
            </div>
            <RevealText
              as="h1"
              mode="words"
              immediate
              text="THE SPECIMEN VAULT"
              className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight text-white"
            />
            <p className="max-w-2xl font-mono text-xs sm:text-sm text-white/65 leading-relaxed">
              Verified biological organisms and full-ocean-depth submersibles cataloged across
              the Mariana water column. Select any dossier to inspect structural telemetry or
              jump directly to its descent stratum.
            </p>
          </div>

          <MagneticButton href="/" variant="ghost">
            <ArrowLeft className="h-4 w-4" />
            <span>RETURN TO DESCENT</span>
          </MagneticButton>
        </div>

        {/* Interactive Zone Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter specimens by depth zone"
          className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.16em]"
        >
          {ARCHIVE_FILTERS.map((tab) => {
            const count = ARCHIVE_ENTRIES.filter((e) => e.filters.includes(tab.id)).length;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-cursor="interactive"
                onClick={() => handleFilterChange(tab.id)}
                className={`border-trace border px-3.5 py-2 transition-colors flex items-center gap-2 ${
                  active
                    ? "border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]"
                    : "border-white/15 bg-black/35 text-white/65 hover:text-white hover:border-white/35"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 ${
                    active ? "bg-[#00F0FF]/20 text-[#00F0FF]" : "bg-white/5 text-white/45"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Specimen Grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {visibleEntries.map((entry) => {
            const isCritical = entry.depthMeters >= 8000;
            return (
              <article
                key={entry.id}
                data-flip-id={entry.id}
                data-cursor="inspect"
                onClick={() => setSelectedEntry(entry)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedEntry(entry);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Open dossier for ${entry.commonName} (${entry.scientificName})`}
                className="archive-card glass-panel-deep border-trace group p-6 flex flex-col justify-between gap-5 text-left transition-transform duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00F0FF]"
              >
                <div className="space-y-4">
                  {/* Top Metadata Row */}
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.18em]">
                    <span className="text-[#00F0FF]">{entry.code}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 border ${
                          isCritical
                            ? "border-[#FF5500]/55 bg-[#FF5500]/10 text-[#FF5500]"
                            : "border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[#00F0FF]"
                        }`}
                      >
                        {entry.depthLabel}
                      </span>
                    </div>
                  </div>

                  {/* Procedural Scientific SVG Illustration */}
                  <div className="relative h-40 w-full border border-white/10 bg-black/45 overflow-hidden p-2 group-hover:border-[#00F0FF]/35 transition-colors">
                    <SpecimenIllustration
                      id={entry.id}
                      accent={isCritical ? "amber" : "cyan"}
                    />
                    <span className="absolute bottom-2 right-2.5 font-mono text-[9px] tracking-[0.2em] text-white/45">
                      {entry.zoneTag}
                    </span>
                  </div>

                  {/* Nomenclature */}
                  <div>
                    <h2 className="font-display font-bold text-2xl text-white group-hover:text-[#00F0FF] transition-colors">
                      {entry.commonName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs mt-0.5">
                      <span className="italic text-cyan-200/75">{entry.scientificName}</span>
                      <span className="text-white/25">{"//"}</span>
                      <span className="text-[10px] tracking-[0.14em] text-white/50 uppercase">
                        {entry.subtitle}
                      </span>
                    </div>
                  </div>

                  <p className="font-mono text-xs leading-relaxed text-white/70 line-clamp-3">
                    {entry.summary}
                  </p>
                </div>

                {/* Footer Telemetry Bar */}
                <div className="border-t border-white/10 pt-4 flex items-center justify-between font-mono text-[10px] tracking-[0.16em]">
                  <div className="flex items-center gap-2">
                    <span className="text-white/45">PRESSURE</span>
                    <span className={isCritical ? "text-[#FF5500] font-bold" : "text-cyan-200 font-bold"}>
                      {entry.pressureRating}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#00F0FF] group-hover:translate-x-0.5 transition-transform">
                    <span>DOSSIER</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          SLIDE-OVER SCIENTIFIC DOSSIER DRAWER
      ===================================================================== */}
      {selectedEntry && (
        <div className="fixed inset-x-0 top-16 bottom-20 lg:bottom-12 z-50 flex justify-end">
          {/* Backdrop Scrim */}
          <div
            ref={backdropRef}
            onClick={closeDrawer}
            aria-hidden="true"
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <aside
            ref={drawerRef}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedEntry.commonName} Scientific Dossier`}
            className="no-scrollbar relative z-10 h-full w-full max-w-[520px] border-l border-white/15 bg-[#020612]/95 backdrop-blur-2xl overflow-y-auto p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-[-24px_0_80px_rgba(0,0,0,0.85)]"
          >
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[#00F0FF]">
                    <FileText className="h-3.5 w-3.5" />
                    <span>{selectedEntry.code}</span>
                  </div>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                    {selectedEntry.commonName}
                  </h2>
                  <p className="font-mono text-xs italic text-cyan-200/80">
                    {selectedEntry.scientificName} — {selectedEntry.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  data-cursor="interactive"
                  aria-label="Close dossier drawer"
                  onClick={closeDrawer}
                  className="border border-white/15 bg-black/40 p-2 text-white/70 hover:text-white hover:border-[#00F0FF]/60 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Blueprint Schematic */}
              <div className="h-44 w-full border border-white/15 bg-black/55 p-3">
                <SpecimenIllustration
                  id={selectedEntry.id}
                  accent={selectedEntry.depthMeters >= 8000 ? "amber" : "cyan"}
                />
              </div>

              {/* Quick Depth / Pressure / Temp Metrics */}
              <div className="grid grid-cols-3 gap-2.5 font-mono">
                <div className="border border-white/10 bg-black/40 p-3">
                  <div className="text-[9px] tracking-[0.2em] text-white/45">DEPTH</div>
                  <div className="text-sm font-bold text-[#00F0FF] mt-1">
                    {selectedEntry.depthLabel}
                  </div>
                </div>
                <div className="border border-white/10 bg-black/40 p-3">
                  <div className="flex items-center gap-1 text-[9px] tracking-[0.2em] text-white/45">
                    <Gauge className="h-3 w-3" />
                    <span>LOAD</span>
                  </div>
                  <div
                    className={`text-sm font-bold mt-1 ${
                      selectedEntry.depthMeters >= 8000 ? "text-[#FF5500]" : "text-cyan-200"
                    }`}
                  >
                    {selectedEntry.pressureRating}
                  </div>
                </div>
                <div className="border border-white/10 bg-black/40 p-3">
                  <div className="flex items-center gap-1 text-[9px] tracking-[0.2em] text-white/45">
                    <Thermometer className="h-3 w-3" />
                    <span>TEMP</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-1">
                    {selectedEntry.temperature}
                  </div>
                </div>
              </div>

              {/* Animated Telemetry Bars */}
              <div className="space-y-3 border border-white/10 bg-black/35 p-4">
                <div className="font-mono text-[10px] tracking-[0.22em] text-white/55">
                  BIOMETRIC &amp; STRUCTURAL TELEMETRY
                </div>
                <div className="space-y-3">
                  {selectedEntry.telemetryBars.map((bar) => (
                    <div key={bar.label} className="space-y-1 font-mono">
                      <div className="flex items-center justify-between text-[10px] tracking-[0.14em]">
                        <span className="text-white/65">{bar.label}</span>
                        <span
                          className={
                            bar.tone === "amber" ? "text-[#FF5500] font-bold" : "text-[#00F0FF]"
                          }
                        >
                          {bar.valueLabel}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                        <div
                          className="dossier-bar-fill h-full"
                          style={{
                            width: `${bar.pct}%`,
                            background:
                              bar.tone === "amber"
                                ? "linear-gradient(90deg, #FF5500, #FF944D)"
                                : "linear-gradient(90deg, #00F0FF, #1D4ED8)",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Biological / Engineering Specifications */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] tracking-[0.22em] text-white/55">
                  {selectedEntry.kind === "VESSEL"
                    ? "ENGINEERING SPECIFICATIONS"
                    : "BIOLOGICAL SPECIFICATIONS"}
                </div>
                <div className="divide-y divide-white/10 border border-white/10 bg-black/35 font-mono text-[11px]">
                  {selectedEntry.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <span className="text-white/45 tracking-[0.14em] text-[10px]">
                        {spec.label}
                      </span>
                      <span className="text-white/90 text-right">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Field Observation Log */}
              <div className="border-l-2 border-[#00F0FF] bg-white/[0.03] px-4 py-3 space-y-1 font-mono">
                <div className="text-[9px] tracking-[0.22em] text-[#00F0FF]">
                  EXPEDITION FIELD LOG
                </div>
                <p className="text-xs leading-relaxed text-white/75">
                  {selectedEntry.fieldLog}
                </p>
              </div>
            </div>

            {/* Primary CTA: Locate in Descent */}
            <div className="border-t border-white/10 pt-5">
              <MagneticButton
                onClick={() => requestDepthJump(selectedEntry.depthMeters)}
                variant={selectedEntry.depthMeters >= 8000 ? "amber" : "cyan"}
                className="w-full justify-center py-3.5"
              >
                <span>LOCATE IN DESCENT ({selectedEntry.depthLabel})</span>
                <ArrowDownRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
