"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { clamp01 } from "@/lib/expedition";

const HIDDEN_MARKERS = [
  { x: "14%", y: "24%", code: "COORD // 11°21.8'N 142°12.4'E", tag: "ECHO -84.2 dB" },
  { x: "72%", y: "20%", code: "THERMOCLINE // DELTA -18.6°C", tag: "SALINITY 34.69 PSU" },
  { x: "22%", y: "66%", code: "BIO-SILHOUETTE // MELANOCETUS", tag: "472 nm EMISSION" },
  { x: "76%", y: "72%", code: "TRENCH AXIS // AZIMUTH 047°", tag: "BASALT RIDGE" },
  { x: "48%", y: "44%", code: "HYDRO-ACOUSTIC // PING 12 kHz", tag: "RETURN: 14.6s" },
];

export function SubmersibleEffects() {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const { subscribeTelemetry } = useSmoothScroll();

  useEffect(() => {
    pathnameRef.current = pathname;
    if (cursorLabelRef.current) {
      gsap.set(cursorLabelRef.current, { autoAlpha: 0 });
    }
  }, [pathname]);

  const floodOverlayRef = useRef<HTMLDivElement | null>(null);
  const floodRevealRef = useRef<HTMLDivElement | null>(null);
  const stressVignetteRef = useRef<HTMLDivElement | null>(null);
  const cursorOuterRef = useRef<HTMLDivElement | null>(null);
  const cursorInnerRef = useRef<HTMLDivElement | null>(null);
  const cursorBracketRef = useRef<HTMLDivElement | null>(null);
  const cursorLabelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--cursor-x", "50vw");
    root.style.setProperty("--cursor-y", "50vh");

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    const updateCssPos = () => {
      root.style.setProperty("--cursor-x", `${pos.x}px`);
      root.style.setProperty("--cursor-y", `${pos.y}px`);
    };

    const quickX = gsap.quickTo(pos, "x", {
      duration: 0.24,
      ease: "power3.out",
      onUpdate: updateCssPos,
    });
    const quickY = gsap.quickTo(pos, "y", {
      duration: 0.24,
      ease: "power3.out",
    });

    const outerX = cursorOuterRef.current
      ? gsap.quickTo(cursorOuterRef.current, "x", { duration: 0.2, ease: "power3.out" })
      : null;
    const outerY = cursorOuterRef.current
      ? gsap.quickTo(cursorOuterRef.current, "y", { duration: 0.2, ease: "power3.out" })
      : null;

    const innerX = cursorInnerRef.current
      ? gsap.quickTo(cursorInnerRef.current, "x", { duration: 0.06, ease: "power2.out" })
      : null;
    const innerY = cursorInnerRef.current
      ? gsap.quickTo(cursorInnerRef.current, "y", { duration: 0.06, ease: "power2.out" })
      : null;

    const labelX = cursorLabelRef.current
      ? gsap.quickTo(cursorLabelRef.current, "x", { duration: 0.2, ease: "power3.out" })
      : null;
    const labelY = cursorLabelRef.current
      ? gsap.quickTo(cursorLabelRef.current, "y", { duration: 0.2, ease: "power3.out" })
      : null;

    type CursorMode = "default" | "interactive" | "inspect" | "drag" | "ping";
    let lastCursorMode: CursorMode = "default";

    const resolveCursorMode = (target: EventTarget | null): CursorMode => {
      if (!(target instanceof Element)) return "default";

      const tagged = target.closest<HTMLElement>("[data-cursor]");
      const tagVal = tagged?.dataset.cursor;
      if (tagVal === "inspect") return "inspect";
      if (tagVal === "drag") return "drag";
      if (tagVal === "ping") return "ping";
      if (tagVal === "interactive") return "interactive";

      if (target.closest('a, button, [role="button"], input, select, textarea')) {
        return "interactive";
      }

      if (
        pathnameRef.current === "/" &&
        !target.closest("header, footer, aside")
      ) {
        return "ping";
      }

      return "default";
    };

    const setCursorMode = (mode: CursorMode, force = false) => {
      if (!force && mode === lastCursorMode) return;
      lastCursorMode = mode;

      if (!cursorOuterRef.current || !cursorBracketRef.current) return;
      const isEngaged = mode !== "default";

      if (isEngaged) {
        gsap.to(cursorOuterRef.current, {
          scale: mode === "ping" ? 1.25 : 1.55,
          borderColor: mode === "ping" ? "rgba(0, 240, 255, 0.72)" : "#00F0FF",
          duration: 0.25,
          ease: "power2.out",
          overwrite: "auto",
        });
        gsap.to(cursorBracketRef.current, {
          rotation: mode === "drag" ? 90 : 45,
          scale: 1.15,
          opacity: 1,
          duration: 0.28,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else {
        gsap.to(cursorOuterRef.current, {
          scale: 1,
          borderColor: "rgba(255, 255, 255, 0.45)",
          duration: 0.25,
          ease: "power2.out",
          overwrite: "auto",
        });
        gsap.to(cursorBracketRef.current, {
          rotation: 0,
          scale: 1,
          opacity: 0.55,
          duration: 0.28,
          ease: "power2.out",
          overwrite: "auto",
        });
      }

      const labelEl = cursorLabelRef.current;
      if (!labelEl) return;
      const labelText =
        mode === "inspect"
          ? "INSPECT"
          : mode === "drag"
            ? "DRAG"
            : mode === "ping"
              ? "PING"
              : "";

      if (labelText) {
        labelEl.textContent = labelText;
        gsap.to(labelEl, {
          autoAlpha: 1,
          scale: 1,
          duration: 0.2,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else {
        gsap.to(labelEl, {
          autoAlpha: 0,
          scale: 0.9,
          duration: 0.16,
          ease: "power2.in",
          overwrite: "auto",
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      quickX(e.clientX);
      quickY(e.clientY);
      outerX?.(e.clientX);
      outerY?.(e.clientY);
      innerX?.(e.clientX);
      innerY?.(e.clientY);
      labelX?.(e.clientX);
      labelY?.(e.clientY);
      setCursorMode(resolveCursorMode(e.target));
    };

    const onPointerDown = () => {
      if (cursorOuterRef.current) {
        gsap.to(cursorOuterRef.current, { scale: 0.82, duration: 0.12 });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      setCursorMode(resolveCursorMode(e.target), true);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });

    const unsub = subscribeTelemetry(({ depth }) => {
      // Floodlight engages past 1,000m (starts ramping cleanly around 850m -> 1,350m)
      const floodEngagement = clamp01((depth - 850) / 500);
      const abyssDarkness = clamp01((depth - 900) / 3100);
      const pressureFx = clamp01((depth - 8000) / 2984);

      root.style.setProperty("--pressure-fx", pressureFx.toFixed(3));
      root.style.setProperty("--abyss-darkness", abyssDarkness.toFixed(3));

      if (floodOverlayRef.current) {
        floodOverlayRef.current.style.opacity = String(0.15 + floodEngagement * 0.85);
      }
      if (floodRevealRef.current) {
        floodRevealRef.current.style.opacity = String(floodEngagement * 0.92);
      }
      if (stressVignetteRef.current) {
        stressVignetteRef.current.style.opacity = String(pressureFx);
      }
    });

    return () => {
      unsub();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [subscribeTelemetry]);

  return (
    <>
      {/* Submersible Floodlight Darkness & Beam Cone */}
      <div
        ref={floodOverlayRef}
        aria-hidden="true"
        className="fixed inset-0 z-[2] pointer-events-none transition-opacity duration-300"
        style={{
          opacity: 0.15,
          background: `radial-gradient(
            circle 380px at var(--cursor-x, 50vw) var(--cursor-y, 50vh),
            rgba(0, 240, 255, 0.08) 0%,
            rgba(0, 240, 255, 0.025) 28%,
            rgba(1, 3, 10, calc(0.32 + var(--abyss-darkness, 0) * 0.44)) 64%,
            rgba(0, 1, 4, calc(0.45 + var(--abyss-darkness, 0) * 0.42)) 100%
          )`,
        }}
      />

      {/* Floodlight-Illuminated Hidden Coordinates, Grid Lines & Specimen Silhouettes */}
      <div
        ref={floodRevealRef}
        aria-hidden="true"
        className="fixed inset-0 z-[2] pointer-events-none overflow-hidden"
        style={{
          opacity: 0,
          WebkitMaskImage:
            "radial-gradient(circle 310px at var(--cursor-x, 50vw) var(--cursor-y, 50vh), rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 48%, rgba(0,0,0,0) 78%)",
          maskImage:
            "radial-gradient(circle 310px at var(--cursor-x, 50vw) var(--cursor-y, 50vh), rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 48%, rgba(0,0,0,0) 78%)",
        }}
      >
        <div className="absolute inset-0 swiss-grid-bg opacity-80" />
        {/* Subtle bioluminescent silhouette contours revealed by beam */}
        <svg
          className="absolute inset-0 w-full h-full opacity-35"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M190 540 C240 490, 320 495, 370 535 C340 565, 255 575, 190 540 Z"
            stroke="#00F0FF"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle cx="332" cy="528" r="3" fill="#00F0FF" />
          <path
            d="M1040 280 C1085 240, 1145 255, 1175 295 C1130 315, 1075 310, 1040 280 Z M1175 295 L1225 270 M1175 295 L1220 322"
            stroke="#00F0FF"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <circle cx="720" cy="450" r="240" stroke="rgba(0,240,255,0.22)" strokeDasharray="2 10" />
          <circle cx="720" cy="450" r="380" stroke="rgba(0,240,255,0.14)" strokeDasharray="4 14" />
        </svg>

        {HIDDEN_MARKERS.map((marker) => (
          <div
            key={marker.code}
            className="absolute font-mono text-[10px] tracking-[0.2em] text-cyan-300/75"
            style={{ left: marker.x, top: marker.y }}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] shadow-[0_0_8px_#00F0FF]" />
              <span>{marker.code}</span>
            </div>
            <div className="pl-3.5 text-[9px] text-white/45">{marker.tag}</div>
          </div>
        ))}
      </div>

      {/* Extreme-Pressure Amber Hull-Stress Border Vignette (> 8,000m) */}
      <div
        ref={stressVignetteRef}
        aria-hidden="true"
        className="fixed inset-0 z-[35] pointer-events-none"
        style={{
          opacity: 0,
          boxShadow:
            "inset 0 0 120px rgba(255, 85, 0, 0.36), inset 0 0 28px rgba(255, 85, 0, 0.45)",
          border: "1px solid rgba(255, 85, 0, 0.45)",
        }}
      >
        <div className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_center,transparent_62%,rgba(255,85,0,0.14)_100%)]" />
      </div>

      {/* Global Film Grain & Radial Vignette */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[45] pointer-events-none film-grain opacity-[0.06] mix-blend-overlay"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[44] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 54%, rgba(0, 2, 6, 0.62) 100%)",
        }}
      />

      {/* Custom Precision Submersible Reticle Cursor (Desktop Fine Pointer) */}
      <div
        aria-hidden="true"
        className="hidden md:block fixed inset-0 z-[70] pointer-events-none"
      >
        <div
          ref={cursorOuterRef}
          className="fixed top-0 left-0 -ml-5 -mt-5 h-10 w-10 rounded-full border border-white/45 flex items-center justify-center will-change-transform"
        >
          <div
            ref={cursorBracketRef}
            className="h-6 w-6 opacity-55 relative flex items-center justify-center"
          >
            <span className="absolute top-0 left-1/2 -translate-x-1/2 h-1 w-px bg-[#00F0FF]" />
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-px bg-[#00F0FF]" />
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-px bg-[#00F0FF]" />
            <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-px bg-[#00F0FF]" />
          </div>
        </div>
        <div
          ref={cursorInnerRef}
          className="fixed top-0 left-0 -ml-1 -mt-1 h-2 w-2 rounded-full bg-[#00F0FF] shadow-[0_0_10px_#00F0FF] will-change-transform"
        />
        <div
          ref={cursorLabelRef}
          className="fixed top-0 left-0 ml-6 mt-5 border border-[#00F0FF]/55 bg-black/80 backdrop-blur-md px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-[0.22em] text-[#00F0FF] whitespace-nowrap will-change-transform"
          style={{ opacity: 0, visibility: "hidden" }}
        />
      </div>
    </>
  );
}
