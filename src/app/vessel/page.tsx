"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useRouteTransition } from "@/components/providers/RouteTransitionProvider";
import {
  ArrowLeft,
  Box,
  Cpu,
  Layers,
  RotateCcw,
  Scan,
  ShieldCheck,
} from "lucide-react";
import { SubmersibleCanvas } from "@/components/vessel/SubmersibleCanvas";
import {
  VESSEL_HOTSPOTS,
  type VesselHotspot,
  type VesselHotspotId,
  type VesselRenderMode,
} from "@/lib/vesselHotspots";

export default function VesselPage() {
  const { navigateTo } = useRouteTransition();
  const uiRootRef = useRef<HTMLDivElement | null>(null);
  const specPanelRef = useRef<HTMLElement | null>(null);

  const [exploded, setExploded] = useState(false);
  const [renderMode, setRenderMode] = useState<VesselRenderMode>("TITANIUM");
  const [selectedHotspotId, setSelectedHotspotId] = useState<VesselHotspotId | null>(
    "pressure-sphere",
  );
  const [resetCount, setResetCount] = useState(0);

  const activeHotspot: VesselHotspot =
    VESSEL_HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? VESSEL_HOTSPOTS[0];

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".vessel-ui-stagger",
        { y: -16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
        },
      );
    }, uiRootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!specPanelRef.current) return;
    gsap.fromTo(
      specPanelRef.current,
      { x: -18, opacity: 0.4 },
      { x: 0, opacity: 1, duration: 0.36, ease: "power3.out" },
    );
  }, [activeHotspot.id]);

  return (
    <div ref={uiRootRef} className="relative min-h-screen w-full overflow-hidden">
      {/* Full-Viewport Interactive 3D Submersible CAD Bay */}
      <div className="fixed inset-0 z-[5]">
        <SubmersibleCanvas
          exploded={exploded}
          renderMode={renderMode}
          selectedHotspotId={selectedHotspotId}
          resetTriggerCount={resetCount}
          onSelectHotspot={(hs) => setSelectedHotspotId(hs.id)}
        />
      </div>

      {/* Overlap-Proof HUD Safe Frame: Top Controls + Subsystem Engineering Readout */}
      <div data-cinema-fade className="pointer-events-none fixed top-20 bottom-32 lg:bottom-28 left-4 right-4 sm:left-8 md:right-28 z-20 flex flex-col justify-between gap-3">
        {/* Top Engineering Bay Controls Overlay */}
        <div className="shrink-0 flex flex-col xl:flex-row xl:items-start justify-between gap-3">
          {/* Title & Return */}
          <div className="pointer-events-auto vessel-ui-stagger glass-panel-deep px-4 py-2.5 space-y-1 max-w-md">
            <div className="flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.22em] text-[#00F0FF]">
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>DSV HADAL-IV {"//"} CAD ENGINEERING BAY</span>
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
              HADAL-IV SUBMERSIBLE ASSEMBLY
            </h1>
            <p className="font-mono text-[9px] leading-relaxed text-white/55">
              DRAG TO ORBIT • SCROLL TO ZOOM • CLICK ANY 3D HOTSPOT TO INSPECT SUBSYSTEM
            </p>
          </div>

          {/* Exploded View + Render Mode + Camera Reset Controls */}
          <div className="pointer-events-auto vessel-ui-stagger flex flex-wrap items-center gap-2">
            {/* Exploded View Toggle */}
            <button
              type="button"
              data-cursor="interactive"
              aria-pressed={exploded}
              onClick={() => setExploded((prev) => !prev)}
              className={`border-trace glass-panel-deep flex items-center gap-2 px-4 py-2.5 font-mono text-[10px] tracking-[0.18em] border transition-colors ${
                exploded
                  ? "border-[#FF5500]/80 bg-[#FF5500]/20 text-[#FF5500] shadow-[0_0_24px_rgba(255,85,0,0.28)]"
                  : "border-white/20 text-white/80 hover:border-[#00F0FF]/60 hover:text-[#00F0FF]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>EXPLODED VIEW: {exploded ? "ON" : "OFF"}</span>
            </button>

            {/* Render Mode Toggle */}
            <div className="glass-panel-deep p-1 flex items-center gap-1">
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => setRenderMode("TITANIUM")}
                className={`border-trace flex items-center gap-1.5 px-3 py-2 font-mono text-[10px] tracking-[0.16em] border transition-colors ${
                  renderMode === "TITANIUM"
                    ? "border-[#00F0FF]/75 bg-[#00F0FF]/20 text-[#00F0FF]"
                    : "border-transparent text-white/65 hover:text-white hover:bg-white/5"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>TITANIUM</span>
              </button>
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => setRenderMode("XRAY")}
                className={`border-trace flex items-center gap-1.5 px-3 py-2 font-mono text-[10px] tracking-[0.16em] border transition-colors ${
                  renderMode === "XRAY"
                    ? "border-[#00F0FF]/75 bg-[#00F0FF]/20 text-[#00F0FF]"
                    : "border-transparent text-white/65 hover:text-white hover:bg-white/5"
                }`}
              >
                <Scan className="h-3.5 w-3.5" />
                <span>X-RAY WIREFRAME</span>
              </button>
            </div>

            <button
              type="button"
              data-cursor="interactive"
              aria-label="Reset camera orbit"
              onClick={() => {
                setSelectedHotspotId(null);
                setResetCount((c) => c + 1);
              }}
              className="border-trace glass-panel-deep p-2.5 text-white/75 hover:text-[#00F0FF] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Left Subsystem Engineering Spec Readout Panel */}
        <div className="flex-1 min-h-0 flex items-end justify-start">
          <aside
            ref={specPanelRef}
            data-lenis-prevent
            aria-label="Submersible Engineering Readout"
            className="no-scrollbar pointer-events-auto max-h-full w-full sm:w-[350px] overflow-y-auto glass-panel-deep border-trace p-4 sm:p-5 space-y-3"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.22em] text-[#00F0FF]">
                <span className="flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{activeHotspot.code}</span>
                </span>
                <span className="text-white/45">MASS 11,400 KG</span>
              </div>
              <h2 className="font-display font-extrabold text-lg sm:text-xl text-white">
                {activeHotspot.title}
              </h2>
              <div className="font-mono text-[10px] tracking-[0.16em] text-cyan-200/75">
                {activeHotspot.subsystem}
              </div>
            </div>

            <p className="font-mono text-xs leading-relaxed text-white/75">
              {activeHotspot.summary}
            </p>

            <div className="grid grid-cols-2 gap-2 font-mono">
              {activeHotspot.metrics.map((m) => (
                <div key={m.label} className="border border-white/10 bg-black/40 p-2.5">
                  <div className="text-[9px] tracking-[0.18em] text-white/45">{m.label}</div>
                  <div className="text-[11px] font-bold text-[#00F0FF] mt-1">{m.value}</div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>

      {/* Bottom Quick-Select Hotspot Strip */}
      <div data-cinema-fade className="no-scrollbar pointer-events-auto vessel-ui-stagger fixed bottom-20 lg:bottom-14 left-4 right-4 sm:left-8 md:right-28 z-20 flex items-center gap-2 overflow-x-auto pb-1">
        {VESSEL_HOTSPOTS.map((hs, idx) => {
          const active = selectedHotspotId === hs.id;
          return (
            <button
              key={hs.id}
              type="button"
              data-cursor="interactive"
              onClick={() => setSelectedHotspotId(hs.id)}
              className={`border-trace shrink-0 glass-panel-deep px-3.5 py-1.5 font-mono text-[10px] tracking-[0.16em] transition-colors border ${
                active
                  ? "border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]"
                  : "border-white/15 text-white/70 hover:text-white hover:border-white/35"
              }`}
            >
              <span className="text-[#00F0FF] mr-1.5">0{idx + 1}</span>
              <span>{hs.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
