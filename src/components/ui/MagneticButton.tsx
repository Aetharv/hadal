"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";

interface MagneticButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  variant?: "cyan" | "amber" | "ghost";
  strength?: number;
}

export function MagneticButton({
  children,
  href,
  onClick,
  className = "",
  variant = "cyan",
  strength = 0.32,
}: MagneticButtonProps) {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      xTo(dx);
      yTo(dy);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);

    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [strength]);

  const variantClasses =
    variant === "amber"
      ? "border-[#FF5500]/50 bg-[#FF5500]/10 text-[#FF5500] hover:bg-[#FF5500]/20 hover:shadow-[0_0_28px_rgba(255,85,0,0.3)]"
      : variant === "ghost"
        ? "border-white/20 bg-black/30 text-white hover:border-[#00F0FF]/60 hover:text-[#00F0FF]"
        : "border-[#00F0FF]/45 bg-[#00F0FF]/10 text-[#00F0FF] hover:bg-[#00F0FF]/20 hover:shadow-[0_0_28px_rgba(0,240,255,0.28)]";

  const innerClasses = `border-trace inline-flex items-center gap-3 border px-6 py-3.5 font-mono text-xs tracking-[0.2em] uppercase backdrop-blur-xl transition-all duration-300 ${variantClasses} ${className}`;

  if (href) {
    return (
      <div ref={elRef} className="inline-block will-change-transform">
        <Link href={href} data-cursor="interactive" className={innerClasses}>
          {children}
        </Link>
      </div>
    );
  }

  return (
    <div ref={elRef} className="inline-block will-change-transform">
      <button
        type="button"
        onClick={onClick}
        data-cursor="interactive"
        className={innerClasses}
      >
        {children}
      </button>
    </div>
  );
}
