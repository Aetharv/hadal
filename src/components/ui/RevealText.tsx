"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface RevealTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "div";
  className?: string;
  mode?: "words" | "lines";
  immediate?: boolean;
  delay?: number;
  stagger?: number;
}

export function RevealText({
  text,
  as: Tag = "p",
  className = "",
  mode = "words",
  immediate = false,
  delay = 0,
  stagger = 0.045,
}: RevealTextProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const targets = el.querySelectorAll(".reveal-unit");
      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.9,
          stagger,
          delay,
          ease: "power4.out",
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: "top 86%",
                  once: true,
                },
              }),
        },
      );
    }, containerRef);

    return () => ctx.revert();
  }, [delay, immediate, stagger]);

  const tokens = mode === "lines" ? text.split("\n") : text.split(" ");

  return (
    <Tag ref={containerRef as React.RefObject<never>} className={className}>
      {tokens.map((token, idx) => (
        <span
          key={`${token}-${idx}`}
          className={`inline-block overflow-hidden align-bottom ${
            mode === "lines" ? "block" : "mr-[0.28em]"
          }`}
        >
          <span className="reveal-unit inline-block will-change-transform">{token}</span>
        </span>
      ))}
    </Tag>
  );
}
