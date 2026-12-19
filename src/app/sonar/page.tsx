"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useRouteTransition } from "@/components/providers/RouteTransitionProvider";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  Crosshair,
  Flame,
  Grid,
  Layers,
  Radio,
  RotateCcw,
  X,
} from "lucide-react";
import {
  BathymetricAtlasCanvas,
  type AtlasViewMode,
} from "@/components/BathymetricAtlasCanvas";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SONAR_LANDMARKS, type SonarLandmark } from "@/lib/sonarLandmarks";

const VIEW_MODES: Array<{
  id: AtlasViewMode;
  label: string;
  icon: typeof Layers;
}> = [
  { id: "CONTOUR", label: "CONTOUR", icon: Layers },
  { id: "WIREFRAME", label: "WIREFRAME", icon: Grid },
  { id: "THERMAL", label: "THERMAL", icon: Flame },
];

export default function SonarAtlasPage() {
  const { navigateTo } = useRouteTransition();
  const { requestZoneJump } = useSmoothScroll();
  const uiRootRef = useRef<HTMLDivElement | null>(null);
  const dossierRef = useRef<HTMLElement | null>(null);
  const profilePathRef = useRef<SVGPathElement | null>(null);

  const [viewMode, setViewMode] = useState<AtlasViewMode>("CONTOUR");
  const [selectedLandmark, setSelectedLandmark] = useState<SonarLandmark | null>(null);
  const [sweepCount, setSweepCount] = useState(0);
  const [resetCount, setResetCount] = useState(0);

  // Initial UI entrance choreography
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".sonar-ui-stagger",
        { y: -18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
        },
      );
    }, uiRootRef);
    return () => ctx.revert();
  }, []);

  // Dossier slide-in & mini elevation profile SVG draw animation when landmark changes
  useEffect(() => {
    if (!selectedLandmark || !dossierRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        dossierRef.current,
        { x: -32, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.48, ease: "power3.out" },
      );

      if (profilePathRef.current) {
        const len = profilePathRef.current.getTotalLength();
        gsap.set(profilePathRef.current, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
        gsap.to(profilePathRef.current, {
          strokeDashoffset: 0,
          duration: 0.95,
          delay: 0.12,
          ease: "power2.out",
        });
      }
    }, dossierRef);

    return () => ctx.revert();
  }, [selectedLandmark]);

  const buildProfilePath = (profile: number[]) => {
    const w = 280;
    const h = 68;
    return profile
      .map((norm, idx) => {
        const x = (idx / Math.max(1, profile.length - 1)) * w;
        const y = h - norm * (h - 14) - 7;
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const handleJumpToDepth = (landmark: SonarLandmark) => {
    requestZoneJump(landmark.zoneId);
  };

  return (
    <div ref={uiRootRef} className="relative min-h-screen w-full overflow-hidden">
      {/* Full-Viewport 3D Bathymetric Observatory Canvas */}
      <div className="fixed inset-0 z-[5]">
        <BathymetricAtlasCanvas
          viewMode={viewMode}
          selectedLandmarkId={selectedLandmark?.id ?? null}
          sweepTriggerCount={sweepCount}
          resetTriggerCount={resetCount}
          onSelectLandmark={(lm) => setSelectedLandmark(lm)}
        />
      </div>

      {/* Top Observatory Controls Overlay */}
      <div data-cinema-fade className="pointer-events-none fixed top-20 left-4 right-4 sm:left-8 sm:right-8 md:right-28 z-20 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        {/* Title & Back Link */}
        <div className="pointer-events-auto sonar-ui-stagger glass-panel-deep px-4 py-3 space-y-1 max-w-md">
          <div className="flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.22em] text-[#00F0FF]">
            <span className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              <span>3D BATHYMETRIC ATLAS {"//"} 160×160 MESH</span>
            </span>
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => navigateTo("/")}
              className="inline-flex items-center gap-1 text-white/65 hover:text-[#00F0FF] transition-colors"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>DESCENT</span>
            </button>
          </div>
          <h1 className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-white">
            MARIANA TRENCH TOPOGRAPHY
          </h1>
          <p className="font-mono text-[9px] leading-relaxed text-white/55">
            DRAG TO ORBIT • SCROLL TO ZOOM • CLICK ANY BEACON TO INSPECT GEOLOGY
          </p>
        </div>

        {/* Mode Toggles & Sonar Sweep Actions */}
        <div className="pointer-events-auto sonar-ui-stagger flex flex-wrap items-center gap-2">
          <div className="glass-panel-deep p-1 flex items-center gap-1">
            {VIEW_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-cursor="interactive"
                  onClick={() => setViewMode(mode.id)}
                  className={`border-trace flex items-center gap-1.5 px-3 py-2 font-mono text-[10px] tracking-[0.18em] transition-colors border ${
                    active
                      ? mode.id === "THERMAL"
                        ? "border-[#FF5500]/70 bg-[#FF5500]/20 text-[#FF5500]"
                        : "border-[#00F0FF]/70 bg-[#00F0FF]/20 text-[#00F0FF]"
                      : "border-transparent text-white/65 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <MagneticButton
            onClick={() => setSweepCount((c) => c + 1)}
            variant="cyan"
            className="px-4 py-2.5 text-[10px]"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>FIRE SONAR SWEEP</span>
          </MagneticButton>

          <button
            type="button"
            data-cursor="interactive"
            onClick={() => {
              setSelectedLandmark(null);
              setResetCount((c) => c + 1);
            }}
            aria-label="Reset camera orbit"
            className="border-trace glass-panel-deep p-2.5 text-white/70 hover:text-[#00F0FF] transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Left Slide-Out Geological Dossier Drawer */}
      {selectedLandmark && (
        <aside
          ref={dossierRef}
          data-cinema-fade
          data-lenis-prevent
          aria-label="Geological Dossier Panel"
          className="no-scrollbar pointer-events-auto fixed left-4 sm:left-8 top-[224px] lg:top-[196px] bottom-32 lg:bottom-28 z-30 w-[calc(100vw-2rem)] sm:w-[360px] overflow-x-hidden overflow-y-auto glass-panel-deep border-trace p-4 flex flex-col justify-between gap-3"
        >
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[9px] tracking-[0.22em] text-[#00F0FF]">
                  {selectedLandmark.code}
                </div>
                <h2 className="font-display font-extrabold text-xl text-white mt-0.5">
                  {selectedLandmark.name}
                </h2>
              </div>
              <button
                type="button"
                data-cursor="interactive"
                aria-label="Close dossier"
                onClick={() => setSelectedLandmark(null)}
                className="border border-white/15 p-1.5 text-white/60 hover:text-white hover:border-[#00F0FF]/50 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px] text-cyan-200/85 border border-white/10 bg-black/40 px-2.5 py-1.5">
              <Crosshair className="h-3.5 w-3.5 text-[#00F0FF] shrink-0" />
              <span>{selectedLandmark.coords}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 font-mono">
              <div className="border border-white/10 bg-black/35 p-2">
                <div className="text-[9px] tracking-[0.2em] text-white/45">EXACT DEPTH</div>
                <div className="text-sm font-bold text-[#00F0FF] mt-0.5">
                  {selectedLandmark.depthLabel}
                </div>
              </div>
              <div className="border border-white/10 bg-black/35 p-2">
                <div className="text-[9px] tracking-[0.2em] text-white/45">PRESSURE</div>
                <div className="text-sm font-bold text-[#FF5500] mt-0.5">
                  {selectedLandmark.pressureAtm}
                </div>
              </div>
            </div>

            {/* Live Animated Mini Elevation Profile SVG */}
            <div className="border border-white/10 bg-black/45 p-2.5 space-y-1">
              <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.2em] text-white/50">
                <span>ELEVATION PROFILE</span>
                <span className="text-[#00F0FF]">{selectedLandmark.zoneLabel}</span>
              </div>
              <svg viewBox="0 0 280 68" className="w-full h-11 overflow-visible" fill="none">
                <line
                  x1="0"
                  y1="34"
                  x2="280"
                  y2="34"
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="3 4"
                />
                <path
                  ref={profilePathRef}
                  d={buildProfilePath(selectedLandmark.elevationProfile)}
                  stroke={
                    selectedLandmark.id === "challenger-deep" ||
                    selectedLandmark.id === "champagne-vent"
                      ? "#FF5500"
                      : "#00F0FF"
                  }
                  strokeWidth="2"
                />
                <circle
                  cx="140"
                  cy={
                    68 -
                    (selectedLandmark.elevationProfile[5] ?? 0.5) * 54 -
                    7
                  }
                  r="3.5"
                  fill="#00F0FF"
                />
              </svg>
            </div>

            <p className="font-mono text-xs leading-relaxed text-white/75">
              {selectedLandmark.geologicalNotes}
            </p>
          </div>

          <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-3">
            <MagneticButton
              onClick={() => handleJumpToDepth(selectedLandmark)}
              variant={
                selectedLandmark.depthMeters >= 8000 ? "amber" : "cyan"
              }
              className="w-full justify-center py-2.5 text-[10px]"
            >
              <span>JUMP TO DEPTH</span>
              <ArrowDownRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>
        </aside>
      )}

      {/* Bottom Quick-Select Landmark Strip */}
      <div data-cinema-fade className="no-scrollbar pointer-events-auto sonar-ui-stagger fixed bottom-20 lg:bottom-14 left-4 right-4 sm:left-8 md:right-28 z-20 flex items-center gap-2 overflow-x-auto pb-1">
        {SONAR_LANDMARKS.map((lm) => {
          const active = selectedLandmark?.id === lm.id;
          return (
            <button
              key={lm.id}
              type="button"
              data-cursor="interactive"
              onClick={() => setSelectedLandmark(lm)}
              className={`border-trace shrink-0 glass-panel-deep px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] transition-colors border ${
                active
                  ? "border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]"
                  : "border-white/15 text-white/70 hover:text-white hover:border-white/35"
              }`}
            >
              <span>{lm.name}</span>
              <span className="ml-2 text-white/45">{lm.depthLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
