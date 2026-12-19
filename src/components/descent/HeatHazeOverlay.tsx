"use client";

import React, { useEffect, useRef } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { clamp01 } from "@/lib/expedition";

export function HeatHazeOverlay() {
  const { subscribeTelemetry } = useSmoothScroll();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const shimmerBandRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let intensity = 0;

    const unsub = subscribeTelemetry(({ depth }) => {
      intensity = clamp01((depth - 9600) / 1384);
      if (rootRef.current) {
        rootRef.current.style.opacity = intensity.toFixed(3);
      }
      if (dispRef.current) {
        dispRef.current.setAttribute("scale", (intensity * 10).toFixed(2));
      }
    });

    let rafId = 0;
    let lastTick = 0;

    const animateHaze = (now: number) => {
      if (intensity > 0.01 && now - lastTick > 40) {
        lastTick = now;
        const t = now * 0.001;
        if (turbRef.current) {
          const bfX = (0.014 + Math.sin(t * 2.4) * 0.003).toFixed(4);
          const bfY = (0.042 + Math.cos(t * 3.1) * 0.006).toFixed(4);
          turbRef.current.setAttribute("baseFrequency", `${bfX} ${bfY}`);
        }
        if (shimmerBandRef.current) {
          const shiftY = Math.sin(t * 3.2) * 4;
          shimmerBandRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
        }
      }
      rafId = window.requestAnimationFrame(animateHaze);
    };

    rafId = window.requestAnimationFrame(animateHaze);

    return () => {
      unsub();
      window.cancelAnimationFrame(rafId);
    };
  }, [subscribeTelemetry]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 h-[44vh] z-[15] pointer-events-none overflow-hidden opacity-0"
    >
      {/* Hidden SVG Turbulence + Displacement Filter for Heat-Haze Shimmer */}
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="hadal-heat-haze" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.015 0.045"
              numOctaves={2}
              seed={7}
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale={0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Localized Subtle Abyssal Thermal Shimmer Band */}
      <div
        ref={shimmerBandRef}
        className="absolute inset-0 will-change-transform"
        style={{
          filter: "url(#hadal-heat-haze)",
          background:
            "radial-gradient(ellipse 75% 55% at 50% 100%, rgba(0, 240, 255, 0.08) 0%, rgba(186, 230, 253, 0.03) 42%, transparent 76%)",
        }}
      />

      {/* Subtle Abyssal Cyan Vent Mist Underglow */}
      <div
        className="absolute inset-x-0 bottom-0 h-36"
        style={{
          background:
            "linear-gradient(0deg, rgba(0, 240, 255, 0.06) 0%, rgba(0, 240, 255, 0.015) 45%, transparent 100%)",
        }}
      />
    </div>
  );
}
