"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { Eye, EyeOff, HelpCircle, X } from "lucide-react";
import { useRouteTransition } from "@/components/providers/RouteTransitionProvider";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { audioEngine } from "@/lib/audioEngine";
import { computeTelemetry, OCEAN_ZONES } from "@/lib/expedition";

const NAV_ITEMS = [
  { href: "/", label: "DESCENT", key: "1" },
  { href: "/sonar", label: "SONAR ATLAS", key: "2" },
  { href: "/archive", label: "SPECIMENS", key: "3" },
  { href: "/vessel", label: "VESSEL", key: "4" },
];

const SHORTCUTS_LEGEND = [
  { keys: "1 — 4", desc: "Switch Expedition Sector" },
  { keys: "M", desc: "Toggle Sonar & Ocean Audio" },
  { keys: "H", desc: "Cinema Mode (Hide All HUD)" },
  { keys: "CLICK", desc: "Fire Acoustic Sonar Wave" },
  { keys: "?", desc: "Toggle Shortcut Legend" },
];

export function CockpitHud() {
  const pathname = usePathname();
  const { navigateTo } = useRouteTransition();
  const { activeZoneIndex, subscribeTelemetry, scrollToZone, requestZoneJump } =
    useSmoothScroll();
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const shortcutsRef = useRef<HTMLDivElement | null>(null);
  const cinemaRestoreRef = useRef<HTMLButtonElement | null>(null);

  const hudRootRef = useRef<HTMLDivElement | null>(null);
  const depthValueRef = useRef<HTMLSpanElement | null>(null);
  const pressureValueRef = useRef<HTMLSpanElement | null>(null);
  const tempValueRef = useRef<HTMLSpanElement | null>(null);
  const stressValueRef = useRef<HTMLSpanElement | null>(null);
  const stressBadgeRef = useRef<HTMLSpanElement | null>(null);
  const beaconDotRef = useRef<HTMLSpanElement | null>(null);
  const beaconTextRef = useRef<HTMLSpanElement | null>(null);
  const scrubberIndicatorRef = useRef<HTMLDivElement | null>(null);
  const sonarEchoRef = useRef<HTMLDivElement | null>(null);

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
              delay: 1.55,
              duration: 0.45,
              ease: "power2.in",
            });
          },
        },
      );
    };

    window.addEventListener("hadal:sonar-ping", onSonarPing);
    return () => window.removeEventListener("hadal:sonar-ping", onSonarPing);
  }, []);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const next = await audioEngine.toggle();
    setAudioEnabled(next);
  }, []);

  // Cinema Mode GSAP autoAlpha fade across HUD + UI overlays
  useEffect(() => {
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

  // Global keyboard shortcuts (1-4 routes, M audio, H cinema mode, ? legend)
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
        setShortcutsOpen(false);
        navigateTo("/");
      } else if (e.key === "2") {
        setCinemaMode(false);
        setShortcutsOpen(false);
        navigateTo("/sonar");
      } else if (e.key === "3") {
        setCinemaMode(false);
        setShortcutsOpen(false);
        navigateTo("/archive");
      } else if (e.key === "4") {
        setCinemaMode(false);
        setShortcutsOpen(false);
        navigateTo("/vessel");
      } else if (e.key === "m" || e.key === "M") {
        void handleToggleAudio();
      } else if (e.key === "h" || e.key === "H") {
        setShortcutsOpen(false);
        setCinemaMode((prev) => !prev);
      } else if (e.key === "?") {
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setShortcutsOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleToggleAudio, navigateTo]);

  // Dismiss shortcut legend popover on outside click
  useEffect(() => {
    if (!shortcutsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        shortcutsRef.current &&
        e.target instanceof Node &&
        !shortcutsRef.current.contains(e.target)
      ) {
        setShortcutsOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [shortcutsOpen]);

  useEffect(() => {
    return subscribeTelemetry(({ progress, depth }) => {
      audioEngine.setDepth(depth);
      const snap = computeTelemetry(depth);

      if (depthValueRef.current) {
        depthValueRef.current.textContent = snap.depthFormatted;
      }
      if (pressureValueRef.current) {
        pressureValueRef.current.textContent = snap.pressureFormatted;
      }
      if (tempValueRef.current) {
        tempValueRef.current.textContent = snap.temperatureFormatted;
      }
      if (stressValueRef.current) {
        stressValueRef.current.textContent = snap.hullStressFormatted;
        stressValueRef.current.style.color = snap.isCritical ? "#FF5500" : "#00F0FF";
      }
      if (stressBadgeRef.current) {
        stressBadgeRef.current.style.borderColor = snap.isCritical
          ? "rgba(255, 85, 0, 0.55)"
          : "rgba(0, 240, 255, 0.25)";
      }
      if (beaconDotRef.current && beaconTextRef.current) {
        beaconDotRef.current.style.backgroundColor = snap.isCritical ? "#FF5500" : "#00F0FF";
        beaconDotRef.current.style.boxShadow = snap.isCritical
          ? "0 0 12px #FF5500"
          : "0 0 10px #00F0FF";
        beaconTextRef.current.textContent = snap.isCritical
          ? "CRITICAL DEPTH"
          : "EXPEDITION ACTIVE";
        beaconTextRef.current.style.color = snap.isCritical ? "#FF5500" : "#00F0FF";
      }
      if (hudRootRef.current) {
        if (snap.isCritical) {
          hudRootRef.current.classList.add("pressure-tremor");
        } else {
          hudRootRef.current.classList.remove("pressure-tremor");
        }
      }
      if (scrubberIndicatorRef.current) {
        scrubberIndicatorRef.current.style.top = `${(progress * 100).toFixed(2)}%`;
        scrubberIndicatorRef.current.style.backgroundColor = snap.isCritical
          ? "#FF5500"
          : "#00F0FF";
        scrubberIndicatorRef.current.style.boxShadow = snap.isCritical
          ? "0 0 14px #FF5500"
          : "0 0 14px #00F0FF";
      }
    });
  }, [subscribeTelemetry]);

  const isDescentRoute = pathname === "/";

  return (
    <div ref={hudRootRef} className="fixed inset-0 z-40 pointer-events-none">
      {/* FLOATING CINEMA MODE EXIT PILL */}
      <button
        ref={cinemaRestoreRef}
        type="button"
        onClick={() => setCinemaMode(false)}
        data-cursor="interactive"
        aria-label="Exit Cinema Mode (H)"
        className="pointer-events-auto fixed top-4 right-4 sm:right-8 z-50 border border-[#00F0FF]/45 bg-black/70 backdrop-blur-xl px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] text-[#00F0FF] flex items-center gap-2 hover:bg-[#00F0FF]/15 transition-colors"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <EyeOff className="h-3.5 w-3.5" />
        <span>EXIT CINEMA [H]</span>
      </button>

      {/* TOP BAR */}
      <header
        data-cinema-fade
        className="pointer-events-auto fixed top-0 left-0 right-0 h-16 px-4 sm:px-8 flex items-center justify-between border-b border-white/10 backdrop-blur-xl bg-black/30"
      >
        <Link
          href="/"
          className="flex items-center gap-3 group shrink-0"
          data-cursor="interactive"
        >
          <div className="relative flex h-7 w-7 shrink-0 items-center justify-center border border-white/20 bg-black/50">
            <span className="h-2.5 w-2.5 border border-[#00F0FF] rotate-45 group-hover:rotate-90 transition-transform duration-300" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-xs sm:text-sm lg:text-base font-extrabold tracking-[0.14em] text-white whitespace-nowrap">
              HADAL <span className="text-[#00F0FF]">{"//"}</span> 10,984
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[8px] sm:text-[9px] tracking-[0.2em] whitespace-nowrap">
              <span
                ref={beaconDotRef}
                className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-pulse shadow-[0_0_10px_#00F0FF]"
              />
              <span ref={beaconTextRef} className="text-[#00F0FF]">
                EXPEDITION ACTIVE
              </span>
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleAudio}
            data-cursor="interactive"
            aria-pressed={audioEnabled}
            aria-label={audioEnabled ? "Mute procedural sonar audio" : "Enable procedural sonar audio"}
            className={`border-trace relative shrink-0 whitespace-nowrap flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] border transition-colors duration-300 ${
              audioEnabled
                ? "border-[#00F0FF]/65 bg-[#00F0FF]/12 text-[#00F0FF]"
                : "border-white/15 bg-black/30 text-white/60 hover:text-white hover:border-white/30"
            }`}
          >
            <span className="flex items-end gap-[2px] h-3 w-3.5 justify-center" aria-hidden="true">
              <span
                className={`w-[2px] bg-current origin-bottom transition-all ${
                  audioEnabled ? "h-3 audio-bar-1" : "h-1 opacity-50"
                }`}
              />
              <span
                className={`w-[2px] bg-current origin-bottom transition-all ${
                  audioEnabled ? "h-3 audio-bar-2" : "h-1.5 opacity-50"
                }`}
              />
              <span
                className={`w-[2px] bg-current origin-bottom transition-all ${
                  audioEnabled ? "h-3 audio-bar-3" : "h-1 opacity-50"
                }`}
              />
              <span
                className={`w-[2px] bg-current origin-bottom transition-all ${
                  audioEnabled ? "h-3 audio-bar-4" : "h-1.5 opacity-50"
                }`}
              />
            </span>
            <span className="hidden lg:inline">AUDIO:</span>
            <span className="font-bold">{audioEnabled ? "ON" : "OFF"}</span>
          </button>

          <nav aria-label="Primary Navigation" className="flex items-center gap-1 lg:gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-cursor="interactive"
                  className={`border-trace relative whitespace-nowrap px-2 sm:px-2.5 lg:px-3.5 py-1.5 font-mono text-[9px] sm:text-[10px] lg:text-[11px] tracking-[0.15em] transition-colors duration-300 border ${
                    active
                      ? "border-[#00F0FF]/60 bg-[#00F0FF]/10 text-[#00F0FF]"
                      : "border-white/10 bg-black/20 text-white/70 hover:text-white hover:border-white/30"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Cinema Mode Toggle + Shortcut Legend Popover */}
          <div ref={shortcutsRef} className="relative hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShortcutsOpen(false);
                setCinemaMode((prev) => !prev);
              }}
              data-cursor="interactive"
              aria-pressed={cinemaMode}
              title="Cinema Mode (H)"
              aria-label="Toggle Cinema Mode (H)"
              className="border-trace relative flex items-center justify-center h-[30px] w-[30px] border border-white/15 bg-black/30 text-white/65 hover:text-[#00F0FF] hover:border-[#00F0FF]/50 transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen((prev) => !prev)}
              data-cursor="interactive"
              aria-expanded={shortcutsOpen}
              title="Keyboard Shortcuts (?)"
              aria-label="Toggle Keyboard Shortcuts Legend"
              className={`border-trace relative flex items-center justify-center h-[30px] w-[30px] border transition-colors ${
                shortcutsOpen
                  ? "border-[#00F0FF]/65 bg-[#00F0FF]/15 text-[#00F0FF]"
                  : "border-white/15 bg-black/30 text-white/65 hover:text-white hover:border-white/35"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            {shortcutsOpen && (
              <div
                role="dialog"
                aria-label="Keyboard Shortcuts"
                className="absolute right-0 top-10 w-72 border border-white/15 bg-[#020612]/95 backdrop-blur-2xl p-4 space-y-3 shadow-[0_20px_50px_rgba(0,0,0,0.85)] z-50"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2 font-mono text-[10px] tracking-[0.2em] text-[#00F0FF]">
                  <span>COCKPIT SHORTCUTS</span>
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={() => setShortcutsOpen(false)}
                    aria-label="Close shortcuts legend"
                    className="text-white/55 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2 font-mono text-[10px]">
                  {SHORTCUTS_LEGEND.map((item) => (
                    <div
                      key={item.keys}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-white/70">{item.desc}</span>
                      <kbd className="shrink-0 border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.14em] text-[#00F0FF]">
                        {item.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* SONAR PING TELEMETRY FLASH */}
      <div
        ref={sonarEchoRef}
        aria-live="polite"
        className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-4 py-1.5 border border-[#00F0FF]/65 bg-black/75 backdrop-blur-xl font-mono text-[10px] tracking-[0.22em] text-[#00F0FF] opacity-0 shadow-[0_0_24px_rgba(0,240,255,0.3)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-ping" />
        <span>SONAR PING {"//"} ECHO RECEIVED</span>
      </div>

      {/* RIGHT-EDGE PRECISION DEPTH SCRUBBER */}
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
              const isCriticalZone = zone.id === "hadalpelagic" && activeZoneIndex === 4;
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
                  <span
                    className={`pointer-events-none absolute right-full mr-3 whitespace-nowrap border px-2 py-0.5 backdrop-blur-xl bg-black/75 font-mono text-[9px] tracking-[0.2em] uppercase opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 ${
                      isCriticalZone
                        ? "border-[#FF5500]/50 text-[#FF5500]"
                        : "border-[#00F0FF]/40 text-[#00F0FF]"
                    }`}
                  >
                    {zone.name}
                  </span>
                  <span
                    className={`font-mono text-[10px] tracking-[0.12em] tabular-nums transition-colors ${
                      isActive
                        ? isCriticalZone
                          ? "text-[#FF5500] font-bold"
                          : "text-[#00F0FF] font-bold"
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
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-[#00F0FF] shadow-[0_0_12px_#00F0FF] transition-colors duration-200"
              style={{ top: "0%" }}
            />
          </div>
        </div>
      </aside>

      {/* BOTTOM TELEMETRY BAR */}
      <footer
        data-cinema-fade
        className="pointer-events-auto fixed bottom-0 left-0 right-0 border-t border-white/10 backdrop-blur-xl bg-black/35 px-4 sm:px-8 py-2.5"
      >
        <div className="max-w-[1600px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 items-center font-mono">
          <div className="flex items-center justify-between lg:justify-start lg:gap-3 border-r border-white/10 pr-3">
            <span className="text-[9px] sm:text-[10px] tracking-[0.22em] text-white/45">
              DEPTH
            </span>
            <span
              ref={depthValueRef}
              className="text-xs sm:text-sm font-bold tracking-[0.14em] text-white tabular-nums"
            >
              00,000 M
            </span>
          </div>

          <div className="flex items-center justify-between lg:justify-start lg:gap-3 lg:border-r border-white/10 lg:pr-3">
            <span className="text-[9px] sm:text-[10px] tracking-[0.22em] text-white/45">
              PRESSURE
            </span>
            <span
              ref={pressureValueRef}
              className="text-xs sm:text-sm font-bold tracking-[0.14em] text-cyan-200 tabular-nums"
            >
              1.0 ATM
            </span>
          </div>

          <div className="flex items-center justify-between lg:justify-start lg:gap-3 border-r border-white/10 pr-3">
            <span className="text-[9px] sm:text-[10px] tracking-[0.22em] text-white/45">
              TEMP
            </span>
            <span
              ref={tempValueRef}
              className="text-xs sm:text-sm font-bold tracking-[0.14em] text-white/90 tabular-nums"
            >
              24.2 °C
            </span>
          </div>

          <div className="flex items-center justify-between lg:justify-end lg:gap-3">
            <span className="text-[9px] sm:text-[10px] tracking-[0.22em] text-white/45">
              HULL STRESS
            </span>
            <span
              ref={stressBadgeRef}
              className="border border-[#00F0FF]/25 bg-black/40 px-2.5 py-0.5 text-[10px] sm:text-xs font-bold tracking-[0.14em] tabular-nums transition-colors duration-200"
            >
              <span ref={stressValueRef} className="text-[#00F0FF]">
                0.0% NOMINAL
              </span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
