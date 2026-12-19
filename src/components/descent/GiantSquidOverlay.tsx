"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

interface GiantSquidOverlayProps {
  triggerSelector?: string;
}

interface WakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface LimbSpec {
  isFeedingTentacle: boolean;
  lengthFactor: number;
  baseWidth: number;
  spreadAngle: number;
  yOffset: number;
  phase: number;
  waveFreq: number;
  waveSpeed: number;
  ampScale: number;
  rimAlpha: number;
}

function createLimbSpecs(): LimbSpec[] {
  const limbs: LimbSpec[] = [];

  // 8 tapered arms (4 upper/outer, 4 inner)
  const armAngles = [-0.46, -0.31, -0.18, -0.07, 0.07, 0.18, 0.31, 0.46];
  armAngles.forEach((angle, idx) => {
    const outer = idx === 0 || idx === 7;
    limbs.push({
      isFeedingTentacle: false,
      lengthFactor: outer ? 0.94 : 1.04 - Math.abs(angle) * 0.25,
      baseWidth: outer ? 9.5 : 11.5,
      spreadAngle: angle,
      yOffset: angle * 26,
      phase: idx * 0.85,
      waveFreq: 4.2 + (idx % 3) * 0.65,
      waveSpeed: 1.9 + (idx % 2) * 0.35,
      ampScale: 1.0 + (idx % 3) * 0.16,
      rimAlpha: idx < 4 ? 0.72 : 0.38,
    });
  });

  // 2 extra-long feeding tentacles with flared terminal clubs
  [-1, 1].forEach((side, idx) => {
    limbs.push({
      isFeedingTentacle: true,
      lengthFactor: 1.82 + idx * 0.08,
      baseWidth: 5.8,
      spreadAngle: side * 0.13,
      yOffset: side * 8,
      phase: 1.4 + idx * 2.1,
      waveFreq: 5.8 + idx * 0.5,
      waveSpeed: 2.35,
      ampScale: 1.45,
      rimAlpha: idx === 0 ? 0.82 : 0.56,
    });
  });

  return limbs;
}

function quadBezierPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * p0x + 2 * u * t * p1x + t * t * p2x,
    y: u * u * p0y + 2 * u * t * p1y + t * t * p2y,
  };
}

function quadBezierTangent(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number,
): { dx: number; dy: number } {
  const u = 1 - t;
  return {
    dx: 2 * u * (p1x - p0x) + 2 * t * (p2x - p1x),
    dy: 2 * u * (p1y - p0y) + 2 * t * (p2y - p1y),
  };
}

export function GiantSquidOverlay({
  triggerSelector = "#bio-208-giant-squid",
}: GiantSquidOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { scrollVelocityRef } = useSmoothScroll();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    gsap.registerPlugin(ScrollTrigger);

    const limbs = createLimbSpecs();
    const particles: WakeParticle[] = [];
    const scrollProxy = { progress: 0 };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const triggerEl =
      document.querySelector(triggerSelector) ??
      document.getElementById("zone-mesopelagic");

    const gsapCtx = gsap.context(() => {
      if (!triggerEl) return;
      gsap.fromTo(
        scrollProxy,
        { progress: 0 },
        {
          progress: 1,
          ease: "none",
          scrollTrigger: {
            trigger: triggerEl,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.2,
            invalidateOnRefresh: true,
          },
        },
      );
    });

    const onResize = () => {
      resizeCanvas();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let prevTime = performance.now();
    let prevProgress = 0;
    let smoothedWhip = 0;
    let particleBudget = 0;

    const emitWakeParticle = (wx: number, wy: number, headingAngle: number, energy: number) => {
      if (particles.length >= 110) return;
      const driftAngle = headingAngle + Math.PI + (Math.random() - 0.5) * 0.9;
      const speed = (14 + Math.random() * 28) * (0.6 + energy * 1.4);
      particles.push({
        x: wx + (Math.random() - 0.5) * 14,
        y: wy + (Math.random() - 0.5) * 14,
        vx: Math.cos(driftAngle) * speed,
        vy: Math.sin(driftAngle) * speed - 6,
        size: 1.1 + Math.random() * 2.2,
        life: 0,
        maxLife: 0.9 + Math.random() * 1.25,
      });
    };

    const drawSquid = (
      nowSec: number,
      p: number,
      whip: number,
      scrollEnergy: number,
    ) => {
      // Smooth diagonal trajectory: bottom-right -> behind Giant Squid card -> left abyss
      const p0x = width * 1.24;
      const p0y = height * 0.84;
      const p1x = width * 0.52;
      const p1y = height * 0.44;
      const p2x = -width * 0.36;
      const p2y = height * 0.18;

      const pos = quadBezierPoint(p0x, p0y, p1x, p1y, p2x, p2y, p);
      const tan = quadBezierTangent(p0x, p0y, p1x, p1y, p2x, p2y, p);

      const swimBob = Math.sin(p * Math.PI * 2.4 + nowSec * 0.7) * (height * 0.018);
      const cx = pos.x;
      const cy = pos.y + swimBob;
      const heading = Math.atan2(tan.dy, tan.dx) + Math.sin(nowSec * 0.9) * 0.025;

      // Scale proportional to viewport so the squid feels monumental
      const unit = Math.max(135, Math.min(width * 0.21, 255));
      const mantleFront = unit * 1.05;
      const mantleCollar = -unit * 0.36;
      const headBack = -unit * 0.62;
      const armBaseLength = unit * 1.48;

      // Edge fade so entry/exit feels submerged rather than popping
      const visibility =
        Math.min(1, p / 0.07) * Math.min(1, (1 - p) / 0.07);
      if (visibility <= 0.005) return;

      ctx.save();
      ctx.globalAlpha = visibility;
      ctx.translate(cx, cy);
      ctx.rotate(heading);

      const cosH = Math.cos(heading);
      const sinH = Math.sin(heading);
      const toWorld = (lx: number, ly: number) => ({
        x: cx + lx * cosH - ly * sinH,
        y: cy + lx * sinH + ly * cosH,
      });

      // ---------------------------------------------------------------------
      // 1. PROCEDURAL TENTACLE KINEMATICS (8 arms + 2 extra-long feeding tentacles)
      // ---------------------------------------------------------------------
      const segments = 14;

      limbs.forEach((limb, limbIdx) => {
        const limbLen = armBaseLength * limb.lengthFactor;
        const spine: Array<{ x: number; y: number }> = [];

        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const dist = t * limbLen;

          // Progressive quadratic flexibility toward tip
          const flex = t * t;
          const wave =
            Math.sin(nowSec * limb.waveSpeed - t * limb.waveFreq + limb.phase) *
            (10 + 26 * flex) *
            limb.ampScale;
          const secondaryRipple =
            Math.cos(nowSec * (limb.waveSpeed * 1.4) - t * 7.2 + limb.phase * 1.7) *
            (5 * flex);

          // Scroll-driven whip deflection trails smoothly behind the crown
          const scrollWhip = whip * flex * (limb.isFeedingTentacle ? 54 : 36);

          const baseAngle = limb.spreadAngle * (1 - t * 0.42);
          const lx = headBack - Math.cos(baseAngle) * dist;
          const ly =
            limb.yOffset +
            Math.sin(baseAngle) * dist * 0.68 +
            wave +
            secondaryRipple +
            scrollWhip;

          spine.push({ x: lx, y: ly });
        }

        // Emit subtle bioluminescent wake particles from trailing tentacle tips
        const tip = spine[spine.length - 1];
        if (tip && Math.random() < (0.09 + scrollEnergy * 0.35) * (limb.isFeedingTentacle ? 1.5 : 0.7)) {
          const wTip = toWorld(tip.x, tip.y);
          emitWakeParticle(wTip.x, wTip.y, heading, scrollEnergy);
        }

        // Build tapered organic upper/lower contours along spine normals
        const upperPts: Array<{ x: number; y: number }> = [];
        const lowerPts: Array<{ x: number; y: number }> = [];

        for (let i = 0; i < spine.length; i++) {
          const t = i / segments;
          const curr = spine[i];
          const prev = spine[Math.max(0, i - 1)];
          const next = spine[Math.min(spine.length - 1, i + 1)];
          const tx = next.x - prev.x;
          const ty = next.y - prev.y;
          const mag = Math.hypot(tx, ty) || 1;
          const nx = -ty / mag;
          const ny = tx / mag;

          let halfW = limb.baseWidth * Math.pow(1 - t * 0.92, 1.25);
          // Signature flared club near tip of feeding tentacles
          if (limb.isFeedingTentacle && t > 0.8) {
            const clubT = (t - 0.8) / 0.2;
            const clubBulb = Math.sin(clubT * Math.PI) * (limb.baseWidth * 1.45);
            halfW += clubBulb;
          }
          halfW = Math.max(0.7, halfW);

          upperPts.push({ x: curr.x + nx * halfW, y: curr.y + ny * halfW });
          lowerPts.push({ x: curr.x - nx * halfW, y: curr.y - ny * halfW });
        }

        // Draw silhouette fill with multi-segment quadratic Bézier curves
        ctx.beginPath();
        ctx.moveTo(upperPts[0].x, upperPts[0].y);
        for (let i = 1; i < upperPts.length - 1; i++) {
          const mx = (upperPts[i].x + upperPts[i + 1].x) * 0.5;
          const my = (upperPts[i].y + upperPts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(upperPts[i].x, upperPts[i].y, mx, my);
        }
        const tipPt = spine[spine.length - 1];
        ctx.lineTo(tipPt.x, tipPt.y);
        for (let i = lowerPts.length - 1; i > 0; i--) {
          const mx = (lowerPts[i].x + lowerPts[i - 1].x) * 0.5;
          const my = (lowerPts[i].y + lowerPts[i - 1].y) * 0.5;
          ctx.quadraticCurveTo(lowerPts[i].x, lowerPts[i].y, mx, my);
        }
        ctx.closePath();

        const limbGrad = ctx.createLinearGradient(headBack, 0, tipPt.x, tipPt.y);
        limbGrad.addColorStop(0, "rgba(4, 10, 26, 0.94)");
        limbGrad.addColorStop(0.65, "rgba(2, 6, 18, 0.86)");
        limbGrad.addColorStop(1, "rgba(0, 240, 255, 0.14)");
        ctx.fillStyle = limbGrad;
        ctx.fill();

        // Razor-thin bioluminescent cyan rim stroke along outer limb contour
        ctx.beginPath();
        ctx.moveTo(upperPts[0].x, upperPts[0].y);
        for (let i = 1; i < upperPts.length - 1; i++) {
          const mx = (upperPts[i].x + upperPts[i + 1].x) * 0.5;
          const my = (upperPts[i].y + upperPts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(upperPts[i].x, upperPts[i].y, mx, my);
        }
        ctx.lineTo(tipPt.x, tipPt.y);

        const rimGrad = ctx.createLinearGradient(headBack, 0, tipPt.x, tipPt.y);
        rimGrad.addColorStop(0, `rgba(0, 240, 255, ${limb.rimAlpha * 0.55})`);
        rimGrad.addColorStop(0.55, `rgba(0, 240, 255, ${limb.rimAlpha})`);
        rimGrad.addColorStop(1, "rgba(0, 240, 255, 0.25)");
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = limb.isFeedingTentacle ? 1.35 : 1.05 + (limbIdx % 2) * 0.25;
        ctx.stroke();
      });

      // ---------------------------------------------------------------------
      // 2. TWIN UNDULATING DIAMOND FINS (Rear of torpedo mantle)
      // ---------------------------------------------------------------------
      const finUndulateA = Math.sin(nowSec * 2.1 + p * 12) * (unit * 0.065);
      const finUndulateB = Math.cos(nowSec * 2.1 + p * 12) * (unit * 0.045);
      const finRootFront = mantleCollar + unit * 0.38;
      const finRootRear = mantleCollar + unit * 0.02;
      const finApexX = mantleCollar + unit * 0.14;
      const finSpan = unit * 0.44;

      const drawFin = (side: -1 | 1) => {
        const tipY = side * (finSpan + (side === -1 ? finUndulateA : finUndulateB));
        ctx.beginPath();
        ctx.moveTo(finRootFront, side * unit * 0.14);
        ctx.bezierCurveTo(
          finApexX + unit * 0.12,
          tipY * 0.72,
          finApexX + unit * 0.02,
          tipY,
          finApexX - unit * 0.08,
          tipY,
        );
        ctx.bezierCurveTo(
          finRootRear + unit * 0.05,
          tipY * 0.65,
          finRootRear,
          side * unit * 0.16,
          finRootRear - unit * 0.02,
          side * unit * 0.12,
        );
        ctx.closePath();

        const finGrad = ctx.createLinearGradient(0, 0, 0, tipY);
        finGrad.addColorStop(0, "rgba(4, 11, 28, 0.94)");
        finGrad.addColorStop(0.75, "rgba(2, 7, 19, 0.88)");
        finGrad.addColorStop(1, "rgba(0, 240, 255, 0.18)");
        ctx.fillStyle = finGrad;
        ctx.fill();

        ctx.strokeStyle =
          side === -1 ? "rgba(0, 240, 255, 0.75)" : "rgba(0, 240, 255, 0.48)";
        ctx.lineWidth = 1.25;
        ctx.stroke();

        if (Math.random() < 0.05 + scrollEnergy * 0.16) {
          const wFin = toWorld(finApexX - unit * 0.04, tipY);
          emitWakeParticle(wFin.x, wFin.y, heading, scrollEnergy * 0.7);
        }
      };

      drawFin(-1);
      drawFin(1);

      // ---------------------------------------------------------------------
      // 3. STREAMLINED TORPEDO MANTLE & HEAD/COLLAR
      // ---------------------------------------------------------------------
      const mantleHalfW = unit * 0.22;
      const collarHalfW = unit * 0.165;
      const headHalfW = unit * 0.135;

      ctx.beginPath();
      // Mantle prow
      ctx.moveTo(mantleFront, 0);
      // Upper mantle curve
      ctx.bezierCurveTo(
        mantleFront * 0.62,
        -mantleHalfW * 0.92,
        mantleFront * 0.1,
        -mantleHalfW * 1.08,
        mantleCollar,
        -collarHalfW,
      );
      // Neck collar & head upper edge
      ctx.bezierCurveTo(
        mantleCollar - unit * 0.09,
        -headHalfW * 1.06,
        headBack + unit * 0.08,
        -headHalfW * 0.92,
        headBack,
        -headHalfW * 0.72,
      );
      // Across brachial crown
      ctx.lineTo(headBack, headHalfW * 0.72);
      // Head & neck collar lower edge
      ctx.bezierCurveTo(
        headBack + unit * 0.08,
        headHalfW * 0.92,
        mantleCollar - unit * 0.09,
        headHalfW * 1.06,
        mantleCollar,
        collarHalfW,
      );
      // Lower mantle curve back to prow
      ctx.bezierCurveTo(
        mantleFront * 0.1,
        mantleHalfW * 1.08,
        mantleFront * 0.62,
        mantleHalfW * 0.92,
        mantleFront,
        0,
      );
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(0, -mantleHalfW, 0, mantleHalfW);
      bodyGrad.addColorStop(0, "#081836");
      bodyGrad.addColorStop(0.28, "#030816");
      bodyGrad.addColorStop(0.75, "#01030a");
      bodyGrad.addColorStop(1, "#040d21");
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Bioluminescent #00F0FF rim-light around mantle & head silhouette
      const mantleRim = ctx.createLinearGradient(0, -mantleHalfW, 0, mantleHalfW);
      mantleRim.addColorStop(0, "rgba(0, 240, 255, 0.92)");
      mantleRim.addColorStop(0.45, "rgba(0, 240, 255, 0.28)");
      mantleRim.addColorStop(1, "rgba(0, 240, 255, 0.55)");

      ctx.save();
      ctx.shadowColor = "rgba(0, 240, 255, 0.65)";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = mantleRim;
      ctx.lineWidth = 1.65;
      ctx.stroke();
      ctx.restore();

      // Subtle dorsal mantle seam & collar rim
      ctx.beginPath();
      ctx.moveTo(mantleFront * 0.84, 0);
      ctx.quadraticCurveTo(mantleFront * 0.2, -unit * 0.025, mantleCollar + unit * 0.04, 0);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mantleCollar, -collarHalfW * 0.9);
      ctx.quadraticCurveTo(mantleCollar - unit * 0.05, 0, mantleCollar, collarHalfW * 0.9);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // ---------------------------------------------------------------------
      // 4. SINGLE FAINT GLOWING 27CM EYE GLINT
      // ---------------------------------------------------------------------
      const eyeX = mantleCollar - unit * 0.13;
      const eyeY = -headHalfW * 0.48;
      const eyeRadius = unit * 0.068;

      const eyeAura = ctx.createRadialGradient(eyeX, eyeY, 0.5, eyeX, eyeY, eyeRadius * 2.4);
      eyeAura.addColorStop(0, "rgba(180, 252, 255, 0.95)");
      eyeAura.addColorStop(0.28, "rgba(0, 240, 255, 0.55)");
      eyeAura.addColorStop(0.65, "rgba(0, 240, 255, 0.12)");
      eyeAura.addColorStop(1, "rgba(0, 240, 255, 0)");

      ctx.fillStyle = eyeAura;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeRadius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Dark abyssal pupil + razor specular glint
      ctx.fillStyle = "#010510";
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeRadius * 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(220, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(eyeX + eyeRadius * 0.22, eyeY - eyeRadius * 0.2, eyeRadius * 0.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const nowSec = now * 0.001;

      const p = scrollProxy.progress;
      const progressDelta = p - prevProgress;
      prevProgress = p;

      const rawVel = scrollVelocityRef.current || 0;
      const targetWhip =
        Math.max(-1, Math.min(1, rawVel * 0.035 + progressDelta * 35));
      smoothedWhip += (targetWhip - smoothedWhip) * 0.12;
      const scrollEnergy = Math.min(1, Math.abs(progressDelta) * 55 + Math.abs(rawVel) * 0.02);

      // Update & expire wake particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.97;
        pt.vy *= 0.97;
      }

      const isSquidVisible = p > 0.002 && p < 0.998;
      if (!isSquidVisible && particles.length === 0) {
        ctx.clearRect(0, 0, width, height);
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Draw bioluminescent wake particles behind the squid
      if (particles.length > 0) {
        ctx.save();
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          const k = 1 - pt.life / pt.maxLife;
          const alpha = k * k * 0.65;
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 3.2);
          g.addColorStop(0, `rgba(180, 252, 255, ${alpha})`);
          g.addColorStop(0.4, `rgba(0, 240, 255, ${alpha * 0.55})`);
          g.addColorStop(1, "rgba(0, 240, 255, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (isSquidVisible) {
        particleBudget += dt * (4 + scrollEnergy * 20);
        if (particleBudget >= 1) {
          particleBudget = 0;
        }
        drawSquid(nowSec, p, smoothedWhip, scrollEnergy);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      gsapCtx.revert();
    };
  }, [scrollVelocityRef, triggerSelector]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[2]"
      style={{ filter: "blur(1.5px)" }}
    />
  );
}
