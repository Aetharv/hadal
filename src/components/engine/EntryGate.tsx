"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Volume2, VolumeX } from "lucide-react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { audioEngine } from "@/lib/audioEngine";

export function EntryGate() {
  const { setScrollLocked } = useSmoothScroll();
  const [entered, setEntered] = useState(false);
  const [exiting, setExiting] = useState(false);
  const gateRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (entered) return;
    setScrollLocked(true);
    return () => {
      setScrollLocked(false);
    };
  }, [entered, setScrollLocked]);

  const dismissGate = (withAudio: boolean) => {
    if (exiting || entered) return;
    setExiting(true);

    if (withAudio) {
      // Trigger strictly inside synchronous user-click handler to unlock browser audio
      void audioEngine.enable();
      audioEngine.playSonarPing();
    }

    const gate = gateRef.current;
    const content = contentRef.current;
    if (!gate || !content) {
      setScrollLocked(false);
      setEntered(true);
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setScrollLocked(false);
      setEntered(true);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setScrollLocked(false);
        setEntered(true);
        window.dispatchEvent(new CustomEvent("hadal:preloader-complete"));
      },
    });

    tl.to(content, {
      y: -24,
      autoAlpha: 0,
      duration: 0.34,
      ease: "power3.in",
    }).to(
      gate,
      {
        yPercent: -100,
        duration: 0.65,
        ease: "power4.inOut",
      },
      0.16,
    );
  };

  if (entered) return null;

  return (
    <div
      ref={gateRef}
      role="dialog"
      aria-modal="true"
      aria-label="Expedition Entry Gate"
      className="fixed inset-0 z-[100] bg-[#02050B] swiss-grid-bg flex flex-col items-center justify-center px-6 select-none overflow-hidden"
    >
      {/* Subtle Ambient Radial Depth Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(0, 240, 255, 0.08) 0%, rgba(2, 5, 11, 0) 58%)",
        }}
      />

      <div
        ref={contentRef}
        className="relative z-10 max-w-2xl w-full flex flex-col items-center text-center space-y-8"
      >
        <div className="inline-flex items-center gap-2.5 border border-white/15 bg-black/40 px-4 py-1.5 font-mono text-[10px] sm:text-[11px] tracking-[0.26em] text-[#00F0FF]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-pulse shadow-[0_0_10px_#00F0FF]" />
          <span>11°22&apos;24&quot;N 142°35&apos;30&quot;E {"//"} MARIANA TRENCH</span>
        </div>

        <h1 className="font-display font-extrabold text-5xl sm:text-7xl lg:text-8xl tracking-[-0.03em] leading-[0.94] text-white">
          HADAL <span className="text-[#00F0FF]">{"//"}</span> 10,984
        </h1>

        <p className="max-w-md font-mono text-xs sm:text-sm leading-relaxed text-white/60 tracking-wide">
          BATHYMETRIC EXPEDITION ARCHIVE // SUBMERGING 10,984 METERS TO THE
          CHALLENGER DEEP FLOOR.
        </p>

        <div className="flex flex-col items-center gap-4 pt-2">
          <MagneticButton
            onClick={() => dismissGate(true)}
            variant="cyan"
            className="px-8 py-4 text-xs sm:text-sm border-[#00F0FF] shadow-[0_0_32px_rgba(0,240,255,0.22)] hover:bg-[#00F0FF] hover:text-[#010308]"
          >
            <Volume2 className="h-4 w-4" />
            <span>ENTER EXPEDITION</span>
          </MagneticButton>

          <button
            type="button"
            onClick={() => dismissGate(false)}
            data-cursor="interactive"
            className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-white/45 hover:text-white/85 transition-colors py-1.5 px-3"
          >
            <VolumeX className="h-3 w-3" />
            <span>ENTER SILENTLY</span>
          </button>
        </div>
      </div>
    </div>
  );
}
