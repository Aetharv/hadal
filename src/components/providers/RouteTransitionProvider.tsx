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
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

interface RouteTransitionContextValue {
  navigateTo: (href: string, sectorLabel?: string) => void;
  isTransitioning: boolean;
}

const RouteTransitionContext = createContext<RouteTransitionContextValue | null>(null);

export function useRouteTransition() {
  const ctx = useContext(RouteTransitionContext);
  if (!ctx) {
    throw new Error("useRouteTransition must be used within RouteTransitionProvider");
  }
  return ctx;
}

export function getSectorLabelForPath(pathname: string): string {
  if (pathname === "/sonar") return "SECTOR // BATHYMETRIC ATLAS";
  if (pathname === "/archive") return "SECTOR // SPECIMEN VAULT";
  if (pathname === "/vessel") return "SECTOR // MARIANA-IV BAY";
  return "SECTOR // CHALLENGER DESCENT";
}

export function RouteTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const scanlineRef = useRef<HTMLDivElement | null>(null);
  const labelWrapRef = useRef<HTMLDivElement | null>(null);
  const activeTweenRef = useRef<gsap.core.Timeline | null>(null);
  const awaitingRouteRef = useRef(false);
  const failsafeRef = useRef<number | null>(null);

  const [sectorLabel, setSectorLabel] = useState("SECTOR // CHALLENGER DESCENT");
  const [isTransitioning, setIsTransitioning] = useState(false);

  const playExit = useCallback(() => {
    const curtain = curtainRef.current;
    const scanline = scanlineRef.current;
    const labelWrap = labelWrapRef.current;
    if (!curtain || !scanline || !labelWrap) {
      setIsTransitioning(false);
      return;
    }

    activeTweenRef.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        setIsTransitioning(false);
      },
    });

    tl.to(
      labelWrap,
      {
        autoAlpha: 0,
        y: -8,
        duration: 0.22,
        ease: "power2.in",
      },
      0,
    )
      .fromTo(
        scanline,
        { top: "100%", opacity: 0.9 },
        { top: "-4%", opacity: 0, duration: 0.42, ease: "power2.out" },
        0.04,
      )
      .to(
        curtain,
        {
          autoAlpha: 0,
          duration: 0.42,
          ease: "power3.out",
        },
        0.08,
      );

    activeTweenRef.current = tl;
  }, []);

  const navigateTo = useCallback(
    (href: string, customLabel?: string) => {
      const targetPath = href.split("?")[0].split("#")[0] || "/";
      if (targetPath === pathnameRef.current) return;
      if (awaitingRouteRef.current) return;

      const curtain = curtainRef.current;
      const scanline = scanlineRef.current;
      const labelWrap = labelWrapRef.current;

      setSectorLabel(customLabel ?? getSectorLabelForPath(targetPath));
      setIsTransitioning(true);

      if (!curtain || !scanline || !labelWrap) {
        router.push(href, { scroll: false });
        setIsTransitioning(false);
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href, { scroll: false });
        setIsTransitioning(false);
        return;
      }

      awaitingRouteRef.current = true;
      activeTweenRef.current?.kill();

      if (failsafeRef.current !== null) {
        window.clearTimeout(failsafeRef.current);
      }
      failsafeRef.current = window.setTimeout(() => {
        if (awaitingRouteRef.current) {
          awaitingRouteRef.current = false;
          playExit();
        }
      }, 1800);

      const tl = gsap.timeline({
        onComplete: () => {
          router.push(href, { scroll: false });
        },
      });

      tl.set(curtain, { autoAlpha: 0 })
        .to(curtain, {
          autoAlpha: 1,
          duration: 0.36,
          ease: "power3.inOut",
        })
        .fromTo(
          scanline,
          { top: "-4%", opacity: 1 },
          { top: "102%", opacity: 0.85, duration: 0.42, ease: "power2.inOut" },
          0,
        )
        .fromTo(
          labelWrap,
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.24, ease: "power2.out" },
          0.12,
        );

      activeTweenRef.current = tl;
    },
    [playExit, router],
  );

  // Trigger exit wipe when pathname finishes updating
  useEffect(() => {
    pathnameRef.current = pathname;
    if (!awaitingRouteRef.current) return;

    awaitingRouteRef.current = false;
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }

    const raf = window.requestAnimationFrame(() => {
      playExit();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pathname, playExit]);

  // Global internal link interception so all <Link href="/..."> use the sonar wipe
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target instanceof Element)) return;

      const anchor = e.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname === pathnameRef.current && !url.search) return;

      e.preventDefault();
      navigateTo(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      activeTweenRef.current?.kill();
      if (failsafeRef.current !== null) {
        window.clearTimeout(failsafeRef.current);
      }
    };
  }, [navigateTo]);

  const value = useMemo<RouteTransitionContextValue>(
    () => ({ navigateTo, isTransitioning }),
    [navigateTo, isTransitioning],
  );

  return (
    <RouteTransitionContext.Provider value={value}>
      {children}

      {/* Sonar-Wipe Route Transition Curtain */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="fixed inset-0 z-[80] pointer-events-none bg-[#01040b]/92 backdrop-blur-2xl swiss-grid-bg"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        {/* Glowing #00F0FF Sonar Scanline */}
        <div
          ref={scanlineRef}
          className="absolute left-0 right-0 h-[2px] bg-[#00F0FF] shadow-[0_0_24px_#00F0FF,0_0_64px_rgba(0,240,255,0.75)]"
          style={{ top: "-4%" }}
        />

        {/* Target Sector Callout */}
        <div
          ref={labelWrapRef}
          className="h-full w-full flex flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.28em] text-[#00F0FF]">
            <span className="h-2 w-2 rounded-full bg-[#00F0FF] shadow-[0_0_10px_#00F0FF] animate-ping" />
            <span>TRANSIT VECTOR ENGAGED</span>
          </div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.14em] text-white">
            {sectorLabel}
          </div>
        </div>
      </div>
    </RouteTransitionContext.Provider>
  );
}
