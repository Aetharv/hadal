"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { Eye, EyeOff, Menu, Volume2, VolumeX, X } from "lucide-react";
import { useRouteTransition } from "@/components/providers/RouteTransitionProvider";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { audioEngine } from "@/lib/audioEngine";
import { OCEAN_ZONES } from "@/lib/expedition";

const NAV_ITEMS = [
  { href: "/", label: "DESCENT", code: "01", meta: "0M — 10,984M" },
  { href: "/sonar", label: "SONAR ATLAS", code: "02", meta: "3D BATHYMETRY" },
  { href: "/archive", label: "SPECIMENS", code: "03", meta: "SPECIMEN VAULT" },
  { href: "/vessel", label: "VESSEL", code: "04", meta: "DSV HADAL-IV" },
];

export function CockpitHud() {
  const pathname = usePathname();
  const { navigateTo } = useRouteTransition();
  const { activeZoneIndex, subscribeTelemetry, scrollToZone, requestZoneJump } =
    useSmoothScroll();

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);

  const scrubberIndicatorRef = useRef<HTMLDivElement | null>(null);
  const sonarEchoRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const cinemaRestoreRef = useRef<HTMLButtonElement | null>(null);
  const hasToggledCinemaRef = useRef(false);

  const isDescentRoute = pathname === "/";

  // Subscribe to global audioEngine state (updates immediately when EntryGate unlocks audio)
  useEffect(() => {
    const unsubAudio = audioEngine.subscribe(setAudioEnabled);
    return () => {
      unsubAudio();
      audioEngine.dispose();
    };
  }, []);

  const handleToggleAudio = useCallback(async () => {
    await audioEngine.toggle();
  }, []);

  // Sonar ping echo indicator
  useEffect(() => {
    const onSonarPing = () => {
      const el = sonarEchoRef.current;
      if (!el) return;
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        { opacity: 0, y: -6, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.18,
          ease: "power2.out",
          onComplete: () => {
            gsap.to(el, {
              opacity: 0,
              y: -4,
              delay: 1.45,
              duration: 0.4,
              ease: "power2.in",
            });
          },
        },
      );
    };

    window.addEventListener("hadal:sonar-ping", onSonarPing);
    return () => window.removeEventListener("hadal:sonar-ping", onSonarPing);
  }, []);

  // Feed live depth to audioEngine + update depth scrubber needle
  useEffect(() => {
    return subscribeTelemetry(({ progress, depth }) => {
      audioEngine.setDepth(depth);
      if (scrubberIndicatorRef.current) {
        scrubberIndicatorRef.current.style.top = `${(progress * 100).toFixed(2)}%`;
      }
    });
  }, [subscribeTelemetry]);

  // Cinema Mode GSAP autoAlpha fade across HUD + UI overlays (skip initial mount)
  useEffect(() => {
    if (cinemaMode) {
      hasToggledCinemaRef.current = true;
    } else if (!hasToggledCinemaRef.current) {
      return;
    }

    const targets = document.querySelectorAll<HTMLElement>("[data-cinema-fade]");
    if (targets.length > 0) {
      gsap.to(targets, {
        autoAlpha: cinemaMode ? 0 : 1,
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
    if (cinemaRestoreRef.current) {
      gsap.to(cinemaRestoreRef.current, {
        autoAlpha: cinemaMode ? 1 : 0,
        y: cinemaMode ? 0 : -8,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [cinemaMode, pathname]);

  // Dismiss floating menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        menuContainerRef.current &&
        e.target instanceof Node &&
        !menuContainerRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  // Global keyboard shortcuts (1-4 routes, M audio, H cinema mode, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "1") {
        setCinemaMode(false);
        setMenuOpen(false);
        navigateTo("/");
      } else if (e.key === "2") {
        setCinemaMode(false);
        setMenuOpen(false);
        navigateTo("/sonar");
      } else if (e.key === "3") {
        setCinemaMode(false);
        setMenuOpen(false);
        navigateTo("/archive");
      } else if (e.key === "4") {
        setCinemaMode(false);
        setMenuOpen(false);
        navigateTo("/vessel");
      } else if (e.key === "m" || e.key === "M") {
        void handleToggleAudio();
      } else if (e.key === "h" || e.key === "H") {
        setMenuOpen(false);
        setCinemaMode((prev) => !prev);
      } else if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleToggleAudio, navigateTo]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* FLOATING CINEMA MODE EXIT PILL */}
      <button
        ref={cinemaRestoreRef}
        type="button"
        onClick={() => setCinemaMode(false)}
        data-cursor="interactive"
        aria-label="Exit Cinema Mode (H)"
        className="pointer-events-auto fixed top-5 right-5 sm:right-6 z-50 border border-[#00F0FF]/45 bg-black/70 backdrop-blur-xl px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] text-[#00F0FF] flex items-center gap-2 hover:bg-[#00F0FF]/15 transition-colors"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <EyeOff className="h-3.5 w-3.5" />
        <span>EXIT CINEMA [H]</span>
      </button>

      {/* MINIMAL TOP-RIGHT FLOATING CORNER CONTROLS (AUDIO + MENU) */}
      <div
        ref={menuContainerRef}
        data-cinema-fade
        className="pointer-events-auto fixed top-5 right-4 sm:top-6 sm:right-6 z-50 flex flex-col items-end gap-2.5"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAudio}
            data-cursor="interactive"
            aria-pressed={audioEnabled}
            aria-label={audioEnabled ? "Mute procedural sonar audio" : "Enable procedural sonar audio"}
            title={audioEnabled ? "Audio On (M)" : "Audio Off (M)"}
            className={`border-trace relative flex items-center gap-2 px-3 py-2 font-mono text-[10px] tracking-[0.16em] border backdrop-blur-xl transition-colors duration-300 ${
              audioEnabled
                ? "border-[#00F0FF]/60 bg-[#00F0FF]/12 text-[#00F0FF]"
                : "border-white/15 bg-black/45 text-white/65 hover:text-white hover:border-white/35"
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{audioEnabled ? "AUDIO" : "MUTED"}</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            data-cursor="interactive"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className={`border-trace relative flex items-center gap-2 px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] border backdrop-blur-xl transition-colors duration-300 ${
              menuOpen
                ? "border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]"
                : "border-white/20 bg-black/50 text-white hover:border-[#00F0FF]/60 hover:text-[#00F0FF]"
            }`}
          >
            {menuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
            <span>MENU</span>
          </button>
        </div>

        {/* Minimal Glassmorphic Navigation Overlay */}
        {menuOpen && (
          <nav
            aria-label="Sector Navigation"
            className="w-72 border border-white/15 bg-[#020612]/90 backdrop-blur-2xl p-4 space-y-3 shadow-[0_24px_64px_rgba(0,0,0,0.88)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2 font-mono text-[9px] tracking-[0.24em] text-[#00F0FF]">
              <span>HADAL {"//"} 10,984</span>
              <span className="text-white/45">SECTORS</span>
            </div>

            <div className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-cursor="interactive"
                    onClick={() => setMenuOpen(false)}
                    className={`border-trace flex items-center justify-between px-3 py-2.5 font-mono text-[11px] tracking-[0.16em] border transition-colors ${
                      active
                        ? "border-[#00F0FF]/65 bg-[#00F0FF]/12 text-[#00F0FF]"
                        : "border-white/10 bg-white/[0.02] text-white/80 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-[9px] text-[#00F0FF]/70">{item.code}</span>
                      <span className="font-bold">{item.label}</span>
                    </span>
                    <span className="text-[9px] text-white/40">{item.meta}</span>
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-white/10 pt-2.5 flex items-center justify-between font-mono text-[9px] tracking-[0.18em] text-white/50">
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => {
                  setMenuOpen(false);
                  setCinemaMode(true);
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#00F0FF] transition-colors"
              >
                <Eye className="h-3 w-3" />
                <span>CINEMA [H]</span>
              </button>
              <span>KEYS 1—4 // M</span>
            </div>
          </nav>
        )}
      </div>

      {/* SONAR PING TELEMETRY FLASH */}
      <div
        ref={sonarEchoRef}
        aria-live="polite"
        className="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-4 py-1.5 border border-[#00F0FF]/65 bg-black/75 backdrop-blur-xl font-mono text-[10px] tracking-[0.22em] text-[#00F0FF] opacity-0 shadow-[0_0_24px_rgba(0,240,255,0.3)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-ping" />
        <span>SONAR PING {"//"} ECHO RECEIVED</span>
      </div>

      {/* RIGHT-EDGE PRECISION DEPTH SCRUBBER (Shown on /) */}
      {isDescentRoute && (
        <aside
          data-cinema-fade
          aria-label="Ocean Zone Depth Scrubber"
          className="pointer-events-auto fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 hidden md:flex flex-col items-end gap-2"
        >
          <div className="glass-panel px-2.5 py-4 flex items-center gap-2">
            {/* Compact Depth Bookmarks with Left-Pop Zone Tooltip */}
            <div className="relative h-[260px] flex flex-col justify-between items-end pr-0.5">
              {OCEAN_ZONES.map((zone, idx) => {
                const isActive = idx === activeZoneIndex;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    data-cursor="interactive"
                    onClick={() => {
                      if (isDescentRoute) {
                        scrollToZone(zone.id);
                      } else {
                        requestZoneJump(zone.id);
                      }
                    }}
                    className="group relative flex items-center justify-end text-right transition-all duration-200"
                  >
                    <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap border border-[#00F0FF]/40 text-[#00F0FF] px-2 py-0.5 backdrop-blur-xl bg-black/75 font-mono text-[9px] tracking-[0.2em] uppercase opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
                      {zone.name}
                    </span>
                    <span
                      className={`font-mono text-[10px] tracking-[0.12em] tabular-nums transition-colors ${
                        isActive
                          ? "text-[#00F0FF] font-bold"
                          : "text-white/55 group-hover:text-white"
                      }`}
                    >
                      {zone.depthLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Ruler Track with Ticks + Live Indicator */}
            <div className="relative h-[260px] w-3 flex flex-col justify-between items-center py-1">
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-white/15" />
              {Array.from({ length: 21 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`block h-px ${
                    idx % 5 === 0 ? "w-2.5 bg-white/45" : "w-1.5 bg-white/15"
                  }`}
                />
              ))}
              <div
                ref={scrubberIndicatorRef}
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-[#00F0FF] shadow-[0_0_12px_#00F0FF]"
                style={{ top: "0%" }}
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
