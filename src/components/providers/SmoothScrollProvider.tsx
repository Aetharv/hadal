"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRouteTransition } from "@/components/providers/RouteTransitionProvider";
import {
  clamp01,
  getDepthAtProgress,
  getProgressForDepth,
  getRouteFixedProgress,
  OCEAN_ZONES,
} from "@/lib/expedition";

export interface TelemetryFrame {
  progress: number;
  velocity: number;
  depth: number;
}

type TelemetryListener = (frame: TelemetryFrame) => void;

interface SmoothScrollContextValue {
  lenisRef: React.MutableRefObject<Lenis | null>;
  activeZoneIndex: number;
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  depthRef: React.MutableRefObject<number>;
  subscribeTelemetry: (listener: TelemetryListener) => () => void;
  scrollToProgress: (targetProgress: number, duration?: number) => void;
  scrollToZone: (zoneId: string) => void;
  requestZoneJump: (zoneId: string) => void;
  scrollToDepth: (depthMeters: number, duration?: number) => void;
  requestDepthJump: (depthMeters: number) => void;
  setScrollLocked: (locked: boolean) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

export function useSmoothScroll() {
  const ctx = useContext(SmoothScrollContext);
  if (!ctx) {
    throw new Error("useSmoothScroll must be used within SmoothScrollProvider");
  }
  return ctx;
}

const cubicOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { navigateTo } = useRouteTransition();
  const lenisRef = useRef<Lenis | null>(null);
  const pendingZoneRef = useRef<string | null>(null);
  const pendingDepthRef = useRef<number | null>(null);
  const [activeZoneIndex, setActiveZoneIndex] = useState(0);
  const activeZoneRef = useRef(0);

  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const depthRef = useRef(0);
  const scrollLockedRef = useRef(false);
  const listenersRef = useRef<Set<TelemetryListener>>(new Set());

  const emitTelemetry = useCallback((progress: number, velocity: number, depth: number) => {
    scrollProgressRef.current = progress;
    scrollVelocityRef.current = velocity;
    depthRef.current = depth;

    const nextZone =
      depth < 200 ? 0 : depth < 1000 ? 1 : depth < 4000 ? 2 : depth < 6000 ? 3 : 4;
    if (nextZone !== activeZoneRef.current) {
      activeZoneRef.current = nextZone;
      setActiveZoneIndex(nextZone);
    }

    const frame: TelemetryFrame = { progress, velocity, depth };
    listenersRef.current.forEach((listener) => listener(frame));
  }, []);

  const subscribeTelemetry = useCallback((listener: TelemetryListener) => {
    listenersRef.current.add(listener);
    listener({
      progress: scrollProgressRef.current,
      velocity: scrollVelocityRef.current,
      depth: depthRef.current,
    });
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const instance = new Lenis({
      autoRaf: false,
      lerp: 0.08,
      smoothWheel: true,
    });

    lenisRef.current = instance;
    if (scrollLockedRef.current) {
      instance.stop();
    }

    const onScroll = ({
      progress,
      velocity,
    }: {
      progress: number;
      velocity: number;
    }) => {
      ScrollTrigger.update();
      const fixedProgress = getRouteFixedProgress(window.location.pathname);
      const effectiveProgress =
        fixedProgress !== null ? fixedProgress : clamp01(Number.isFinite(progress) ? progress : 0);
      const depth = getDepthAtProgress(effectiveProgress);
      emitTelemetry(effectiveProgress, velocity || 0, depth);
    };

    instance.on("scroll", onScroll);

    const tickerFn = (time: number) => {
      instance.raf(time * 1000);
    };

    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      instance.off("scroll", onScroll);
      gsap.ticker.remove(tickerFn);
      instance.destroy();
      lenisRef.current = null;
    };
  }, [emitTelemetry]);

  const setScrollLocked = useCallback((locked: boolean) => {
    scrollLockedRef.current = locked;
    const instance = lenisRef.current;
    if (!instance) return;
    if (locked) {
      instance.stop();
    } else {
      instance.start();
    }
  }, []);

  const scrollToProgress = useCallback((targetProgress: number, duration = 1.6) => {
    const clamped = clamp01(targetProgress);
    const instance = lenisRef.current;
    if (instance) {
      instance.resize();
      const maxScroll = Math.max(
        instance.limit || 0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const targetY = clamped * maxScroll;
      instance.scrollTo(targetY, {
        duration,
        easing: cubicOut,
      });
    } else {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: clamped * maxScroll, behavior: "smooth" });
    }
  }, []);

  const scrollToZone = useCallback(
    (zoneId: string) => {
      const zone = OCEAN_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;

      if (zone.id === "hadalpelagic") {
        scrollToProgress(1, 1.8);
        return;
      }

      const el = document.getElementById(zone.sectionId);
      const instance = lenisRef.current;
      if (el && instance) {
        instance.scrollTo(el, {
          duration: 1.5,
          easing: cubicOut,
        });
        return;
      }
      scrollToProgress(zone.scrollStop, 1.5);
    },
    [scrollToProgress],
  );

  const scrollToDepth = useCallback(
    (depthMeters: number, duration = 1.65) => {
      const targetProgress = getProgressForDepth(depthMeters);
      scrollToProgress(targetProgress, duration);
    },
    [scrollToProgress],
  );

  const requestZoneJump = useCallback(
    (zoneId: string) => {
      if (window.location.pathname === "/") {
        scrollToZone(zoneId);
        return;
      }
      pendingDepthRef.current = null;
      pendingZoneRef.current = zoneId;
      navigateTo("/", "SECTOR // CHALLENGER DESCENT");
    },
    [navigateTo, scrollToZone],
  );

  const requestDepthJump = useCallback(
    (depthMeters: number) => {
      if (window.location.pathname === "/") {
        scrollToDepth(depthMeters);
        return;
      }
      pendingZoneRef.current = null;
      pendingDepthRef.current = depthMeters;
      navigateTo("/", "SECTOR // CHALLENGER DESCENT");
    },
    [navigateTo, scrollToDepth],
  );

  // Reset scroll & refresh ScrollTrigger on route changes
  useEffect(() => {
    const fixedProgress = getRouteFixedProgress(pathname);
    const instance = lenisRef.current;

    if (instance) {
      instance.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    const p = fixedProgress !== null ? fixedProgress : 0;
    emitTelemetry(p, 0, getDepthAtProgress(p));

    let timerId: number | undefined;
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (pathname === "/") {
        const pendingDepth = pendingDepthRef.current;
        const pendingZone = pendingZoneRef.current;
        const hashId = window.location.hash ? window.location.hash.slice(1) : "";
        const hashZone = hashId
          ? OCEAN_ZONES.find((z) => z.sectionId === hashId)?.id ?? null
          : null;
        const targetZoneId = pendingZone ?? hashZone;

        if (pendingDepth !== null) {
          pendingDepthRef.current = null;
          timerId = window.setTimeout(() => {
            ScrollTrigger.refresh();
            lenisRef.current?.resize();
            scrollToDepth(pendingDepth);
          }, 380);
        } else if (targetZoneId) {
          pendingZoneRef.current = null;
          timerId = window.setTimeout(() => {
            ScrollTrigger.refresh();
            lenisRef.current?.resize();
            scrollToZone(targetZoneId);
          }, 380);
        }
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [pathname, emitTelemetry, scrollToZone, scrollToDepth]);

  const value = useMemo<SmoothScrollContextValue>(
    () => ({
      lenisRef,
      activeZoneIndex,
      scrollProgressRef,
      scrollVelocityRef,
      depthRef,
      subscribeTelemetry,
      scrollToProgress,
      scrollToZone,
      requestZoneJump,
      scrollToDepth,
      requestDepthJump,
      setScrollLocked,
    }),
    [
      activeZoneIndex,
      subscribeTelemetry,
      scrollToProgress,
      scrollToZone,
      requestZoneJump,
      scrollToDepth,
      requestDepthJump,
      setScrollLocked,
    ],
  );

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}
