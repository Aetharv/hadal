"use client";

import React, { useEffect, useRef } from "react";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { clamp01 } from "@/lib/expedition";

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  wobblePhase: number;
  life: number;
  maxLife: number;
}

interface Droplet {
  xNorm: number;
  yNorm: number;
  r: number;
  slideRate: number;
  corner: "tl" | "tr" | "bl" | "br";
}

const LENS_DROPLETS: Droplet[] = [
  { xNorm: 0.045, yNorm: 0.14, r: 5.5, slideRate: 24, corner: "tl" },
  { xNorm: 0.085, yNorm: 0.21, r: 3.4, slideRate: 16, corner: "tl" },
  { xNorm: 0.032, yNorm: 0.28, r: 4.2, slideRate: 20, corner: "tl" },
  { xNorm: 0.94, yNorm: 0.16, r: 6.0, slideRate: 26, corner: "tr" },
  { xNorm: 0.895, yNorm: 0.24, r: 3.8, slideRate: 18, corner: "tr" },
  { xNorm: 0.96, yNorm: 0.31, r: 2.9, slideRate: 14, corner: "tr" },
  { xNorm: 0.055, yNorm: 0.78, r: 4.8, slideRate: 22, corner: "bl" },
  { xNorm: 0.11, yNorm: 0.84, r: 3.2, slideRate: 15, corner: "bl" },
  { xNorm: 0.92, yNorm: 0.76, r: 5.2, slideRate: 24, corner: "br" },
  { xNorm: 0.875, yNorm: 0.83, r: 3.5, slideRate: 17, corner: "br" },
];

export function SurfacePlungeOverlay() {
  const { subscribeTelemetry, scrollProgressRef, scrollVelocityRef } = useSmoothScroll();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const meniscusRef = useRef<HTMLDivElement | null>(null);
  const chromaticFlashRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const bubbles: Bubble[] = [];
    let prevProgress = scrollProgressRef.current;
    let burstCooldown = 0;

    const spawnEdgeBubble = (intensity: number) => {
      if (bubbles.length >= 90) return;
      const onLeft = Math.random() < 0.5;
      const edgeBand = width * (0.04 + Math.random() * 0.22);
      const x = onLeft ? edgeBand : width - edgeBand;
      const y = height * (0.35 + Math.random() * 0.68);
      bubbles.push({
        x,
        y,
        r: 2.2 + Math.random() * (6.8 * Math.max(0.5, intensity)),
        vy: -(85 + Math.random() * 145),
        vx: (Math.random() - 0.5) * 28,
        wobblePhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.95,
      });
    };

    const unsub = subscribeTelemetry(({ progress }) => {
      const meniscusEl = meniscusRef.current;
      const flashEl = chromaticFlashRef.current;

      // Waterline sweep between progress 0.015 -> 0.045
      const sweepT = clamp01((progress - 0.015) / 0.03);
      const meniscusVisible = progress > 0.012 && progress < 0.052;
      if (meniscusEl) {
        if (meniscusVisible) {
          const yVh = 104 - sweepT * 116;
          const fade = Math.sin(sweepT * Math.PI);
          meniscusEl.style.opacity = String(Math.min(1, fade * 1.3));
          meniscusEl.style.transform = `translate3d(0, ${yVh.toFixed(2)}vh, 0)`;
        } else {
          meniscusEl.style.opacity = "0";
        }
      }

      // Brief vertical chromatic distortion flash as camera pierces 0m
      if (flashEl) {
        const flashPeak = Math.exp(-Math.pow((progress - 0.028) / 0.0085, 2));
        flashEl.style.opacity = String((flashPeak * 0.75).toFixed(3));
      }
    });

    let rafId = 0;
    let prevTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const p = scrollProgressRef.current;
      const dp = p - prevProgress;
      prevProgress = p;

      const vel = Math.abs(scrollVelocityRef.current || 0);
      burstCooldown = Math.max(0, burstCooldown - dt);

      // Trigger submersion bubble burst when crossing 0.015 -> 0.055
      const inPlungeZone = p >= 0.015 && p <= 0.058;
      if (inPlungeZone && (Math.abs(dp) > 0.00035 || vel > 0.4)) {
        const count = Math.min(6, 1 + Math.floor(vel * 0.35 + Math.abs(dp) * 900));
        for (let i = 0; i < count; i++) {
          spawnEdgeBubble(Math.min(1.2, 0.5 + vel * 0.04));
        }
      }

      // Update bubbles
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bubbles.splice(i, 1);
          continue;
        }
        b.wobblePhase += dt * 7.5;
        b.x += (b.vx + Math.sin(b.wobblePhase) * 22) * dt;
        b.y += b.vy * dt;
      }

      // Compute fading lens droplets visibility (peak around 0.025 -> dissolves past 0.068 / 80m)
      const dropletEnv =
        clamp01((p - 0.014) / 0.012) * (1 - clamp01((p - 0.044) / 0.026));

      if (bubbles.length === 0 && dropletEnv <= 0.005) {
        ctx.clearRect(0, 0, width, height);
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Draw rising translucent refraction bubbles
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const k = 1 - b.life / b.maxLife;
        const alpha = Math.sin(Math.min(1, b.life / 0.12) * (Math.PI / 2)) * k * 0.72;

        ctx.save();
        ctx.globalAlpha = alpha;
        const grad = ctx.createRadialGradient(
          b.x - b.r * 0.32,
          b.y - b.r * 0.32,
          b.r * 0.1,
          b.x,
          b.y,
          b.r,
        );
        grad.addColorStop(0, "rgba(220, 252, 255, 0.85)");
        grad.addColorStop(0.45, "rgba(0, 240, 255, 0.18)");
        grad.addColorStop(0.85, "rgba(124, 238, 255, 0.55)");
        grad.addColorStop(1, "rgba(0, 240, 255, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(180, 252, 255, 0.6)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw fading corner lens droplets that slide and dissolve past 80m
      if (dropletEnv > 0.005) {
        const slideOffset = clamp01((p - 0.02) / 0.048);
        ctx.save();
        for (let i = 0; i < LENS_DROPLETS.length; i++) {
          const d = LENS_DROPLETS[i];
          const dx = d.xNorm * width;
          const dy = d.yNorm * height + slideOffset * d.slideRate;

          ctx.globalAlpha = dropletEnv * 0.75;
          const dropGrad = ctx.createRadialGradient(
            dx - d.r * 0.25,
            dy - d.r * 0.3,
            0.5,
            dx,
            dy,
            d.r * 1.15,
          );
          dropGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
          dropGrad.addColorStop(0.5, "rgba(0, 240, 255, 0.16)");
          dropGrad.addColorStop(0.88, "rgba(124, 238, 255, 0.48)");
          dropGrad.addColorStop(1, "rgba(0, 240, 255, 0)");

          ctx.fillStyle = dropGrad;
          ctx.beginPath();
          ctx.ellipse(dx, dy, d.r, d.r * 1.28, 0, 0, Math.PI * 2);
          ctx.fill();

          // Tiny crisp specular highlight inside droplet
          ctx.fillStyle = "rgba(235, 255, 255, 0.88)";
          ctx.beginPath();
          ctx.arc(dx - d.r * 0.32, dy - d.r * 0.38, Math.max(0.8, d.r * 0.22), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      unsub();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [subscribeTelemetry, scrollProgressRef, scrollVelocityRef]);

  return (
    <div aria-hidden="true" className="fixed inset-0 z-[25] pointer-events-none overflow-hidden">
      {/* Vertical Chromatic Distortion Flash at Waterline Crossing */}
      <div
        ref={chromaticFlashRef}
        className="absolute inset-0 opacity-0 mix-blend-screen"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,240,255,0.22) 0%, rgba(124,238,255,0.34) 48%, rgba(255,255,255,0.16) 54%, transparent 100%)",
          backdropFilter: "blur(2px)",
        }}
      />

      {/* Refractive Liquid Meniscus Sweep */}
      <div
        ref={meniscusRef}
        className="absolute left-0 right-0 top-0 h-28 opacity-0 will-change-transform"
        style={{ transform: "translate3d(0, 105vh, 0)" }}
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient id="meniscus-band" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(124, 238, 255, 0)" />
              <stop offset="45%" stopColor="rgba(0, 240, 255, 0.28)" />
              <stop offset="55%" stopColor="rgba(255, 255, 255, 0.65)" />
              <stop offset="100%" stopColor="rgba(0, 240, 255, 0)" />
            </linearGradient>
          </defs>
          <path
            d="M0 60 C180 34, 340 86, 520 56 C700 26, 880 84, 1060 54 C1220 28, 1340 74, 1440 58 L1440 120 L0 120 Z"
            fill="url(#meniscus-band)"
          />
          <path
            d="M0 60 C180 34, 340 86, 520 56 C700 26, 880 84, 1060 54 C1220 28, 1340 74, 1440 58"
            stroke="#7CEEFF"
            strokeWidth="2.5"
            strokeOpacity="0.9"
          />
          <path
            d="M0 64 C180 38, 340 90, 520 60 C700 30, 880 88, 1060 58 C1220 32, 1340 78, 1440 62"
            stroke="#00F0FF"
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
        </svg>
      </div>

      {/* Submersion Bubbles & Lens Droplets Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
