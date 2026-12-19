"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const PRELOADER_STORAGE_KEY = "hadal:preloader-seen";

const BOOT_CHECKS = [
  { code: "SYS-01", text: "PRESSURIZING TITANIUM HULL" },
  { code: "SYS-02", text: "CALIBRATING BATHYMETRIC SONAR" },
  { code: "SYS-03", text: "MOUNTING WEBGL CANYON" },
  { code: "SYS-04", text: "LINKING DEEP-SEA TELEMETRY" },
];

export function ExpeditionPreloader() {
  const [done, setDone] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const topShutterRef = useRef<HTMLDivElement | null>(null);
  const bottomShutterRef = useRef<HTMLDivElement | null>(null);
  const seamLineRef = useRef<HTMLDivElement | null>(null);
  const consoleRef = useRef<HTMLDivElement | null>(null);
  const pctValueRef = useRef<HTMLSpanElement | null>(null);
  const barFillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(PRELOADER_STORAGE_KEY) === "1";
      if (!alreadySeen) {
        window.sessionStorage.setItem(PRELOADER_STORAGE_KEY, "1");
      }
    } catch {
      // Ignore storage access errors in restricted modes
    }

    if (alreadySeen) {
      root.style.display = "none";
      const raf = window.requestAnimationFrame(() => setDone(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const mm = gsap.matchMedia();

    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        fullMotion: "(prefers-reduced-motion: no-preference)",
      },
      (context) => {
        const reduce = Boolean(context.conditions?.reduceMotion);
        const progressProxy = { pct: 0 };

        if (reduce) {
          if (pctValueRef.current) pctValueRef.current.textContent = "100%";
          if (barFillRef.current) barFillRef.current.style.transform = "scaleX(1)";
          gsap.to(root, {
            autoAlpha: 0,
            duration: 0.25,
            delay: 0.2,
            onComplete: () => {
              setDone(true);
              window.dispatchEvent(new CustomEvent("hadal:preloader-complete"));
            },
          });
          return;
        }

        const tl = gsap.timeline({
          onComplete: () => {
            setDone(true);
            window.dispatchEvent(new CustomEvent("hadal:preloader-complete"));
          },
        });

        // Spin concentric reticle rings
        gsap.to(".preloader-ring-cw", {
          rotation: 360,
          duration: 6,
          repeat: -1,
          ease: "none",
          transformOrigin: "50% 50%",
        });
        gsap.to(".preloader-ring-ccw", {
          rotation: -360,
          duration: 4.5,
          repeat: -1,
          ease: "none",
          transformOrigin: "50% 50%",
        });

        // 1. Rapid staggered system checks + 00% -> 100% progress sweep (~1.1s)
        tl.fromTo(
          ".preloader-check",
          { opacity: 0, x: -10 },
          {
            opacity: 1,
            x: 0,
            duration: 0.24,
            stagger: 0.16,
            ease: "power2.out",
          },
          0.06,
        );

        tl.to(
          progressProxy,
          {
            pct: 100,
            duration: 1.05,
            ease: "power2.inOut",
            onUpdate: () => {
              const val = Math.round(progressProxy.pct);
              if (pctValueRef.current) {
                pctValueRef.current.textContent = `${String(val).padStart(2, "0")}%`;
              }
              if (barFillRef.current) {
                barFillRef.current.style.transform = `scaleX(${(progressProxy.pct / 100).toFixed(3)})`;
              }
            },
          },
          0.05,
        );

        // 2. Flash center seam & fade out telemetry console
        tl.to(
          consoleRef.current,
          {
            autoAlpha: 0,
            scale: 0.96,
            duration: 0.18,
            ease: "power2.in",
          },
          1.12,
        );

        tl.fromTo(
          seamLineRef.current,
          { scaleX: 0, opacity: 0.9 },
          { scaleX: 1, opacity: 1, duration: 0.22, ease: "power3.out" },
          1.14,
        );

        // 3. Split-shutter vertical iris reveal (~0.45s)
        tl.to(
          topShutterRef.current,
          {
            yPercent: -102,
            duration: 0.48,
            ease: "power4.inOut",
          },
          1.26,
        );
        tl.to(
          bottomShutterRef.current,
          {
            yPercent: 102,
            duration: 0.48,
            ease: "power4.inOut",
          },
          1.26,
        );
        tl.to(
          seamLineRef.current,
          {
            opacity: 0,
            duration: 0.24,
            ease: "power2.out",
          },
          1.45,
        );
      },
      rootRef,
    );

    return () => mm.revert();
  }, []);

  if (done) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[90] pointer-events-auto select-none overflow-hidden"
    >
      {/* Top & Bottom Split-Shutter Panels */}
      <div
        ref={topShutterRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#02050B] border-b border-white/10 swiss-grid-bg"
      />
      <div
        ref={bottomShutterRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#02050B] border-t border-white/10 swiss-grid-bg"
      />

      {/* Horizontal Iris Seam Line */}
      <div
        ref={seamLineRef}
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#00F0FF] shadow-[0_0_18px_#00F0FF] origin-center opacity-0"
      />

      {/* Center Boot Console */}
      <div
        ref={consoleRef}
        className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6"
      >
        <div className="w-full max-w-md border border-white/15 bg-[#02050B]/90 backdrop-blur-xl p-6 sm:p-7 space-y-6 shadow-[0_0_60px_rgba(0,0,0,0.9)]">
          {/* Top Emblem + Percentage Readout */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3.5">
              {/* Spinning SVG Sonar Reticle */}
              <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0" fill="none">
                <g className="preloader-ring-cw">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="rgba(0,240,255,0.45)"
                    strokeWidth="1"
                    strokeDasharray="6 6"
                  />
                  <path
                    d="M32 2V8M32 56V62M2 32H8M56 32H62"
                    stroke="#00F0FF"
                    strokeWidth="1.5"
                  />
                </g>
                <g className="preloader-ring-ccw">
                  <circle
                    cx="32"
                    cy="32"
                    r="18"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1"
                    strokeDasharray="12 6 3 6"
                  />
                </g>
                <circle cx="32" cy="32" r="3" fill="#00F0FF" />
              </svg>

              <div>
                <div className="font-display text-base font-extrabold tracking-[0.18em] text-white">
                  HADAL <span className="text-[#00F0FF]">{"//"}</span> 10,984
                </div>
                <div className="font-mono text-[9px] tracking-[0.22em] text-[#00F0FF]">
                  SUBMERSIBLE BOOT SEQUENCE
                </div>
              </div>
            </div>

            <span
              ref={pctValueRef}
              className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums"
            >
              00%
            </span>
          </div>

          {/* Precision Progress Track */}
          <div className="h-1 w-full bg-white/10 overflow-hidden">
            <div
              ref={barFillRef}
              className="h-full w-full bg-gradient-to-r from-[#00F0FF] to-[#7CEEFF] origin-left"
              style={{ transform: "scaleX(0)" }}
            />
          </div>

          {/* Staggered System-Check Lines */}
          <div className="space-y-2 font-mono text-[10px] tracking-[0.18em]">
            {BOOT_CHECKS.map((item) => (
              <div
                key={item.code}
                className="preloader-check flex items-center justify-between text-white/75 opacity-0"
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-[#00F0FF]" />
                  <span>{item.text}</span>
                </span>
                <span className="text-[#00F0FF]/80">
                  {item.code} {"//"} OK
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
