"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { VantaFogInstance } from "vanta/dist/vanta.fog.min";
import {
  getPaletteAtProgress,
  getRouteFixedProgress,
  OCEAN_ZONES,
} from "@/lib/expedition";

export function VantaOceanBackground() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const vantaRef = useRef<VantaFogInstance | null>(null);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
    const fixedProgress = getRouteFixedProgress(pathname);
    if (vantaRef.current && fixedProgress !== null) {
      vantaRef.current.setOptions(getPaletteAtProgress(fixedProgress));
    }
  }, [pathname]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let mounted = true;
    let ctx: gsap.Context | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const initVanta = async () => {
      const [THREE, fogModule] = await Promise.all([
        import("three"),
        import("vanta/dist/vanta.fog.min"),
      ]);

      if (!mounted || !containerRef.current) return;

      const FOG = fogModule.default;
      const initialProgress = getRouteFixedProgress(pathnameRef.current) ?? 0;
      const initialPalette = getPaletteAtProgress(initialProgress);

      const effect = FOG({
        el: containerRef.current,
        THREE,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        scale: 1,
        scaleMobile: 2,
        highlightColor: initialPalette.highlightColor,
        midtoneColor: initialPalette.midtoneColor,
        lowlightColor: initialPalette.lowlightColor,
        baseColor: initialPalette.baseColor,
        blurFactor: 0.65,
        zoom: 1.1,
        speed: 1.4,
      });

      vantaRef.current = effect;
      resizeObserver = new ResizeObserver(() => {
        vantaRef.current?.resize();
      });
      resizeObserver.observe(containerRef.current);
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        const proxy = { progress: initialProgress };

        gsap.to(proxy, {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (!vantaRef.current) return;
              const fixed = getRouteFixedProgress(pathnameRef.current);
              const p = fixed !== null ? fixed : self.progress;
              const palette = getPaletteAtProgress(p);
              vantaRef.current.setOptions(palette);
            },
          },
        });
      });
    };

    initVanta();

    return () => {
      mounted = false;
      resizeObserver?.disconnect();
      if (ctx) {
        ctx.revert();
      }
      if (vantaRef.current) {
        vantaRef.current.destroy();
        vantaRef.current = null;
      }
    };
  }, []);

  const initialBase = `#${OCEAN_ZONES[0].palette.baseColor.toString(16).padStart(6, "0")}`;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{ backgroundColor: initialBase }}
    />
  );
}
